// Single in-memory store, persisted to localStorage. This is a frontend demo: nothing here is a security boundary.
import { read, write, remove } from './storage.js';
import { createSeed, MEMBER_ID_MIGRATIONS } from './data/seed.js';

const LISTS = ['members', 'projects', 'posts', 'discussions', 'events', 'services', 'collabs', 'notifications', 'inquiries', 'reports', 'announcements', 'log'];
const MEMBER_ID_FIELDS = new Set(['id', 'ownerId', 'memberId', 'actorId', 'authorId', 'userId', 'fromId', 'targetId', 'reporterId']);
const MEMBER_ID_LIST_FIELDS = new Set(['following', 'contributors', 'likes', 'bookmarks', 'votes', 'participants']);

/** Stored data is untrusted: check the shape before using it. */
function isValid(d) {
  if (!d || d.version !== 2) return false;
  if (!LISTS.every((k) => Array.isArray(d[k]) && d[k].every((x) => x && typeof x.id === 'string'))) return false;
  const arr = Array.isArray;
  return d.members.every((m) => typeof m.name === 'string' && arr(m.skills) && arr(m.following) && arr(m.experience) && arr(m.portfolio) && m.contacts && m.publish)
    && d.projects.every((p) => arr(p.stack) && arr(p.contributors) && arr(p.updates))
    && d.posts.every((p) => arr(p.tags) && arr(p.likes) && arr(p.bookmarks) && arr(p.comments))
    && d.discussions.every((x) => arr(x.tags) && arr(x.votes) && arr(x.replies))
    && d.inquiries.every((i) => arr(i.messages))
    && d.events.every((e) => arr(e.participants))
    && d.services.every((x) => arr(x.stack) && arr(x.packages) && arr(x.projectIds))
    && d.collabs.every((c) => arr(c.skills) && arr(c.requests));
}

function remapStoredIds(value, field = '') {
  let changed = false;
  const visit = (item, key = '') => {
    if (typeof item === 'string') {
      const replacement = (key === 'session' || MEMBER_ID_FIELDS.has(key)) && MEMBER_ID_MIGRATIONS[item];
      if (replacement) changed = true;
      return replacement || item;
    }
    if (Array.isArray(item)) return item.map((entry) => visit(entry, MEMBER_ID_LIST_FIELDS.has(key) ? 'id' : ''));
    if (item && typeof item === 'object') {
      return Object.fromEntries(Object.entries(item).map(([childKey, entry]) => {
        const replacement = key === 'prefs' && MEMBER_ID_MIGRATIONS[childKey];
        if (replacement) changed = true;
        return [replacement || childKey, visit(entry, replacement ? '' : childKey)];
      }));
    }
    return item;
  };
  return { value: visit(value, field), changed };
}

const stored = read('data');
const migrated = remapStoredIds(stored, 'data');
const storedIsValid = isValid(migrated.value);
export let db = storedIsValid ? migrated.value : createSeed();
if (stored && !storedIsValid) remove('data');
else if (stored && migrated.changed) write('data', db);

for (const key of ['session', 'prefs']) {
  const saved = read(key);
  const updated = remapStoredIds(saved, key);
  if (updated.changed) write(key, updated.value);
}

let warned = false;
let onSaveError = () => {};
export const setSaveErrorHandler = (fn) => { onSaveError = fn; };
export function save() {
  if (!write('data', db) && !warned) { warned = true; onSaveError(); }
}

export function resetData() { remove('data'); remove('session'); remove('prefs'); db = createSeed(); }

export const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const byId = (list, id) => db[list].find((x) => x.id === id);
export const member = (id) => byId('members', id);

export function currentUser() {
  const id = read('session');
  const u = typeof id === 'string' ? member(id) : null;
  return u && !u.suspended ? u : null;
}
export const signIn = (id) => write('session', id);
export const signOut = () => remove('session');
export const isAdmin = () => currentUser()?.appRole === 'admin';

// Three roles: admin and member form the community; a client only hires developers.
export const isStaff = (m) => Boolean(m) && m.appRole !== 'client';
export const isClient = () => currentUser()?.appRole === 'client';
/** The signed-in user if they belong to the community, otherwise null. */
export const currentStaff = () => (isStaff(currentUser()) ? currentUser() : null);
export const homePath = () => (isClient() ? '/client' : '/app');

const DEFAULT_PREFS = { community: true, discussions: true, projects: true, events: true };
export const prefs = () => ({ ...DEFAULT_PREFS, ...(read('prefs') || {})[currentUser()?.id] });
export function setPref(key, value) {
  const all = read('prefs') || {};
  const id = currentUser().id;
  all[id] = { ...DEFAULT_PREFS, ...all[id], [key]: value };
  write('prefs', all);
}

/** A fresh account of any role. No password is ever stored. */
export function newAccount({ name, email, appRole, spec = 'fullstack', role = '' }) {
  const now = new Date().toISOString();
  return {
    id: newId('m'), name, appRole, spec, role, bio: '', years: 0, availability: 'open', skills: [], following: [], experience: [], portfolio: [],
    visibility: 'private', portfolioVisible: true, avatar: '', cover: '', suspended: false, joinedAt: now, lastActive: now,
    contacts: { email, github: '', linkedin: '', website: '' }, publish: { email: false, github: true, linkedin: true, website: true },
  };
}

// ---- visibility rules ----
export const isPublicProfile = (m) => isStaff(m) && m.visibility === 'public' && !m.suspended;
export const publicMembers = () => db.members.filter(isPublicProfile);
export const canSeeProfile = (m) => Boolean(m) && (isPublicProfile(m) || currentUser()?.id === m.id);
export const canSeeProject = (p) => {
  if (!p) return false;
  const me = currentUser();
  if (me && p.ownerId === me.id) return true;
  return p.visibility === 'published' && !p.hidden && !member(p.ownerId)?.suspended;
};
export const publishedProjects = () => db.projects.filter((p) => p.visibility === 'published' && canSeeProject(p));
export const projectsOf = (memberId) => publishedProjects().filter((p) => p.ownerId === memberId || p.contributors.includes(memberId));
export const visible = (list) => db[list].filter((x) => !x.hidden);

// ---- shared mutations ----
export function toggle(list, value) {
  const i = list.indexOf(value);
  if (i >= 0) list.splice(i, 1); else list.push(value);
  save();
  return i < 0;
}

export function removeItem(list, id) {
  db[list] = db[list].filter((x) => x.id !== id);
  save();
}

export function notify(userId, type, key, link) {
  const me = currentUser();
  if (!me || userId === me.id) return;
  db.notifications.unshift({ id: newId('n'), userId, type, actorId: me.id, key, link, at: new Date().toISOString(), read: false });
  save();
}

export function myNotifications() {
  const me = currentUser();
  if (!me) return [];
  const p = prefs();
  const allowed = (n) => (n.type === 'events' ? p.events : n.type === 'projects' ? p.projects : n.link.includes('/discussions/') ? p.discussions : p.community);
  return db.notifications.filter((n) => n.userId === me.id && allowed(n)).sort((a, b) => b.at.localeCompare(a.at));
}

export function logAdmin(key, detail = '') {
  db.log.unshift({ id: newId('l'), at: new Date().toISOString(), actorId: currentUser().id, key, detail });
  db.log = db.log.slice(0, 60);
  save();
}
