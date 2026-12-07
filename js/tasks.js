// "Needs your action": what is waiting for the signed-in person. Built from the same rules the
// order pages use, so a task is listed exactly when the matching button is available.
import { db, currentUser } from './state.js';
import { t, tx, money } from './i18n.js';
import { myTurn, canResolve, linkFor } from './orders.js';
import { canDecide } from './wallet.js';

const hash = (path) => `#${path}`;
const byNewest = (a, b) => b.at.localeCompare(a.at);

/** A developer's open work: new requests to answer, offers to answer, jobs to hand over. */
export function developerTasks() {
  const me = currentUser();
  if (!me) return [];
  const mine = db.inquiries.filter((i) => i.targetId === me.id);
  const fresh = mine.filter((i) => !i.order && !i.pricing && !i.nego && i.status === 'new')
    .map((i) => ({ id: i.id, label: 'task.newRequest', title: tx(i.subject), who: i.name, at: i.at, href: hash(linkFor(me.id, i)) }));
  const turns = mine.filter((i) => myTurn(i))
    .map((i) => ({ id: i.id, label: myTurn(i), title: tx(i.subject), who: i.name, at: i.order?.deliveredAt || i.order?.paidAt || i.at, href: hash(linkFor(me.id, i)) }));
  return [...fresh, ...turns].sort(byNewest);
}

/** An admin's queue: disputes to decide, withdrawals to approve, reports to review. */
export function adminTasks() {
  const me = currentUser();
  if (me?.appRole !== 'admin') return [];
  const disputes = db.inquiries.filter(canResolve)
    .map((i) => ({ id: i.id, label: 'task.dispute', title: tx(i.subject), who: i.order.devName, at: i.order.dispute?.at || i.at, href: `#/admin/requests/${i.id}` }));
  const payouts = (db.withdrawals || []).filter(canDecide)
    .map((w) => ({ id: w.id, label: 'task.withdrawal', title: `${w.name} · ${money(w.amount)}`, who: '', at: w.at, href: '#/admin/withdrawals' }));
  const reports = db.reports.filter((r) => r.status === 'open')
    .map((r) => ({ id: r.id, label: 'task.report', title: t(`reason.${r.reason}`), who: '', at: r.at, href: '#/admin/reports' }));
  return [...disputes, ...payouts, ...reports].sort(byNewest);
}
