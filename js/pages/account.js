// My profile editor and settings.
import { followStats } from '../components/follow.js';
import { isVerified } from '../verify.js';
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, catOptions, splitList } from '../components/domain.js';
import { t, tx, getLang, setLang, LANGS, LANG_NAMES } from '../i18n.js';
import { getTheme, setTheme, initTheme, getAccent, setAccent, ACCENTS } from '../theme.js';
import { save, currentUser, prefs, setPref, projectsOf, signOut, resetData } from '../state.js';
import { navigate, rerender } from '../router.js';

const group = (title, ...kids) => h('section', { class: 'form-section' }, h('h2', null, title), h('div', { class: 'form' }, kids));

/** Add/remove rows for experience and portfolio. columns: [key, label, props] */
export function repeater(items, columns, addLabel, blank) {
  const rows = items.map((x) => ({ source: x }));
  const list = h('div', { class: 'repeater' });
  function build(row) {
    row.inputs = Object.fromEntries(columns.map(([key, , props]) => [key, ui.input({ maxlength: 160, ...props, value: tx(row.source[key]) || (row.source[key] ?? '') })]));
    row.el = h('fieldset', { class: 'repeater-row' }, h('div', { class: 'form-row' }, columns.map(([key, label]) => ui.field(label, row.inputs[key]))),
      ui.button(t('action.remove'), { size: 'sm', variant: 'ghost', iconName: 'trash', onClick: () => { rows.splice(rows.indexOf(row), 1); row.el.remove(); } }));
    return row.el;
  }
  fill(list, rows.map(build));
  const el = h('div', { class: 'stack' }, list, h('div', null, ui.button(addLabel, { size: 'sm', iconName: 'plus', onClick: () => { const row = { source: { ...blank } }; rows.push(row); list.append(build(row)); row.el.querySelector('input').focus(); } })));
  // Unchanged translated values keep all three languages.
  el.value = () => rows.map((row) => {
    const out = { ...row.source };
    for (const [key] of columns) { const v = row.inputs[key].value.trim(); if (v !== String(tx(row.source[key]) || (row.source[key] ?? ''))) out[key] = v; }
    return out;
  }).filter((x) => tx(x.title));
  return el;
}

/** Pick a file and it is saved at once; no separate Save step. */
export function photoEditor(me, { cover = false } = {}) {
  const box = h('div', { class: 'avatar-editor' });
  const picker = (key, max) => {
    const input = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true', 'data-photo': key });
    input.addEventListener('change', async () => {
      if (!input.files[0]) return;
      try { me[key] = await ui.readImage(input.files[0], max); } catch { ui.toast(t('form.imageError'), 'danger'); return; }
      save(); draw(); ui.toast(t('toast.saved'));
    });
    return input;
  };
  function draw() {
    const avatarInput = picker('avatar', 240);
    const coverInput = picker('cover', 1200);
    fill(box, ui.avatar(me, 80),
      h('div', { class: 'row-actions' },
        ui.button(t('profile.changeAvatar'), { variant: 'primary', iconName: 'image', onClick: () => avatarInput.click() }),
        cover && ui.button(t('profile.changeCover'), { iconName: 'image', onClick: () => coverInput.click() }),
        me.avatar && ui.button(t('profile.removeAvatar'), { variant: 'ghost', onClick: () => { me.avatar = ''; save(); draw(); } }),
        cover && me.cover && ui.button(t('profile.removeCover'), { variant: 'ghost', onClick: () => { me.cover = ''; save(); draw(); } })),
      avatarInput, coverInput);
    document.querySelector('[data-me] .avatar')?.replaceWith(ui.avatar(me, 32));
    document.querySelector('.tab-menu .avatar')?.replaceWith(ui.avatar(me, 24));
  }
  draw();
  return box;
}

export function myProfile() {
  const me = currentUser();
  const f = {
    name: ui.input({ required: true, maxlength: 60, value: me.name }),
    role: ui.input({ required: true, maxlength: 60, value: tx(me.role) }),
    bio: ui.textarea({ maxlength: 600, value: tx(me.bio) }),
    spec: ui.select(catOptions('spec'), { value: me.spec }),
    years: ui.input({ type: 'number', min: 0, max: 60, value: me.years }),
    availability: ui.select(catOptions('availability'), { value: me.availability }),
    skills: ui.input({ maxlength: 200, value: me.skills.join(', ') }),
    email: ui.input({ type: 'email', maxlength: 120, value: me.contacts.email }),
    github: ui.input({ type: 'url', maxlength: 200, value: me.contacts.github }),
    linkedin: ui.input({ type: 'url', maxlength: 200, value: me.contacts.linkedin }),
    website: ui.input({ type: 'url', maxlength: 200, value: me.contacts.website }),
    visibility: ui.select([['public', t('profile.public')], ['private', t('profile.private')]], { value: me.visibility }),
  };
  const experience = repeater(me.experience, [['title', t('profile.expTitle')], ['org', t('profile.expOrg')], ['from', t('profile.expFrom'), { type: 'number', min: 1970, max: 2100 }], ['to', t('profile.expTo'), { type: 'number', min: 1970, max: 2100 }]], t('profile.addExperience'), { title: '', org: '', from: new Date().getFullYear(), to: null });
  const portfolio = repeater(me.portfolio, [['title', t('profile.workTitle')], ['desc', t('profile.workDesc')], ['url', 'URL', { type: 'url', maxlength: 200 }]], t('profile.addWork'), { title: '', desc: '', url: '' });
  const published = ['email', 'github', 'linkedin', 'website'].map((k) => ui.checkbox(t('profile.show', { field: k === 'website' ? t('contact.website') : { email: 'Email', github: 'GitHub', linkedin: 'LinkedIn' }[k] }), { value: k, checked: me.publish[k] }));

  const form = h('form', {
    class: 'editor', novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      if (!ui.validate(form)) return;
      for (const k of ['role', 'bio']) if (f[k].value.trim() !== tx(me[k])) me[k] = f[k].value.trim();
      Object.assign(me, {
        name: f.name.value.trim(), spec: f.spec.value, years: Math.max(0, Number(f.years.value) || 0), availability: f.availability.value,
        skills: splitList(f.skills.value), visibility: f.visibility.value,
        experience: experience.value().map((x) => ({ ...x, from: Number(x.from) || new Date().getFullYear(), to: Number(x.to) || null })),
        portfolio: portfolio.value(),
        contacts: { email: f.email.value.trim(), github: f.github.value.trim(), linkedin: f.linkedin.value.trim(), website: f.website.value.trim() },
        publish: Object.fromEntries(published.map((el) => { const box = el.querySelector('input'); return [box.value, box.checked]; })),
      });
      save(); ui.toast(t('toast.saved')); rerender();
    },
  },
    group(t('profile.identity'), h('div', { class: 'form-row' }, ui.field(t('contact.name'), f.name), ui.field(t('profile.role'), f.role)), ui.field(t('profile.about'), f.bio, { optional: true })),
    group(t('profile.expertise'), h('div', { class: 'form-row' }, ui.field(t('profile.specialization'), f.spec), ui.field(t('profile.availability'), f.availability)), h('div', { class: 'form-row' }, ui.field(t('profile.years'), f.years), ui.field(t('profile.skills'), f.skills, { hint: t('form.commaHint') }))),
    group(t('profile.experience'), experience),
    group(t('profile.portfolio'), portfolio, h('p', { class: 'sub small' }, t('profile.projectCount', { n: projectsOf(me.id).length }), ' ', h('a', { class: 'link', href: '#/app/projects' }, t('nav.myProjects')))),
    group(t('profile.links'), h('div', { class: 'form-row' }, ui.field('Email', f.email, { optional: true }), ui.field('GitHub', f.github, { optional: true })), h('div', { class: 'form-row' }, ui.field('LinkedIn', f.linkedin, { optional: true }), ui.field(t('contact.website'), f.website, { optional: true })), h('fieldset', { class: 'checks' }, h('legend', null, t('profile.publishLinks')), published)),
    group(t('profile.visibility'), ui.field(t('profile.visibility'), f.visibility, { hint: t('profile.visibilityHint') })),
    h('div', { class: 'form-actions sticky-actions' }, ui.button(t('action.save'), { variant: 'primary', type: 'submit' })));

  return h('div', { class: 'page narrow' }, pageHead(t('nav.profile'), t('profile.editLead'), ui.button(t('profile.viewPublic'), { iconName: 'external', href: `#/developers/${me.id}` })), followStats(me), photoEditor(me, { cover: true }), form);
}

function radios(name, options, current, onPick) {
  return h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': name }, options.map(([value, label]) => h('label', null,
    h('input', { type: 'radio', name, value, checked: value === current, onchange: () => onPick(value) }), h('span', null, label))));
}
/** Re-draw and put keyboard focus back on the control that was used. */
const redraw = (name, value) => { rerender(); document.querySelector(`input[name="${name}"][value="${value}"]`)?.focus(); };

export function accentPicker() {
  const SWATCH = { teal: '#14B8A6', blue: '#3B82F6', orange: '#EA6A1F', mono: 'var(--text)' };
  const box = h('div', { class: 'swatches', role: 'group', 'aria-label': t('settings.accent') });
  fill(box, ACCENTS.map((name) => h('button', { type: 'button', 'data-accent-pick': name, 'aria-pressed': String(name === getAccent()), onclick: () => {
    setAccent(name);
    box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.accentPick === name)));
  } }, h('i', { style: `background:${SWATCH[name]}` }), t(`accent.${name}`))));
  return box;
}

export function settings() {
  const me = currentUser();
  const p = prefs();
  const block = (title, desc, ...kids) => h('section', { class: 'setting' }, h('div', null, h('h2', null, title), desc && h('p', { class: 'sub small' }, desc)), h('div', { class: 'stack' }, kids));
  const switchRow = (label, checked, onChange) => ui.checkbox(label, { checked, role: 'switch', class: 'switch', onchange: (e) => { onChange(e.target.checked); ui.toast(t('toast.saved')); } });
  const themeName = t('settings.appearance');
  const langName = t('settings.language');
  return h('div', { class: 'page narrow' },
    pageHead(t('nav.settings'), t('settings.lead')),
    block(t('settings.account'), t('settings.accountDesc'),
      h('dl', { class: 'facts facts-inline' }, h('div', null, h('dt', null, t('contact.name')), h('dd', null, me.name)), h('div', null, h('dt', null, 'Email'), h('dd', null, me.contacts.email || '—', ' ', ui.badge(t(isVerified(me) ? 'verify.verified' : 'verify.unverified'), isVerified(me) ? 'success' : 'warning')))),
      h('div', { class: 'row-actions' }, ui.button(t('profile.edit'), { href: '#/app/profile' }), ui.button(t('verify.changeEmail'), { href: '#/verify' }), ui.button(t('action.logout'), { iconName: 'logout', onClick: () => { signOut(); navigate('/'); ui.toast(t('toast.loggedOut')); } }))),
    block(themeName, t('settings.appearanceDesc'), radios(themeName, ['dark', 'light', 'system'].map((m) => [m, t(`theme.${m}`)]), getTheme(), (v) => { setTheme(v); redraw(themeName, v); }), h('p', { class: 'meta' }, t('settings.accent')), accentPicker()),
    block(langName, t('settings.languageDesc'), radios(langName, LANGS.map((l) => [l, LANG_NAMES[l]]), getLang(), (v) => { setLang(v); redraw(t('settings.language'), v); })),
    block(t('nav.notifications'), t('settings.notifDesc'), ['community', 'discussions', 'projects', 'events'].map((k) => switchRow(t(`settings.notif.${k}`), p[k], (on) => setPref(k, on)))),
    block(t('settings.privacy'), t('settings.privacyDesc'),
      switchRow(t('settings.publicProfile'), me.visibility === 'public', (on) => { me.visibility = on ? 'public' : 'private'; save(); }),
      switchRow(t('settings.publicPortfolio'), me.portfolioVisible, (on) => { me.portfolioVisible = on; save(); })),
    block(t('settings.data'), t('settings.dataDesc'),
      h('div', null, ui.button(t('settings.reset'), { variant: 'danger', onClick: () => ui.confirmDialog(t('confirm.reset'), t('settings.reset'), () => { resetData(); initTheme(); navigate('/'); ui.toast(t('toast.reset')); }) }))));
}
