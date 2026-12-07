// Ordering a listed service. A fixed price goes straight to payment; a negotiable one is
// agreed between client and developer first. Prices come from the service, never from a form.
import { db, save, currentUser, notify, member } from './state.js';
import { tx } from './i18n.js';
import { isOrderClient, isOrderDeveloper, createOrder, linkFor, push } from './orders.js';

export const MIN_PRICE = 10000;
/** An offer nobody answers lapses after this many days; the answering side is reminded the day before. */
export const NEGO_DAYS = 7;
export const expiresAt = (i) => new Date(lastOffer(i).at).getTime() + NEGO_DAYS * 864e5;
const validPrice = (n) => Number.isInteger(n) && n >= MIN_PRICE;
const now = () => new Date().toISOString();
const role = (i) => (isOrderClient(i) ? 'client' : isOrderDeveloper(i) ? 'developer' : null);
const other = (i) => (role(i) === 'client' ? i.targetId : i.fromId);
const tell = (i, key) => notify(other(i), 'projects', key, linkFor(other(i), i));

export const lastOffer = (i) => i.nego?.offers.at(-1);
export const isOpen = (i) => i.nego?.status === 'open';
/** The side that did not make the latest offer has to answer. */
export const myMove = (i) => isOpen(i) && Boolean(role(i)) && lastOffer(i).role !== role(i);

/** Called once, right after the client's request for a service has been stored. */
export function orderService(i, service, { offer, note = '' } = {}) {
  if (!isOrderClient(i) || i.order || i.nego || service.memberId !== i.targetId || service.active === false) return false;
  i.serviceTitle = tx(service.title);
  i.pricing = service.priceType;
  if (service.priceType === 'fixed') {
    return createOrder(i, { price: service.price, scope: tx(service.desc), event: 'ordered' });
  }
  if (!validPrice(offer)) return false;
  i.nego = { listPrice: service.price, scope: tx(service.desc), status: 'open', offers: [{ role: 'client', byName: currentUser().name, price: offer, note: note.trim(), at: now() }] };
  i.status = 'reviewing';
  save();
  tell(i, 'notif.nego.offer');
  return true;
}

export function counterOffer(i, price, note = '') {
  if (!myMove(i) || !validPrice(price)) return false;
  i.nego.offers.push({ role: role(i), byName: currentUser().name, price, note: note.trim(), at: now() });
  save();
  tell(i, 'notif.nego.counter');
  return true;
}

export function acceptOffer(i) {
  if (!myMove(i) || !member(i.targetId)) return false;
  i.nego.status = 'agreed';
  return createOrder(i, { price: lastOffer(i).price, scope: i.nego.scope, event: 'agreed' });
}

export function rejectOffer(i) {
  if (!myMove(i)) return false;
  i.nego.status = 'rejected';
  i.nego.endedBy = currentUser().name;
  i.status = 'declined';
  save();
  tell(i, 'notif.nego.rejected');
  return true;
}

/** Lapses unanswered offers and sends the one reminder. Runs whenever a page is drawn. */
export function settleNegotiations(time = Date.now()) {
  let changed = false;
  for (const i of db.inquiries) {
    if (!isOpen(i)) continue;
    const answerer = lastOffer(i).role === 'client' ? i.targetId : i.fromId;
    const waiting = lastOffer(i).role === 'client' ? i.fromId : i.targetId;
    if (time >= expiresAt(i)) {
      i.nego.status = 'expired';
      i.status = 'declined';
      push(answerer, waiting, 'notif.nego.expired', i);
      push(waiting, answerer, 'notif.nego.expired', i);
      changed = true;
    } else if (!i.nego.reminded && time >= expiresAt(i) - 864e5) {
      i.nego.reminded = true;
      push(answerer, waiting, 'notif.nego.remind', i);
      changed = true;
    }
  }
  if (changed) save();
  return changed;
}
