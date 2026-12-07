// Service listing and service detail.
import { h } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { cover } from '../components/cover.js';
import { pageHead, backLink, askDeveloper, availability, splitList, personLink } from '../components/domain.js';
import { t, tx, num } from '../i18n.js';
import { serviceCatalog, priceText, methodBadge, orderButton } from '../components/catalog.js';
import { CATEGORIES, METHODS_PRICE, SEGMENTS } from '../data/catalog.js';
import { MIN_PRICE } from '../negotiation.js';
import { db, save, byId, member, currentUser, currentStaff, isPublicProfile, canSeeProject, newId, removeItem } from '../state.js';
import { navigate, rerender } from '../router.js';

let mode = 'individual';

export function services() {
  const me = currentStaff();
  const note = h('p', { class: 'sub' });
  const catalog = serviceCatalog({ only: (x) => mode === 'individual' || x.team });
  const setMode = (v) => { mode = v; note.textContent = t(v === 'team' ? 'service.teamLead' : 'service.individualLead'); catalog.update(); };
  setMode(mode);
  const own = me ? db.services.filter((x) => x.memberId === me.id) : [];
  return h('div', { class: 'wrap page' },
    pageHead(t('service.title'), t('service.lead'), me ? ui.button(t('service.offer'), { variant: 'primary', iconName: 'plus', onClick: () => serviceForm() }) : null),
    own.length > 0 && h('details', { class: 'panel own-services' }, h('summary', null, t('service.mine', { n: num(own.length) })),
      h('ul', { class: 'rows' }, own.map((x) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h4', null, h('a', { href: `#/services/${x.id}` }, tx(x.title))), h('p', { class: 'meta-row' }, h('strong', null, priceText(x)), methodBadge(x), x.active === false && ui.badge(t('service.inactive'), 'warning'))),
        ui.button(t('action.edit'), { size: 'sm', onClick: () => serviceForm(x) }))))),
    ui.tabs([['individual', t('service.individual')], ['team', t('service.team')]], mode, setMode, t('service.hiring')),
    note, catalog);
}

function serviceForm(existing) {
  const me = currentUser();
  const title = ui.input({ required: true, maxlength: 80, value: tx(existing?.title) });
  const desc = ui.textarea({ required: true, maxlength: 600, value: tx(existing?.desc) });
  const stack = ui.input({ required: true, maxlength: 120, value: existing?.stack.join(', ') || '' });
  const price = ui.input({ type: 'number', required: true, min: MIN_PRICE, step: 1000, inputmode: 'numeric', value: existing?.price || '' });
  const category = ui.select(CATEGORIES.map((v) => [v, t(`scat.${v}`)]), { value: existing?.category || 'web' });
  const priceType = ui.select(METHODS_PRICE.map((v) => [v, t(`price.${v}`)]), { value: existing?.priceType || 'fixed' });
  const segment = ui.select(SEGMENTS.map((v) => [v, t(`segment.${v}`)]), { value: existing?.segment || 'personal' });
  const active = ui.checkbox(t('service.active'), { checked: existing ? existing.active !== false : true });
  const team = ui.checkbox(t('service.teamToo'), { checked: existing?.team || false });
  ui.formModal(t(existing ? 'service.edit' : 'service.offer'), [
    ui.field(t('service.name'), title), ui.field(t('service.desc'), desc), ui.field(t('project.stack'), stack, { hint: t('form.commaHint') }), ui.field(t('filter.category'), category), ui.field(t('price.method'), priceType, { hint: t('price.methodHint') }), ui.field(t('order.price'), price, { hint: t('order.priceHint') }), ui.field(t('price.segment'), segment, { hint: t('price.segmentHint') }), active, team,
    !isPublicProfile(me) && h('p', { class: 'notice' }, t('service.privateWarn')),
  ], t(existing ? 'action.save' : 'action.publish'), () => {
    const value = Number(price.value);
    if (!(Number.isInteger(value) && value >= MIN_PRICE)) { ui.toast(t('order.priceHint'), 'danger'); return false; }
    const x = existing || { id: newId('s'), memberId: me.id, spec: me.spec, projectIds: db.projects.filter((p) => p.ownerId === me.id && p.visibility === 'published').map((p) => p.id), packages: [], title: '', desc: '' };
    if (title.value.trim() !== tx(x.title)) x.title = title.value.trim();
    if (desc.value.trim() !== tx(x.desc)) x.desc = desc.value.trim();
    x.stack = splitList(stack.value);
    x.team = team.querySelector('input').checked;
    x.active = active.querySelector('input').checked;
    Object.assign(x, { price: value, category: category.value, priceType: priceType.value, segment: segment.value });
    if (!existing) db.services.unshift(x);
    save(); ui.toast(t('toast.saved')); rerender();
  });
}

export function serviceDetail({ id }) {
  const x = byId('services', id);
  const m = x && member(x.memberId);
  const me = currentUser();
  if (!x || ((!isPublicProfile(m) || x.active === false) && me?.id !== m?.id)) return h('div', { class: 'wrap page' }, ui.empty(t('service.unavailable'), null, ui.button(t('nav.services'), { href: '#/services' })));
  const mine = me?.id === m.id;
  const refs = x.projectIds.map((pid) => byId('projects', pid)).filter((p) => p && canSeeProject(p) && p.visibility === 'published');
  return h('article', { class: 'wrap page' },
    backLink('#/services', t('nav.services')),
    h('div', { class: 'detail' },
      h('div', { class: 'detail-main' },
        h('header', null, h('h1', null, tx(x.title)), h('p', { class: 'lead' }, tx(x.desc))),
        h('section', null, h('h2', null, t('project.stack')), ui.tags(x.stack)),
        h('section', null, h('h2', null, t('price.title')),
          h('dl', { class: 'facts' },
            h('div', null, h('dt', null, t('order.price')), h('dd', null, priceText(x))),
            h('div', null, h('dt', null, t('price.method')), h('dd', null, methodBadge(x), ' ', t(x.priceType === 'fixed' ? 'price.fixedNote' : 'price.negotiableNote'))),
            h('div', null, h('dt', null, t('filter.category')), h('dd', null, t(`scat.${x.category}`))),
            h('div', null, h('dt', null, t('price.segment')), h('dd', null, t(`segment.${x.segment}`))))),
        refs.length > 0 && h('section', null, h('h2', null, t('service.reference')),
          h('ul', { class: 'rows' }, refs.map((p) => h('li', { class: 'manage-row' }, h('div', { class: 'thumb' }, cover(p)), h('div', { class: 'grow' }, h('h4', null, h('a', { href: `#/projects/${p.id}` }, p.title)), h('p', { class: 'sub small' }, tx(p.summary)))))))),
      h('aside', { class: 'detail-aside panel' },
        h('div', { class: 'byline' }, ui.avatar(m, 44), h('div', null, personLink(m.id), h('p', { class: 'meta' }, tx(m.role)))),
        availability(m),
        h('p', { class: 'price price-lg' }, priceText(x)),
        h('div', { class: 'order-badges' }, methodBadge(x), x.active === false && ui.badge(t('service.inactive'), 'warning')),
        mine
          ? [ui.button(t('service.edit'), { iconName: 'edit', onClick: () => serviceForm(x) }), ui.button(t('action.delete'), { variant: 'danger', onClick: () => ui.confirmDialog(t('confirm.deleteService'), t('action.delete'), () => { removeItem('services', x.id); ui.toast(t('toast.deleted')); navigate('/services'); }) })]
          : [orderButton(x), x.team && ui.button(t('service.hireTeam'), { onClick: () => askDeveloper(m, { service: x, team: true }) })],
        h('p', { class: 'meta' }, t('service.demoNote')))));
}

