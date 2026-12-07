// Phone navigation, social-app style: a fixed bottom bar with a centre create button and a menu sheet.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import * as ui from './ui.js';
import { actions } from './fab.js';
import { t, num } from '../i18n.js';
import { currentUser, currentStaff, isClient, isAdmin, signOut, myNotifications } from '../state.js';
import { navigate } from '../router.js';

const bar = h('nav', { class: 'tabbar' });

const isActive = (path, target) => (target === '/' || target === '/app' || target === '/client' ? path === target : path === target || path.startsWith(`${target}/`));

/** Tapping the tab you are on scrolls back to the top, as social apps do. */
function tab(path, [target, key, ic]) {
  const active = isActive(path, target);
  return h('a', { href: `#${target}`, 'aria-current': active ? 'page' : null, onclick: (e) => {
    if (path !== target) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } }, icon(ic, 22), h('span', null, t(key)));
}

function sheet(title, build) {
  ui.modal(title, (close) => {
    const body = h('div', { class: 'stack' }, build(close));
    body.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    return body;
  }, { className: 'sheet' });
}

function createSheet() {
  sheet(t('fab.create'), (close) => h('div', { class: 'sheet-list' }, actions().map(([ic, key, run]) =>
    h('button', { type: 'button', onclick: () => { close(); run(); } }, icon(ic, 20), h('span', null, t(key))))));
}

function menuItems() {
  const shared = [['/projects', 'nav.projects', 'folder'], ['/developers', 'nav.developers', 'users'], ['/services', 'nav.services', 'code'], ['/about', 'nav.about', 'globe']];
  if (currentStaff()) {
    return [
      ['/app/projects', 'nav.myProjects', 'folder'], ['/app/collaboration', 'nav.collaboration', 'link'], ['/app/members', 'nav.members', 'users'],
      ['/app/events', 'nav.events', 'calendar'], ['/app/inquiries', 'nav.inquiries', 'mail'], ['/app/chats', 'nav.chats', 'archive'], ['/app/wallet', 'nav.wallet', 'wallet'], ['/app/notifications', 'nav.notifications', 'bell'],
      ['/app/profile', 'nav.profile', 'user'], ['/app/settings', 'nav.settings', 'settings'], isAdmin() && ['/admin', 'nav.admin', 'shield'],
      ['/projects', 'nav.publicSite', 'external'], ['/developers', 'nav.developers', 'search'], ['/services', 'nav.services', 'code'],
    ].filter(Boolean);
  }
  if (isClient()) return [...shared, ['/client/chats', 'nav.chats', 'archive'], ['/client/settings', 'nav.settings', 'settings']];
  return [...shared, ['/', 'nav.home', 'home']];
}

function menuSheet(path) {
  const unread = currentStaff() ? myNotifications().filter((n) => !n.read).length : 0;
  // Admin pages are listed in full so they stay reachable without a sidebar.
  const admin = path.startsWith('/admin') ? [['/admin', 'admin.overview', 'home'], ['/admin/members', 'admin.members', 'users'], ['/admin/requests', 'admin.requests', 'mail'], ['/admin/withdrawals', 'admin.withdrawals', 'wallet'], ['/admin/content', 'admin.content', 'feed'], ['/admin/reports', 'admin.reports', 'flag'], ['/admin/announcements', 'admin.announcements', 'bell'], ['/admin/events', 'admin.events', 'calendar'], ['/admin/activity', 'admin.activity', 'shield']] : null;
  const grid = (items) => h('nav', { class: 'sheet-grid', 'aria-label': t('a11y.mainNav') }, items.map(([target, key, ic]) =>
    h('a', { href: `#${target}`, 'aria-current': path === target ? 'page' : null }, icon(ic, 20), h('span', null, t(key)),
      target === '/app/notifications' && unread > 0 && h('b', { class: 'count' }, num(unread)))));
  sheet(t('a11y.menu'), (close) => [
    admin && grid(admin),
    grid(menuItems()),
    h('div', { class: 'sheet-foot' }, currentUser()
      ? ui.button(t('action.logout'), { iconName: 'logout', onClick: () => { close(); signOut(); navigate('/'); ui.toast(t('toast.loggedOut')); } })
      : [ui.button(t('nav.login'), { href: '#/login' }), ui.button(t('nav.register'), { variant: 'primary', href: '#/register' })]),
  ]);
}

export function updateTabbar(path) {
  if (!bar.isConnected) document.body.append(bar);
  const me = currentUser();
  const [left, right, create] = currentStaff()
    ? [[['/app', 'nav.home', 'home'], ['/app/community', 'nav.community', 'feed']], [['/app/discussions', 'nav.discussions', 'chat']], ['fab.createShort', createSheet]]
    : isClient()
      ? [[['/client', 'nav.home', 'home'], ['/developers', 'nav.developers', 'search']], [['/client/requests', 'nav.inquiries', 'mail']], ['request.short', () => navigate('/client/new')]]
      : [[['/', 'nav.home', 'home'], ['/projects', 'nav.projects', 'folder']], [['/developers', 'nav.developers', 'search']], ['request.short', () => navigate(`/register?next=${encodeURIComponent('/client/new?team=1')}`)]];
  const elsewhere = ![...left, ...right].some(([target]) => isActive(path, target));
  bar.setAttribute('aria-label', t('a11y.mainNav'));
  fill(bar,
    left.map((item) => tab(path, item)),
    h('button', { type: 'button', class: 'tab-create', onclick: create[1] }, h('i', null, icon('plus', 20)), h('span', null, t(create[0]))),
    right.map((item) => tab(path, item)),
    h('button', { type: 'button', class: 'tab-menu', 'aria-current': elsewhere ? 'page' : null, 'aria-haspopup': 'dialog', onclick: () => menuSheet(path) },
      me ? ui.avatar(me, 24) : icon('menu', 22), h('span', null, t('a11y.menu'))));
}
