// Workspace overview: numbers, what is happening now, and shortcuts.
import { h } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { section, projectTile, discussionRow, eventRow, displayPerson, postForm } from '../components/domain.js';
import { t, tx, num, ago, date } from '../i18n.js';
import { db, currentUser, visible, publishedProjects, publicMembers, isStaff } from '../state.js';
import { navigate } from '../router.js';
import { actionCenter } from '../components/actions.js';
import { developerTasks } from '../tasks.js';

function activity() {
  const items = [
    ...visible('posts').map((p) => ({ who: p.authorId, key: 'activity.post', subject: tx(p.content), at: p.createdAt, href: `#/app/community/${p.id}` })),
    ...visible('posts').flatMap((p) => p.comments.map((c) => ({ who: c.authorId, key: 'activity.comment', subject: tx(c.text), at: c.at, href: `#/app/community/${p.id}` }))),
    ...visible('discussions').flatMap((d) => d.replies.map((r) => ({ who: r.authorId, key: 'activity.reply', subject: tx(d.title), at: r.at, href: `#/app/discussions/${d.id}` }))),
    ...publishedProjects().map((p) => ({ who: p.ownerId, key: 'activity.project', subject: p.title, at: p.updatedAt, href: `#/projects/${p.id}` })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
}

export function overview() {
  const me = currentUser();
  const now = new Date().toISOString();
  const upcoming = db.events.filter((e) => e.end >= now).sort((a, b) => a.start.localeCompare(b.start));
  const discussions = visible('discussions').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const members = db.members.filter((m) => !m.suspended && isStaff(m));
  const active = publicMembers().filter((m) => m.id !== me.id).sort((a, b) => b.lastActive.localeCompare(a.lastActive)).slice(0, 5);
  const featured = publishedProjects().filter((p) => p.ownerId !== me.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 2);
  const announcement = [...db.announcements].sort((a, b) => b.at.localeCompare(a.at))[0];
  const stats = [
    [members.length, 'stat.members', '#/app/members'],
    [publishedProjects().length, 'stat.projects', '#/projects'],
    [discussions.filter((d) => !d.solved).length, 'stat.unsolved', '#/app/discussions'],
    [upcoming.length, 'stat.events', '#/app/events'],
  ];
  const quick = [
    ['feed', 'post.create', () => postForm(null, () => navigate('/app/community'))],
    ['chat', 'discussion.create', () => navigate('/app/discussions?new=1')],
    ['folder', 'project.new', () => navigate('/app/projects/new')],
    ['link', 'collab.create', () => navigate('/app/collaboration?new=1')],
  ];

  return h('div', { class: 'page' },
    h('header', { class: 'page-head' }, h('div', null,
      h('p', { class: 'meta' }, date(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })),
      h('h1', null, t('overview.welcome', { name: me.name.split(' ')[0] })),
      h('p', { class: 'sub' }, t('overview.lead')))),
    h('div', { class: 'quick', role: 'group', 'aria-label': t('overview.quick') }, quick.map(([ic, key, run]) => ui.button(t(key), { iconName: ic, onClick: run }))),
    actionCenter(developerTasks()),
    announcement && h('section', { class: 'announcement', 'aria-label': t('admin.announcements') }, icon('bell', 18),
      h('div', null, h('h2', null, tx(announcement.title)), h('p', { class: 'sub small' }, tx(announcement.body))), h('time', { class: 'meta' }, ago(announcement.at))),
    h('ul', { class: 'stat-strip' }, stats.map(([n, key, href]) => h('li', null, h('a', { href }, h('strong', null, num(n)), h('span', { class: 'meta' }, t(key)))))),
    h('div', { class: 'columns' },
      h('div', { class: 'column-main' },
        section(t('overview.discussions'), h('ul', { class: 'rows' }, discussions.slice(0, 4).map((d) => h('li', null, discussionRow(d)))), [t('action.viewAll'), '#/app/discussions']),
        section(t('overview.activity'), h('ul', { class: 'activity' }, activity().map((a) => h('li', null,
          ui.avatar(displayPerson(a.who), 28),
          h('a', { href: a.href, class: 'grow' }, h('p', { class: 'small' }, t(a.key, { name: displayPerson(a.who).name })), h('p', { class: 'meta truncate' }, a.subject)),
          h('time', { class: 'meta', datetime: a.at }, ago(a.at)))))),
        section(t('overview.featured'), h('ul', { class: 'gallery gallery-2' }, featured.map((p) => h('li', null, projectTile(p)))), [t('home.allProjects'), '#/projects'])),
      h('div', { class: 'column-side' },
        section(t('overview.events'), upcoming.length ? h('ul', { class: 'rows' }, upcoming.slice(0, 3).map((e) => h('li', null, eventRow(e)))) : h('p', { class: 'sub small' }, t('event.none')), [t('action.viewAll'), '#/app/events']),
        section(t('overview.active'), h('ul', { class: 'mini-people' }, active.map((m) => h('li', null, ui.avatar(m, 32),
          h('div', { class: 'grow' }, h('a', { class: 'person-link', href: `#/developers/${m.id}` }, m.name), h('p', { class: 'meta' }, t('overview.lastActive', { time: ago(m.lastActive) }))))))))));
}
