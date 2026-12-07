// Floating buttons at the bottom right: quick create and back to top.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import { postForm } from './domain.js';
import { t } from '../i18n.js';
import { currentUser, isAdmin, isClient } from '../state.js';
import { navigate, rerender, match } from '../router.js';
import { isVerified } from '../verify.js';

const top = h('button', { type: 'button', class: 'fab-btn', hidden: true, onclick: () => {
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
} }, icon('up', 20));
const menu = h('div', { class: 'fab-menu', hidden: true });
const main = h('button', { type: 'button', class: 'fab-btn fab-main', 'aria-expanded': 'false', onclick: () => open(menu.hidden) }, icon('plus', 24));
const box = h('div', { class: 'fab' }, top, menu, main);

function open(on) {
  menu.hidden = !on;
  main.setAttribute('aria-expanded', String(on));
}

const newPost = () => postForm(null, () => (match().path === '/app/community' ? rerender() : navigate('/app/community')));

export function actions() {
  if (!isVerified()) return [['mail', 'verify.title', () => navigate('/verify')]];
  if (isClient()) return [['mail', 'request.cta', () => navigate('/client/new')]];
  return [
    ['feed', 'post.create', newPost],
    ['chat', 'discussion.create', () => navigate('/app/discussions?new=1')],
    ['folder', 'project.new', () => navigate('/app/projects/new')],
    ['link', 'collab.create', () => navigate('/app/collaboration?new=1')],
    isAdmin() && ['users', 'admin.newAccount', () => navigate('/admin/members?new=1')],
  ].filter(Boolean);
}

export function updateFab(path) {
  if (!box.isConnected) document.body.append(box);
  open(false);
  const editing = /\/(new|edit)$|\/profile$/.test(path);
  document.body.classList.toggle('has-sticky-actions', editing);
  main.hidden = !currentUser() || editing || /^\/(login|register|join)$/.test(path);
  main.setAttribute('aria-label', t('fab.create'));
  top.setAttribute('aria-label', t('fab.top'));
  if (!main.hidden) fill(menu, actions().map(([ic, key, run]) => h('button', { type: 'button', class: 'fab-item', onclick: () => { open(false); run(); } }, h('span', null, t(key)), icon(ic, 18))));
}

window.addEventListener('scroll', () => { top.hidden = window.scrollY < 320; }, { passive: true });
document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) open(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { open(false); main.focus(); } });
