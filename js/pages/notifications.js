// Notifications grouped by date.
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, noticePerson } from '../components/domain.js';
import { t, ago, date, num } from '../i18n.js';
import { save, myNotifications } from '../state.js';
import { navigate, rerender } from '../router.js';
import { isClient } from '../state.js';
import { categoryOf } from '../components/bell.js';

let tab = 'all';
const TABS = ['all', 'unread', 'mentions', 'community', 'projects', 'events'];
const inTab = (n, k) => k === 'all' || (k === 'unread' ? !n.read : n.type === k);

function groupLabel(iso) {
  const day = (d) => new Date(d).setHours(0, 0, 0, 0);
  const diff = Math.round((day(Date.now()) - day(iso)) / 864e5);
  if (diff <= 0) return t('time.today');
  if (diff === 1) return t('time.yesterday');
  return date(iso, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function notifications() {
  const all = myNotifications();
  const unread = all.filter((n) => !n.read).length;
  const body = h('div');
  function draw() {
    const rows = all.filter((n) => inTab(n, tab));
    if (!rows.length) { fill(body, ui.empty(t('notif.empty'), t('notif.emptyHint'))); return; }
    const groups = new Map();
    for (const n of rows) { const k = groupLabel(n.at); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
    fill(body, [...groups].map(([label, items]) => h('section', { class: 'notif-group' }, h('h2', null, label),
      h('ul', { class: 'rows' }, items.map((n) => h('li', { class: n.read ? 'notif' : 'notif is-unread' },
        ui.avatar(noticePerson(n), 34),
        h('button', { type: 'button', class: 'notif-main', onclick: () => { n.read = true; save(); navigate(n.link); } },
          h('span', { class: 'small' }, t(n.key, { name: noticePerson(n).name })),
          h('span', { class: 'meta' }, `${t(`notif.cat.${categoryOf(n.key)}`)} · `, ago(n.at), !n.read && h('span', { class: 'sr-only' }, ` — ${t('notif.unread')}`))),
        !n.read && ui.iconButton('check', t('notif.markRead'), () => { n.read = true; save(); rerender(); })))))));
  }
  draw();
  return h('div', { class: isClient() ? 'wrap narrow page' : 'page reading' },
    pageHead(t('nav.notifications'), t('notif.lead', { n: num(unread) }), unread > 0 && ui.button(t('notif.markAll'), { iconName: 'check', onClick: () => { all.forEach((n) => { n.read = true; }); save(); ui.toast(t('toast.saved')); rerender(); } })),
    ui.tabs(TABS.filter((k) => !isClient() || ['all', 'unread', 'projects'].includes(k)).map((k) => [k, t(`notif.tab.${k}`), k === 'unread' ? unread : 0]), tab, (v) => { tab = v; draw(); }, t('nav.notifications')),
    body);
}
