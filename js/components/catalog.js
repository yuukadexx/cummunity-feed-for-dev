// The catalogue of every published service: one card per service, with search and filters.
// Used by the client home and the public services page.
import { h } from './dom.js';
import * as ui from './ui.js';
import { catOptions, matches, askDeveloper, personLink } from './domain.js';
import { stars } from './rating.js';
import { t, tx, money } from '../i18n.js';
import { db, member, currentUser, currentStaff, isPublicProfile } from '../state.js';
import { navigate } from '../router.js';
import { ratingOf } from '../orders.js';
import { CATEGORIES, METHODS_PRICE, SEGMENTS } from '../data/catalog.js';

const RANGES = { under1: [1, 999999], to5: [1000000, 5000000], to20: [5000001, 20000000], over20: [20000001, Infinity] };
const filters = { q: '', category: '', spec: '', method: '', range: '', segment: '' };

/** Published means switched on by its owner, whose profile is public and not suspended. */
export const liveServices = () => db.services.filter((x) => x.active !== false && isPublicProfile(member(x.memberId)));
export const priceText = (x) => (x.price > 0 ? money(x.price) : t('service.quote'));
export const methodBadge = (x) => ui.badge(x.priceType === 'fixed' ? t('price.fixed') : t('price.negotiable'), x.priceType === 'fixed' ? 'success' : 'accent');

/** The single next step for a service, depending on who is looking. */
export function orderButton(x, options = {}) {
  const m = member(x.memberId);
  if (currentUser()?.id === x.memberId) return ui.button(t('service.details'), { href: `#/services/${x.id}`, ...options });
  if (currentStaff()) return ui.button(t('service.hire'), { variant: 'primary', onClick: () => askDeveloper(m, { service: x }), ...options });
  return ui.button(t(x.priceType === 'fixed' ? 'service.orderNow' : 'service.makeOffer'), { variant: 'primary', onClick: () => askDeveloper(m, { service: x }), ...options });
}

function card(x) {
  const m = member(x.memberId);
  const rating = ratingOf(x.memberId);
  return h('article', { class: 'svc' },
    h('div', { class: 'svc-top' }, methodBadge(x), ui.badge(t(`segment.${x.segment}`), 'neutral')),
    h('h3', null, h('a', { class: 'stretched', href: `#/services/${x.id}` }, tx(x.title))),
    h('div', { class: 'byline' }, ui.avatar(m, 26), personLink(m.id)),
    rating && stars(rating.value, { sample: rating.sample }),
    h('p', { class: 'sub small svc-desc' }, tx(x.desc)),
    h('p', { class: 'meta' }, `${t(`scat.${x.category}`)} · ${tx(m.role)}`),
    ui.tags(x.stack, 4),
    h('div', { class: 'svc-foot' },
      h('p', { class: 'price' }, priceText(x), x.priceType === 'negotiable' && x.price > 0 && h('span', { class: 'meta' }, ` · ${t('price.canOffer')}`)),
      h('div', { class: 'order-actions' }, orderButton(x, { size: 'sm' }))));
}

export function serviceCatalog({ only = () => true, withFilters = true } = {}) {
  const items = () => liveServices().filter((x) => {
    const m = member(x.memberId);
    const range = RANGES[filters.range];
    return only(x)
      && (!filters.category || x.category === filters.category) && (!filters.spec || m.spec === filters.spec)
      && (!filters.method || x.priceType === filters.method) && (!filters.segment || x.segment === filters.segment)
      && (!range || (x.price >= range[0] && x.price <= range[1]))
      && matches(filters.q, tx(x.title), tx(x.desc), x.stack, m.name);
  });
  const list = ui.pagedList({ perPage: 12, className: 'svc-grid', countLabel: 'service.count', getItems: items, renderItem: card, emptyState: () => ui.empty(t('empty.results'), t('empty.resultsHint')) });
  const pick = (key, label, options) => ui.select(options, { value: filters[key], 'aria-label': label, onchange: (e) => { filters[key] = e.target.value; list.update(); } });
  const all = (label, values, text) => [['', label], ...values.map((v) => [v, text(v)])];
  const search = ui.search(t('service.search'), filters.q, (v) => { filters.q = v; list.update(); });
  const selects = [
    pick('category', t('filter.category'), all(t('filter.allCategories'), CATEGORIES, (v) => t(`scat.${v}`))),
    pick('range', t('filter.price'), all(t('filter.allPrices'), Object.keys(RANGES), (v) => t(`range.${v}`))),
    pick('method', t('price.method'), all(t('filter.allMethods'), METHODS_PRICE, (v) => t(`price.${v}`))),
    pick('spec', t('profile.specialization'), catOptions('spec', t('filter.allSpecs'))),
    pick('segment', t('price.segment'), all(t('filter.allSegments'), SEGMENTS, (v) => t(`segment.${v}`))),
  ];
  const reset = ui.button(t('filter.reset'), { variant: 'ghost', size: 'sm', onClick: () => {
    for (const k of Object.keys(filters)) filters[k] = '';
    search.querySelector('input').value = '';
    selects.forEach((s) => { s.value = ''; });
    list.update();
  } });
  const bar = withFilters ? [search, selects, reset] : [search];
  const el = h('div', { class: 'catalog' }, h('div', { class: 'catalog-filters' }, bar), list);
  el.update = () => list.update();
  return el;
}
