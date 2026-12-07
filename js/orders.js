// Order, payment and chat rules. Every change goes through here so the statuses cannot drift
// apart: one `stage` is stored, payment, work and chat state are all derived from it.
// Frontend demo: these checks shape the interface, they are not server-side security.
import { db, save, currentUser, member, newId, notify, logAdmin } from './state.js';
import { tx } from './i18n.js';

export const CHAT_DAYS = 7;
/** A delivered job completes by itself if the client neither confirms, revises nor disputes. */
export const AUTO_DAYS = 7;
/** The client is reminded this many days before a delivered job completes by itself. */
export const REMIND_DAYS = 2;
export const MAX_FEE = 30;
export const METHODS = ['transfer', 'qris', 'ewallet'];
const PAYMENT = { quoted: 'unpaid', verifying: 'verifying', working: 'held', delivered: 'held', completed: 'released', cancelled: 'unpaid', disputed: 'disputed', refunded: 'refunded' };
const WORK = { quoted: 'waiting', verifying: 'waiting', working: 'progress', delivered: 'review', completed: 'done', cancelled: 'waiting', disputed: 'dispute', refunded: 'stopped' };
const REQUEST_STATUS = { quoted: 'reviewing', verifying: 'reviewing', working: 'accepted', delivered: 'accepted', completed: 'done', cancelled: 'declined', disputed: 'accepted', refunded: 'declined' };

export const paymentState = (o) => PAYMENT[o.stage];
export const workState = (o) => WORK[o.stage];

/** none (not paid yet) -> active -> archived, 7 days after completion or refund. */
export function chatState(o, now = Date.now()) {
  if (!o?.paidAt) return 'none';
  return chatClosesAt(o) && now >= chatClosesAt(o) ? 'archived' : 'active';
}
export const chatClosesAt = (o) => {
  const end = o.completedAt || o.refundedAt;
  return end ? new Date(end).getTime() + CHAT_DAYS * 864e5 : null;
};
export const autoCompletesAt = (o) => new Date(o.deliveredAt).getTime() + AUTO_DAYS * 864e5;

// ---- platform fee: paid by the developer, fixed on each order when it is quoted ----
export const feePercent = () => {
  const n = db.settings?.feePercent;
  return Number.isInteger(n) && n >= 0 && n <= MAX_FEE ? n : 0;
};
export function split(price, percent = 0, refund = 0) {
  const gross = price - refund;
  const fee = Math.round((gross * percent) / 100);
  return { gross, fee, net: gross - fee };
}
export const splitOf = (o) => split(o.price, o.feePercent, o.refund);
export function setFee(n) {
  if (currentUser()?.appRole !== 'admin' || !Number.isInteger(n) || n < 0 || n > MAX_FEE) return false;
  db.settings = { ...db.settings, feePercent: n };
  logAdmin('log.fee', `${n}%`);
  return save();
}
export const chatTitle = (i, subject) => `Project ${subject} | Chat Session by ${i.order.clientName} [Client]`;

const me = () => currentUser();
export const isOrderClient = (i) => Boolean(me()) && i.fromId === me().id;
export const isOrderDeveloper = (i) => Boolean(me()) && (i.order ? i.order.devId : i.targetId) === me().id;
/** Only the two parties of a paid project may open its chat. Admins may not. */
export const canOpenChat = (i) => Boolean(i?.order?.paidAt) && (isOrderClient(i) || isOrderDeveloper(i));
export const myChats = () => db.inquiries.filter(canOpenChat).sort((a, b) => b.order.paidAt.localeCompare(a.order.paidAt));

const now = () => new Date().toISOString();
const admins = () => db.members.filter((m) => m.appRole === 'admin' && !m.suspended);

export function linkFor(userId, i) {
  if (member(userId)?.appRole === 'client') return `/client/requests/${i.id}`;
  return userId === i.targetId ? `/app/inquiries/${i.id}` : `/admin/requests/${i.id}`;
}
function tell(i, key, extra = []) {
  for (const id of new Set([i.fromId, i.targetId, ...extra])) if (id) notify(id, 'projects', key, linkFor(id, i));
}

/** Apply a stage change, log who did it, keep the request status in step, notify. */
function move(i, stage, event, extra) {
  const o = i.order;
  o.stage = stage;
  o.history.push({ key: event, byId: me().id, byName: me().name, at: now() });
  i.status = REQUEST_STATUS[stage];
  save();
  tell(i, `notif.order.${event}`, extra);
  return true;
}

/** A notice for one person, including about their own action (such as a payment receipt). */
export function push(userId, actorId, key, i) {
  db.notifications.unshift({ id: newId('n'), userId, type: 'projects', actorId, key, link: linkFor(userId, i), at: now(), read: false });
  save();
}

/** Opens an order at an agreed price: a fixed-price service or an accepted negotiation. */
export function createOrder(i, { price, scope, event }) {
  if (!i.pricing || i.order || !(isOrderClient(i) || isOrderDeveloper(i)) || !Number.isInteger(price) || price < 10000) return false;
  i.order = { stage: 'quoted', devId: i.targetId, devName: member(i.targetId).name, clientName: i.name, price, feePercent: feePercent(), scope, quotedAt: now(), history: [], chat: [] };
  return move(i, 'quoted', event);
}

export function sendQuote(i, { price, scope }) {
  // An agreed or listed service price cannot be re-quoted.
  if (i.pricing) return false;
  if (!isOrderDeveloper(i) || isOrderClient(i) || (i.order && !['quoted', 'cancelled'].includes(i.order.stage))) return false;
  if (!Number.isInteger(price) || price < 10000 || !scope.trim()) return false;
  i.order = { stage: 'quoted', devId: i.targetId, devName: me().name, clientName: i.name, price, feePercent: feePercent(), scope: scope.trim(), quotedAt: now(), history: i.order?.history || [], chat: [] };
  return move(i, 'quoted', 'quoted');
}

/**
 * Simulated payment: no money moves and no card or account data is ever asked for.
 * It is confirmed at once, as a payment gateway would, and that opens the chat session.
 */
export function submitPayment(i, method) {
  if (!isOrderClient(i) || i.order?.stage !== 'quoted' || !METHODS.includes(method)) return false;
  Object.assign(i.order, { method, paySentAt: now(), paidAt: now(), startedAt: now() });
  move(i, 'working', 'paidNow');
  push(i.fromId, i.order.devId, 'notif.pay.confirmed', i);
  return true;
}

export function cancelOrder(i) {
  if (!(isOrderClient(i) || isOrderDeveloper(i)) || i.order?.stage !== 'quoted') return false;
  i.order.cancelledAt = now();
  return move(i, 'cancelled', 'cancelled');
}

/** The handover is also written into the project chat, so it stays in the archive. */
export function deliver(i, delivery, note) {
  if (!isOrderDeveloper(i) || i.order?.stage !== 'working') return false;
  if (!delivery.purpose.trim() || !delivery.stack.length || !delivery.features.length) return false;
  if (!delivery.link && !delivery.file) return false;
  if (delivery.link && !/^https?:\/\/\S+$/i.test(delivery.link)) return false;
  if (!sendMessage(i, { text: [note, delivery.link].filter(Boolean).join('\n'), file: delivery.file })) return false;
  Object.assign(i.order, { delivery, deliveredAt: now(), reminded: false });
  const revised = i.order.history.some((e) => e.key === 'revision');
  return move(i, 'delivered', revised ? 'redelivered' : 'delivered');
}

export function requestRevision(i, note) {
  settle();
  if (!isOrderClient(i) || i.order?.stage !== 'delivered' || !note.trim()) return false;
  if (!sendMessage(i, { text: note })) return false;
  i.order.deliveredAt = null;
  return move(i, 'working', 'revision');
}

const validStars = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
export const canRate = (i) => isOrderClient(i) && i.order?.stage === 'completed' && !i.order.review;

/** For jobs that completed without a rating (automatically, or through a dispute). */
export function rate(i, { stars, text }) {
  if (!canRate(i) || !validStars(stars)) return false;
  i.order.review = { stars, text: text.trim(), at: now() };
  return move(i, 'completed', 'rated');
}

/** Time-based completion. Without a server it is applied whenever the app is opened or used. */
export function settle(time = Date.now()) {
  let changed = false;
  for (const i of db.inquiries) {
    const o = i.order;
    if (o?.stage === 'verifying') {
      const at = now();
      Object.assign(o, { stage: 'working', paidAt: at, startedAt: at });
      o.history.push({ key: 'paid', byId: null, byName: '', at });
      i.status = REQUEST_STATUS.working;
      changed = true;
    }
    if (o?.stage === 'delivered' && o.deliveredAt && !o.reminded && time >= autoCompletesAt(o) - REMIND_DAYS * 864e5 && time < autoCompletesAt(o)) {
      o.reminded = true;
      db.notifications.unshift({ id: newId('n'), userId: i.fromId, type: 'projects', actorId: o.devId, key: 'notif.remind.review', link: linkFor(i.fromId, i), at: now(), read: false });
      changed = true;
    }
    if (o?.stage !== 'delivered' || !o.deliveredAt || time < autoCompletesAt(o)) continue;
    const at = new Date(autoCompletesAt(o)).toISOString();
    Object.assign(o, { stage: 'completed', completedAt: at, auto: true });
    o.history.push({ key: 'autoCompleted', byId: null, byName: '', at });
    i.status = REQUEST_STATUS.completed;
    for (const [userId, actorId] of [[i.fromId, o.devId], [o.devId, i.fromId]]) {
      db.notifications.unshift({ id: newId('n'), userId, type: 'projects', actorId, key: 'notif.order.autoCompleted', link: linkFor(userId, i), at: now(), read: false });
    }
    changed = true;
  }
  if (changed) save();
  return changed;
}

// ---- disputes and refunds ----
const isParty = (i) => isOrderClient(i) || isOrderDeveloper(i);
const myRole = (i) => (isOrderClient(i) ? 'client' : 'developer');
export const canDispute = (i) => isParty(i) && ['working', 'delivered'].includes(i.order?.stage);
/** An admin who is the client or developer of the order may not decide it. */
export const canResolve = (i) => me()?.appRole === 'admin' && !isParty(i) && i.order?.stage === 'disputed';

export function openDispute(i, reason) {
  settle();
  if (!canDispute(i) || !reason.trim()) return false;
  const o = i.order;
  if (o.dispute) o.pastDisputes = [...(o.pastDisputes || []), o.dispute];
  o.dispute = { byId: me().id, byName: me().name, role: myRole(i), reason: reason.trim(), at: now(), from: o.stage, replies: [] };
  return move(i, 'disputed', 'disputed', admins().map((a) => a.id));
}

export function replyDispute(i, text) {
  if (!isParty(i) || i.order?.stage !== 'disputed' || !text.trim()) return false;
  i.order.dispute.replies.push({ byName: me().name, role: myRole(i), text: text.trim(), at: now() });
  return move(i, 'disputed', 'disputeReply', admins().map((a) => a.id));
}

/** Only whoever opened it may take it back. The review window starts again. */
export function withdrawDispute(i) {
  const o = i.order;
  if (o?.stage !== 'disputed' || o.dispute.byId !== me()?.id) return false;
  o.dispute.resolution = { type: 'withdrawn', byName: me().name, at: now(), note: '' };
  if (o.dispute.from === 'delivered') o.deliveredAt = now();
  return move(i, o.dispute.from, 'disputeWithdrawn', admins().map((a) => a.id));
}

export const RESOLUTIONS = ['refund', 'partial', 'release', 'continue'];

/** Refunds are simulated like payments: the record changes, no money moves. */
export function resolveDispute(i, type, { amount = 0, note = '' }) {
  if (!canResolve(i) || !RESOLUTIONS.includes(type) || !note.trim()) return false;
  const o = i.order;
  if (type === 'partial' && !(Number.isInteger(amount) && amount > 0 && amount < o.price)) return false;
  if (type === 'release' && !o.delivery) return false;
  const refund = type === 'refund' ? o.price : type === 'partial' ? amount : 0;
  o.dispute.resolution = { type, amount: refund, note: note.trim(), byName: me().name, at: now() };
  logAdmin(`log.dispute.${type}`, tx(i.subject));
  if (type === 'continue') { o.deliveredAt = null; return move(i, 'working', 'resolvedContinue'); }
  if (type === 'refund') { Object.assign(o, { refund, refundedAt: now() }); return move(i, 'refunded', 'resolvedRefund'); }
  Object.assign(o, { refund, completedAt: now() });
  return move(i, 'completed', type === 'partial' ? 'resolvedPartial' : 'resolvedRelease');
}

/** The client confirms completion and rates; the 7-day support window starts here. */
export function complete(i, { stars, text }) {
  settle();
  if (!isOrderClient(i) || i.order?.stage !== 'delivered' || !validStars(stars)) return false;
  Object.assign(i.order, { completedAt: now(), review: { stars, text: text.trim(), at: now() } });
  move(i, 'completed', 'completed');
  push(i.fromId, i.order.devId, 'notif.project.done', i);
  return true;
}

/** Messages are append-only: there is deliberately no edit or delete. */
export function sendMessage(i, { text = '', file = null }) {
  if (!canOpenChat(i) || chatState(i.order) !== 'active' || (!text.trim() && !file)) return false;
  const msg = Object.freeze({ id: newId('om'), senderId: me().id, senderName: me().name, role: isOrderClient(i) ? 'client' : 'developer', at: now(), text: text.trim(), file });
  i.order.chat.push(msg);
  if (!save()) { i.order.chat.pop(); return false; }
  const other = isOrderClient(i) ? i.order.devId : i.fromId;
  notify(other, 'projects', 'notif.chatMessage', member(other)?.appRole === 'client' ? `/client/chats/${i.id}` : `/app/chats/${i.id}`);
  return true;
}

/** What the signed-in person has to do next on this order, if anything. */
export function myTurn(i) {
  const stage = i.order?.stage;
  if (!stage && i.nego?.status === 'open' && (isOrderClient(i) || isOrderDeveloper(i))) {
    return i.nego.offers.at(-1).role !== (isOrderClient(i) ? 'client' : 'developer') ? 'turn.respond' : null;
  }
  if (isOrderClient(i)) return { quoted: 'turn.pay', delivered: 'turn.review' }[stage] || null;
  return isOrderDeveloper(i) && stage === 'working' ? 'turn.deliver' : null;
}

// ---- ratings and work history ----
export const completedOrders = (devId) => db.inquiries.filter((i) => i.order?.devId === devId && i.order.stage === 'completed');
/** Reviews shown on a public profile. Every submitted review is, without further consent. */
export const publicReviews = (devId) => completedOrders(devId).filter((i) => i.order.review && !i.order.review.private).sort((a, b) => b.order.review.at.localeCompare(a.order.review.at));

/** Client ratings win; sample figures on demo projects are only used when there are none. */
export function ratingOf(devId) {
  const real = completedOrders(devId).filter((i) => i.order.review).map((i) => i.order.review.stars);
  const sample = db.projects.filter((p) => p.ownerId === devId && p.visibility === 'published' && !p.hidden && p.sampleRating).map((p) => p.sampleRating);
  const list = real.length ? real : sample;
  return list.length ? { value: list.reduce((a, b) => a + b, 0) / list.length, count: list.length, sample: !real.length } : null;
}
