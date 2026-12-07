// Collaboration board, opportunity detail and join request management.
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, backLink, byline, personLink, displayPerson, splitList, matches } from '../components/domain.js';
import { t, tx, ago, num } from '../i18n.js';
import { db, save, byId, currentUser, newId, notify, removeItem } from '../state.js';
import { navigate, setUrl } from '../router.js';

const filters = { tab: 'open', q: '' };
const statusBadge = (c) => ui.badge(t(`collab.${c.status}`), c.status === 'open' ? 'success' : 'neutral');
const tone = { pending: 'warning', accepted: 'success', declined: 'neutral' };

function collabForm(c, onDone) {
  const title = ui.input({ required: true, maxlength: 90, value: tx(c?.title) });
  const position = ui.input({ required: true, maxlength: 60, value: tx(c?.position) });
  const skills = ui.input({ required: true, maxlength: 120, value: c?.skills.join(', ') || '' });
  const description = ui.textarea({ required: true, maxlength: 1500, value: tx(c?.description) });
  ui.formModal(t(c ? 'collab.edit' : 'collab.create'), [
    ui.field(t('collab.title'), title), ui.field(t('collab.position'), position),
    ui.field(t('collab.skills'), skills, { hint: t('form.commaHint') }), ui.field(t('collab.desc'), description),
  ], t(c ? 'action.save' : 'action.publish'), () => {
    const target = c || { id: newId('k'), ownerId: currentUser().id, status: 'open', requests: [], createdAt: new Date().toISOString() };
    for (const [key, el] of [['title', title], ['position', position], ['description', description]]) if (el.value.trim() !== tx(target[key])) target[key] = el.value.trim();
    target.skills = splitList(skills.value);
    if (!c) db.collabs.unshift(target);
    save(); ui.toast(t(c ? 'toast.saved' : 'toast.published')); onDone(target);
  }, { wide: true });
}

export function board(_, query) {
  const me = currentUser();
  const list = ui.pagedList({
    perPage: 8, className: 'rows', countLabel: 'collab.count',
    getItems: () => db.collabs
      .filter((c) => (filters.tab === 'mine' ? c.ownerId === me.id || c.requests.some((r) => r.userId === me.id) : c.status === filters.tab) && matches(filters.q, tx(c.title), tx(c.position), c.skills))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    renderItem: (c) => {
      const pending = c.requests.filter((r) => r.status === 'pending').length;
      return h('article', { class: 'opportunity' },
        h('div', { class: 'grow' },
          h('p', { class: 'eyebrow' }, tx(c.position)),
          h('h3', null, h('a', { class: 'stretched', href: `#/app/collaboration/${c.id}` }, tx(c.title))),
          h('p', { class: 'sub small clamp-2' }, tx(c.description)),
          ui.tags(c.skills, 4),
          h('p', { class: 'meta meta-row' }, h('span', null, displayPerson(c.ownerId).name), h('time', null, ago(c.createdAt)), c.ownerId === me.id && pending > 0 && h('strong', null, t('collab.pending', { n: num(pending) })))),
        statusBadge(c));
    },
  });
  const create = () => collabForm(null, (c) => navigate(`/app/collaboration/${c.id}`));
  if (query.new) queueMicrotask(() => { setUrl('/app/collaboration'); create(); });
  return h('div', { class: 'page' },
    pageHead(t('nav.collaboration'), t('collab.lead'), ui.button(t('collab.create'), { variant: 'primary', iconName: 'plus', onClick: create })),
    ui.tabs([['open', t('collab.open')], ['closed', t('collab.closed')], ['mine', t('collab.mine')]], filters.tab, (v) => { filters.tab = v; list.update(); }, t('project.status')),
    h('details', { class: 'panel how' }, h('summary', null, t('collab.how')), h('ol', { class: 'steps' }, ['collab.how1', 'collab.how2', 'collab.how3', 'collab.how4'].map((k) => h('li', null, t(k))))),
    h('div', { class: 'toolbar' }, ui.search(t('collab.search'), filters.q, (v) => { filters.q = v; list.update(); })),
    list);
}

/** Everyone on the team: the owner and the people accepted. */
const teamOf = (c) => [c.ownerId, ...c.requests.filter((r) => r.status === 'accepted').map((r) => r.userId)];

/** What happens after a request is accepted: a task list and a short team discussion, for team members only. */
function teamRoom(c, me, link, redraw) {
  c.tasks ||= []; c.thread ||= [];
  const mine = c.ownerId === me.id;
  const others = () => teamOf(c).filter((id) => id !== me.id);
  const task = ui.input({ maxlength: 120, placeholder: t('collab.taskPlaceholder'), 'aria-label': t('collab.taskPlaceholder') });
  const message = ui.textarea({ rows: 2, maxlength: 600, placeholder: t('collab.threadPlaceholder'), 'aria-label': t('collab.threadPlaceholder') });
  const done = c.tasks.filter((x) => x.done).length;
  return h('section', { class: 'panel team-room' },
    h('h2', null, t('collab.room')),
    h('p', { class: 'sub small' }, t(mine ? 'collab.roomOwner' : 'collab.roomMember')),
    h('h3', null, t('collab.team')),
    h('ul', { class: 'team-list' }, teamOf(c).map((id) => h('li', null, ui.avatar(displayPerson(id), 28), personLink(id), id === c.ownerId && ui.badge(t('collab.owner'), 'neutral')))),
    h('h3', null, t('collab.tasks'), c.tasks.length > 0 && h('span', { class: 'meta' }, ` ${num(done)}/${num(c.tasks.length)}`)),
    c.tasks.length ? h('ul', { class: 'task-list' }, c.tasks.map((x) => h('li', null,
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.done, onchange: (e) => { x.done = e.target.checked; save(); redraw(); } }), h('span', { class: x.done ? 'is-done' : '' }, x.text)),
      mine && ui.iconButton('trash', t('action.delete'), () => { c.tasks = c.tasks.filter((y) => y !== x); save(); redraw(); })))) : h('p', { class: 'sub small' }, t('collab.noTasks')),
    mine && h('form', { class: 'room-form', onsubmit: (e) => {
      e.preventDefault();
      if (!task.value.trim()) return;
      c.tasks.push({ id: newId('kt'), text: task.value.trim(), done: false });
      save(); for (const id of others()) notify(id, 'projects', 'notif.collabTask', link); redraw();
    } }, task, ui.button(t('collab.addTask'), { type: 'submit' })),
    h('h3', null, t('collab.discussion')),
    c.thread.length ? h('ul', { class: 'thread' }, c.thread.map((m) => h('li', null, h('p', { class: 'meta meta-row' }, personLink(m.authorId), h('time', null, ago(m.at))), h('p', { class: 'small pre-line' }, m.text)))) : h('p', { class: 'sub small' }, t('collab.noMessages')),
    h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      if (!message.value.trim()) return;
      c.thread.push({ id: newId('km'), authorId: me.id, text: message.value.trim(), at: new Date().toISOString() });
      save(); for (const id of others()) notify(id, 'projects', 'notif.collabMessage', link); redraw();
    } }, message, ui.button(t('action.send'), { type: 'submit', variant: 'primary' })),
    h('p', { class: 'meta' }, t('collab.roomNote')));
}

export function collabDetail({ id }) {
  const c = byId('collabs', id);
  if (!c) return h('div', { class: 'page' }, ui.empty(t('collab.unavailable'), null, ui.button(t('nav.collaboration'), { href: '#/app/collaboration' })));
  const me = currentUser();
  const mine = c.ownerId === me.id;
  const root = h('div', { class: 'page' });
  const link = `/app/collaboration/${c.id}`;

  function join() {
    const message = ui.textarea({ required: true, maxlength: 600 });
    ui.formModal(t('collab.join'), [ui.field(t('collab.message'), message), h('p', { class: 'notice' }, t('collab.demoNote'))], t('action.send'), () => {
      c.requests.push({ id: newId('q'), userId: me.id, status: 'pending', at: new Date().toISOString(), message: message.value.trim() });
      save(); notify(c.ownerId, 'projects', 'notif.joinRequest', link); ui.toast(t('toast.requested')); draw();
    });
  }
  function decide(r, status) {
    r.status = status; save();
    notify(r.userId, 'projects', status === 'accepted' ? 'notif.accepted_join' : 'notif.declined_join', link);
    ui.toast(t('toast.saved')); draw();
  }

  function draw() {
    const own = c.requests.find((r) => r.userId === me.id);
    fill(root,
      backLink('#/app/collaboration', t('nav.collaboration')),
      h('div', { class: 'detail' },
        h('div', { class: 'detail-main' },
          h('header', { class: 'stack' }, h('p', { class: 'eyebrow' }, tx(c.position)), h('h1', null, tx(c.title)), byline(c.ownerId, c.createdAt)),
          h('section', { class: 'prose' }, h('h2', null, t('collab.desc')), h('p', { class: 'pre-line' }, tx(c.description))),
          h('section', null, h('h2', null, t('collab.skills')), ui.tags(c.skills)),
          (mine || own?.status === 'accepted') && teamRoom(c, me, link, draw),
          !mine && own?.status === 'accepted' && h('p', null, ui.button(t('collab.leave'), { variant: 'ghost', onClick: () => ui.confirmDialog(t('collab.leaveAsk'), t('collab.leave'), () => { c.requests = c.requests.filter((r) => r !== own); save(); notify(c.ownerId, 'projects', 'notif.collabLeft', link); ui.toast(t('toast.saved')); draw(); }) })),
          mine && h('section', null, h('h2', null, t('collab.requests')),
            c.requests.length ? h('ul', { class: 'rows' }, c.requests.map((r) => h('li', { class: 'row row-wrap' },
              ui.avatar(displayPerson(r.userId), 36),
              h('div', { class: 'grow' }, h('p', { class: 'meta meta-row' }, personLink(r.userId), h('time', null, ago(r.at))), h('p', { class: 'small pre-line' }, tx(r.message))),
              r.status === 'pending'
                ? h('div', { class: 'row-actions' }, ui.button(t('collab.accept'), { size: 'sm', variant: 'primary', onClick: () => decide(r, 'accepted') }), ui.button(t('collab.decline'), { size: 'sm', onClick: () => decide(r, 'declined') }))
                : ui.badge(t(`collab.request.${r.status}`), tone[r.status])))) : h('p', { class: 'sub' }, t('collab.noRequests')))),
        h('aside', { class: 'detail-aside panel' },
          statusBadge(c),
          mine
            ? [
              ui.button(t(c.status === 'open' ? 'collab.close' : 'collab.reopen'), { variant: 'primary', onClick: () => { c.status = c.status === 'open' ? 'closed' : 'open'; save(); ui.toast(t('toast.saved')); draw(); } }),
              ui.button(t('action.edit'), { iconName: 'edit', onClick: () => collabForm(c, draw) }),
              ui.button(t('action.delete'), { variant: 'danger', onClick: () => ui.confirmDialog(t('confirm.deleteCollab'), t('action.delete'), () => { removeItem('collabs', c.id); ui.toast(t('toast.deleted')); navigate('/app/collaboration'); }) }),
            ]
            : own
              ? [h('p', { class: 'small' }, t('collab.yourRequest')), ui.badge(t(`collab.request.${own.status}`), tone[own.status]),
                own.status === 'pending' && ui.button(t('collab.withdraw'), { onClick: () => { c.requests = c.requests.filter((r) => r !== own); save(); ui.toast(t('toast.saved')); draw(); } })]
              : c.status === 'open' ? ui.button(t('collab.join'), { variant: 'primary', onClick: join }) : h('p', { class: 'sub small' }, t('collab.closedNote')),
          h('p', { class: 'meta' }, t('collab.demoNote')))));
  }
  draw();
  return root;
}
