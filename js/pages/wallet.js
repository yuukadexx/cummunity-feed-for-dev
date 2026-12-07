import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, section } from '../components/domain.js';
import { t, money, dateTime, tx } from '../i18n.js';
import { db, currentUser } from '../state.js';
import { completedOrders, splitOf, feePercent, setFee, MAX_FEE } from '../orders.js';
import * as wallet from '../wallet.js';

const TONE = { requested: 'warning', paid: 'success', rejected: 'neutral' };
export const account = (p) => `${p.provider} •••• ${p.last4} · ${p.holder}`;

const feeLine = (o) => {
  const s = splitOf(o);
  return (s.fee > 0 || o.refund > 0) && h('p', { class: 'meta' }, [`${t('order.price')} ${money(o.price)}`, o.refund > 0 && `${t('order.refund')} ${money(o.refund)}`, s.fee > 0 && `${t('fee.label')} ${money(s.fee)}`].filter(Boolean).join(' · '));
};

function feeSection(redraw) {
  const input = ui.input({ type: 'number', min: 0, max: MAX_FEE, step: 1, value: feePercent(), inputmode: 'numeric' });
  const collected = db.inquiries.filter((i) => i.order?.stage === 'completed').reduce((a, i) => a + splitOf(i.order).fee, 0);
  const form = h('form', { class: 'form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (input.value === '' || !setFee(Number(input.value))) { ui.toast(t('fee.hint', { max: MAX_FEE }), 'danger'); return; }
    ui.toast(t('toast.saved')); redraw();
  } }, ui.field(t('fee.percent'), input, { hint: t('fee.hint', { max: MAX_FEE }) }), h('div', null, ui.button(t('action.save'), { type: 'submit' })));
  return section(t('fee.label'), h('div', { class: 'stack' }, form, h('p', { class: 'small' }, `${t('fee.collected')}: `, h('strong', null, money(collected)))));
}

/** Add or change an account. Members use it to receive money, clients to pay. */
export function payoutModal(redraw, { key = 'payout', set = wallet.setPayout, title = 'wallet.setMethod' } = {}) {
  const old = currentUser()[key];
  const method = ui.select([['bank', t('wallet.bank')], ['ewallet', t('wallet.ewallet')]], { value: old?.method || 'bank' });
  const provider = ui.select([]);
  const sync = () => { fill(provider, wallet.PROVIDERS[method.value].map((p) => h('option', { value: p }, p))); if (old?.method === method.value) provider.value = old.provider; };
  method.addEventListener('change', sync); sync();
  const holder = ui.input({ required: true, maxlength: 60, value: old?.holder || currentUser().name });
  const number = ui.input({ required: true, maxlength: 24, inputmode: 'numeric', autocomplete: 'off' });
  ui.formModal(t(title), [h('p', { class: 'notice' }, t('wallet.numberNote')), ui.field(t('wallet.type'), method), ui.field(t('wallet.provider'), provider), ui.field(t('wallet.holder'), holder), ui.field(t('wallet.number'), number, { hint: t('wallet.numberHint') })], t('action.save'), () => {
    if (!set({ method: method.value, provider: provider.value, holder: holder.value, number: number.value })) { ui.toast(t('wallet.numberHint'), 'danger'); return false; }
    ui.toast(t('toast.saved')); redraw(); return true;
  });
}

function withdrawModal(available, redraw) {
  const amount = ui.input({ type: 'number', required: true, min: wallet.MIN_WITHDRAW, max: available, step: 1000, inputmode: 'numeric', value: available });
  const hint = t('wallet.amountHint', { min: money(wallet.MIN_WITHDRAW), max: money(available) });
  ui.formModal(t('wallet.withdraw'), [h('p', { class: 'sub small' }, account(currentUser().payout)), ui.field(t('wallet.amount'), amount, { hint })], t('wallet.withdraw'), () => {
    if (!wallet.requestWithdrawal(Number(amount.value))) { ui.toast(hint, 'danger'); return false; }
    ui.toast(t('wallet.requested')); redraw(); return true;
  });
}

const row = (w, extra) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h3', null, money(w.amount)), h('p', { class: 'meta' }, `${extra ? `${w.name} · ` : ''}${account(w.payout)}`), h('p', { class: 'meta' }, dateTime(w.at))), ui.badge(t(`wallet.status.${w.status}`), TONE[w.status]), extra);

export function walletPage() {
  const me = currentUser();
  const root = h('div', { class: 'page narrow' });
  function draw() {
    const b = wallet.balanceOf(me.id);
    const history = wallet.withdrawalsOf(me.id);
    const income = completedOrders(me.id);
    const can = me.payout && b.available >= wallet.MIN_WITHDRAW;
    fill(root,
      pageHead(t('nav.wallet'), t('wallet.lead')),
      h('p', { class: 'notice' }, t('wallet.simulation')),
      h('ul', { class: 'balances' }, [['wallet.available', b.available], ['wallet.held', b.held], ['wallet.pending', b.pending], ['wallet.paid', b.paid]].map(([k, v]) => h('li', null, h('span', { class: 'meta' }, t(k)), h('strong', null, money(v))))),
      section(t('wallet.method'), h('div', { class: 'handover' },
        h('p', null, me.payout ? account(me.payout) : t('wallet.noMethod')),
        h('div', { class: 'order-actions' }, ui.button(t(me.payout ? 'wallet.changeMethod' : 'wallet.setMethod'), { variant: me.payout ? 'secondary' : 'primary', onClick: () => payoutModal(draw) }),
          ui.button(t('wallet.withdraw'), { variant: 'primary', disabled: !can, onClick: () => withdrawModal(b.available, draw) }))),
        !can && h('p', { class: 'meta' }, t(me.payout ? 'wallet.belowMin' : 'wallet.needMethod', { min: money(wallet.MIN_WITHDRAW) }))),
      section(t('wallet.history'), history.length ? h('ul', { class: 'rows' }, history.map((w) => row(w))) : h('p', { class: 'sub small' }, t('wallet.noHistory'))),
      section(t('wallet.income'), income.length ? h('ul', { class: 'rows' }, income.map((i) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h3', null, h('a', { href: `#/app/inquiries/${i.id}` }, tx(i.subject))), h('p', { class: 'meta' }, `${i.order.clientName} · ${dateTime(i.order.completedAt)}`), feeLine(i.order)), h('strong', null, money(splitOf(i.order).net))))) : h('p', { class: 'sub small' }, t('wallet.noIncome'))));
  }
  draw();
  return root;
}

export function adminWithdrawals() {
  const root = h('div', { class: 'page' });
  function draw() {
    const list = [...db.withdrawals].sort((a, b) => (b.status === 'requested') - (a.status === 'requested') || b.at.localeCompare(a.at));
    const decide = (w, ok) => { ui.toast(t(wallet.decideWithdrawal(w, ok) ? 'toast.saved' : 'order.refused')); draw(); };
    fill(root, pageHead(t('admin.withdrawals'), t('admin.withdrawalsLead')),
      feeSection(draw),
      list.length ? h('ul', { class: 'rows' }, list.map((w) => row(w, wallet.canDecide(w) ? h('div', { class: 'order-actions' },
        ui.button(t('wallet.markPaid'), { size: 'sm', variant: 'primary', onClick: () => ui.confirmDialog(t('wallet.markPaidAsk'), t('wallet.markPaid'), () => decide(w, true)) }),
        ui.button(t('wallet.reject'), { size: 'sm', variant: 'ghost', onClick: () => ui.confirmDialog(t('wallet.rejectAsk'), t('wallet.reject'), () => decide(w, false)) })) : h('span', { class: 'meta' }, w.status === 'requested' ? t('wallet.otherAdmin') : w.decidedBy))))
        : ui.empty(t('wallet.noHistory')));
  }
  draw();
  return root;
}
