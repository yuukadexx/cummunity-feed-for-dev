// Community feed and post detail.
import { h, fill } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { pageHead, backLink, postItem, postForm, catOptions, matches, displayPerson } from '../components/domain.js';
import { t, tx, num } from '../i18n.js';
import { byId, currentUser, visible } from '../state.js';

const filters = { tab: 'latest', q: '', category: '', tag: '' };
const STEP = 6;
const score = (p) => p.likes.length + p.comments.length * 2;

export function feed() {
  const me = currentUser();
  let limit = STEP;
  const list = h('ul', { class: 'feed' });
  const more = h('div', { class: 'load-more' });
  const active = h('div', { class: 'active-filter' });
  const count = h('p', { class: 'sr-only', role: 'status' });

  const items = () => visible('posts')
    .filter((p) => (filters.tab !== 'following' || me.following.includes(p.authorId))
      && (filters.tab !== 'saved' || p.bookmarks.includes(me.id))
      && (!filters.category || p.category === filters.category)
      && (!filters.tag || p.tags.includes(filters.tag))
      && matches(filters.q, tx(p.content), p.tags, displayPerson(p.authorId).name, p.code?.text))
    .sort((a, b) => (filters.tab === 'popular' ? score(b) - score(a) : b.createdAt.localeCompare(a.createdAt)));

  function draw(reset) {
    if (reset) limit = STEP;
    const all = items();
    count.textContent = t('post.count', { n: num(all.length) });
    fill(list, all.slice(0, limit).map((p) => h('li', null, postItem(p, {
      onChange: (why) => { if (why !== 'bookmark' || filters.tab === 'saved') draw(); },
      onTag: (tag) => { filters.tag = tag; draw(true); },
    }))));
    fill(active, filters.tag && h('button', { type: 'button', class: 'chip', onclick: () => { filters.tag = ''; draw(true); } }, filters.tag, icon('x', 13), h('span', { class: 'sr-only' }, t('filter.reset'))));
    fill(more,
      !all.length && ui.empty(t(`feed.empty.${filters.tab === 'following' || filters.tab === 'saved' ? filters.tab : 'default'}`), t('empty.resultsHint'), filters.tab === 'following' && ui.button(t('nav.members'), { href: '#/app/members' })),
      all.length > limit && ui.button(t('action.loadMore'), { onClick: () => { limit += STEP; draw(); } }));
  }

  const create = () => postForm(null, () => { Object.assign(filters, { tab: 'latest', q: '', category: '', tag: '' }); draw(true); tabbar.querySelector('[data-value="latest"]').click(); });
  const tabbar = ui.tabs(['latest', 'following', 'popular', 'saved'].map((k) => [k, t(`feed.${k}`)]), filters.tab, (v) => { filters.tab = v; draw(true); }, t('nav.community'));
  draw(true);

  const tagCounts = Object.entries(visible('posts').flatMap((p) => p.tags).reduce((a, k) => ({ ...a, [k]: (a[k] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);

  return h('div', { class: 'page' },
    pageHead(t('nav.community'), t('feed.lead'), ui.button(t('post.create'), { variant: 'primary', iconName: 'plus', onClick: create })),
    h('div', { class: 'columns columns-feed' },
      h('div', { class: 'column-main' },
        h('button', { type: 'button', class: 'composer', onclick: create }, ui.avatar(me, 36), h('span', null, t('feed.composer'))),
        tabbar,
        h('div', { class: 'toolbar' },
          ui.search(t('feed.search'), filters.q, (v) => { filters.q = v; draw(true); }),
          ui.select(catOptions('post', t('filter.allCategories')), { value: filters.category, 'aria-label': t('form.category'), onchange: (e) => { filters.category = e.target.value; draw(true); } })),
        active, count, list, more),
      h('aside', { class: 'column-side', 'aria-label': t('feed.topics') },
        h('section', null, h('h2', null, t('feed.topics')), h('ul', { class: 'topic-list' }, tagCounts.map(([k, n]) => h('li', null, h('button', { type: 'button', onclick: () => { filters.tag = k; draw(true); } }, h('span', null, k), h('span', { class: 'meta' }, num(n))))))),
        h('section', null, h('h2', null, t('about.rules')), h('ul', { class: 'rules' }, [1, 2, 3, 4].map((i) => h('li', null, t(`about.rule${i}`))))))));
}

export function postDetail({ id }) {
  const post = byId('posts', id);
  if (!post || post.hidden) return h('div', { class: 'page' }, ui.empty(t('post.unavailable'), null, ui.button(t('nav.community'), { href: '#/app/community' })));
  const holder = h('div');
  const draw = () => fill(holder, postItem(post, { full: true, onChange: draw }));
  draw();
  return h('div', { class: 'page reading' }, backLink('#/app/community', t('nav.community')), h('h1', { class: 'sr-only' }, t('post.detail')), holder);
}
