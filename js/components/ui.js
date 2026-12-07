// Reusable, domain-agnostic UI components.
import { h, fill, safeUrl } from './dom.js';
import { icon } from './icons.js';
import { t, num } from '../i18n.js';

let seq = 0;
export const uid = (p = 'u') => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export function button(label, { variant = 'secondary', size, iconName, href, onClick, type = 'button', ...rest } = {}) {
  const cls = ['btn', `btn-${variant}`, size && `btn-${size}`].filter(Boolean).join(' ');
  const body = [iconName && icon(iconName, 16), label && h('span', null, label)];
  if (href) return h('a', { class: cls, href, onclick: onClick, ...(/^https?:/.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {}), ...rest }, body);
  return h('button', { class: cls, type, onclick: onClick, ...rest }, body);
}

export const iconButton = (name, label, onClick, props = {}) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, 'data-tip': label, onclick: onClick, ...props }, icon(name));

export function field(label, control, { hint, optional } = {}) {
  const id = control.id || (control.id = uid('f'));
  const error = h('p', { class: 'field-error', id: `${id}-err`, hidden: true });
  control.setAttribute('aria-describedby', `${id}-err`);
  return h('div', { class: 'field' },
    h('label', { for: id }, label, optional && h('span', { class: 'meta' }, ` (${t('form.optional')})`)),
    control, hint && h('p', { class: 'meta' }, hint), error);
}

export const input = (props = {}) => h('input', { class: 'input', type: 'text', ...props });
export const textarea = (props = {}) => { const { value, ...rest } = props; const el = h('textarea', { class: 'input', rows: 4, ...rest }); if (value) el.value = value; return el; };
/** options: [value, label][] */
export const select = (options, props = {}) => h('select', { class: 'input select', ...props }, options.map(([v, l]) => h('option', { value: v }, l)));
export const checkbox = (label, props = {}) => h('label', { class: 'check' }, h('input', { type: 'checkbox', ...props }), h('span', null, label));

/** Validates [required], email and url inputs with translated messages. */
export function validate(form) {
  let first = null;
  for (const el of form.querySelectorAll('input, textarea, select')) {
    const err = el.id && form.querySelector(`#${el.id}-err`);
    if (!err) continue;
    const v = el.value.trim();
    let msg = '';
    if (el.required && !v) msg = t('form.required');
    else if (v && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = t('form.email');
    else if (v && el.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) msg = t('form.url');
    err.textContent = msg;
    err.hidden = !msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg && !first) first = el;
  }
  first?.focus();
  first?.scrollIntoView?.({ block: 'center' });
  if (first) toast(t('form.incomplete'), 'danger');
  return !first;
}

export function toast(message, type = 'success') {
  const root = document.getElementById('toasts');
  const el = h('div', { class: `toast toast-${type}` }, icon(type === 'danger' ? 'x' : 'check', 16), h('span', null, message));
  root.append(el);
  while (root.children.length > 3) root.firstChild.remove();
  setTimeout(() => el.remove(), 3800);
}

/** Native <dialog>: focus trapping and Escape come from the browser. */
export function modal(title, build, { wide, className } = {}) {
  const opener = document.activeElement;
  const dlg = h('dialog', { class: ['modal', wide && 'modal-wide', className].filter(Boolean).join(' '), 'aria-label': title });
  const close = () => dlg.close();
  dlg.addEventListener('close', () => { dlg.remove(); if (opener?.isConnected) opener.focus(); });
  dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) close(); });
  dlg.append(h('div', { class: 'modal-box' },
    h('header', { class: 'modal-head' }, h('h2', null, title), iconButton('x', t('action.close'), close, { 'data-tip': null })),
    h('div', { class: 'modal-body' }, build(close))));
  document.body.append(dlg);
  dlg.showModal();
  return close;
}

export function formModal(title, fields, submitLabel, onSubmit, opts) {
  return modal(title, (close) => {
    const form = h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (validate(form) && onSubmit(form) !== false) close(); } },
      fields, h('div', { class: 'form-actions' }, button(t('action.cancel'), { variant: 'ghost', onClick: close }), button(submitLabel, { variant: 'primary', type: 'submit' })));
    return form;
  }, opts);
}

export function confirmDialog(message, confirmLabel, onConfirm) {
  modal(t('confirm.title'), (close) => [
    h('p', { class: 'sub' }, message),
    h('div', { class: 'form-actions' }, button(t('action.cancel'), { variant: 'ghost', onClick: close }),
      button(confirmLabel, { variant: 'danger', onClick: () => { close(); onConfirm(); } })),
  ]);
}

/** Tabs as a filter control. items: [value, label, count?][] */
export function tabs(items, active, onChange, label) {
  const list = h('div', { class: 'tabs', role: 'tablist', 'aria-label': label || t('a11y.tabs') });
  const buttons = items.map(([value, text, count]) => h('button', {
    type: 'button', role: 'tab', class: 'tab', 'data-value': value,
    'aria-selected': String(value === active), tabindex: value === active ? '0' : '-1',
    onclick: () => choose(value),
  }, text, count ? h('span', { class: 'tab-count' }, num(count)) : null));
  function choose(value) {
    for (const b of buttons) { const on = b.dataset.value === value; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; }
    onChange(value);
  }
  list.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = buttons.indexOf(document.activeElement);
    const next = buttons[(i + step + buttons.length) % buttons.length];
    next.focus(); choose(next.dataset.value);
  });
  fill(list, buttons);
  return list;
}

/** items: [{label, onClick, iconName, danger}] */
export function dropdown(trigger, items, label) {
  const menu = h('div', { class: 'menu', hidden: true });
  const btn = h('button', { type: 'button', class: typeof trigger === 'string' ? 'icon-btn' : 'menu-trigger', 'aria-label': label, 'aria-expanded': 'false' }, typeof trigger === 'string' ? icon(trigger) : trigger);
  const wrap = h('div', { class: 'dropdown' }, btn, menu);
  const outside = (e) => { if (!wrap.contains(e.target)) toggle(false); };
  function toggle(open) {
    menu.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    document[open ? 'addEventListener' : 'removeEventListener']('pointerdown', outside);
  }
  fill(menu, items.filter(Boolean).map((it) => h('button', {
    type: 'button', class: `menu-item${it.danger ? ' is-danger' : ''}${it.active ? ' is-active' : ''}`, 'aria-pressed': it.active === undefined ? null : String(it.active),
    onclick: () => { toggle(false); btn.focus(); it.onClick(); },
  }, it.flag, it.iconName && icon(it.iconName, 16), h('span', null, it.label), it.active && icon('check', 14))));
  btn.addEventListener('click', () => { toggle(menu.hidden); if (!menu.hidden) menu.querySelector('button')?.focus(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); btn.focus(); } });
  wrap.addEventListener('focusout', (e) => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) toggle(false); });
  return wrap;
}

export const badge = (text, tone = 'neutral') => h('span', { class: `badge badge-${tone}` }, text);

/** Technology list shown as quiet text chips, capped so rows stay readable. */
export function tags(list, max = 99, onPick) {
  const rest = list.length - max;
  return h('ul', { class: 'tags' }, list.slice(0, max).map((x) => h('li', null, onPick ? h('button', { type: 'button', class: 'tag', onclick: () => onPick(x) }, x) : h('span', { class: 'tag' }, x))),
    rest > 0 && h('li', null, h('span', { class: 'tag tag-more', title: list.slice(max).join(', ') }, `+${num(rest)}`)));
}

export function avatar(person, size = 36) {
  const name = person?.name || '?';
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  const style = `--size:${size}px;--hue:${hue}`;
  if (person?.avatar && safeUrl(person.avatar)) return h('img', { class: 'avatar', style, src: person.avatar, alt: '', loading: 'lazy' });
  return h('span', { class: 'avatar', style, 'aria-hidden': 'true' }, initials);
}

export function search(placeholder, value, onInput) {
  let timer;
  const el = input({ type: 'search', value, placeholder, 'aria-label': placeholder, oninput: () => { clearTimeout(timer); timer = setTimeout(() => onInput(el.value.trim()), 160); } });
  return h('div', { class: 'search' }, icon('search', 16), el);
}

export const empty = (title, text, action) => h('div', { class: 'empty' }, h('h3', null, title), text && h('p', { class: 'sub' }, text), action);
export const loading = (text) => h('div', { class: 'loading' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('span', null, text || t('state.loading')));

export function pagination(page, pages, onPage) {
  if (pages <= 1) return null;
  return h('nav', { class: 'pagination', 'aria-label': t('a11y.pagination') },
    button(t('action.prev'), { size: 'sm', iconName: 'left', disabled: page <= 1, onClick: () => onPage(page - 1) }),
    h('span', { class: 'meta' }, t('page.of', { page: num(page), pages: num(pages) })),
    button(t('action.next'), { size: 'sm', iconName: 'right', disabled: page >= pages, onClick: () => onPage(page + 1) }));
}

/** Paged list region: call .update() whenever filters change. */
export function pagedList({ getItems, renderItem, perPage = 9, className, emptyState, countLabel }) {
  let page = 1;
  const count = h('p', { class: 'meta result-count', role: 'status' });
  const list = h('ul', { class: className });
  const slot = h('div');
  const pager = h('div');
  const el = h('div', { class: 'paged' }, countLabel && count, list, slot, pager);
  function draw() {
    const items = getItems();
    const pages = Math.max(1, Math.ceil(items.length / perPage));
    page = Math.min(page, pages);
    if (countLabel) count.textContent = t(countLabel, { n: num(items.length) });
    list.hidden = !items.length;
    fill(list, items.slice((page - 1) * perPage, page * perPage).map((x) => h('li', null, renderItem(x))));
    fill(slot, !items.length && (emptyState ? emptyState() : empty(t('empty.results'), t('empty.resultsHint'))));
    fill(pager, pagination(page, pages, (p) => { page = p; draw(); el.scrollIntoView({ block: 'start' }); }));
  }
  el.update = (reset = true) => { if (reset) page = 1; draw(); };
  draw();
  return el;
}

/** Downscale an uploaded image so it fits comfortably in localStorage. */
export function readImage(file, max = 1000) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpe?g|webp|gif)$/.test(file.type) || file.size > 8e6) { reject(new Error('type')); return; }
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function imageField(label, current, max) {
  let value = current || '';
  const status = h('div', { class: 'image-field' });
  const file = h('input', { type: 'file', class: 'input', accept: 'image/png,image/jpeg,image/webp,image/gif' });
  function preview() {
    fill(status, value && [h('img', { src: value, alt: t('form.imagePreview') }), button(t('action.removeImage'), { size: 'sm', onClick: () => { value = ''; file.value = ''; preview(); } })]);
  }
  file.addEventListener('change', async () => {
    fill(status, loading(t('state.processing')));
    try { value = await readImage(file.files[0], max); } catch { toast(t('form.imageError'), 'danger'); }
    preview();
  });
  preview();
  const wrap = field(label, file, { optional: true, hint: t('form.imageHint') });
  wrap.append(status);
  wrap.value = () => value;
  return wrap;
}

export async function copyLink(hash) {
  const url = location.href.split('#')[0] + '#' + hash;
  try { await navigator.clipboard.writeText(url); toast(t('toast.copied')); }
  catch { modal(t('action.share'), () => field(t('share.manual'), input({ value: url, readOnly: true, onfocus: (e) => e.target.select() }))); }
}
