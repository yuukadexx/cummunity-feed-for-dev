// Discussion list and thread with votes, replies and accepted answer.
import { h, fill } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { pageHead, backLink, byline, discussionRow, catLabel, catOptions, splitList, matches, reportDialog, displayPerson, commentForm, replyThread } from '../components/domain.js';
import { t, tx, num } from '../i18n.js';
import { db, save, byId, currentUser, visible, newId, notify, unnotify, toggle, removeItem } from '../state.js';
import { navigate, setUrl } from '../router.js';

const filters = { q: '', category: '', status: '', sort: 'latest' };

function discussionForm(d, onDone) {
  const title = ui.input({ required: true, maxlength: 120, value: tx(d?.title) });
  const body = ui.textarea({ required: true, rows: 6, maxlength: 3000, value: tx(d?.body) });
  const category = ui.select(catOptions('discussion'), { value: d?.category || 'help' });
  const tags = ui.input({ maxlength: 120, value: d?.tags.join(', ') || '' });
  ui.formModal(t(d ? 'discussion.edit' : 'discussion.create'), [
    ui.field(t('discussion.title'), title), ui.field(t('discussion.body'), body),
    h('div', { class: 'form-row' }, ui.field(t('form.category'), category), ui.field(t('form.tags'), tags, { optional: true, hint: t('form.commaHint') })),
  ], t(d ? 'action.save' : 'action.publish'), () => {
    const target = d || { id: newId('d'), authorId: currentUser().id, replies: [], votes: [], acceptedId: null, solved: false, createdAt: new Date().toISOString(), hidden: false };
    if (title.value.trim() !== tx(target.title)) target.title = title.value.trim();
    if (body.value.trim() !== tx(target.body)) target.body = body.value.trim();
    target.category = category.value;
    target.tags = splitList(tags.value);
    if (!d) db.discussions.unshift(target);
    save(); ui.toast(t(d ? 'toast.saved' : 'toast.published')); onDone(target);
  }, { wide: true });
}

export function discussions(_, query) {
  const list = ui.pagedList({
    perPage: 8, className: 'rows', countLabel: 'discussion.count', renderItem: discussionRow,
    getItems: () => visible('discussions')
      .filter((d) => (!filters.category || d.category === filters.category) && (!filters.status || d.solved === (filters.status === 'solved')) && matches(filters.q, tx(d.title), tx(d.body), d.tags))
      .sort((a, b) => (filters.sort === 'popular' ? b.votes.length - a.votes.length || b.replies.length - a.replies.length : b.createdAt.localeCompare(a.createdAt))),
  });
  const set = (k) => (v) => { filters[k] = v; list.update(); };
  const create = () => discussionForm(null, (d) => navigate(`/app/discussions/${d.id}`));
  if (query.new) queueMicrotask(() => { setUrl('/app/discussions'); create(); });
  return h('div', { class: 'page' },
    pageHead(t('nav.discussions'), t('discussion.lead'), ui.button(t('discussion.create'), { variant: 'primary', iconName: 'plus', onClick: create })),
    ui.tabs([['latest', t('feed.latest')], ['popular', t('feed.popular')]], filters.sort, set('sort'), t('sort.label')),
    h('div', { class: 'toolbar' },
      ui.search(t('discussion.search'), filters.q, set('q')),
      ui.select(catOptions('discussion', t('filter.allCategories')), { value: filters.category, 'aria-label': t('form.category'), onchange: (e) => set('category')(e.target.value) }),
      ui.select([['', t('discussion.anyStatus')], ['open', t('discussion.open')], ['solved', t('discussion.solved')]], { value: filters.status, 'aria-label': t('project.status'), onchange: (e) => set('status')(e.target.value) })),
    list);
}

function voteButton(entry, onVote) {
  const me = currentUser();
  const count = h('span', null, num(entry.votes.length));
  const btn = h('button', { type: 'button', class: 'vote', 'aria-pressed': String(entry.votes.includes(me.id)), 'aria-label': t('discussion.upvote') }, icon('up', 16), count);
  btn.addEventListener('click', () => {
    const on = toggle(entry.votes, me.id);
    btn.setAttribute('aria-pressed', String(on));
    count.textContent = num(entry.votes.length);
    onVote?.(on);
  });
  return btn;
}

export function discussionDetail({ id }) {
  const d = byId('discussions', id);
  if (!d || d.hidden) return h('div', { class: 'page' }, ui.empty(t('discussion.unavailable'), null, ui.button(t('nav.discussions'), { href: '#/app/discussions' })));
  const me = currentUser();
  const mine = d.authorId === me.id;
  const link = `/app/discussions/${d.id}`;
  const root = h('div', { class: 'page reading' });

  function accept(reply) {
    d.acceptedId = d.acceptedId === reply.id ? null : reply.id;
    d.solved = Boolean(d.acceptedId);
    save();
    if (d.acceptedId) notify(reply.authorId, 'community', 'notif.accepted', link);
    ui.toast(t('toast.saved'));
    draw();
  }

  function draw() {
    const replies = [...d.replies].sort((a, b) => (b.id === d.acceptedId) - (a.id === d.acceptedId) || a.at.localeCompare(b.at));
    fill(root,
      backLink('#/app/discussions', t('nav.discussions')),
      h('article', { class: 'question' },
        h('div', { class: 'meta-row' }, h('span', { class: 'pill' }, catLabel('discussion', d.category)), d.solved ? ui.badge(t('discussion.solved'), 'success') : ui.badge(t('discussion.open'))),
        h('h1', null, tx(d.title)),
        byline(d.authorId, d.createdAt),
        h('p', { class: 'prose pre-line' }, tx(d.body)),
        d.tags.length > 0 && ui.tags(d.tags),
        h('div', { class: 'post-actions' },
          voteButton(d, (on) => (on ? notify(d.authorId, 'community', 'notif.like', link) : unnotify(d.authorId, 'notif.like', link))),
          ui.iconButton('share', t('action.share'), () => ui.copyLink(link)),
          h('span', { class: 'spacer' }),
          mine && ui.button(t(d.solved ? 'discussion.reopen' : 'discussion.markSolved'), { size: 'sm', onClick: () => { d.solved = !d.solved; if (!d.solved) d.acceptedId = null; save(); draw(); } }),
          mine && ui.iconButton('edit', t('action.edit'), () => discussionForm(d, draw)),
          mine && ui.iconButton('trash', t('action.delete'), () => ui.confirmDialog(t('confirm.deleteDiscussion'), t('action.delete'), () => { removeItem('discussions', d.id); ui.toast(t('toast.deleted')); navigate('/app/discussions'); })),
          !mine && ui.iconButton('flag', t('action.report'), () => reportDialog('discussion', d.id)))),
      h('section', { class: 'replies-section' },
        h('h2', null, t('discussion.replyCount', { n: num(d.replies.length) })),
        replies.length ? h('ol', { class: 'reply-list' }, replies.map((r) => h('li', { class: r.id === d.acceptedId ? 'reply is-accepted' : 'reply' },
          r.id === d.acceptedId && h('p', { class: 'solved' }, icon('check', 14), t('discussion.accepted')),
          byline(r.authorId, r.at, null, 30),
          h('p', { class: 'prose pre-line' }, tx(r.text)),
          replyThread(r, link),
          h('div', { class: 'post-actions' },
            voteButton(r),
            h('span', { class: 'spacer' }),
            mine && ui.button(t(r.id === d.acceptedId ? 'discussion.unaccept' : 'discussion.accept'), { size: 'sm', iconName: 'check', onClick: () => accept(r) }),
            r.authorId === me.id && ui.iconButton('trash', t('action.delete'), () => ui.confirmDialog(t('confirm.deleteReply'), t('action.delete'), () => {
              d.replies = d.replies.filter((x) => x.id !== r.id);
              if (d.acceptedId === r.id) { d.acceptedId = null; d.solved = false; }
              save(); ui.toast(t('toast.deleted')); draw();
            })))))) : h('p', { class: 'sub' }, t('discussion.noReplies')),
        commentForm(t('discussion.writeReply'), (text) => {
          d.replies.push({ id: newId('r'), authorId: me.id, at: new Date().toISOString(), text, votes: [] });
          save(); notify(d.authorId, 'community', 'notif.reply', link); ui.toast(t('toast.published')); draw();
        }),
        h('p', { class: 'meta' }, t('discussion.replyingAs', { name: displayPerson(me.id).name }))));
  }
  draw();
  return root;
}
