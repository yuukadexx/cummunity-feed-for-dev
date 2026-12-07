// Public developer directory, member table and developer profile.
import { followStats } from '../components/follow.js';
import { isVerified } from '../verify.js';
import { stars, noRating } from '../components/rating.js';
import { workHistory, reviewList, clientHistory } from '../components/work.js';
import { priceText, methodBadge } from '../components/catalog.js';
import { ratingOf, publicReviews } from '../orders.js';
import { h } from '../components/dom.js';
import { icon } from '../components/icons.js';
import * as ui from '../components/ui.js';
import { pageHead, section, backLink, availability, catLabel, catOptions, uniq, matches, askDeveloper } from '../components/domain.js';
import { t, tx, num, date } from '../i18n.js';
import { setUrl } from '../router.js';
import { db, member, currentUser, publicMembers, projectsOf, canSeeProfile, currentStaff, isStaff, toggle, notify, unnotify } from '../state.js';

const state = { q: '', skill: '', spec: '', availability: '' };

function directoryFilters(list, query) {
  if (query.skill) Object.assign(state, { q: '', spec: '', availability: '', skill: query.skill });
  const set = (k) => (v) => { state[k] = v; list().update(); };
  const sel = (key, options, label) => ui.field(label, ui.select(options, { value: state[key], onchange: (e) => set(key)(e.target.value) }));
  const box = h('div', { class: 'filters' },
    ui.search(t('devs.search'), state.q, set('q')),
    sel('skill', [['', t('filter.allSkills')], ...uniq(publicMembers().flatMap((m) => m.skills)).map((x) => [x, x])], t('profile.skills')),
    sel('spec', catOptions('spec', t('filter.all')), t('profile.specialization')),
    sel('availability', catOptions('availability', t('filter.all')), t('profile.availability')),
    ui.button(t('filter.reset'), { variant: 'ghost', size: 'sm', onClick: () => {
      Object.assign(state, { q: '', skill: '', spec: '', availability: '' });
      box.querySelectorAll('input, select').forEach((el) => { el.value = ''; });
      list().update();
    } }));
  return box;
}

const filtered = () => publicMembers().filter((m) => (!state.skill || m.skills.includes(state.skill)) && (!state.spec || m.spec === state.spec) && (!state.availability || m.availability === state.availability) && matches(state.q, m.name));

export function directory(_, query) {
  let list;
  const filters = directoryFilters(() => list, query);
  list = ui.pagedList({
    perPage: 8, className: 'dev-list', countLabel: 'devs.count', getItems: filtered,
    renderItem: (m) => {
      const count = projectsOf(m.id).length;
      const hasService = db.services.some((x) => x.memberId === m.id);
      return h('article', { class: 'dev' },
        ui.avatar(m, 52),
        h('div', { class: 'grow' },
          h('div', { class: 'dev-head' }, h('h3', null, h('a', { class: 'stretched', href: `#/developers/${m.id}` }, m.name)), availability(m)),
          h('p', { class: 'meta meta-row' }, h('span', null, tx(m.role)), m.years > 0 && h('span', null, t('devs.years', { n: num(m.years) })), h('span', null, t('devs.projects', { n: num(count) })), hasService && h('span', { class: 'has-service' }, t('devs.services'))),
          h('p', { class: 'sub small clamp-2' }, tx(m.bio)),
          ui.tags(m.skills, 4)));
    },
  });
  return h('div', { class: 'wrap page' }, pageHead(t('devs.title'), t('devs.lead')), h('div', { class: 'with-filters' }, h('aside', { 'aria-label': t('filter.label') }, filters), list));
}

export function members() {
  let list;
  const filters = directoryFilters(() => list, {});
  filters.classList.add('filters-row');
  const body = () => filtered();
  const wrap = h('div');
  const table = () => {
    const rows = body();
    if (!rows.length) return ui.empty(t('empty.results'), t('empty.resultsHint'));
    return h('table', { class: 'table table-stack' },
      h('thead', null, h('tr', null, ['members.member', 'profile.specialization', 'profile.skills', 'profile.availability', 'members.links'].map((k) => h('th', { scope: 'col' }, t(k))))),
      h('tbody', null, rows.map((m) => h('tr', null,
        h('td', null, h('div', { class: 'byline' }, ui.avatar(m, 34), h('div', null, h('a', { class: 'person-link', href: `#/developers/${m.id}` }, m.name), h('p', { class: 'meta' }, t('devs.projects', { n: num(projectsOf(m.id).length) }))))),
        h('td', { 'data-label': t('profile.specialization') }, catLabel('spec', m.spec)),
        h('td', { 'data-label': t('profile.skills') }, ui.tags(m.skills, 2)),
        h('td', { 'data-label': t('profile.availability') }, availability(m)),
        h('td', { 'data-label': t('members.links') }, h('div', { class: 'icon-links' }, [['github', 'GitHub', 'code'], ['linkedin', 'LinkedIn', 'link'], ['website', t('contact.website'), 'globe']].filter(([k]) => m.publish[k] && m.contacts[k]).map(([k, label, ic]) => h('a', { class: 'icon-btn', href: m.contacts[k], target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${label} — ${m.name}`, 'data-tip': label }, icon(ic, 16))))))))); 
  };
  list = { update: () => wrap.replaceChildren(table()) };
  list.update();
  return h('div', { class: 'page' }, pageHead(t('nav.members'), t('members.lead', { n: num(publicMembers().length) })), filters, wrap);
}

export function profile({ id }, query) {
  const m = member(id);
  if (!canSeeProfile(m) || !isStaff(m)) return h('div', { class: 'wrap page' }, ui.empty(t('profile.unavailable'), t('profile.unavailableText'), ui.button(t('home.allDevelopers'), { href: '#/developers' })));
  const me = currentUser();
  const mine = me?.id === m.id;
  const rating = ratingOf(m.id);
  const projects = projectsOf(m.id);
  const services = db.services.filter((x) => x.memberId === m.id && x.active !== false);
  const showPortfolio = m.portfolioVisible || mine;
  const stack = uniq(projects.flatMap((p) => p.stack));
  const jump = (target) => () => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
  const links = [['email', m.contacts.email, 'mail'], ['github', 'GitHub', 'code'], ['linkedin', 'LinkedIn', 'link'], ['website', t('contact.website'), 'globe']].filter(([k]) => m.publish[k] && m.contacts[k]);

  let followBtn = null;
  if (currentStaff() && isVerified() && !mine && m.id !== me.id) {
    const label = () => t(me.following.includes(m.id) ? 'action.following' : 'action.follow');
    followBtn = ui.button(label(), { variant: 'secondary', onClick: () => { if (m.id === me.id) return; const on = toggle(me.following, m.id); followBtn.querySelector('span').textContent = label(); followBtn.setAttribute('aria-pressed', String(on)); document.querySelector('.follow-stats')?.replaceWith(followStats(m)); if (on) notify(m.id, 'community', 'notif.follow', `/developers/${me.id}`); else unnotify(m.id, 'notif.follow', `/developers/${me.id}`); } });
    followBtn.setAttribute('aria-pressed', String(me.following.includes(m.id)));
  }
  if (query.contact && !mine) queueMicrotask(() => { setUrl(`/developers/${m.id}`); askDeveloper(m); });

  return h('article', { class: 'wrap page profile' },
    backLink('#/developers', t('home.allDevelopers')),
    m.visibility === 'private' && h('p', { class: 'notice' }, t('profile.privateNote')),
    h('header', { class: 'profile-head' },
      h('div', { class: 'profile-cover' }, m.cover && h('img', { src: m.cover, alt: '' })),
      h('div', { class: 'profile-id' },
        ui.avatar(m, 96),
        h('div', { class: 'grow' }, h('h1', null, m.name), h('p', { class: 'meta-row profile-sub' }, h('span', null, tx(m.role)), availability(m)), followStats(m)),
        h('div', { class: 'page-actions' },
          showPortfolio && m.portfolio.length > 0 && ui.button(t('profile.viewPortfolio'), { onClick: jump('portfolio') }),
          ui.button(t('profile.viewProjects'), { onClick: jump('projects') }),
          followBtn,
          mine ? ui.button(t('profile.edit'), { variant: 'primary', iconName: 'edit', href: '#/app/profile' }) : ui.button(t(currentStaff() ? 'contact.developer' : 'request.cta'), { variant: 'primary', iconName: 'mail', onClick: () => askDeveloper(m) }),
          ui.iconButton('share', t('action.share'), () => ui.copyLink(`/developers/${m.id}`))))),
    h('div', { class: 'detail' },
      h('div', { class: 'detail-main' },
        h('section', { class: 'prose' }, h('h2', null, t('profile.about')), h('p', { class: 'pre-line' }, tx(m.bio) || t('profile.noBio'))),
        m.experience.length > 0 && h('section', null, h('h2', null, t('profile.experience')),
          h('ol', { class: 'timeline' }, m.experience.map((x) => h('li', null, h('p', { class: 'meta' }, `${x.from} – ${x.to || t('profile.present')}`), h('h4', null, tx(x.title)), h('p', { class: 'sub small' }, tx(x.org)))))),
        showPortfolio && m.portfolio.length > 0 && h('section', { id: 'portfolio' }, h('h2', null, t('profile.portfolio')),
          h('ul', { class: 'rows' }, m.portfolio.map((x) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h4', null, tx(x.title)), h('p', { class: 'sub small' }, tx(x.desc))), x.url && ui.button(t('action.open'), { size: 'sm', iconName: 'external', href: x.url }))))),
        showPortfolio && section(t('work.history'), workHistory(m, projects), null, { id: 'projects' }),
        !showPortfolio && h('p', { class: 'notice', id: 'projects' }, t('profile.portfolioHidden')),
        !showPortfolio && publicReviews(m.id).length > 0 && section(t('work.history'), clientHistory(m)),
        section(t('review.title'), reviewList(m), null, { id: 'reviews' }),
        services.length > 0 && section(t('nav.services'), h('ul', { class: 'rows' }, services.map((x) => h('li', { class: 'row' }, h('div', { class: 'grow' }, h('h4', null, h('a', { href: `#/services/${x.id}` }, tx(x.title))), h('p', { class: 'sub small' }, tx(x.desc)), h('p', { class: 'meta-row' }, h('strong', null, priceText(x)), methodBadge(x))), ui.button(t('service.details'), { size: 'sm', href: `#/services/${x.id}` })))))),
      h('aside', { class: 'detail-aside' },
        h('dl', { class: 'facts' },
          h('div', null, h('dt', null, t('rating.label')), h('dd', null, rating ? stars(rating.value, rating) : noRating())),
          h('div', null, h('dt', null, t('profile.specialization')), h('dd', null, catLabel('spec', m.spec))),
          m.years > 0 && h('div', null, h('dt', null, t('profile.experience')), h('dd', null, t('devs.years', { n: num(m.years) }))),
          h('div', null, h('dt', null, t('profile.joined')), h('dd', null, date(m.joinedAt, { month: 'long', year: 'numeric' }))),
          m.skills.length > 0 && h('div', null, h('dt', null, t('profile.skills')), h('dd', null, ui.tags(m.skills))),
          showPortfolio && stack.length > 0 && h('div', null, h('dt', null, t('profile.stack')), h('dd', null, ui.tags(stack, 12)))),
        h('h3', null, t('profile.contact')),
        links.length ? h('ul', { class: 'contact-links' }, links.map(([k, label, ic]) => h('li', null, h('a', { href: k === 'email' ? `mailto:${m.contacts.email}` : m.contacts[k], ...(k === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' }) }, icon(ic, 16), h('span', { class: 'truncate' }, label))))) : h('p', { class: 'sub small' }, t('profile.noLinks')))));
}
