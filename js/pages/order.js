// The order panel inside a request: quote -> payment -> work -> completion.
import { h } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { featureList } from '../components/work.js';
import { stars } from '../components/rating.js';
import { repeater } from './account.js';
import { navigate } from '../router.js';
import { fileLink, readFile, ACCEPT, DELIVERY_MAX } from '../components/files.js';
import { t, tx, money, dateTime, num } from '../i18n.js';
import { db, isAdmin, isClient, currentUser } from '../state.js';
import { account } from './wallet.js';
import * as orders from '../orders.js';

const PAY_TONE = { unpaid: 'neutral', verifying: 'warning', held: 'accent', released: 'success', disputed: 'warning', refunded: 'neutral' };
const WORK_TONE = { waiting: 'neutral', progress: 'accent', review: 'warning', done: 'success', dispute: 'warning', stopped: 'neutral' };

export const orderBadges = (o) => (o.stage === 'cancelled' ? [ui.badge(t('order.cancelled'), 'neutral')] : [
  ui.badge(`${t('order.payment')}: ${t(`pay.${orders.paymentState(o)}`)}`, PAY_TONE[orders.paymentState(o)]),
  ui.badge(`${t('order.work')}: ${t(`work.state.${orders.workState(o)}`)}`, WORK_TONE[orders.workState(o)]),
]);

export const chatLink = (i) => `#/${isClient() ? 'client' : 'app'}/chats/${i.id}`;

/** Run a rule, report the outcome, redraw. Rules refuse stale or unauthorised actions. */
function act(ok, redraw, message = 'toast.saved') {
  ui.toast(t(ok ? message : 'order.refused'), ok ? 'success' : 'danger');
  redraw();
}

function quoteModal(i, redraw) {
  const price = ui.input({ type: 'number', required: true, min: 10000, step: 1000, inputmode: 'numeric', value: i.order?.price || '' });
  const scope = ui.textarea({ required: true, rows: 4, maxlength: 1000, value: i.order?.scope });
  const preview = h('p', { class: 'meta', role: 'status' });
  const show = () => {
    const pct = orders.feePercent();
    preview.textContent = t('fee.preview', { pct: num(pct), net: money(orders.split(Number(price.value) || 0, pct).net) });
  };
  price.addEventListener('input', show); show();
  ui.formModal(t('order.sendQuote'), [ui.field(t('order.price'), price, { hint: t('order.priceHint') }), preview, ui.field(t('order.scope'), scope)], t('order.sendQuote'), () => {
    if (!(Number.isInteger(Number(price.value)) && Number(price.value) >= 10000)) { ui.toast(t('order.priceHint'), 'danger'); return false; }
    act(orders.sendQuote(i, { price: Number(price.value), scope: scope.value }), redraw);
    return true;
  });
}

function payModal(i, redraw) {
  const saved = currentUser().payment;
  const method = ui.select(orders.METHODS.map((m) => [m, t(`method.${m}`)]), { value: saved?.method === 'ewallet' ? 'ewallet' : saved ? 'transfer' : 'transfer' });
  ui.formModal(t('order.pay'), [
    h('p', { class: 'order-total' }, money(i.order.price)),
    h('p', { class: 'notice' }, t('order.simulation')),
    saved ? h('p', { class: 'sub small' }, `${t('order.savedMethod')}: ${account(saved)}`) : h('p', { class: 'sub small' }, h('a', { href: '#/client/settings' }, t('order.addMethod'))),
    ui.field(t('order.method'), method),
  ], t('order.paySubmit'), () => {
    const ok = orders.submitPayment(i, method.value);
    act(ok, redraw, 'order.paidDone');
    // Straight into the conversation that the payment just opened.
    if (ok) navigate(chatLink(i).slice(1));
  });
}

/** Features are typed one per line as "Name: what it does" (the part after the colon is optional). */
const parseFeatures = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
  const [title, ...rest] = line.split(/\s*[:\u2014\u2013]\s+|:\s*/);
  return { title: title.trim().slice(0, 80), desc: rest.join(': ').trim().slice(0, 240) };
}).filter((f) => f.title).slice(0, 20);
const featureLines = (list) => (list || []).map((f) => (tx(f.desc) ? `${tx(f.title)}: ${tx(f.desc)}` : tx(f.title))).join('\n');

const draftKey = (i) => `cfd.draft.${i.id}`;
const readDraft = (i) => { try { return JSON.parse(localStorage.getItem(draftKey(i))) || null; } catch { return null; } };
const writeDraft = (i, v) => { try { localStorage.setItem(draftKey(i), JSON.stringify(v)); } catch { /* storage may be blocked: the form still works */ } };
const dropDraft = (i) => { try { localStorage.removeItem(draftKey(i)); } catch { /* nothing to clean */ } };

/** One short form: fields start filled from the order, a draft is kept while typing, and a result is required. */
export function deliverModal(i, redraw) {
  const old = i.order.delivery;
  const draft = readDraft(i);
  const service = i.serviceId ? db.services.find((x) => x.id === i.serviceId) : null;
  const start = {
    purpose: draft?.purpose ?? old?.purpose ?? i.order.scope ?? '',
    stack: draft?.stack ?? (old?.stack || service?.stack || db.members.find((m) => m.id === i.order.devId)?.skills?.slice(0, 4) || []).join(', '),
    features: draft?.features ?? featureLines(old?.features),
    link: draft?.link ?? old?.link ?? '',
    note: draft?.note ?? '',
  };
  const link = ui.input({ type: 'url', maxlength: 300, placeholder: 'https://', value: start.link });
  const purpose = ui.textarea({ required: true, rows: 2, maxlength: 800, value: start.purpose });
  const stack = ui.input({ required: true, maxlength: 200, placeholder: 'React, Node.js, PostgreSQL', value: start.stack });
  const features = ui.textarea({ required: true, rows: 4, maxlength: 2000, placeholder: t('deliver.featuresExample'), value: start.features });
  const note = ui.textarea({ rows: 2, maxlength: 600, placeholder: t('order.deliveredMessage'), value: start.note });
  let file = old?.file || null;
  let reading = false;
  const current = h('p', { class: 'meta' }, file ? file.name : '');
  const picker = h('input', { type: 'file', class: 'input', accept: ACCEPT, onchange: async () => {
    reading = true;
    try { file = picker.files[0] ? await readFile(picker.files[0], { max: DELIVERY_MAX }) : null; } catch { file = null; picker.value = ''; ui.toast(t('deliver.fileError'), 'danger'); }
    current.textContent = file?.name || '';
    reading = false;
  } });
  const saved = h('p', { class: 'meta', role: 'status' }, draft ? t('deliver.draftRestored') : '');
  const keep = () => { writeDraft(i, { purpose: purpose.value, stack: stack.value, features: features.value, link: link.value, note: note.value }); saved.textContent = t('deliver.draftSaved'); };
  for (const el of [link, purpose, stack, features, note]) el.addEventListener('input', keep);

  ui.formModal(t('order.deliver'), [
    h('p', { class: 'notice' }, t('deliver.intro')),
    h('h3', null, t('deliver.stepResult')),
    h('div', { class: 'form-row' }, ui.field(t('order.resultLink'), link, { optional: true }), ui.field(t('order.resultFile'), picker, { optional: true, hint: t('deliver.fileRules') })),
    current,
    h('h3', null, t('deliver.stepSummary')),
    ui.field(t('work.purpose'), purpose),
    ui.field(t('work.stack'), stack, { hint: t('work.stackHint') }),
    ui.field(t('work.features'), features, { hint: t('deliver.featuresHint') }),
    ui.field(t('deliver.note'), note, { optional: true }),
    saved,
  ], t('order.deliver'), () => {
    if (reading) return false;
    const delivery = { purpose: purpose.value.trim(), stack: stack.value.split(',').map((x) => x.trim()).filter(Boolean), features: parseFeatures(features.value), link: link.value.trim(), file };
    if (!delivery.link && !delivery.file) { ui.toast(t('deliver.needResult'), 'danger'); link.focus(); return false; }
    if (!delivery.features.length) { ui.toast(t('order.needFeature'), 'danger'); return false; }
    const ok = orders.deliver(i, delivery, note.value.trim() || t('order.deliveredMessage'));
    if (ok) dropDraft(i);
    act(ok, redraw, 'order.delivered');
    return ok;
  }, { wide: true });
}

function revisionModal(i, redraw) {
  const note = ui.textarea({ required: true, rows: 4, maxlength: 1000 });
  ui.formModal(t('order.revision'), [ui.field(t('order.revisionNote'), note)], t('order.revision'), () => act(orders.requestRevision(i, note.value), redraw));
}

function completeModal(i, redraw, late = false) {
  const score = ui.select([['', t('order.chooseStars')], ...[5, 4, 3, 2, 1].map((n) => [String(n), `${'★'.repeat(n)} (${n}/5)`])], { required: true });
  const text = ui.textarea({ rows: 3, maxlength: 500 });
  const label = t(late ? 'order.rate' : 'order.confirmDone');
  ui.formModal(label, [
    !late && h('p', { class: 'sub small' }, t('order.completeNote', { n: orders.CHAT_DAYS })),
    ui.field(t('rating.label'), score), ui.field(t('order.review'), text, { optional: true }), h('p', { class: 'notice' }, t('order.reviewPublic')),
  ], label, () => {
    const data = { stars: Number(score.value), text: text.value };
    act((late ? orders.rate : orders.complete)(i, data), redraw);
  });
}

function textModal(title, label, note, redraw, run) {
  const box = ui.textarea({ required: true, rows: 5, maxlength: 1500 });
  ui.formModal(title, [h('p', { class: 'notice' }, note), ui.field(label, box)], title, () => act(run(box.value), redraw));
}

function resolveModal(i, redraw) {
  const type = ui.select(orders.RESOLUTIONS.filter((r) => r !== 'release' || i.order.delivery).map((r) => [r, t(`resolve.${r}`)]));
  const amount = ui.input({ type: 'number', min: 1, max: i.order.price - 1, step: 1000, inputmode: 'numeric' });
  const hint = t('resolve.amountHint', { max: money(i.order.price) });
  const amountField = ui.field(t('resolve.amount'), amount, { hint });
  const sync = () => { amountField.hidden = type.value !== 'partial'; };
  type.addEventListener('change', sync); sync();
  const note = ui.textarea({ required: true, rows: 4, maxlength: 800 });
  ui.formModal(t('resolve.title'), [h('p', { class: 'notice' }, t('resolve.note')), ui.field(t('resolve.decision'), type), amountField, ui.field(t('resolve.reason'), note)], t('resolve.title'), () => {
    const value = Number(amount.value);
    if (type.value === 'partial' && !(Number.isInteger(value) && value > 0 && value < i.order.price)) { ui.toast(hint, 'danger'); return false; }
    act(orders.resolveDispute(i, type.value, { amount: value, note: note.value }), redraw);
    return true;
  });
}

function disputeBlock(o) {
  const d = o.dispute;
  if (!d) return null;
  const entry = (name, role, text, at) => h('li', null, h('strong', null, `${name} · ${t(`chat.role.${role}`)}`), h('p', { class: 'small pre-line' }, text), h('span', { class: 'meta' }, dateTime(at)));
  const r = d.resolution;
  return h('div', { class: 'stack dispute' }, h('h3', null, t('dispute.title')),
    h('ul', { class: 'timeline' }, entry(d.byName, d.role, d.reason, d.at), d.replies.map((x) => entry(x.byName, x.role, x.text, x.at))),
    r && h('div', { class: 'quote' }, h('p', null, h('strong', null, t(`resolve.${r.type}`)), r.amount > 0 ? ` · ${money(r.amount)}` : ''), r.note && h('p', { class: 'pre-line' }, r.note), h('p', { class: 'meta' }, `${r.byName} · ${dateTime(r.at)}`)));
}

/** What this viewer can do now, and what everyone is waiting for. */
function nextStep(i, redraw) {
  const o = i.order;
  const client = orders.isOrderClient(i);
  const dev = orders.isOrderDeveloper(i) && !client;
  const stage = o?.stage || 'none';
  const buttons = [];
  if (dev && !i.pricing && ['none', 'quoted', 'cancelled'].includes(stage) && i.status !== 'declined') buttons.push(ui.button(t(stage === 'quoted' ? 'order.editQuote' : 'order.sendQuote'), { variant: stage === 'quoted' ? 'secondary' : 'primary', onClick: () => quoteModal(i, redraw) }));
  if (client && stage === 'quoted') buttons.push(ui.button(t('order.pay'), { variant: 'primary', onClick: () => payModal(i, redraw) }));
  if ((client || dev) && stage === 'quoted') buttons.push(ui.button(t('order.cancel'), { variant: 'ghost', onClick: () => ui.confirmDialog(t('order.cancelAsk'), t('order.cancel'), () => act(orders.cancelOrder(i), redraw)) }));
  if (dev && stage === 'working') buttons.push(ui.button(t('order.deliver'), { variant: 'primary', onClick: () => deliverModal(i, redraw) }));
  if (client && stage === 'delivered') buttons.push(
    ui.button(t('order.confirmDone'), { variant: 'primary', onClick: () => completeModal(i, redraw) }),
    ui.button(t('order.revision'), { onClick: () => revisionModal(i, redraw) }));
  if (client && orders.canRate(i)) buttons.push(ui.button(t('order.rate'), { variant: 'primary', onClick: () => completeModal(i, redraw, true) }));
  if (orders.canDispute(i)) buttons.push(ui.button(t('dispute.open'), { variant: 'ghost', iconName: 'flag', onClick: () => textModal(t('dispute.open'), t('dispute.reason'), t('dispute.openNote'), redraw, (v) => orders.openDispute(i, v)) }));
  if ((client || dev) && stage === 'disputed') {
    buttons.push(ui.button(t('dispute.reply'), { variant: 'primary', onClick: () => textModal(t('dispute.reply'), t('dispute.statement'), t('dispute.openNote'), redraw, (v) => orders.replyDispute(i, v)) }));
    if (o.dispute.byId === (client ? i.fromId : o.devId)) buttons.push(ui.button(t('dispute.withdraw'), { variant: 'ghost', onClick: () => ui.confirmDialog(t('dispute.withdrawAsk'), t('dispute.withdraw'), () => act(orders.withdrawDispute(i), redraw)) }));
  }
  if (orders.canResolve(i)) buttons.push(ui.button(t('resolve.title'), { variant: 'primary', onClick: () => resolveModal(i, redraw) }));
  if (orders.canOpenChat(i)) buttons.push(ui.button(t(orders.chatState(o) === 'archived' ? 'chat.openArchive' : 'chat.open'), { iconName: 'chat', href: chatLink(i) }));
  const hint = stage === 'none' && !i.targetId ? 'order.hint.assign' : stage === 'none' && i.nego ? `nego.hint.${i.nego.status}` : stage === 'quoted' && i.pricing ? 'order.hint.priced' : `order.hint.${stage}`;
  return h('div', { class: 'stack' }, h('p', { class: 'sub small' }, t(hint)),
    stage === 'delivered' && h('p', { class: 'notice' }, t('order.autoNote', { date: dateTime(orders.autoCompletesAt(o)) })),
    stage === 'disputed' && isAdmin() && !orders.canResolve(i) && h('p', { class: 'notice' }, t('resolve.conflict')), buttons.length > 0 && h('div', { class: 'order-actions' }, buttons));
}

const STEPS = ['agree', 'order', 'payment', 'working', 'completed'];
const REACHED = { none: 0, cancelled: 0, quoted: 1, verifying: 2, working: 3, delivered: 3, disputed: 3, refunded: 3, completed: 4 };

export function orderStepper(i) {
  const reached = REACHED[i.order?.stage || 'none'];
  return h('ol', { class: 'stepper', 'aria-label': t('request.progress') }, STEPS.map((s, n) => h('li', { class: n <= reached ? 'is-done' : '', 'aria-current': n === reached ? 'step' : null }, t(`order.step.${s}`))));
}

/** What was handed over: link, file, purpose, technology and features. */
export const resultBlock = (o) => h('div', { class: 'stack result' }, h('h3', null, t('order.result')),
  o.delivery.link && h('div', null, ui.button(t('order.openResult'), { iconName: 'external', href: o.delivery.link }), h('p', { class: 'meta' }, o.delivery.link)),
  o.delivery.file && fileLink(o.delivery.file),
  h('p', { class: 'small pre-line' }, o.delivery.purpose), ui.tags(o.delivery.stack, 20), featureList(o.delivery.features));

export function orderSection(i, redraw) {
  const o = i.order;
  return h('section', { class: 'order panel' },
    h('div', { class: 'order-head' }, h('h2', null, t('order.title')), o && h('div', { class: 'order-badges' }, orderBadges(o))),
    o && h('div', null, h('p', { class: 'order-total' }, money(o.price)), h('p', { class: 'small pre-line' }, o.scope)),
    o?.refund > 0 && h('p', { class: 'small' }, `${t('order.refund')}: `, h('strong', null, money(o.refund))),
    o && !orders.isOrderClient(i) && (orders.isOrderDeveloper(i) || isAdmin()) && o.feePercent > 0 && h('p', { class: 'meta' }, t('fee.breakdown', { pct: num(o.feePercent), fee: money(orders.splitOf(o).fee), net: money(orders.splitOf(o).net) })),
    o?.method && o.paySentAt && o.stage !== 'quoted' && h('p', { class: 'meta' }, `${t('order.method')}: ${t(`method.${o.method}`)} · ${t('order.simulationShort')}`),
    nextStep(i, redraw),
    o?.paidAt && h('p', null, ui.button(t('invoice.view'), { size: 'sm', iconName: 'clip', href: `#/invoice/${i.id}` })),
    o?.delivery && resultBlock(o),
    o && disputeBlock(o),
    o?.review && h('div', { class: 'stack' }, h('h3', null, t('order.review')), stars(o.review.stars), o.review.text && h('blockquote', { class: 'quote' }, o.review.text)),
    o?.history.length > 0 && h('details', null, h('summary', null, t('order.history')),
      h('ul', { class: 'timeline' }, o.history.map((e) => h('li', null, h('strong', null, t(`order.event.${e.key}`)), h('span', { class: 'meta' }, `${e.byName || t('order.system')} · ${dateTime(e.at)}`))))));
}
