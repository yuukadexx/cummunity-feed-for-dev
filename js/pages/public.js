// Landing, about, login, client registration.
import { h, s } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { projectTile, section, pageHead, displayPerson, catLabel, availability, askDeveloper } from '../components/domain.js';
import { t, tx, ago, num } from '../i18n.js';
import { isVerified } from '../verify.js';
import { db, save, publishedProjects, publicMembers, currentUser, currentStaff, isClient, homePath, signIn, newAccount, member } from '../state.js';
import { navigate } from '../router.js';

/** Public activity drawn as a commit graph: one lane each for people, projects and services. */
function activityGraph() {
  const items = [];
  const projects = [...publishedProjects()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const people = publicMembers().filter((m) => m.availability === 'open');
  const services = db.services.filter((x) => publicMembers().some((m) => m.id === x.memberId));
  for (let i = 0; i < 2; i++) {
    const p = projects[i];
    if (p) items.push({ lane: 1, href: `#/projects/${p.id}`, who: displayPerson(p.ownerId), text: t('graph.updated', { name: displayPerson(p.ownerId).name, project: p.title }), note: ago(p.updatedAt) });
    const m = people[i + 1];
    if (m) items.push({ lane: 0, href: `#/developers/${m.id}`, who: m, text: t('graph.open', { name: m.name }), note: catLabel('spec', m.spec) });
    const sv = services[i + 1];
    if (sv) items.push({ lane: 2, href: `#/services/${sv.id}`, who: member(sv.memberId), text: t('graph.service', { name: member(sv.memberId).name, service: tx(sv.title) }), note: sv.stack.join(', ') });
  }
  const x = [12, 34, 56];
  const H = 68;
  const color = ['var(--accent)', 'var(--lane-2)', 'var(--lane-3)'];
  const lanes = (row, lane) => {
    const kids = [s('line', { x1: x[0], x2: x[0], y1: row === 0 ? H / 2 : 0, y2: row === items.length - 1 ? H / 2 : H, stroke: color[0], 'stroke-width': 2 })];
    for (const l of [1, 2]) {
      const first = items.findIndex((it) => it.lane === l);
      const last = items.map((it) => it.lane).lastIndexOf(l);
      if (row < first || row > last + 1 || first < 0) continue;
      let d;
      if (row === first) d = `M${x[l]} ${H / 2} V${H}`;
      else if (row === last) d = `M${x[l]} 0 V${H / 2}`;
      else if (row === last + 1) continue;
      else d = `M${x[l]} 0 V${H}`;
      kids.push(s('path', { d, stroke: color[l], 'stroke-width': 2, fill: 'none' }));
      // branch out of / merge back into the main lane
      if (row === first) kids.push(s('path', { d: `M${x[0]} 0 C${x[0]} ${H * 0.3} ${x[l]} ${H * 0.18} ${x[l]} ${H / 2}`, stroke: color[l], 'stroke-width': 2, fill: 'none' }));
      if (row === last) kids.push(s('path', { d: `M${x[l]} ${H / 2} C${x[l]} ${H * 0.82} ${x[0]} ${H * 0.7} ${x[0]} ${H}`, stroke: color[l], 'stroke-width': 2, fill: 'none' }));
    }
    kids.push(s('circle', { cx: x[lane], cy: H / 2, r: 5.5, fill: 'var(--surface)', stroke: color[lane], 'stroke-width': 2.5 }));
    return s('svg', { class: 'graph-lanes', viewBox: `0 0 68 ${H}`, width: 68, height: H, 'aria-hidden': 'true' }, kids);
  };
  return h('div', { class: 'graph' },
    h('div', { class: 'graph-head' }, h('h2', null, t('graph.title')),
      h('ul', { class: 'legend' }, [['nav.developers', 0], ['nav.projects', 1], ['nav.services', 2]].map(([k, i]) => h('li', null, h('i', { style: `background:${color[i]}` }), t(k))))),
    h('ol', null, items.map((it, row) => h('li', null, h('a', { class: 'graph-row', href: it.href }, lanes(row, it.lane), ui.avatar(it.who, 30),
      h('span', { class: 'graph-text' }, h('span', { class: 'clamp-2' }, it.text), h('span', { class: 'meta truncate' }, it.note)))))));
}

export const landing = () => buildLanding();
/** The client's home: the same introduction, with the service catalogue under the hero. */
export const clientLanding = (before) => buildLanding(before);

function buildLanding(before) {
  const projects = publishedProjects();
  const devs = publicMembers();
  const featured = ['lumbung', 'tandur', 'posyandu'].map((id) => projects.find((p) => p.id === id)).filter(Boolean);
  for (const p of projects) if (featured.length < 3 && !featured.includes(p)) featured.push(p);
  const skills = Object.entries(devs.flatMap((m) => m.skills).reduce((a, k) => ({ ...a, [k]: (a[k] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return h('div', { class: 'landing' },
    h('section', { class: 'wrap hero' },
      h('div', { class: 'hero-copy' },
        h('h1', { class: 'hero-title' }, h('span', null, 'Connect. '), h('span', null, 'Share. '), h('span', null, 'Build Together.')),
        h('p', { class: 'lead' }, t('home.lead')),
        h('div', { class: 'hero-cta' },
          currentStaff()
            ? ui.button(t('nav.workspace'), { variant: 'primary', size: 'lg', href: '#/app' })
            : ui.button(t('request.cta'), { variant: 'primary', size: 'lg', onClick: () => askDeveloper(null, { team: true }) }),
          ui.button(t('home.findDev'), { size: 'lg', href: '#/developers' }),
          ui.button(t('home.explore'), { variant: 'ghost', size: 'lg', href: '#/projects' })),
        h('dl', { class: 'hero-stats' }, [[devs.length, 'stat.developers'], [projects.length, 'stat.projects'], [devs.filter((m) => m.availability === 'open').length, 'stat.open']]
          .map(([n, k]) => h('div', null, h('dt', null, t(k)), h('dd', null, num(n)))))),
      activityGraph(),
      h('div', { class: 'hero-devs' }, h('ul', { 'aria-label': t('home.developers') }, [false, true].flatMap((copy) => devs.filter((m) => m.availability === 'open').slice(0, 8).map((m) => h('li', copy ? { 'aria-hidden': 'true' } : null,
        h('a', { href: `#/developers/${m.id}`, tabindex: copy ? '-1' : null }, ui.avatar(m, 40), h('span', null, h('strong', { class: 'truncate' }, m.name), h('span', { class: 'meta truncate' }, tx(m.role)))))))))),
    h('div', { class: 'wrap' },
      before,
      section(t('home.featured'), h('ul', { class: 'gallery' }, featured.slice(0, 3).map((p) => h('li', null, projectTile(p)))), [t('home.allProjects'), '#/projects']),
      section(t('home.developers'), h('div', { class: 'split-2' },
        h('ul', { class: 'people-list' }, devs.filter((m) => m.availability === 'open').slice(0, 4).map((m) => h('li', null,
          ui.avatar(m, 44), h('div', { class: 'grow' }, h('h3', null, h('a', { class: 'stretched', href: `#/developers/${m.id}` }, m.name)), h('p', { class: 'meta' }, tx(m.role)), h('p', { class: 'sub small clamp-2' }, tx(m.bio))), availability(m)))),
        h('div', { class: 'skill-index' }, h('h3', null, t('home.bySkill')), h('ul', null, skills.map(([k, n]) => h('li', null, h('a', { href: `#/developers?skill=${encodeURIComponent(k)}` }, h('span', null, k), h('span', { class: 'meta' }, num(n)))))))), [t('home.allDevelopers'), '#/developers']),
      section(t('home.how'), h('div', { class: 'flows' }, ['client', 'member', 'admin'].map((role) => h('div', { class: 'flow' },
        h('h3', null, t(`role.${role}`)), h('ol', null, [1, 2, 3].map((i) => h('li', null, h('span', null, t(`flow.${role}${i}`))))))))),
      h('section', { class: 'band' }, h('div', null, h('h2', null, t('home.bandTitle')), h('p', { class: 'sub' }, t('home.bandText'))),
        h('div', { class: 'hero-cta' }, ui.button(t('nav.services'), { href: '#/services' }), currentStaff()
          ? ui.button(t('nav.workspace'), { variant: 'primary', href: '#/app' })
          : ui.button(t('request.cta'), { variant: 'primary', onClick: () => askDeveloper(null, { team: true }) })))));
}

export function about() {
  return h('div', { class: 'wrap narrow page' },
    pageHead(t('about.title'), t('about.lead')),
    h('div', { class: 'prose' }, h('p', null, t('about.p1')), h('p', null, t('about.p2')),
      h('h3', null, t('about.rules')), h('ul', null, [1, 2, 3, 4].map((i) => h('li', null, t(`about.rule${i}`)))),
      h('h3', null, t('about.demoTitle')), h('p', null, t('about.demo'))),
    h('div', { class: 'hero-cta' }, !currentUser() && ui.button(t('nav.register'), { variant: 'primary', href: '#/register' }), ui.button(t('home.explore'), { href: '#/projects' })));
}

/** Only follow a return path the signed-in role may open. */
const enter = (id, next) => {
  signIn(id);
  ui.toast(t('toast.welcome', { name: member(id).name }));
  const allowed = next && (isClient() ? !/^\/(app|admin)/.test(next) : !next.startsWith('/client'));
  const target = allowed ? next : homePath();
  navigate(isVerified() ? target : `/verify?next=${encodeURIComponent(target)}`);
};

export function login(_, query) {
  const next = query.next?.startsWith('/') ? query.next : '';
  const DEMO = ['arman-hardiansyah', 'salman-alfarizi', 'dewi'];
  const others = db.members.filter((m) => !m.suspended && !DEMO.includes(m.id));
  const pick = ui.select(others.map((m) => [m.id, `${m.name} — ${t(`role.${m.appRole}`)}`]));
  const account = (id) => {
    const m = member(id);
    return m && !m.suspended && [h('h2', { class: 'account-group' }, t(`role.${m.appRole}`)), h('ul', { class: 'accounts' }, h('li', null,
      h('button', { type: 'button', class: 'account', onclick: () => enter(id, next) }, ui.avatar(m, 40), h('span', { class: 'grow' }, h('strong', null, m.name), h('span', { class: 'meta' }, t(`role.${m.appRole}Desc`))), h('span', { class: 'link small' }, t('login.enter')))))];
  };
  return h('div', { class: 'wrap auth' },
    h('h1', null, t('login.title')),
    h('p', { class: 'sub' }, t('login.lead')),
    DEMO.map(account),
    others.length > 0 && h('form', { class: 'inline-form', onsubmit: (e) => { e.preventDefault(); enter(pick.value, next); } }, ui.field(t('login.other'), pick), ui.button(t('login.enter'), { type: 'submit' })),
    h('p', { class: 'notice' }, t('login.memberNote')),
    h('p', { class: 'small' }, t('login.noAccount'), ' ', h('a', { class: 'link', href: `#/register${next ? `?next=${encodeURIComponent(next)}` : ''}` }, t('nav.register'))),
    h('p', { class: 'meta' }, t('login.note')));
}

/** Self-service sign-up exists for clients only. Member accounts come from an admin. */
export function register(_, query) {
  const next = query.next?.startsWith('/') ? query.next : '';
  const name = ui.input({ required: true, maxlength: 60, autocomplete: 'name' });
  const email = ui.input({ type: 'email', required: true, maxlength: 120, autocomplete: 'email' });
  const company = ui.input({ maxlength: 80, autocomplete: 'organization' });
  const form = h('form', {
    class: 'form', novalidate: true,
    onsubmit: (e) => {
      e.preventDefault();
      if (!ui.validate(form)) return;
      const account = newAccount({ name: name.value.trim(), email: email.value.trim(), appRole: 'client' });
      account.company = company.value.trim();
      db.members.push(account); save(); enter(account.id, next);
    },
  },
    ui.field(t('contact.name'), name), ui.field('Email', email, { hint: t('register.emailHint') }), ui.field(t('register.company'), company, { optional: true }),
    ui.button(t('register.submit'), { variant: 'primary', type: 'submit', size: 'lg' }));
  return h('div', { class: 'wrap auth' }, h('h1', null, t('register.title')), h('p', { class: 'sub' }, t('register.lead')), form,
    h('p', { class: 'notice' }, t('register.note')),
    h('p', { class: 'small' }, t('register.have'), ' ', h('a', { class: 'link', href: `#/login${next ? `?next=${encodeURIComponent(next)}` : ''}` }, t('nav.login'))));
}

export const notFound = () => h('div', { class: 'wrap page' }, ui.empty(t('notFound.title'), t('notFound.text'), ui.button(t('nav.home'), { variant: 'primary', href: '#/' })));
