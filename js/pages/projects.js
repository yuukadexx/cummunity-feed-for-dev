// Public gallery, project detail, workspace management and editor.
import { repeater } from './account.js';
import { stars, noRating } from '../components/rating.js';
import { featureList } from '../components/work.js';
import { h, fill } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { cover } from '../components/cover.js';
import { projectTile, pageHead, section, backLink, displayPerson, personLink, catLabel, catOptions, uniq, splitList, matches, memberOptions, reportDialog, CATS } from '../components/domain.js';
import { t, tx, num, date } from '../i18n.js';
import { db, save, byId, member, currentUser, publishedProjects, canSeeProject, currentStaff, canSeeProfile, newId, notify, removeItem } from '../state.js';
import { navigate, rerender } from '../router.js';

const filters = { q: '', category: '', tech: '', sort: 'recent' };

export function gallery(_, query) {
  // A link with ?q or ?tech starts from a clean slate, not from earlier filters.
  if (query.q !== undefined || query.tech) Object.assign(filters, { q: query.q || '', category: '', tech: query.tech || '' });
  const all = publishedProjects();
  const list = ui.pagedList({
    perPage: 9, className: 'gallery', countLabel: 'projects.count', renderItem: projectTile,
    getItems: () => all
      .filter((p) => (!filters.category || p.category === filters.category) && (!filters.tech || p.stack.includes(filters.tech)) && matches(filters.q, p.title, tx(p.summary), p.stack, displayPerson(p.ownerId).name))
      .sort((a, b) => (filters.sort === 'name' ? a.title.localeCompare(b.title) : b.updatedAt.localeCompare(a.updatedAt))),
  });
  const set = (k) => (v) => { filters[k] = v; list.update(); };
  return h('div', { class: 'wrap page' },
    pageHead(t('projects.title'), t('projects.lead'), currentStaff() && ui.button(t('project.new'), { variant: 'primary', iconName: 'plus', href: '#/app/projects/new' })),
    ui.tabs([['', t('filter.all')], ...CATS.project.map((c) => [c, catLabel('project', c)])], filters.category, set('category'), t('form.category')),
    h('div', { class: 'toolbar' },
      ui.search(t('projects.search'), filters.q, set('q')),
      ui.select([['', t('filter.allTech')], ...uniq(all.flatMap((p) => p.stack)).map((x) => [x, x])], { value: filters.tech, 'aria-label': t('filter.tech'), onchange: (e) => set('tech')(e.target.value) }),
      ui.select([['recent', t('sort.recent')], ['name', t('sort.name')]], { value: filters.sort, 'aria-label': t('sort.label'), onchange: (e) => set('sort')(e.target.value) })),
    list);
}

/** Tiny README renderer: ## headings, - lists, paragraphs. Output is DOM nodes only. */
function readme(text) {
  const out = [];
  let list = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('- ')) { if (!list) out.push(list = h('ul')); list.append(h('li', null, line.slice(2))); continue; }
    list = null;
    if (/^#{1,3}\s/.test(line)) out.push(h('h4', null, line.replace(/^#+\s/, '')));
    else if (line.trim()) out.push(h('p', null, line));
  }
  return out;
}

export function projectDetail({ id }) {
  const p = byId('projects', id);
  if (!canSeeProject(p)) return h('div', { class: 'wrap page' }, ui.empty(t('project.unavailable'), t('project.unavailableText'), ui.button(t('home.allProjects'), { href: '#/projects' })));
  const me = currentUser();
  const owner = member(p.ownerId);
  const mine = me?.id === p.ownerId;
  const others = publishedProjects().filter((x) => x.ownerId === p.ownerId && x.id !== p.id).slice(0, 3);
  const people = [p.ownerId, ...p.contributors];

  return h('article', { class: 'wrap page project' },
    backLink('#/projects', t('home.allProjects')),
    h('header', { class: 'project-head' },
      h('div', null,
        h('div', { class: 'title-row' }, h('h1', null, p.title), p.visibility === 'draft' && ui.badge(t('project.draft'), 'warning')),
        h('p', { class: 'lead' }, tx(p.summary))),
      h('div', { class: 'page-actions' },
        p.demo && ui.button(t('project.demo'), { variant: 'primary', iconName: 'external', href: p.demo }),
        p.repo && ui.button(t('project.repo'), { iconName: 'code', href: p.repo }),
        ui.iconButton('share', t('action.share'), () => ui.copyLink(`/projects/${p.id}`)),
        mine && ui.button(t('action.edit'), { iconName: 'edit', href: `#/app/projects/${p.id}/edit` }),
        currentStaff() && !mine && ui.iconButton('flag', t('action.report'), () => reportDialog('project', p.id)))),
    h('div', { class: 'project-hero' }, cover(p, t('project.coverAlt', { name: p.title }), 'meet')),
    h('div', { class: 'detail' },
      h('div', { class: 'detail-main' },
        h('section', { class: 'prose' }, h('h2', null, t('project.about')), h('p', { class: 'pre-line' }, tx(p.description))),
        tx(p.purpose) && h('section', { class: 'prose' }, h('h2', null, t('work.purpose')), h('p', { class: 'pre-line' }, tx(p.purpose))),
        p.features?.length > 0 && h('section', null, h('h2', null, t('work.features')), featureList(p.features)),
        tx(p.readme) && h('section', { class: 'prose readme' }, h('h2', null, 'README'), readme(tx(p.readme))),
        h('section', null, h('div', { class: 'section-head' }, h('h2', null, t('project.updates')), mine && ui.button(t('project.addUpdate'), { size: 'sm', iconName: 'plus', onClick: () => addUpdate(p) })),
          p.updates.length ? h('ol', { class: 'timeline' }, p.updates.map((u) => h('li', null, h('time', { class: 'meta', datetime: u.at }, date(u.at)), h('p', { class: 'pre-line' }, tx(u.text))))) : h('p', { class: 'sub' }, t('project.noUpdates')))),
      h('aside', { class: 'detail-aside' },
        h('dl', { class: 'facts' },
          h('div', null, h('dt', null, t('rating.label')), h('dd', null, p.sampleRating ? stars(p.sampleRating, { sample: true }) : noRating())),
          h('div', null, h('dt', null, t('form.category')), h('dd', null, catLabel('project', p.category))),
          h('div', null, h('dt', null, t('project.status')), h('dd', null, catLabel('status', p.status))),
          h('div', null, h('dt', null, t('project.updated')), h('dd', null, date(p.updatedAt))),
          h('div', null, h('dt', null, t('project.stack')), h('dd', null, ui.tags(p.stack, 12, (x) => navigate(`/projects?tech=${encodeURIComponent(x)}`))))),
        h('h3', null, t('project.contributors')),
        h('ul', { class: 'mini-people' }, people.map((pid, i) => h('li', null, ui.avatar(displayPerson(pid), 32), h('div', null, personLink(pid), h('p', { class: 'meta' }, i === 0 ? t('project.owner') : t('project.contributor')))))),
        owner && canSeeProfile(owner) && !mine && ui.button(t(me && currentStaff() ? 'contact.developer' : 'request.cta'), { iconName: 'mail', href: `#/developers/${owner.id}?contact=1` }))),
    others.length > 0 && section(t('project.more', { name: displayPerson(p.ownerId).name }), h('ul', { class: 'gallery' }, others.map((x) => h('li', null, projectTile(x))))));
}

function addUpdate(p) {
  const text = ui.textarea({ required: true, maxlength: 800 });
  ui.formModal(t('project.addUpdate'), [ui.field(t('project.updateText'), text)], t('action.publish'), () => {
    p.updates.unshift({ id: newId('up'), at: new Date().toISOString(), text: text.value.trim() });
    p.updatedAt = new Date().toISOString();
    save();
    if (p.visibility === 'published' && !p.hidden) p.contributors.forEach((c) => notify(c, 'projects', 'notif.projectUpdate', `/projects/${p.id}`));
    ui.toast(t('toast.published')); rerender();
  });
}

export function manage() {
  const me = currentUser();
  const body = h('div');
  function draw() {
    const mine = db.projects.filter((p) => p.ownerId === me.id);
    const joined = db.projects.filter((p) => p.ownerId !== me.id && p.contributors.includes(me.id) && canSeeProject(p));
    fill(body,
      !mine.length ? ui.empty(t('project.noneTitle'), t('project.noneText'), ui.button(t('project.new'), { variant: 'primary', href: '#/app/projects/new' }))
        : h('ul', { class: 'rows' }, mine.map((p) => h('li', { class: 'manage-row' },
          h('div', { class: 'thumb' }, cover(p)),
          h('div', { class: 'grow' }, h('h3', null, h('a', { href: `#/projects/${p.id}` }, p.title)), h('p', { class: 'meta meta-row' }, h('span', null, catLabel('status', p.status)), h('span', null, `${t('project.updated')} ${date(p.updatedAt)}`))),
          p.hidden ? ui.badge(t('admin.hidden'), 'danger') : ui.badge(t(`project.${p.visibility}`), p.visibility === 'published' ? 'success' : 'warning'),
          h('div', { class: 'row-actions' },
            ui.button(t(p.visibility === 'published' ? 'project.unpublish' : 'action.publish'), { size: 'sm', onClick: () => { p.visibility = p.visibility === 'published' ? 'draft' : 'published'; save(); ui.toast(t('toast.saved')); draw(); } }),
            ui.iconButton('edit', t('action.edit'), () => navigate(`/app/projects/${p.id}/edit`)),
            ui.iconButton('trash', t('action.delete'), () => ui.confirmDialog(t('confirm.deleteProject', { name: p.title }), t('action.delete'), () => { removeItem('projects', p.id); ui.toast(t('toast.deleted')); draw(); })))))),
      joined.length > 0 && section(t('project.contributing'), h('ul', { class: 'gallery' }, joined.map((p) => h('li', null, projectTile(p))))));
  }
  draw();
  return h('div', { class: 'page' }, pageHead(t('nav.myProjects'), t('project.manageLead'), [ui.button(t('home.allProjects'), { href: '#/projects' }), ui.button(t('project.new'), { variant: 'primary', iconName: 'plus', href: '#/app/projects/new' })]), body);
}

export function editor({ id }) {
  const me = currentUser();
  const p = id ? byId('projects', id) : null;
  if (id && (!p || p.ownerId !== me.id)) return ui.empty(t('project.unavailable'), t('project.ownerOnly'), ui.button(t('nav.myProjects'), { href: '#/app/projects' }));
  const f = {
    title: ui.input({ required: true, maxlength: 60, value: p?.title || '' }),
    summary: ui.input({ required: true, maxlength: 160, value: tx(p?.summary) }),
    description: ui.textarea({ required: true, rows: 5, maxlength: 3000, value: tx(p?.description) }),
    readme: ui.textarea({ rows: 8, maxlength: 6000, class: 'input mono', value: tx(p?.readme) }),
    purpose: ui.textarea({ rows: 3, maxlength: 800, value: tx(p?.purpose) }),
    category: ui.select(catOptions('project'), { value: p?.category || 'web' }),
    status: ui.select(catOptions('status'), { value: p?.status || 'progress' }),
    stack: ui.input({ required: true, maxlength: 160, value: p?.stack.join(', ') || '' }),
    repo: ui.input({ type: 'url', maxlength: 200, value: p?.repo || '' }),
    demo: ui.input({ type: 'url', maxlength: 200, value: p?.demo || '' }),
    visibility: ui.select([['draft', t('project.draft')], ['published', t('project.published')]], { value: p?.visibility || 'draft' }),
  };
  const features = repeater(p?.features || [], [['title', t('work.featureName')], ['desc', t('work.featureDesc')]], t('work.addFeature'), { title: '', desc: '' });
  const cover_ = ui.imageField(t('project.cover'), p?.cover, 1000);
  const people = h('fieldset', { class: 'checks' }, h('legend', null, t('project.contributors')),
    memberOptions().filter(([mid]) => mid !== me.id).map(([mid, name]) => ui.checkbox(name, { value: mid, checked: p?.contributors.includes(mid) || false })));
  // Contributors who are not listed (private or suspended) must survive an edit.
  const listed = new Set(memberOptions().map(([mid]) => mid));
  const hiddenContributors = (p?.contributors || []).filter((mid) => !listed.has(mid));
  const group = (title, ...kids) => h('section', { class: 'form-section' }, h('h2', null, title), h('div', { class: 'form' }, kids));
  const form = h('form', {
    class: 'editor', novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      if (!ui.validate(form)) return;
      const target = p || { id: newId('pr'), ownerId: me.id, updates: [], createdAt: new Date().toISOString(), hidden: false };
      for (const k of ['summary', 'description', 'readme', 'purpose']) { const v = f[k].value.trim(); if (v !== tx(target[k])) target[k] = v; else if (target[k] === undefined) target[k] = ''; }
      Object.assign(target, { features: features.value(), title: f.title.value.trim(), category: f.category.value, status: f.status.value, stack: splitList(f.stack.value), repo: f.repo.value.trim(), demo: f.demo.value.trim(), visibility: f.visibility.value, cover: cover_.value(), contributors: [...hiddenContributors, ...[...people.querySelectorAll('input:checked')].map((x) => x.value)], updatedAt: new Date().toISOString() });
      if (!p) db.projects.unshift(target);
      save(); ui.toast(t(p ? 'toast.saved' : 'toast.created')); navigate(`/projects/${target.id}`);
    },
  },
    group(t('project.basics'), ui.field(t('project.name'), f.title), ui.field(t('project.summary'), f.summary), ui.field(t('project.about'), f.description), ui.field(t('work.purpose'), f.purpose, { optional: true, hint: t('work.purposeHint') }), h('div', { class: 'form-row' }, ui.field(t('form.category'), f.category), ui.field(t('project.status'), f.status))),
    group(t('work.features'), h('p', { class: 'meta' }, t('work.featuresHint')), features),
    group(t('project.technical'), ui.field(t('project.stack'), f.stack, { hint: t('form.commaHint') }), h('div', { class: 'form-row' }, ui.field(t('project.repo'), f.repo, { optional: true }), ui.field(t('project.demo'), f.demo, { optional: true })), ui.field('README', f.readme, { optional: true, hint: t('project.readmeHint') })),
    group(t('project.presentation'), cover_, people, ui.field(t('project.visibility'), f.visibility, { hint: t('project.visibilityHint') })),
    h('div', { class: 'form-actions sticky-actions' }, ui.button(t('action.cancel'), { variant: 'ghost', href: '#/app/projects' }), ui.button(t(p ? 'action.save' : 'project.create'), { variant: 'primary', type: 'submit' })));
  return h('div', { class: 'page narrow' }, backLink('#/app/projects', t('nav.myProjects')), pageHead(t(p ? 'project.editTitle' : 'project.new')), form);
}
