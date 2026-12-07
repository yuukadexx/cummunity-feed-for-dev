// Invoice and payment history. Simulation receipts only: not a tax document and no money moved.
import { h } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { logo } from '../components/icons.js';
import { pageHead, backLink, section } from '../components/domain.js';
import { t, tx, money, date, dateTime, num } from '../i18n.js';
import { db, currentUser, isAdmin, byId } from '../state.js';
import { isOrderClient, isOrderDeveloper, splitOf, paymentState } from '../orders.js';

export const invoiceNo = (i) => `INV-${i.order.paidAt.slice(0, 10).replaceAll('-', '')}-${i.id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()}`;
const allowed = (i) => Boolean(i?.order?.paidAt) && (isOrderClient(i) || isOrderDeveloper(i) || isAdmin());
const back = (i) => (isOrderClient(i) ? '#/client/payments' : isOrderDeveloper(i) ? '#/app/wallet' : '#/admin/requests');
const row = (label, value, strong) => h('div', { class: strong ? 'invoice-total' : null }, h('dt', null, label), h('dd', null, value));

export function invoice({ id }) {
  const i = byId('inquiries', id);
  if (!allowed(i)) return h('div', { class: 'wrap page' }, ui.empty(t('invoice.unavailable'), t('invoice.unavailableText'), ui.button(t('nav.home'), { href: '#/' })));
  const o = i.order;
  const money$ = splitOf(o);
  const client = isOrderClient(i);
  const refund = o.refund || 0;
  return h('div', { class: 'wrap narrow page' },
    h('div', { class: 'no-print' }, backLink(back(i), t('invoice.back')), pageHead(t('invoice.title'), t('invoice.lead'), ui.button(t('invoice.print'), { variant: 'primary', iconName: 'clip', onClick: () => window.print() }))),
    h('article', { class: 'invoice panel' },
      h('header', { class: 'invoice-head' }, h('div', null, logo(32), h('h2', null, t('invoice.title')), h('p', { class: 'meta' }, invoiceNo(i))), ui.badge(t(`pay.${paymentState(o)}`), paymentState(o) === 'released' ? 'success' : 'neutral')),
      h('dl', { class: 'facts' },
        row(t('invoice.date'), dateTime(o.paidAt)),
        row(t('invoice.client'), client || isAdmin() ? o.clientName : t('review.client')),
        row(t('invoice.developer'), o.devName),
        row(t('invoice.item'), tx(i.subject)),
        o.method && row(t('order.method'), t(`method.${o.method}`))),
      h('dl', { class: 'facts invoice-lines' },
        row(t('invoice.price'), money(o.price)),
        refund > 0 && row(t('order.refund'), `− ${money(refund)}`),
        client
          ? row(t('invoice.paid'), money(o.price - refund), true)
          : [row(`${t('invoice.fee')} (${num(o.feePercent || 0)}%)`, `− ${money(money$.fee)}`), row(t('invoice.net'), money(money$.net), true)]),
      h('p', { class: 'notice' }, t('invoice.simulation'))));
}

/** The client's payments: total spent and one line per paid order. */
export function payments() {
  const me = currentUser();
  const paid = db.inquiries.filter((i) => i.fromId === me.id && i.order?.paidAt).sort((a, b) => b.order.paidAt.localeCompare(a.order.paidAt));
  const total = paid.reduce((n, i) => n + i.order.price - (i.order.refund || 0), 0);
  return h('div', { class: 'wrap narrow page' }, backLink('#/client/requests', t('client.myRequests')),
    pageHead(t('payments.title'), t('payments.lead')),
    h('div', { class: 'panel' }, h('p', { class: 'meta' }, t('payments.total')), h('p', { class: 'order-total' }, money(total)), h('p', { class: 'meta' }, t('payments.count', { n: num(paid.length) }))),
    section(t('payments.history'), paid.length
      ? h('ul', { class: 'rows' }, paid.map((i) => h('li', { class: 'row' },
        h('div', { class: 'grow' }, h('a', { class: 'strong truncate', href: `#/invoice/${i.id}` }, tx(i.subject)), h('p', { class: 'meta truncate' }, `${i.order.devName} · ${date(i.order.paidAt)} · ${invoiceNo(i)}`)),
        h('strong', null, money(i.order.price - (i.order.refund || 0))), ui.button(t('invoice.view'), { size: 'sm', href: `#/invoice/${i.id}` }))))
      : ui.empty(t('payments.empty'), t('payments.emptyHint'), ui.button(t('client.catalog'), { variant: 'primary', href: '#/client' }))));
}
