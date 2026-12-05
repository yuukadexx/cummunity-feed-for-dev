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
    h('div', { class: 'toolbar' }, ui.search(t('collab.search'), filters.q, (v) => { filters.q = v; list.update(); })),
    list);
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
