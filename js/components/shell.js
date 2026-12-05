import { h } from './dom.js';
import { icon, logo } from './icons.js';
import * as ui from './ui.js';
import { t, setLang, getLang, LANGS, LANG_NAMES, num } from '../i18n.js';
import { getTheme, setTheme } from '../theme.js';
import { currentUser, isAdmin, isClient, signOut, myNotifications } from '../state.js';
import { navigate, rerender } from '../router.js';

const brand = (href = '#/') => h('a', { class: 'brand', href, 'aria-label': 'CFD — Community Feed for Developers' }, logo(), h('span', null, 'CFD'));

// Changing language redraws the page, so ask first if a form has unsaved typing.
document.addEventListener('input', (e) => { if (e.target.closest?.('main form:not([role=search])')) e.target.dataset.dirty = '1'; });
function switchLang(next) {
  if (next === getLang()) return;
  const apply = () => { setLang(next); rerender(); };
  if (document.querySelector('main [data-dirty]')) ui.confirmDialog(t('confirm.langDraft'), t('action.changeLanguage'), apply);
  else apply();
}

const langMenu = () => ui.dropdown(h('span', { class: 'menu-label' }, icon('globe', 17), h('span', null, getLang().toUpperCase())),
  LANGS.map((l) => ({ label: LANG_NAMES[l], active: l === getLang(), onClick: () => switchLang(l) })), t('settings.language'));

const themeIcons = { dark: 'moon', light: 'sun', system: 'monitor' };
function themeMenu() {
  const menu = ui.dropdown(h('span', { class: 'menu-label' }, icon(themeIcons[getTheme()], 17)),
    ['light', 'dark', 'system'].map((m) => ({ label: t(`theme.${m}`), iconName: themeIcons[m], active: m === getTheme(), onClick: () => {
      setTheme(m);
      const next = themeMenu();
      menu.replaceWith(next);
      next.querySelector('button').focus();
      const radio = document.querySelector(`.segmented input[value="${m}"]`);
      if (radio) radio.checked = true;
    } })), t('settings.appearance'));
  return menu;
}

const navLink = (path, current, children, extra = {}) => {
  const active = path === '/' || path === '/app' || path === '/admin' ? current === path : current === path || current.startsWith(path + '/');
  return h('a', { href: `#${path}`, 'aria-current': active ? 'page' : null, ...extra }, children);
};

function drawer(label, content) {
  const open = () => {
    ui.modal(label, (close) => {
      const body = content();
      body.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
      return body;
    });
    document.querySelector('dialog.modal:last-of-type')?.classList.add('drawer');
  };
  return ui.iconButton('menu', t('a11y.menu'), open, { class: 'icon-btn menu-toggle', 'data-tip': null });
}

const skip = () => h('button', { type: 'button', class: 'skip', onclick: () => document.getElementById('main').focus() }, t('a11y.skip'));

const logout = () => { signOut(); navigate('/'); ui.toast(t('toast.loggedOut')); };

export function publicShell(content, path) {
  const me = currentUser();
  const items = [['/', 'nav.home'], ['/projects', 'nav.projects'], ['/developers', 'nav.developers'], ['/services', 'nav.services'], ['/about', 'nav.about']];
  const links = () => items.map(([p, k]) => navLink(p, path, t(k)));
  const accountMenu = () => {
    const wrap = ui.dropdown(ui.avatar(me, 32), [
      { label: t('client.myRequests'), iconName: 'mail', onClick: () => navigate('/client') },
      { label: t('nav.settings'), iconName: 'settings', onClick: () => navigate('/client/settings') },
      { label: t('action.logout'), iconName: 'logout', onClick: logout },
    ], t('a11y.account'));
    wrap.dataset.me = '';
    return wrap;
  };
  const auth = () => (!me
    ? [ui.button(t('nav.login'), { variant: 'ghost', size: 'sm', href: '#/login' }), ui.button(t('nav.register'), { variant: 'primary', size: 'sm', href: '#/register' })]
    : isClient()
      ? [ui.button(t('client.myRequests'), { variant: 'primary', size: 'sm', href: '#/client' })]
      : [ui.button(t('nav.workspace'), { variant: 'primary', size: 'sm', href: '#/app' })]);
  return [
    skip(),
    h('header', { class: 'site-header' }, h('div', { class: 'wrap site-header-in' },
      brand(), h('nav', { class: 'site-nav', 'aria-label': t('a11y.mainNav') }, links()),
      h('div', { class: 'header-tools' }, langMenu(), themeMenu(), h('div', { class: 'header-auth' }, auth()), isClient() && accountMenu(),
        drawer(t('a11y.menu'), () => h('nav', { class: 'drawer-nav' }, links(), h('div', { class: 'drawer-auth' }, auth())))))),
    h('main', { id: 'main', class: 'site-main', tabindex: '-1' }, content),
    h('footer', { class: 'site-footer' }, h('div', { class: 'wrap footer-in' },
      h('div', { class: 'footer-brand' }, brand(), h('p', { class: 'sub small' }, 'Connect. Share. Build Together.')),
      h('nav', { 'aria-label': t('footer.explore') }, h('h4', null, t('footer.explore')), h('a', { href: '#/projects' }, t('nav.projects')), h('a', { href: '#/developers' }, t('nav.developers')), h('a', { href: '#/services' }, t('nav.services'))),
      h('nav', { 'aria-label': t('footer.community') }, h('h4', null, t('footer.community')), h('a', { href: '#/about' }, t('nav.about')), h('a', { href: '#/register' }, t('nav.register')), h('a', { href: '#/login' }, t('nav.login'))),
      h('p', { class: 'meta footer-note' }, t('footer.demo')))),
  ];
}

const APP_NAV = [['/app', 'nav.overview', 'home'], ['/app/community', 'nav.community', 'feed'], ['/app/discussions', 'nav.discussions', 'chat'], ['/app/projects', 'nav.myProjects', 'folder'], ['/app/collaboration', 'nav.collaboration', 'link'], ['/app/members', 'nav.members', 'users'], ['/app/events', 'nav.events', 'calendar'], ['/app/inquiries', 'nav.inquiries', 'mail'], ['/app/notifications', 'nav.notifications', 'bell']];
const ACCOUNT_NAV = [['/app/profile', 'nav.profile', 'user'], ['/app/settings', 'nav.settings', 'settings']];
const ADMIN_NAV = [['/admin', 'admin.overview', 'home'], ['/admin/members', 'admin.members', 'users'], ['/admin/requests', 'admin.requests', 'mail'], ['/admin/content', 'admin.content', 'feed'], ['/admin/reports', 'admin.reports', 'flag'], ['/admin/announcements', 'admin.announcements', 'bell'], ['/admin/events', 'admin.events', 'calendar'], ['/admin/activity', 'admin.activity', 'shield']];

function userMenu(me) {
  const wrap = ui.dropdown(ui.avatar(me, 32), [
    { label: t('nav.profile'), iconName: 'user', onClick: () => navigate('/app/profile') },
    { label: t('nav.settings'), iconName: 'settings', onClick: () => navigate('/app/settings') },
    { label: t('action.logout'), iconName: 'logout', onClick: logout },
  ], t('a11y.account'));
  wrap.dataset.me = '';
  return wrap;
}

export function appShell(content, path, area) {
  const me = currentUser();
  const unread = myNotifications().filter((n) => !n.read).length;
  const link = ([p, key, ic]) => navLink(p, path, [icon(ic, 17), h('span', null, t(key)), p === '/app/notifications' && unread > 0 && h('span', { class: 'count' }, num(unread))], { class: 'side-link' });
  const nav = () => h('nav', { class: 'side-nav', 'aria-label': t('a11y.mainNav') },
    area === 'admin'
      ? [ADMIN_NAV.map(link), h('hr'), link(['/app', 'nav.backToWorkspace', 'left'])]
      : [APP_NAV.map(link), h('hr'), ACCOUNT_NAV.map(link), isAdmin() && link(['/admin', 'nav.admin', 'shield'])],
    h('hr'), link(['/projects', 'nav.publicSite', 'external']));
  return [
    skip(),
    h('div', { class: 'app' },
      h('aside', { class: 'sidebar' }, brand('#/app'), area === 'admin' && h('p', { class: 'area-label' }, t('nav.admin')), nav()),
      h('div', { class: 'app-col' },
        h('header', { class: 'topbar' },
          drawer(t('a11y.menu'), nav), h('span', { class: 'topbar-brand' }, brand('#/app')),
          h('form', { class: 'topbar-search', role: 'search', onsubmit: (e) => { e.preventDefault(); navigate(`/projects?q=${encodeURIComponent(e.target.q.value.trim())}`); } },
            h('div', { class: 'search' }, icon('search', 16), ui.input({ type: 'search', name: 'q', placeholder: t('projects.search'), 'aria-label': t('projects.search') }))),
          h('div', { class: 'header-tools' }, langMenu(), themeMenu(),
            h('a', { class: 'icon-btn bell', href: '#/app/notifications', 'aria-label': `${t('nav.notifications')} (${num(unread)})`, 'data-tip': t('nav.notifications') }, icon('bell'), unread > 0 && h('span', { class: 'dot' })),
            userMenu(me))),
        h('main', { id: 'main', class: 'app-main', tabindex: '-1' }, content))),
  ];
}
