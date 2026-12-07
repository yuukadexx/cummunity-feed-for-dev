// Admin area. The role check is a frontend simulation, not security.
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, section, personLink, displayPerson, catLabel, matches } from '../components/domain.js';
import { actionCenter } from '../components/actions.js';
import { adminTasks } from '../tasks.js';
import { eventForm, isPast } from './events.js';
import { catOptions } from '../components/domain.js';
import { ROLES } from '../data/seed.js';
import { setUrl } from '../router.js';
import { t, tx, ago, date, num } from '../i18n.js';
import { db, save, byId, currentUser, newId, logAdmin, removeItem, visible, publishedProjects, isStaff, newAccount } from '../state.js';

const head = (key, actions) => pageHead(t(key), t(`${key}Lead`), actions);
const table = (columns, rows) => (rows.length
  ? h('div', { class: 'table-wrap' }, h('table', { class: 'table table-stack' },
    h('thead', null, h('tr', null, columns.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', null, rows.map((cells) => h('tr', null, cells.map((cell, i) => h('td', { 'data-label': columns[i] }, cell)))))))
  : ui.empty(t('empty.results')));
/** Build a page whose body redraws itself after every action. */
function live(header, build) {
  const body = h('div');
  const draw = () => fill(body, build(draw));
  draw();
  return h('div', { class: 'page' }, typeof header === 'function' ? header(draw) : header, body);
}
const done = (draw, key, detail) => { save(); logAdmin(key, detail); ui.toast(t('toast.saved')); draw(); };

const TARGETS = { post: 'posts', discussion: 'discussions', project: 'projects' };
const targetOf = (type, id) => {
  const item = byId(TARGETS[type], id);
  if (!item) return null;
  const title = type === 'post' ? tx(item.content) : type === 'discussion' ? tx(item.title) : item.title;
  const href = type === 'post' ? `#/app/community/${id}` : type === 'discussion' ? `#/app/discussions/${id}` : `#/projects/${id}`;
  return { item, title, href };
};

const logList = (items) => (items.length ? h('ul', { class: 'activity' }, items.map((l) => h('li', null,
  ui.avatar(displayPerson(l.actorId), 28),
  h('div', { class: 'grow' }, h('p', { class: 'small' }, t(l.key, { name: displayPerson(l.actorId).name })), l.detail && h('p', { class: 'meta truncate' }, l.detail)),
  h('time', { class: 'meta' }, ago(l.at))))) : h('p', { class: 'sub' }, t('admin.noActivity')));

export function adminOverview() {
  const open = db.reports.filter((r) => r.status === 'open');
  const stats = [
    [db.members.filter((m) => !m.suspended && isStaff(m)).length, 'stat.members', '#/admin/members'],
    [open.length, 'admin.openReports', '#/admin/reports'],
    [db.inquiries.filter((i) => !['done', 'declined'].includes(i.status)).length, 'admin.activeRequests', '#/admin/requests'],
    [db.events.filter((e) => !isPast(e)).length, 'stat.events', '#/admin/events'],
  ];
  const content = [[visible('posts').length, 'admin.posts'], [visible('discussions').length, 'nav.discussions'], [publishedProjects().length, 'nav.projects'], [db.members.filter((m) => m.suspended).length, 'admin.suspended']];
  return h('div', { class: 'page' }, head('admin.overview'),
    h('p', { class: 'notice' }, t('admin.demoNote')),
    actionCenter(adminTasks()),
    h('ul', { class: 'stat-strip' }, stats.map(([n, key, href]) => h('li', null, h('a', { href }, h('strong', null, num(n)), h('span', { class: 'meta' }, t(key)))))),
    h('div', { class: 'columns' },
      h('div', { class: 'column-main' }, section(t('admin.activity'), logList(db.log.slice(0, 6)), [t('action.viewAll'), '#/admin/activity'])),
      h('div', { class: 'column-side' }, section(t('admin.contentSummary'), h('dl', { class: 'facts facts-split' }, content.map(([n, k]) => h('div', null, h('dt', null, t(k)), h('dd', null, num(n)))))))));
}

function accountForm(onDone) {
  const name = ui.input({ required: true, maxlength: 60 });
  const email = ui.input({ type: 'email', required: true, maxlength: 120 });
  const appRole = ui.select([['member', t('role.member')], ['admin', t('role.admin')]]);
  const spec = ui.select(catOptions('spec'), { value: 'fullstack' });
  ui.formModal(t('admin.newAccount'), [
    ui.field(t('contact.name'), name), ui.field('Email', email),
    h('div', { class: 'form-row' }, ui.field(t('admin.role'), appRole), ui.field(t('profile.specialization'), spec)),
    h('p', { class: 'notice' }, t('admin.accountDemo')),
  ], t('admin.createAccount'), () => {
    if (db.members.some((m) => m.contacts.email.toLowerCase() === email.value.trim().toLowerCase())) { ui.toast(t('admin.emailTaken'), 'danger'); return false; }
    const account = newAccount({ name: name.value.trim(), email: email.value.trim(), appRole: appRole.value, spec: spec.value, role: ROLES[spec.value] });
    db.members.push(account); done(onDone, 'log.account', account.name);
    return true;
  });
}

export function adminMembers(_, query) {
  const me = currentUser();
  let q = '';
  let redraw = () => {};
  if (query.new) queueMicrotask(() => { setUrl('/admin/members'); accountForm(redraw); });
  return live((draw) => { redraw = draw; return [head('admin.members', ui.button(t('admin.newAccount'), { variant: 'primary', iconName: 'plus', onClick: () => accountForm(draw) })), h('div', { class: 'toolbar' }, ui.search(t('devs.search'), q, (v) => { q = v; draw(); }))]; }, (draw) => table(
    [t('members.member'), t('admin.role'), t('profile.joined'), t('project.status'), t('admin.actions')],
    db.members.filter((m) => matches(q, m.name)).map((m) => [
      h('div', { class: 'byline' }, ui.avatar(m, 32), h('div', null, m.visibility === 'public' && !m.suspended ? h('a', { class: 'person-link', href: `#/developers/${m.id}` }, m.name) : h('span', { class: 'person-link' }, m.name), h('p', { class: 'meta' }, isStaff(m) ? [tx(m.role), m.visibility === 'private' && ` · ${t('profile.private')}`] : m.company || m.contacts.email))),
      m.id === me.id ? ui.badge(t('role.admin'), 'accent')
        : !isStaff(m) ? ui.badge(t('role.client'))
        : ui.select([['member', t('role.member')], ['admin', t('role.admin')]], { value: m.appRole, class: 'input select select-sm', 'aria-label': `${t('admin.role')} — ${m.name}`, onchange: (e) => { m.appRole = e.target.value; done(draw, 'log.role', m.name); } }),
      date(m.joinedAt),
      ui.badge(t(m.suspended ? 'admin.suspended' : 'admin.active'), m.suspended ? 'danger' : 'success'),
      m.id === me.id ? h('span', { class: 'meta' }, t('admin.you'))
        : ui.button(t(m.suspended ? 'admin.restore' : 'admin.suspend'), { size: 'sm', onClick: () => {
          const apply = () => { m.suspended = !m.suspended; done(draw, m.suspended ? 'log.suspend' : 'log.restore', m.name); };
          if (m.suspended) apply(); else ui.confirmDialog(t('confirm.suspend', { name: m.name }), t('admin.suspend'), apply);
        } }),
    ])));
}

export function adminContent() {
  let type = 'post';
  return live((draw) => [head('admin.content'), ui.tabs([['post', t('admin.posts')], ['discussion', t('nav.discussions')], ['project', t('nav.projects')]], type, (v) => { type = v; draw(); }, t('admin.content'))], (draw) => table(
    [t('admin.contentItem'), t('admin.author'), t('project.status'), t('admin.actions')],
    db[TARGETS[type]].filter((x) => type !== 'project' || x.visibility === 'published').map((x) => {
      const target = targetOf(type, x.id);
      return [
        h('a', { class: 'cell-title clamp-2', href: target.href }, target.title),
        personLink(x.authorId || x.ownerId),
        ui.badge(t(x.hidden ? 'admin.hidden' : 'admin.visible'), x.hidden ? 'danger' : 'success'),
        ui.button(t(x.hidden ? 'admin.unhide' : 'admin.hide'), { size: 'sm', onClick: () => { x.hidden = !x.hidden; done(draw, x.hidden ? 'log.hide' : 'log.unhide', target.title.slice(0, 80)); } }),
      ];
    })));
}

export function adminReports() {
  let tab = 'open';
  return live((draw) => [head('admin.reports'), ui.tabs([['open', t('admin.reportOpen'), db.reports.filter((r) => r.status === 'open').length], ['done', t('admin.reportDone')]], tab, (v) => { tab = v; draw(); }, t('admin.reports'))], (draw) => table(
    [t('admin.contentItem'), t('report.reason'), t('admin.reporter'), t('admin.actions')],
    db.reports.filter((r) => (r.status === 'open') === (tab === 'open')).map((r) => {
      const target = targetOf(r.type, r.targetId);
      const close = (status, key) => { r.status = status; done(draw, key, target?.title.slice(0, 80) || ''); };
      return [
        h('div', null, target ? h('a', { class: 'cell-title clamp-2', href: target.href }, target.title) : h('span', { class: 'sub' }, t('admin.removedContent')), h('p', { class: 'meta' }, `${t(`report.type.${r.type}`)} · ${ago(r.at)}`)),
        t(`reason.${r.reason}`),
        personLink(r.reporterId),
        r.status === 'open'
          ? h('div', { class: 'row-actions' },
            target && ui.button(t('admin.hide'), { size: 'sm', variant: 'danger', onClick: () => { target.item.hidden = true; close('resolved', 'log.hide'); } }),
            ui.button(t('admin.dismiss'), { size: 'sm', onClick: () => close('dismissed', 'log.dismiss') }))
          : ui.badge(t(`admin.report.${r.status}`)),
      ];
    })));
}

export function adminAnnouncements() {
  return live((draw) => head('admin.announcements', ui.button(t('admin.newAnnouncement'), { variant: 'primary', iconName: 'plus', onClick: () => {
    const title = ui.input({ required: true, maxlength: 90 });
    const body = ui.textarea({ required: true, maxlength: 600 });
    ui.formModal(t('admin.newAnnouncement'), [ui.field(t('admin.annTitle'), title), ui.field(t('contact.message'), body)], t('action.publish'), () => {
      db.announcements.unshift({ id: newId('a'), authorId: currentUser().id, at: new Date().toISOString(), title: title.value.trim(), body: body.value.trim() });
      done(draw, 'log.announce', title.value.trim());
    });
  } })), (draw) => (db.announcements.length ? h('ul', { class: 'rows' }, db.announcements.map((a) => h('li', { class: 'row' },
    h('div', { class: 'grow' }, h('h3', null, tx(a.title)), h('p', { class: 'sub small' }, tx(a.body)), h('p', { class: 'meta' }, `${displayPerson(a.authorId).name} · ${date(a.at)}`)),
    ui.iconButton('trash', t('action.delete'), () => ui.confirmDialog(t('confirm.deleteAnnouncement'), t('action.delete'), () => { removeItem('announcements', a.id); logAdmin('log.announceDelete', tx(a.title)); ui.toast(t('toast.deleted')); draw(); }))))) : ui.empty(t('admin.noAnnouncements'))));
}

export function adminEvents() {
  return live((draw) => head('admin.events', ui.button(t('event.create'), { variant: 'primary', iconName: 'plus', onClick: () => eventForm(null, draw) })), (draw) => table(
    [t('event.title'), t('form.category'), t('event.start'), t('event.participantsShort'), t('admin.actions')],
    [...db.events].sort((a, b) => b.start.localeCompare(a.start)).map((e) => [
      h('a', { class: 'cell-title', href: `#/app/events/${e.id}` }, tx(e.title)),
      catLabel('event', e.category), date(e.start), `${num(e.participants.length)} / ${num(e.capacity)}`,
      h('div', { class: 'row-actions' },
        ui.iconButton('edit', t('action.edit'), () => eventForm(e, draw)),
        ui.iconButton('trash', t('action.delete'), () => ui.confirmDialog(t('confirm.deleteEvent', { name: tx(e.title) }), t('action.delete'), () => { removeItem('events', e.id); logAdmin('log.eventDelete', tx(e.title)); ui.toast(t('toast.deleted')); draw(); }))),
    ])));
}

export const adminActivity = () => h('div', { class: 'page reading' }, head('admin.activity'), logList(db.log));
