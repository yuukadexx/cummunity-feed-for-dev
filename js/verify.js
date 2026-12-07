// Email verification. Demo only: nothing is sent, the code is shown on screen.
// The code lives in memory and is never written to storage.
import { db, save, currentUser } from './state.js';

const TTL = 10 * 60 * 1000;
const TRIES = 5;
let pending = null;

/** An account is verified for exactly the address it confirmed; changing it undoes that. */
export const isVerified = (m = currentUser()) => Boolean(m?.verifiedEmail) && m.verifiedEmail === String(m.contacts?.email || '').toLowerCase();

const taken = (email) => db.members.some((m) => m.id !== currentUser().id && m.verifiedEmail === email);

export function requestCode(raw) {
  const email = raw.trim().toLowerCase();
  if (!currentUser() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'form.email' };
  if (taken(email)) return { error: 'verify.taken' };
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  pending = { userId: currentUser().id, email, code, expires: Date.now() + TTL, tries: 0 };
  return { code, email };
}

export function confirmCode(code) {
  const me = currentUser();
  if (!pending || pending.userId !== me?.id || Date.now() > pending.expires) { pending = null; return 'verify.expired'; }
  if (code.trim() !== pending.code) {
    pending.tries += 1;
    if (pending.tries >= TRIES) { pending = null; return 'verify.expired'; }
    return 'verify.wrong';
  }
  if (taken(pending.email)) return 'verify.taken';
  // A new address is never published without the owner choosing to.
  if (String(me.contacts.email || '').toLowerCase() !== pending.email && me.publish) me.publish.email = false;
  me.contacts.email = pending.email;
  me.verifiedEmail = pending.email;
  pending = null;
  save();
  return null;
}
