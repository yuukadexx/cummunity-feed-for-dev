// Service listing and service detail.
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { cover } from '../components/cover.js';
import { pageHead, backLink, catLabel, catOptions, uniq, matches, askDeveloper, availability, splitList, personLink } from '../components/domain.js';
import { t, tx, money } from '../i18n.js';
import { db, save, byId, member, currentUser, currentStaff, isPublicProfile, canSeeProject, newId, removeItem } from '../state.js';
import { navigate, rerender } from '../router.js';

const state = { q: '', spec: '', mode: 'individual' };
const live = () => db.services.filter((x) => isPublicProfile(member(x.memberId)));
const priceFrom = (x) => (x.packages.length ? t('service.from', { price: money(Math.min(...x.packages.map((p) => p.price))) }) : t('service.quote'));

export function services() {
  const me = currentStaff();
  const note = h('p', { class: 'sub' });
  const teamCta = h('div');
  const list = ui.pagedList({
    perPage: 6, className: 'service-list', countLabel: 'service.count',
    getItems: () => live().filter((x) => (state.mode === 'individual' || x.team) && (!state.spec || x.spec === state.spec) && matches(state.q, tx(x.title), tx(x.desc), x.stack, member(x.memberId).name)),
    renderItem: (x) => {
      const m = member(x.memberId);
      return h('article', { class: 'service' },
        h('div', { class: 'grow' },
          h('h3', null, h('a', { href: `#/services/${x.id}` }, tx(x.title))),
          h('p', { class: 'sub small' }, tx(x.desc)),
          ui.tags(x.stack, 5),
          h('div', { class: 'byline' }, ui.avatar(m, 28), personLink(m.id), availability(m))),
        h('div', { class: 'service-side' },
          h('p', { class: 'price' }, priceFrom(x)),
          ui.button(t(state.mode === 'team' ? 'service.hireTeam' : 'service.hire'), { variant: 'primary', size: 'sm', onClick: () => askDeveloper(m, { service: x, team: state.mode === 'team' }) }),
          ui.button(t('service.details'), { size: 'sm', href: `#/services/${x.id}` })));
    },
  });
  function mode(v) {
    state.mode = v;
    note.textContent = t(v === 'team' ? 'service.teamLead' : 'service.individualLead');
    fill(teamCta);
    list.update();
  }
  mode(state.mode);
  return h('div', { class: 'wrap page' },
    pageHead(t('service.title'), t('service.lead'), me ? ui.button(t('service.offer'), { variant: 'primary', iconName: 'plus', onClick: () => serviceForm() }) : null),
    ui.tabs([['individual', t('service.individual')], ['team', t('service.team')]], state.mode, mode, t('service.hiring')),
    note,
    h('div', { class: 'toolbar' }, ui.search(t('service.search'), state.q, (v) => { state.q = v; list.update(); }), ui.select(catOptions('spec', t('filter.allSpecs')), { value: state.spec, 'aria-label': t('profile.specialization'), onchange: (e) => { state.spec = e.target.value; list.update(); } })),
    list, teamCta);
}

function serviceForm(existing) {
  const me = currentUser();
  const title = ui.input({ required: true, maxlength: 80, value: tx(existing?.title) });
  const desc = ui.textarea({ required: true, maxlength: 600, value: tx(existing?.desc) });
  const stack = ui.input({ required: true, maxlength: 120, value: existing?.stack.join(', ') || '' });
  const price = ui.input({ type: 'number', min: 0, step: 100000, value: existing?.packages[0]?.price ?? '' });
  const team = ui.checkbox(t('service.teamToo'), { checked: existing?.team || false });
  ui.formModal(t(existing ? 'service.edit' : 'service.offer'), [
    ui.field(t('service.name'), title), ui.field(t('service.desc'), desc), ui.field(t('project.stack'), stack, { hint: t('form.commaHint') }), ui.field(t('service.price'), price, { optional: true }), team,
    !isPublicProfile(me) && h('p', { class: 'notice' }, t('service.privateWarn')),
  ], t(existing ? 'action.save' : 'action.publish'), () => {
    const x = existing || { id: newId('s'), memberId: me.id, spec: me.spec, projectIds: db.projects.filter((p) => p.ownerId === me.id && p.visibility === 'published').map((p) => p.id), packages: [], title: '', desc: '' };
    if (title.value.trim() !== tx(x.title)) x.title = title.value.trim();
    if (desc.value.trim() !== tx(x.desc)) x.desc = desc.value.trim();
    x.stack = splitList(stack.value);
    x.team = team.querySelector('input').checked;
    const value = Number(price.value);
    if (!(value > 0)) x.packages = [];
    else if (!x.packages.length) x.packages = [{ name: 'Standard', price: value, desc: '' }];
    else x.packages[0].price = value;
    if (!existing) db.services.unshift(x);
    save(); ui.toast(t('toast.saved')); rerender();
  });
}

export function serviceDetail({ id }) {
  const x = byId('services', id);
  const m = x && member(x.memberId);
  const me = currentUser();
  if (!x || (!isPublicProfile(m) && me?.id !== m?.id)) return h('div', { class: 'wrap page' }, ui.empty(t('service.unavailable'), null, ui.button(t('nav.services'), { href: '#/services' })));
  const mine = me?.id === m.id;
  const refs = x.projectIds.map((pid) => byId('projects', pid)).filter((p) => p && canSeeProject(p) && p.visibility === 'published');
  return h('article', { class: 'wrap page' },
    backLink('#/services', t('nav.services')),
    h('div', { class: 'detail' },
      h('div', { class: 'detail-main' },
        h('header', null, h('h1', null, tx(x.title)), h('p', { class: 'lead' }, tx(x.desc))),
        h('section', null, h('h2', null, t('project.stack')), ui.tags(x.stack)),
        h('section', null, h('h2', null, t('service.packages')),
          x.packages.length ? h('ul', { class: 'rows' }, x.packages.map((p) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h4', null, p.name), h('p', { class: 'sub small' }, tx(p.desc))), h('p', { class: 'price' }, money(p.price))))) : h('p', { class: 'sub' }, t('service.noPackages'))),
        refs.length > 0 && h('section', null, h('h2', null, t('service.reference')),
          h('ul', { class: 'rows' }, refs.map((p) => h('li', { class: 'manage-row' }, h('div', { class: 'thumb' }, cover(p)), h('div', { class: 'grow' }, h('h4', null, h('a', { href: `#/projects/${p.id}` }, p.title)), h('p', { class: 'sub small' }, tx(p.summary)))))))),
      h('aside', { class: 'detail-aside panel' },
        h('div', { class: 'byline' }, ui.avatar(m, 44), h('div', null, personLink(m.id), h('p', { class: 'meta' }, tx(m.role)))),
        availability(m),
        h('p', { class: 'price price-lg' }, priceFrom(x)),
        mine
          ? [ui.button(t('service.edit'), { iconName: 'edit', onClick: () => serviceForm(x) }), ui.button(t('action.delete'), { variant: 'danger', onClick: () => ui.confirmDialog(t('confirm.deleteService'), t('action.delete'), () => { removeItem('services', x.id); ui.toast(t('toast.deleted')); navigate('/services'); }) })]
          : [ui.button(t('service.hire'), { variant: 'primary', onClick: () => askDeveloper(m, { service: x }) }), x.team && ui.button(t('service.hireTeam'), { onClick: () => askDeveloper(m, { service: x, team: true }) })],
        h('p', { class: 'meta' }, t('service.demoNote')))));
}

