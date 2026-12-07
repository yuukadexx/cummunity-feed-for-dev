// Events: upcoming/past list, detail and registration.
import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { pageHead, backLink, eventRow, personLink, displayPerson, catLabel, catOptions } from '../components/domain.js';
import { t, tx, num, dateTime, date } from '../i18n.js';
import { db, save, byId, currentUser, newId, notify, unnotify, toggle, logAdmin } from '../state.js';

const filters = { tab: 'upcoming', category: '' };
export const isPast = (e) => e.end < new Date().toISOString();

const localInput = (iso) => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

/** Used by the admin area only. */
export function eventForm(ev, onDone) {
  const title = ui.input({ required: true, maxlength: 90, value: tx(ev?.title) });
  const description = ui.textarea({ required: true, maxlength: 1200, value: tx(ev?.description) });
  const category = ui.select(catOptions('event'), { value: ev?.category || 'meetup' });
  const start = ui.input({ type: 'datetime-local', required: true, value: ev ? localInput(ev.start) : '' });
  const hours = ui.input({ type: 'number', required: true, min: 1, max: 72, value: ev ? Math.round((new Date(ev.end) - new Date(ev.start)) / 36e5) : 2 });
  const location = ui.input({ required: true, maxlength: 80, value: ev?.location || 'online' });
  const capacity = ui.input({ type: 'number', required: true, min: 1, max: 500, value: ev?.capacity || 30 });
  ui.formModal(t(ev ? 'event.edit' : 'event.create'), [
    ui.field(t('event.title'), title), ui.field(t('event.desc'), description),
    h('div', { class: 'form-row' }, ui.field(t('form.category'), category), ui.field(t('event.location'), location, { hint: t('event.locationHint') })),
    ui.field(t('event.start'), start),
    h('div', { class: 'form-row' }, ui.field(t('event.hours'), hours), ui.field(t('event.capacity'), capacity)),
  ], t('action.save'), () => {
    const when = new Date(start.value);
    if (Number.isNaN(when.getTime())) return false;
    const target = ev || { id: newId('e'), organizerId: currentUser().id, participants: [] };
    if (title.value.trim() !== tx(target.title)) target.title = title.value.trim();
    if (description.value.trim() !== tx(target.description)) target.description = description.value.trim();
    Object.assign(target, {
      category: category.value, location: location.value.trim(), capacity: Math.max(1, Number(capacity.value) || 1),
      start: when.toISOString(), end: new Date(when.getTime() + Math.max(1, Number(hours.value) || 1) * 36e5).toISOString(),
    });
    if (!ev) db.events.push(target);
    save(); logAdmin(ev ? 'log.eventEdit' : 'log.eventCreate', tx(target.title)); ui.toast(t('toast.saved')); onDone();
  }, { wide: true });
}

export function events() {
  const list = ui.pagedList({
    perPage: 8, className: 'rows', countLabel: 'event.count', renderItem: eventRow,
    emptyState: () => ui.empty(t('event.none'), t('empty.resultsHint')),
    getItems: () => db.events
      .filter((e) => isPast(e) === (filters.tab === 'past') && (!filters.category || e.category === filters.category))
      .sort((a, b) => (filters.tab === 'past' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start))),
  });
  return h('div', { class: 'page' },
    pageHead(t('nav.events'), t('event.lead')),
    ui.tabs([['upcoming', t('event.upcoming')], ['past', t('event.past')]], filters.tab, (v) => { filters.tab = v; list.update(); }, t('nav.events')),
    h('div', { class: 'toolbar' }, ui.select(catOptions('event', t('filter.allCategories')), { value: filters.category, 'aria-label': t('form.category'), onchange: (e) => { filters.category = e.target.value; list.update(); } })),
    list);
}

export function eventDetail({ id }) {
  const e = byId('events', id);
  if (!e) return h('div', { class: 'page' }, ui.empty(t('event.unavailable'), null, ui.button(t('nav.events'), { href: '#/app/events' })));
  const me = currentUser();
  const root = h('div', { class: 'page' });
  function draw() {
    const joined = e.participants.includes(me.id);
    const full = e.participants.length >= e.capacity;
    const past = isPast(e);
    const place = e.location === 'online' ? t('event.online') : e.location;
    fill(root,
      backLink('#/app/events', t('nav.events')),
      h('div', { class: 'detail' },
        h('div', { class: 'detail-main' },
          h('header', { class: 'stack' }, h('p', { class: 'eyebrow' }, catLabel('event', e.category)), h('h1', null, tx(e.title)), h('p', { class: 'lead' }, tx(e.description))),
          h('section', null, h('h2', null, t('event.participants', { n: num(e.participants.length) })),
            e.participants.length ? h('ul', { class: 'people-grid' }, e.participants.map((pid) => h('li', null, ui.avatar(displayPerson(pid), 32), personLink(pid)))) : h('p', { class: 'sub' }, t('event.noParticipants')))),
        h('aside', { class: 'detail-aside panel' },
          h('dl', { class: 'facts' },
            h('div', null, h('dt', null, t('event.start')), h('dd', null, dateTime(e.start))),
            h('div', null, h('dt', null, t('event.end')), h('dd', null, date(e.end, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))),
            h('div', null, h('dt', null, t('event.location')), h('dd', null, place)),
            h('div', null, h('dt', null, t('event.organizer')), h('dd', null, personLink(e.organizerId))),
            h('div', null, h('dt', null, t('event.capacity')), h('dd', null, `${num(e.participants.length)} / ${num(e.capacity)}`))),
          h('progress', { max: e.capacity, value: e.participants.length, 'aria-label': t('event.capacity') }),
          past ? h('p', { class: 'sub small' }, t('event.ended'))
            : joined ? [ui.badge(t('event.registered'), 'success'), ui.button(t('event.cancel'), { onClick: () => { toggle(e.participants, me.id); ui.toast(t('toast.cancelled')); draw(); } })]
              : full ? h('p', { class: 'sub small' }, t('event.full'))
                : ui.button(t('event.register'), { variant: 'primary', onClick: () => { const on = toggle(e.participants, me.id); if (on) notify(e.organizerId, 'events', 'notif.register', `/app/events/${e.id}`); else unnotify(e.organizerId, 'notif.register', `/app/events/${e.id}`); ui.toast(t('toast.registered')); draw(); } }),
          h('p', { class: 'meta' }, t('event.demoNote')))));
  }
  draw();
  return root;
}
