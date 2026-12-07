// One chat session per paid project, kept as that project's archive. Not a general inbox.
import { h, fill } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { pageHead, backLink } from '../components/domain.js';
import { orderBadges, deliverModal, resultBlock } from './order.js';
import { fileLink, readFile, ACCEPT } from '../components/files.js';
import { t, tx, date, dateTime, money } from '../i18n.js';
import { byId, isClient } from '../state.js';
import { match } from '../router.js';
import * as orders from '../orders.js';

const base = () => (match().path.startsWith('/client') ? '/client' : '/app');
const frame = (extra = '') => `${isClient() ? 'wrap page' : 'page'} ${extra}`.trim();
const title = (i) => orders.chatTitle(i, tx(i.subject));
const stateBadge = (i) => (orders.chatState(i.order) === 'archived' ? ui.badge(t('chat.archived'), 'neutral') : ui.badge(t('chat.active'), 'success'));
export function chatList() {
  const list = orders.myChats();
  return h('div', { class: frame() },
    pageHead(t('chat.archiveTitle'), t('chat.lead')),
    list.length ? h('ul', { class: 'rows' }, list.map((i) => h('li', { style: 'position:relative' }, h('article', { class: 'row' }, icon(orders.chatState(i.order) === 'archived' ? 'archive' : 'chat'),
      h('div', { class: 'grow' }, h('h3', null, h('a', { class: 'stretched', href: `#${base()}/chats/${i.id}` }, title(i))),
        h('p', { class: 'meta meta-row' }, h('span', null, `${t('chat.developer')}: ${i.order.devName}`), h('span', null, `${t('chat.paidAt')}: ${date(i.order.paidAt)}`))),
      stateBadge(i)))))
      : ui.empty(t('chat.empty'), t('chat.emptyHint')));
}

const bubble = ({ mine, name, role, at, text, file }) => h('li', { class: `bubble${mine ? ' is-mine' : ''}` },
  h('p', { class: 'meta' }, h('strong', null, name), ` · ${t(`chat.role.${role}`)}`),
  text && h('p', { class: 'pre-line' }, text), file && fileLink(file),
  h('time', { class: 'meta' }, dateTime(at)));

/** Messages sent on the request before payment belong to the same record. */
const earlier = (i) => i.messages.map((m) => {
  const client = m.authorId === i.fromId;
  return { senderId: m.authorId, name: client ? i.order.clientName : i.order.devName, role: client ? 'client' : 'developer', at: m.at, text: tx(m.text), file: null };
});
const everything = (i) => [...earlier(i), ...i.order.chat.map((m) => ({ ...m, name: m.senderName }))].sort((a, b) => a.at.localeCompare(b.at));

function facts(i) {
  const o = i.order;
  const rows = [
    ['chat.project', tx(i.subject)], ['chat.client', o.clientName], ['chat.developer', o.devName], ['chat.orderedAt', dateTime(i.at)],
    ['chat.paidAt', dateTime(o.paidAt)], ['chat.startedAt', dateTime(o.startedAt)], ['chat.completedAt', o.completedAt ? dateTime(o.completedAt) : '—'],
    ['chat.status', t(orders.chatState(o) === 'archived' ? 'chat.archived' : 'chat.active')],
  ];
  if (orders.chatClosesAt(o)) rows.push(['chat.closesAt', dateTime(orders.chatClosesAt(o))]);
  return rows;
}

/** The agreed job and, once delivered, the result, kept in view above the conversation. */
function work(i) {
  const o = i.order;
  return h('div', { class: 'stack chat-work' },
    h('details', { class: 'panel', open: !o.delivery }, h('summary', null, t('chat.work')),
      h('div', { class: 'stack' }, h('p', { class: 'order-total' }, money(o.price)),
        h('div', null, h('h4', null, t('order.scope')), h('p', { class: 'small pre-line' }, o.scope)),
        tx(i.brief) && h('div', null, h('h4', null, t('chat.need')), h('p', { class: 'small pre-line' }, tx(i.brief))))),
    o.delivery ? h('div', { class: 'panel' }, resultBlock(o)) : h('p', { class: 'meta' }, t('chat.noResult')));
}

function exportModal(i) {
  const content = [title(i), '', ...facts(i).map(([k, v]) => `${t(k)}: ${v}`), `${t('order.price')}: ${money(i.order.price)}`, `${t('order.scope')}: ${i.order.scope}`,
    ...(i.order.delivery ? ['', t('order.result'), i.order.delivery.link, i.order.delivery.purpose, i.order.delivery.stack.join(', '), ...i.order.delivery.features.map((f) => `- ${f.title}: ${f.desc || ''}`)].filter((x, n) => n === 0 || x) : []), '', ...everything(i).map((m) => `[${dateTime(m.at)}] ${m.name} (${t(`chat.role.${m.role}`)}): ${m.text}${m.file ? ` [${t('chat.attachment')}: ${m.file.name}]` : ''}`)].join('\n');
  ui.modal(t('chat.export'), () => {
    const box = ui.textarea({ rows: 14, readOnly: true, 'aria-label': t('chat.export'), value: content });
    const a = h('a', { class: 'btn btn-primary', download: `chat-${i.id}.txt` }, t('chat.download'));
    a.setAttribute('href', `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`);
    return [box, h('p', { class: 'meta' }, t('chat.exportHint')), h('div', { class: 'form-actions' }, a)];
  }, { wide: true });
}

export function chatRoom({ id }) {
  const i = byId('inquiries', id);
  const back = [`#${base()}/chats`, t('chat.archiveTitle')];
  // Same answer for "does not exist" and "not yours".
  if (!i || !orders.canOpenChat(i)) return h('div', { class: frame() }, ui.empty(t('chat.unavailable'), t('chat.unavailableText'), ui.button(back[1], { href: back[0] })));
  const me = orders.isOrderClient(i) ? i.fromId : i.order.devId;
  const root = h('div', { class: frame() });
  let draft = '';

  function handover() {
    const stage = i.order.stage;
    const dev = !orders.isOrderClient(i);
    const order = `#${base()}/${isClient() ? 'requests' : 'inquiries'}/${i.id}`;
    if (stage === 'disputed') return h('div', { class: 'handover' }, h('p', null, t('order.hint.disputed')), ui.button(t('chat.openOrder'), { href: order }));
    if (stage === 'working') return h('div', { class: 'handover' }, h('p', null, t(dev ? 'handover.devWorking' : 'handover.clientWorking')), dev && ui.button(t('order.deliver'), { variant: 'primary', onClick: () => deliverModal(i, draw) }));
    if (stage === 'delivered') return h('div', { class: 'handover' }, h('p', null, t(dev ? 'order.hint.delivered' : 'handover.clientReview')), !dev && ui.button(t('handover.review'), { variant: 'primary', href: order }));
    return null;
  }

  function draw() {
    const messages = everything(i);
    const active = orders.chatState(i.order) === 'active';
    const files = messages.filter((m) => m.file);
    const box = ui.textarea({ rows: 2, maxlength: 2000, placeholder: t('request.write'), 'aria-label': t('request.write'), value: draft, oninput: () => { draft = box.value; } });
    const picker = h('input', { type: 'file', class: 'input', 'aria-label': t('chat.attach'), accept: ACCEPT });
    const log = h('ul', { class: 'chat-log', 'aria-label': t('request.messages'), tabindex: '0' }, messages.map((m) => bubble({ ...m, mine: m.senderId === me })));
    const send = async (e) => {
      e.preventDefault();
      let file = null;
      if (picker.files[0]) {
        try { file = await readFile(picker.files[0]); } catch { ui.toast(t('chat.fileError'), 'danger'); return; }
      }
      if (!box.value.trim() && !file) { box.focus(); return; }
      if (!orders.sendMessage(i, { text: box.value, file })) { ui.toast(t(orders.chatState(i.order) === 'active' ? 'error.storage' : 'chat.closed'), 'danger'); draw(); return; }
      draft = ''; draw();
      root.querySelector('.chat-compose textarea')?.focus({ preventScroll: true });
    };
    fill(root,
      backLink(back[0], back[1]),
      h('header', { class: 'stack' }, h('h1', { class: 'chat-title' }, title(i)), h('div', { class: 'order-badges' }, stateBadge(i), orderBadges(i.order))),
      handover(),
      h('div', { class: 'detail' },
        h('div', { class: 'detail-main' },
          work(i),
          messages.length ? log : h('p', { class: 'sub' }, t('chat.start')),
          active
            ? h('form', { class: 'chat-compose', onsubmit: send }, box, h('div', { class: 'composer-row' }, picker, ui.button(t('action.send'), { type: 'submit', variant: 'primary' })), h('p', { class: 'meta' }, t('chat.rules')))
            : h('p', { class: 'notice' }, t('chat.readOnly'))),
        h('aside', { class: 'detail-aside panel' },
          h('dl', { class: 'facts' }, facts(i).map(([k, v]) => h('div', null, h('dt', null, t(k)), h('dd', null, v)))),
          h('div', { class: 'stack' }, h('h3', null, t('chat.files')), files.length ? files.map((m) => fileLink(m.file)) : h('p', { class: 'meta' }, t('chat.noFiles'))),
          ui.button(t('chat.openOrder'), { href: `#${base()}/${isClient() ? 'requests' : 'inquiries'}/${i.id}` }),
          ui.button(t('chat.export'), { iconName: 'archive', onClick: () => exportModal(i) }))));
    requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  }
  draw();
  return root;
}
