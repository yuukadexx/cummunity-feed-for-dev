// Entry point: routes, access rules and the page frame.
import { invoice, payments } from './pages/invoice.js';
import { fill, h } from './components/dom.js';
import * as ui from './components/ui.js';
import { publicShell, appShell } from './components/shell.js';
import { route, startRouter, navigate, rerender } from './router.js';
import { currentUser, isAdmin, isClient, resetData, setSaveErrorHandler } from './state.js';
import { initTheme } from './theme.js';
import { t } from './i18n.js';
import * as site from './pages/public.js';
import * as projects from './pages/projects.js';
import * as devs from './pages/developers.js';
import * as services from './pages/services.js';
import * as requests from './pages/requests.js';
import { chatList, chatRoom } from './pages/chats.js';
import { verifyEmail } from './pages/verify.js';
import { walletPage, adminWithdrawals } from './pages/wallet.js';
import { isVerified } from './verify.js';
import { settle } from './orders.js';
import { settleNegotiations } from './negotiation.js';
import { updateFab } from './components/fab.js';
import { updateTabbar } from './components/tabbar.js';
import { overview } from './pages/overview.js';
import * as community from './pages/community.js';
import * as talks from './pages/discussions.js';
import * as collab from './pages/collaboration.js';
import * as events from './pages/events.js';
import { notifications } from './pages/notifications.js';
import * as account from './pages/account.js';
import * as admin from './pages/admin.js';

const page = (path, handler, title, options = {}) => route(path, handler, { title, ...options });
const member = (path, handler, title) => page(path, handler, title, { area: 'app' });
const adminOnly = (path, handler, title) => page(path, handler, title, { area: 'admin' });

page('/', site.landing, 'nav.home');
page('/about', site.about, 'nav.about');
page('/login', site.login, 'nav.login');
page('/register', site.register, 'nav.register');
page('/join', site.register, 'nav.register');
page('/verify', verifyEmail, 'verify.title', { signedIn: true });
const client = (path, handler, title) => page(path, handler, title, { area: 'client' });
client('/client', requests.clientHome, 'client.homeTitle');
client('/client/requests', requests.clientRequests, 'client.myRequests');
client('/client/notifications', notifications, 'nav.notifications');
client('/client/new', requests.newRequest, 'request.cta');
client('/client/requests/:id', requests.requestDetail, 'client.myRequests');
client('/client/chats', chatList, 'chat.archiveTitle');
client('/client/payments', payments, 'payments.title');
page('/invoice/:id', invoice, 'invoice.title', { signedIn: true });
client('/client/chats/:id', chatRoom, 'chat.archiveTitle');
client('/client/settings', requests.clientSettings, 'nav.settings');
page('/projects', projects.gallery, 'nav.projects');
page('/projects/:id', projects.projectDetail, 'nav.projects');
page('/developers', devs.directory, 'nav.developers');
page('/developers/:id', devs.profile, 'nav.developers');
page('/services', services.services, 'nav.services');
page('/services/:id', services.serviceDetail, 'nav.services');

member('/app', overview, 'nav.overview');
member('/app/community', community.feed, 'nav.community');
member('/app/community/:id', community.postDetail, 'nav.community');
member('/app/discussions', talks.discussions, 'nav.discussions');
member('/app/discussions/:id', talks.discussionDetail, 'nav.discussions');
member('/app/projects', projects.manage, 'nav.myProjects');
member('/app/projects/new', () => projects.editor({}), 'project.new');
member('/app/projects/:id/edit', projects.editor, 'project.editTitle');
member('/app/collaboration', collab.board, 'nav.collaboration');
member('/app/collaboration/:id', collab.collabDetail, 'nav.collaboration');
member('/app/members', devs.members, 'nav.members');
member('/app/events', events.events, 'nav.events');
member('/app/events/:id', events.eventDetail, 'nav.events');
member('/app/inquiries', requests.inbox, 'nav.inquiries');
member('/app/inquiries/:id', requests.requestDetail, 'nav.inquiries');
member('/app/chats', chatList, 'chat.archiveTitle');
member('/app/chats/:id', chatRoom, 'chat.archiveTitle');
member('/app/wallet', walletPage, 'nav.wallet');
member('/app/notifications', notifications, 'nav.notifications');
member('/app/profile', account.myProfile, 'nav.profile');
member('/app/settings', account.settings, 'nav.settings');

adminOnly('/admin', admin.adminOverview, 'admin.overview');
adminOnly('/admin/members', admin.adminMembers, 'admin.members');
adminOnly('/admin/requests', requests.adminRequests, 'admin.requests');
adminOnly('/admin/requests/:id', requests.requestDetail, 'admin.requests');
adminOnly('/admin/withdrawals', adminWithdrawals, 'admin.withdrawals');
adminOnly('/admin/content', admin.adminContent, 'admin.content');
adminOnly('/admin/reports', admin.adminReports, 'admin.reports');
adminOnly('/admin/announcements', admin.adminAnnouncements, 'admin.announcements');
adminOnly('/admin/events', admin.adminEvents, 'admin.events');
adminOnly('/admin/activity', admin.adminActivity, 'admin.activity');

const root = document.getElementById('app');

function render(current, changed) {
  const { handler, params, query, path, options } = current;
  settle();
  settleNegotiations();
  const area = options.area;

  if (area && !currentUser()) { navigate(`/login?next=${encodeURIComponent(path)}`); return; }
  if (options.signedIn && !currentUser()) { navigate('/login'); return; }
  // Member, client and admin areas need a verified email.
  if (area && !isVerified()) { navigate(`/verify?next=${encodeURIComponent(path)}`); return; }
  // Each role stays in its own area.
  if (area === 'client' && !isClient()) { navigate('/app'); return; }
  if ((area === 'app' || area === 'admin') && isClient()) { navigate('/client'); return; }
  // Close overlays left over from the previous page.
  if (changed) document.querySelectorAll('dialog').forEach((d) => d.close());

  try {
    let content;
    if (!handler) content = site.notFound();
    else if (area === 'admin' && !isAdmin()) content = h('div', { class: 'page' }, ui.empty(t('admin.denied'), t('admin.deniedText'), ui.button(t('nav.workspace'), { variant: 'primary', href: '#/app' })));
    else content = handler(params, query);
    // Public pages keep the public frame, even when signed in.
    fill(root, area === 'app' || area === 'admin' ? appShell(content, path, area) : publicShell(content, path));
    updateFab(path);
    updateTabbar(path);
  } catch (error) {
    console.error(error);
    fill(root, h('main', { class: 'wrap page' }, ui.empty(t('error.title'), t('error.text'), ui.button(t('settings.reset'), { variant: 'primary', onClick: () => { resetData(); navigate('/'); rerender(); } }))));
  }

  // "Unavailable" states are the whole page, so their title is the page heading.
  const lone = !root.querySelector('h1') && root.querySelector('.empty h3');
  if (lone) lone.replaceWith(h('h1', null, lone.textContent));

  document.title = `${t(handler ? options.title : 'notFound.title')} — CFD`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  if (changed && document.activeElement === document.body) document.getElementById('main')?.focus({ preventScroll: true });
}

initTheme();
setSaveErrorHandler(() => ui.toast(t('error.storage'), 'danger'));
// Another tab changed the data: reload so both stay consistent.
window.addEventListener('storage', (e) => { if (e.key === 'cfd.data' && !document.querySelector('dialog')) location.reload(); });
startRouter(render);
