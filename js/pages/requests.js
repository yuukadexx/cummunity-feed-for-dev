// Website requests: the client's area, the developer inbox, the admin queue and one shared detail page.
import { h, fill } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { pageHead, section, backLink, personLink, displayPerson } from '../components/domain.js';
import { photoEditor, accentPicker } from './account.js';
import { t, tx, ago, date, setLang, getLang, LANGS, LANG_NAMES } from '../i18n.js';
import { getTheme, setTheme } from '../theme.js';
import { db, save, byId, member, currentUser, publicMembers, isAdmin, isClient, isStaff, newId, notify, myNotifications, signOut } from '../state.js';
import { navigate, rerender, match } from '../router.js';

const STATUS = ['new', 'reviewing', 'accepted', 'done', 'declined'];
const TONE = { new: 'accent', reviewing: 'warning', accepted: 'accent', done: 'success', declined: 'neutral' };
const KINDS = ['company', 'shop', 'app', 'landing', 'other'];
const BUDGETS = ['low', 'mid', 'high', 'unsure'];

const statusBadge = (i) => ui.badge(t(`inquiry.status.${i.status}`), TONE[i.status]);
const developerName = (i) => (i.targetId ? displayPerson(i.targetId).name : t('admin.unassigned'));
const admins = () => db.members.filter((m) => m.appRole === 'admin' && !m.suspended);
/** Where a given person reads this request. */
const linkFor = (userId, i) => {
  const m = member(userId);
  if (!isStaff(m)) return `/client/requests/${i.id}`;
  return userId === i.targetId || userId === i.fromId ? `/app/inquiries/${i.id}` : `/admin/requests/${i.id}`;
};
/** Everyone involved except the sender; unassigned requests go to the admins. */
function tell(i, key) {
  const ids = new Set([i.fromId, i.targetId, ...(i.targetId ? [] : admins().map((a) => a.id))]);
  for (const id of ids) if (id) notify(id, 'projects', key, linkFor(id, i));
}

const requestRow = (i, base, who) => h('article', { class: 'row' }, icon(i.type === 'team' ? 'users' : 'mail'),
  h('div', { class: 'grow' }, h('h3', null, h('a', { class: 'stretched', href: `#${base}/${i.id}` }, tx(i.subject))),
    h('p', { class: 'meta meta-row' }, h('span', null, who), h('span', null, t(`inquiry.type.${i.type}`)), h('time', null, ago(i.at)))),
  statusBadge(i));

const requestList = (rows, base, who, emptyState) => (rows.length
  ? h('ul', { class: 'rows' }, [...rows].sort((a, b) => b.at.localeCompare(a.at)).map((i) => h('li', { style: 'position:relative' }, requestRow(i, base, who(i)))))
  : emptyState);

export function clientHome() {
  const me = currentUser();
  const mine = db.inquiries.filter((i) => i.fromId === me.id);
  const news = myNotifications().slice(0, 4);
  return h('div', { class: 'wrap page' },
    pageHead(t('client.myRequests'), t('client.lead'), [ui.button(t('home.findDev'), { href: '#/developers' }), ui.button(t('request.cta'), { variant: 'primary', iconName: 'plus', href: '#/client/new' })]),
    requestList(mine, '/client/requests', developerName, ui.empty(t('client.empty'), t('client.emptyHint'), ui.button(t('request.cta'), { variant: 'primary', href: '#/client/new' }))),
    news.length > 0 && section(t('client.updates'), h('ul', { class: 'activity' }, news.map((n) => h('li', null, ui.avatar(displayPerson(n.actorId), 28),
      h('a', { class: 'grow', href: `#${n.link}`, onclick: () => { n.read = true; save(); } }, h('p', { class: 'small' }, t(n.key, { name: displayPerson(n.actorId).name }))),
      h('time', { class: 'meta' }, ago(n.at)))))));
}

export function newRequest(_, query) {
  const me = currentUser();
  const service = query.service ? byId('services', query.service) : null;
  const developer = ui.select([['', t('request.anyTeam')], ...publicMembers().map((m) => [m.id, `${m.name} — ${tx(m.role)}`])], { value: query.team ? '' : query.dev || service?.memberId || '' });
  const title = ui.input({ required: true, maxlength: 90, value: service ? tx(service.title) : '' });
  const kind = ui.select(KINDS.map((k) => [k, t(`kind.${k}`)]));
  const budget = ui.select(BUDGETS.map((k) => [k, t(`budget.${k}`)]), { value: 'unsure' });
  const deadline = ui.input({ type: 'date', min: new Date().toISOString().slice(0, 10) });
  const brief = ui.textarea({ required: true, rows: 6, maxlength: 2000 });
  const form = h('form', {
    class: 'form', novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      if (!ui.validate(form)) return;
      const i = { id: newId('i'), type: developer.value ? 'website' : 'team', targetId: developer.value || null, serviceId: service?.id || null, fromId: me.id, name: me.name, subject: title.value.trim(), kind: kind.value, budget: budget.value, deadline: deadline.value, brief: brief.value.trim(), status: 'new', at: new Date().toISOString(), messages: [] };
      db.inquiries.unshift(i); save(); tell(i, 'notif.inquiry');
      ui.toast(t('request.sent')); navigate(`/client/requests/${i.id}`);
    },
  },
    ui.field(t('request.developer'), developer), ui.field(t('request.title'), title),
    h('div', { class: 'form-row' }, ui.field(t('request.kind'), kind), ui.field(t('request.budget'), budget), ui.field(t('request.deadline'), deadline, { optional: true })),
    ui.field(t('request.brief'), brief),
    h('div', { class: 'form-actions' }, ui.button(t('action.cancel'), { variant: 'ghost', href: '#/client' }), ui.button(t('request.send'), { variant: 'primary', type: 'submit' })));
  return h('div', { class: 'wrap narrow page' }, backLink('#/client', t('client.myRequests')), pageHead(t('request.cta'), t('request.lead')), form);
}

export function requestDetail({ id }) {
  const me = currentUser();
  const i = byId('inquiries', id);
  const { path } = match();
  const frame = path.startsWith('/client') ? 'wrap page' : 'page';
  const back = path.startsWith('/client') ? ['#/client', 'client.myRequests'] : path.startsWith('/admin') ? ['#/admin/requests', 'admin.requests'] : ['#/app/inquiries', 'nav.inquiries'];
  if (!i || !(i.fromId === me.id || i.targetId === me.id || isAdmin())) return h('div', { class: frame }, ui.empty(t('request.unavailable'), null, ui.button(t(back[1]), { href: back[0] })));
  const canManage = !isClient() && (i.targetId === me.id || isAdmin());
  const root = h('div', { class: frame });

  function draw() {
    const steps = i.status === 'declined' ? ['new', 'declined'] : ['new', 'reviewing', 'accepted', 'done'];
    const reached = steps.indexOf(i.status);
    const box = ui.input({ placeholder: t('request.write'), 'aria-label': t('request.write'), maxlength: 1000 });
    fill(root,
      backLink(back[0], t(back[1])),
      h('header', { class: 'stack' }, h('p', { class: 'eyebrow' }, t(`inquiry.type.${i.type}`)), h('h1', null, tx(i.subject))),
      h('ol', { class: 'stepper', 'aria-label': t('request.progress') }, steps.map((s, n) => h('li', { class: n <= reached ? 'is-done' : '', 'aria-current': s === i.status ? 'step' : null }, t(`inquiry.status.${s}`)))),
      h('div', { class: 'detail' },
        h('div', { class: 'detail-main' },
          h('section', { class: 'prose' }, h('h2', null, t('request.brief')), h('p', { class: 'pre-line' }, tx(i.brief) || '—')),
          h('section', { class: 'stack' }, h('h2', null, t('request.messages')),
            i.messages.length ? h('ul', { class: 'rows' }, i.messages.map((m) => h('li', { class: 'row' }, ui.avatar(m.authorId === i.fromId ? { name: i.name, avatar: member(i.fromId)?.avatar } : displayPerson(m.authorId), 32),
              h('div', { class: 'grow' }, h('p', { class: 'meta meta-row' }, h('strong', null, m.authorId === i.fromId ? i.name : displayPerson(m.authorId).name), h('time', null, ago(m.at))), h('p', { class: 'small pre-line' }, tx(m.text))))))
              : h('p', { class: 'sub small' }, t('request.noMessages')),
            h('form', { class: 'comment-form', onsubmit: (e) => {
              e.preventDefault();
              const text = box.value.trim();
              if (!text) { box.focus(); return; }
              i.messages.push({ id: newId('im'), authorId: me.id, at: new Date().toISOString(), text });
              save(); tell(i, 'notif.requestMessage'); draw();
            } }, box, ui.button(t('action.send'), { type: 'submit', variant: 'primary' })))),
        h('aside', { class: 'detail-aside panel' },
          statusBadge(i),
          canManage && ui.field(t('project.status'), ui.select(STATUS.map((s) => [s, t(`inquiry.status.${s}`)]), { value: i.status, onchange: (e) => { i.status = e.target.value; save(); tell(i, 'notif.requestStatus'); ui.toast(t('toast.saved')); draw(); } })),
          isAdmin() && ui.field(t('request.assign'), ui.select([['', t('admin.unassigned')], ...publicMembers().map((m) => [m.id, m.name])], { value: i.targetId || '', onchange: (e) => { i.targetId = e.target.value || null; save(); tell(i, 'notif.inquiry'); ui.toast(t('toast.saved')); draw(); } })),
          h('dl', { class: 'facts' },
            h('div', null, h('dt', null, t('request.from')), h('dd', null, i.name, member(i.fromId)?.company ? ` · ${member(i.fromId).company}` : '')),
            h('div', null, h('dt', null, t('request.developer')), h('dd', null, i.targetId ? personLink(i.targetId) : t('admin.unassigned'))),
            i.kind && h('div', null, h('dt', null, t('request.kind')), h('dd', null, t(`kind.${i.kind}`))),
            i.budget && h('div', null, h('dt', null, t('request.budget')), h('dd', null, t(`budget.${i.budget}`))),
            i.deadline && h('div', null, h('dt', null, t('request.deadline')), h('dd', null, date(i.deadline)))))));
  }
  draw();
  return root;
}

export function inbox() {
  const me = currentUser();
  const body = h('div');
  let tab = 'received';
  const draw = () => fill(body, requestList(db.inquiries.filter((i) => (tab === 'received' ? i.targetId === me.id : i.fromId === me.id)), '/app/inquiries',
    (i) => (tab === 'received' ? i.name : developerName(i)),
    ui.empty(t('inquiry.empty'), t(tab === 'received' ? 'inquiry.emptyReceived' : 'inquiry.emptySent'), ui.button(t('nav.services'), { href: '#/services' }))));
  draw();
  return h('div', { class: 'page' }, pageHead(t('nav.inquiries'), t('inquiry.lead')),
    ui.tabs([['received', t('inquiry.received'), db.inquiries.filter((i) => i.targetId === me.id && i.status === 'new').length], ['sent', t('inquiry.sent')]], tab, (v) => { tab = v; draw(); }), body);
}

export const adminRequests = () => h('div', { class: 'page' }, pageHead(t('admin.requests'), t('admin.requestsLead')),
  requestList(db.inquiries, '/admin/requests', (i) => `${i.name} → ${developerName(i)}`, ui.empty(t('inquiry.empty'))));

export function clientSettings() {
  const me = currentUser();
  const name = ui.input({ required: true, maxlength: 60, value: me.name });
  const company = ui.input({ maxlength: 80, value: me.company || '' });
  const email = ui.input({ type: 'email', required: true, maxlength: 120, value: me.contacts.email });
  const form = h('form', { class: 'form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (!ui.validate(form)) return;
    me.name = name.value.trim(); me.company = company.value.trim(); me.contacts.email = email.value.trim();
    save(); ui.toast(t('toast.saved')); rerender();
  } }, ui.field(t('contact.name'), name), ui.field(t('register.company'), company, { optional: true }), ui.field('Email', email),
  h('div', { class: 'form-actions' }, ui.button(t('action.save'), { variant: 'primary', type: 'submit' })));
  const pick = (label, options, value, apply) => ui.field(label, ui.select(options, { value, onchange: (e) => apply(e.target.value) }));
  return h('div', { class: 'wrap narrow page' },
    pageHead(t('nav.settings')),
    photoEditor(me),
    section(t('client.account'), form),
    section(t('settings.appearance'), h('div', { class: 'stack' },
      pick(t('settings.appearance'), ['dark', 'light', 'system'].map((m) => [m, t(`theme.${m}`)]), getTheme(), setTheme),
      pick(t('settings.language'), LANGS.map((l) => [l, LANG_NAMES[l]]), getLang(), (v) => { setLang(v); rerender(); }),
      accentPicker())),
    h('div', null, ui.button(t('action.logout'), { iconName: 'logout', onClick: () => { signOut(); navigate('/'); ui.toast(t('toast.loggedOut')); } })));
}
