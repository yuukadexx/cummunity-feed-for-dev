// The negotiation panel on a request: offer history and the actions of whoever has to answer.
import { h } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { t, money, dateTime, date, num } from '../i18n.js';
import * as nego from '../negotiation.js';
import { feePercent, split, isOrderDeveloper } from '../orders.js';

const done = (ok, redraw) => { ui.toast(t(ok ? 'toast.saved' : 'order.refused'), ok ? 'success' : 'danger'); redraw(); };

function counterModal(i, redraw) {
  const price = ui.input({ type: 'number', required: true, min: nego.MIN_PRICE, step: 1000, inputmode: 'numeric', value: nego.lastOffer(i).price });
  const note = ui.textarea({ rows: 3, maxlength: 600 });
  const preview = h('p', { class: 'meta', role: 'status' });
  const show = () => { preview.textContent = isOrderDeveloper(i) ? t('fee.preview', { pct: num(feePercent()), net: money(split(Number(price.value) || 0, feePercent()).net) }) : ''; };
  price.addEventListener('input', show); show();
  ui.formModal(t('nego.counter'), [ui.field(t('order.price'), price, { hint: t('order.priceHint') }), preview, ui.field(t('nego.note'), note, { optional: true })], t('nego.send'), () => {
    if (!(Number.isInteger(Number(price.value)) && Number(price.value) >= nego.MIN_PRICE)) { ui.toast(t('order.priceHint'), 'danger'); return false; }
    done(nego.counterOffer(i, Number(price.value), note.value), redraw);
    return true;
  });
}

export function negotiationSection(i, redraw) {
  if (!i.nego) return null;
  const last = nego.lastOffer(i);
  const mine = nego.myMove(i);
  return h('section', { class: 'order panel' },
    h('div', { class: 'order-head' }, h('h2', null, t('nego.title')), ui.badge(t(`nego.status.${i.nego.status}`), i.nego.status === 'agreed' ? 'success' : i.nego.status === 'open' ? 'warning' : 'neutral')),
    i.nego.listPrice > 0 && h('p', { class: 'meta' }, `${t('nego.listPrice')}: ${money(i.nego.listPrice)}`),
    h('ul', { class: 'timeline' }, i.nego.offers.map((o) => h('li', null, h('strong', null, money(o.price)), h('span', { class: 'small' }, `${o.byName} · ${t(`chat.role.${o.role}`)}`), o.note && h('p', { class: 'small pre-line' }, o.note), h('span', { class: 'meta' }, dateTime(o.at))))),
    nego.isOpen(i) && h('p', { class: 'sub small' }, t(mine ? 'nego.yourTurn' : 'nego.waiting'), ' ', t('nego.expires', { date: date(nego.expiresAt(i)) })),
    mine && h('div', { class: 'order-actions' },
      ui.button(t('nego.accept', { price: money(last.price) }), { variant: 'primary', onClick: () => ui.confirmDialog(t('nego.acceptAsk', { price: money(last.price) }), t('nego.agree'), () => done(nego.acceptOffer(i), redraw)) }),
      ui.button(t('nego.counter'), { onClick: () => counterModal(i, redraw) }),
      ui.button(t('nego.reject'), { variant: 'ghost', onClick: () => ui.confirmDialog(t('nego.rejectAsk'), t('nego.reject'), () => done(nego.rejectOffer(i), redraw)) })));
}
