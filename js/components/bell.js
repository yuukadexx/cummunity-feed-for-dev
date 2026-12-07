// Navbar notifications: a numbered badge and a panel. The count follows every change to storage.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import * as ui from './ui.js';
import { t, ago, num } from '../i18n.js';
import { save, myNotifications, currentUser, isClient } from '../state.js';
import { navigate } from '../router.js';
import { noticePerson } from './domain.js';

export const categoryOf = (key) => {
  if (/chatMessage|requestMessage/.test(key)) return 'message';
  if (/nego|quoted/.test(key)) return 'offer';
  if (/paid|payment|withdraw|resolved|paySent|payRejected/i.test(key)) return 'payment';
  if (/rated|reviewed/.test(key)) return 'review';
  if (/order|inquiry|request|remind|collab|join/i.test(key)) return 'project';
  return 'community';
};
export const allPath = () => (isClient() ? '/client/notifications' : '/app/notifications');
const unread = () => myNotifications().filter((n) => !n.read).length;
const label = (n) => `${t('nav.notifications')} (${num(n)})`;

// One listener keeps every badge on screen current, however the data changed.
window.addEventListener('cfd:saved', () => {
  if (!currentUser()) return;
  const n = unread();
  for (const el of document.querySelectorAll('[data-bell-count]')) {
    el.textContent = n > 99 ? '99+' : num(n);
    el.hidden = !n;
    el.closest('button')?.setAttribute('aria-label', label(n));
  }
});

export function notificationBell() {
  const count = unread();
  const badge = h('span', { class: 'bell-count', 'data-bell-count': '', hidden: !count }, count > 99 ? '99+' : num(count));
  const panel = h('div', { class: 'bell-panel', hidden: true, role: 'dialog', 'aria-label': t('nav.notifications') });
  const button = h('button', { type: 'button', class: 'icon-btn bell', 'aria-label': label(count), 'aria-expanded': 'false' }, icon('bell'), badge);
  const wrap = h('div', { class: 'dropdown bell-wrap' }, button, panel);
  const outside = (e) => { if (!wrap.contains(e.target)) toggle(false); };

  function draw() {
    const list = myNotifications().slice(0, 8);
    const mark = (n) => { n.read = true; save(); };
    fill(panel,
      h('div', { class: 'bell-head' }, h('h2', null, t('nav.notifications')),
        unread() > 0 && h('button', { type: 'button', class: 'link-btn', onclick: () => { myNotifications().forEach((n) => { n.read = true; }); save(); draw(); } }, t('notif.markAll'))),
      list.length ? h('ul', { class: 'bell-list' }, list.map((n) => h('li', { class: n.read ? '' : 'is-unread' },
        h('button', { type: 'button', class: 'bell-item', onclick: () => { mark(n); toggle(false); navigate(n.link); } },
          h('span', { class: 'bell-cat' }, t(`notif.cat.${categoryOf(n.key)}`)),
          h('span', { class: 'small' }, t(n.key, { name: noticePerson(n).name })),
          h('span', { class: 'meta' }, ago(n.at), !n.read && h('span', { class: 'sr-only' }, ` — ${t('notif.unread')}`))),
        !n.read && ui.iconButton('check', t('notif.markRead'), (e) => { e?.stopPropagation(); mark(n); draw(); panel.querySelector('button')?.focus(); }))))
        : h('p', { class: 'sub small bell-empty' }, t('notif.empty')),
      h('button', { type: 'button', class: 'link-btn bell-all', onclick: () => { toggle(false); navigate(allPath()); } }, t('notif.seeAll')));
  }
  function toggle(open) {
    if (open) draw();
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    document[open ? 'addEventListener' : 'removeEventListener']('pointerdown', outside);
  }
  button.addEventListener('click', () => toggle(panel.hidden));
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { toggle(false); button.focus(); } });
  return wrap;
}
