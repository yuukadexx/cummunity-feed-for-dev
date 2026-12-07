// Follower and following counts, each opening the list of people.
import { h } from './dom.js';
import * as ui from './ui.js';
import { t, num, tx } from '../i18n.js';
import { db, canSeeProfile } from '../state.js';

const person = (x, close) => {
  const row = [ui.avatar(x, 32), h('span', { class: 'grow' }, h('strong', null, x.name), h('span', { class: 'meta' }, tx(x.role)))];
  // Private profiles are counted but not named.
  return canSeeProfile(x) ? h('li', null, h('a', { class: 'follow-row', href: `#/developers/${x.id}`, onclick: close }, row)) : null;
};

function open(title, list) {
  ui.modal(title, (close) => {
    const rows = list.map((x) => person(x, close)).filter(Boolean);
    return rows.length ? h('ul', { class: 'follow-list' }, rows) : h('p', { class: 'sub' }, t('follow.none'));
  });
}

export function followStats(m) {
  const active = db.members.filter((x) => !x.suspended);
  const followers = active.filter((x) => x.id !== m.id && x.following?.includes(m.id));
  const following = active.filter((x) => x.id !== m.id && m.following?.includes(x.id));
  const stat = (key, title, list) => h('button', { type: 'button', class: 'follow-stat', onclick: () => open(t(title), list) }, t(key, { n: num(list.length) }));
  return h('div', { class: 'follow-stats' }, stat('follow.followers', 'follow.followersTitle', followers), stat('follow.following', 'follow.followingTitle', following));
}
