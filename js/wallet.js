// Member earnings, payout method and withdrawals. Demo only: no money moves, and only the
// last four digits of an account or wallet number are ever stored.
import { db, save, currentUser, member, newId, notify, logAdmin, isStaff } from './state.js';
import { completedOrders, splitOf } from './orders.js';
import { isVerified } from './verify.js';

export const MIN_WITHDRAW = 50000;
export const PROVIDERS = { bank: ['BCA', 'BNI', 'BRI', 'Mandiri', 'BSI'], ewallet: ['GoPay', 'OVO', 'DANA', 'ShopeePay'] };

const sum = (list, pick) => list.reduce((a, x) => a + pick(x), 0);
export const withdrawalsOf = (id) => db.withdrawals.filter((w) => w.memberId === id).sort((a, b) => b.at.localeCompare(a.at));

/** All figures are derived from orders and withdrawals; no balance is stored that could drift. */
export function balanceOf(id) {
  const earned = sum(completedOrders(id), (i) => splitOf(i.order).net);
  const held = sum(db.inquiries.filter((i) => i.order?.devId === id && ['working', 'delivered', 'disputed'].includes(i.order.stage)), (i) => splitOf(i.order).net);
  const pending = sum(withdrawalsOf(id).filter((w) => w.status === 'requested'), (w) => w.amount);
  const paid = sum(withdrawalsOf(id).filter((w) => w.status === 'paid'), (w) => w.amount);
  return { earned, held, pending, paid, available: earned - pending - paid };
}

export function setPayout({ method, provider, holder, number }) {
  const me = currentUser();
  const digits = String(number).replace(/[\s-]/g, '');
  if (!isStaff(me) || !isVerified(me) || !PROVIDERS[method]?.includes(provider) || !holder.trim() || !/^\d{8,20}$/.test(digits)) return false;
  me.payout = { method, provider, holder: holder.trim(), last4: digits.slice(-4) };
  return save();
}

/** A client's saved way to pay. Simulation: only the last 4 digits are kept, never the full number. */
export function setPaymentMethod({ method, provider, holder, number }) {
  const me = currentUser();
  const digits = String(number).replace(/[\s-]/g, '');
  if (!me || me.appRole !== 'client' || !PROVIDERS[method]?.includes(provider) || !holder.trim() || !/^\d{8,20}$/.test(digits)) return false;
  me.payment = { method, provider, holder: holder.trim(), last4: digits.slice(-4) };
  return save();
}
export function clearPaymentMethod() {
  const me = currentUser();
  if (!me || me.appRole !== 'client') return false;
  delete me.payment;
  return save();
}

export function requestWithdrawal(amount) {
  const me = currentUser();
  if (!isStaff(me) || !isVerified(me) || !me.payout) return false;
  if (!Number.isInteger(amount) || amount < MIN_WITHDRAW || amount > balanceOf(me.id).available) return false;
  db.withdrawals.unshift({ id: newId('w'), memberId: me.id, name: me.name, amount, payout: { ...me.payout }, status: 'requested', at: new Date().toISOString() });
  save();
  for (const a of db.members.filter((m) => m.appRole === 'admin' && !m.suspended)) notify(a.id, 'projects', 'notif.withdrawRequest', '/admin/withdrawals');
  return true;
}

/** Another admin has to decide: nobody pays out their own money. */
export const canDecide = (w) => currentUser()?.appRole === 'admin' && currentUser().id !== w.memberId && w.status === 'requested';

export function decideWithdrawal(w, approve) {
  const me = currentUser();
  if (!canDecide(w)) return false;
  Object.assign(w, { status: approve ? 'paid' : 'rejected', decidedAt: new Date().toISOString(), decidedBy: me.name });
  logAdmin(approve ? 'log.withdrawPaid' : 'log.withdrawRejected', member(w.memberId)?.name || w.name);
  save();
  notify(w.memberId, 'projects', approve ? 'notif.withdrawPaid' : 'notif.withdrawRejected', '/app/wallet');
  return true;
}
