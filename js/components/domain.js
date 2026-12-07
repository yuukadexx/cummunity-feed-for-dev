// Components that know about CFD data.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import { cover } from './cover.js';
import * as ui from './ui.js';
import { t, tx, ago, num, date } from '../i18n.js';
import { db, save, member, currentUser, currentStaff, isClient, canSeeProfile, canSeeProject, publicMembers, isPublicProfile, newId, notify, unnotify, toggle } from '../state.js';
import { navigate } from '../router.js';

export const CATS = {
  project: ['web', 'mobile', 'devtool', 'ai', 'design', 'infra'],
  post: ['showcase', 'question', 'tips', 'news', 'discussion'],
  discussion: ['frontend', 'backend', 'web', 'mobile', 'uiux', 'ai', 'security', 'devops', 'help', 'general'],
  event: ['meetup', 'workshop', 'hackathon', 'talk'],
  spec: ['frontend', 'backend', 'fullstack', 'mobile', 'design', 'ai', 'devops', 'security'],
  availability: ['open', 'limited', 'busy'],
  status: ['idea', 'progress', 'live'],
};
const PREFIX = { project: 'pcat', post: 'postcat', discussion: 'dcat', event: 'ecat', spec: 'spec', availability: 'avail', status: 'pstatus' };
export const catLabel = (kind, key) => t(`${PREFIX[kind]}.${key}`);
export const catOptions = (kind, allLabel) => [...(allLabel ? [['', allLabel]] : []), ...CATS[kind].map((k) => [k, catLabel(kind, k)])];
export const uniq = (list) => [...new Set(list)].sort((a, b) => a.localeCompare(b));
export const splitList = (v) => [...new Set(v.split(',').map((x) => x.trim()).filter(Boolean))].slice(0, 10);
export const matches = (q, ...values) => !q || values.flat().some((v) => String(v ?? '').toLowerCase().includes(q.toLowerCase()));

/** Name shown for an author; private profiles stay anonymous to everyone else. */
export const displayPerson = (id) => {
  const m = member(id);
  if (!m) return { name: t('person.removed') };
  return canSeeProfile(m) ? m : { name: t('person.private') };
};
/** Who a notice is from. Order notices name the other party; clients have no public profile. */
export const noticePerson = (n) => {
  const m = member(n.actorId);
  return m && (m.appRole === 'client' || /order|nego|pay|chat|request|inquiry|project\.done|remind/.test(n.key)) ? m : displayPerson(n.actorId);
};
export function personLink(id, className = 'person-link') {
  const m = member(id);
  const p = displayPerson(id);
  return m && canSeeProfile(m) ? h('a', { class: className, href: `#/developers/${m.id}` }, p.name) : h('span', { class: className }, p.name);
}
export const byline = (id, when, extra, size = 36) => h('div', { class: 'byline' },
  ui.avatar(displayPerson(id), size),
  h('div', { class: 'byline-text' }, personLink(id), h('p', { class: 'meta meta-row' }, h('time', { datetime: when }, ago(when)), extra)));

export const availability = (m) => h('span', { class: `status status-${m.availability}` }, catLabel('availability', m.availability));

export function pageHead(title, desc, actions) {
  return h('header', { class: 'page-head' }, h('div', null, h('h1', null, title), desc && h('p', { class: 'sub' }, desc)), actions && h('div', { class: 'page-actions' }, actions));
}
export const section = (title, body, link, props) => h('section', { class: 'section', ...props },
  h('div', { class: 'section-head' }, h('h2', null, title), link && h('a', { class: 'link small', href: link[1] }, link[0])), body);

export const backLink = (href, label) => h('a', { class: 'back', href }, icon('left', 16), label);

export function projectTile(p) {
  return h('article', { class: 'tile' },
    h('div', { class: 'tile-media' }, cover(p)),
    h('div', { class: 'tile-body' },
      h('div', { class: 'tile-title' }, h('h3', null, h('a', { class: 'stretched', href: `#/projects/${p.id}` }, p.title)), p.visibility === 'draft' && ui.badge(t('project.draft'), 'warning')),
      h('p', { class: 'sub small clamp-2' }, tx(p.summary)),
      h('div', { class: 'tile-foot' }, ui.avatar(displayPerson(p.ownerId), 22), h('span', { class: 'meta truncate' }, displayPerson(p.ownerId).name), h('span', { class: 'meta tile-cat' }, catLabel('project', p.category))),
      ui.tags(p.stack, 3)));
}

// ---------- inquiries ----------
/** Clients file a tracked request, guests register first, members just get in touch. */
export function askDeveloper(m, { service, team } = {}) {
  if (currentStaff()) return contactDialog(m, { service, type: team ? 'team' : service ? 'service' : 'contact' });
  const params = new URLSearchParams({ ...(team ? { team: '1' } : m ? { dev: m.id } : {}), ...(service ? { service: service.id } : {}) });
  const target = `/client/new?${params}`;
  return navigate(isClient() ? target : `/register?next=${encodeURIComponent(target)}`);
}
export function contactDialog(m, { service, type = 'contact' } = {}) {
  const me = currentUser();
  const links = [['email', 'Email', 'mail'], ['github', 'GitHub', 'code'], ['linkedin', 'LinkedIn', 'link'], ['website', t('contact.website'), 'globe']]
    .filter(([k]) => m?.publish[k] && m.contacts[k]);
  const title = type === 'team' ? t('service.hireTeam') : t('contact.title', { name: m.name });

  ui.modal(title, (close) => {
    const root = h('div', { class: 'stack' });
    const f = {
      name: ui.input({ required: true, value: me?.name || '', autocomplete: 'name', maxlength: 80 }),
      email: ui.input({ type: 'email', required: true, value: me?.contacts.email || '', autocomplete: 'email', maxlength: 120 }),
      subject: ui.input({ required: true, value: service ? tx(service.title) : '', maxlength: 120 }),
      project: ui.textarea({ rows: 3, required: true, maxlength: 1500 }),
      message: ui.textarea({ rows: 3, required: true, maxlength: 1500 }),
    };
    const form = h('form', {
      class: 'form', novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        if (!ui.validate(form)) return;
        // Only non-sensitive fields are kept for the status demo; the email address is not stored.
        db.inquiries.unshift({ id: newId('i'), type, targetId: m?.id || null, serviceId: service?.id || null, fromId: me?.id || null, name: f.name.value.trim(), subject: f.subject.value.trim(), status: 'new', at: new Date().toISOString(), brief: f.project.value.trim(), messages: [{ id: newId('im'), authorId: me?.id || null, at: new Date().toISOString(), text: f.message.value.trim() }] });
        save();
        if (m) notify(m.id, 'projects', 'notif.inquiry', `/app/inquiries/${db.inquiries[0].id}`);
        const body = `${f.project.value.trim()}\n\n${f.message.value.trim()}\n\n${f.name.value.trim()} <${f.email.value.trim()}>`;
        const to = m?.publish.email ? m.contacts.email : '';
        fill(root,
          h('h3', null, t('contact.savedTitle')),
          h('p', { class: 'sub' }, t(to ? 'contact.savedMail' : 'contact.savedNoMail')),
          h('div', { class: 'form-actions' },
            ui.button(t('action.close'), { variant: 'ghost', onClick: close }),
            to && ui.button(t('contact.openMail'), { variant: 'primary', iconName: 'mail', href: `mailto:${to}?subject=${encodeURIComponent(f.subject.value.trim())}&body=${encodeURIComponent(body)}` })));
      },
    },
      h('p', { class: 'notice' }, t('contact.demoNote')),
      h('div', { class: 'form-row' }, ui.field(t('contact.name'), f.name), ui.field('Email', f.email)),
      ui.field(t('contact.subject'), f.subject), ui.field(t('contact.project'), f.project), ui.field(t('contact.message'), f.message),
      h('div', { class: 'form-actions' }, ui.button(t('action.cancel'), { variant: 'ghost', onClick: close }), ui.button(t('contact.send'), { variant: 'primary', type: 'submit' })));
    fill(root, links.length > 0 && h('div', { class: 'link-row' }, links.map(([k, label, ic]) => ui.button(label, { size: 'sm', iconName: ic, href: k === 'email' ? `mailto:${m.contacts.email}` : m.contacts[k] }))), form);
    return root;
  }, { wide: true });
}

// ---------- posts ----------
export function postForm(post, onDone) {
  const title = ui.textarea({ required: true, rows: 5, maxlength: 2000, value: post ? tx(post.content) : '' });
  const cat = ui.select(catOptions('post'), { value: post?.category || 'discussion' });
  const tagsIn = ui.input({ value: post?.tags.join(', ') || '', maxlength: 120 });
  const lang = ui.input({ value: post?.code?.lang || '', maxlength: 20 });
  const code = ui.textarea({ rows: 4, class: 'input mono', spellcheck: 'false', maxlength: 4000, value: post?.code?.text || '' });
  const image = ui.imageField(t('post.image'), post?.image, 900);
  ui.formModal(t(post ? 'post.edit' : 'post.create'), [
    ui.field(t('post.content'), title),
    h('div', { class: 'form-row' }, ui.field(t('form.category'), cat), ui.field(t('form.tags'), tagsIn, { optional: true, hint: t('form.commaHint') })),
    h('details', { open: Boolean(post?.code) }, h('summary', null, t('post.addCode')), h('div', { class: 'form' }, ui.field(t('post.codeLang'), lang, { optional: true }), ui.field(t('post.code'), code, { optional: true }))),
    image,
  ], t(post ? 'action.save' : 'action.publish'), () => {
    const text = title.value.trim();
    const data = { category: cat.value, tags: splitList(tagsIn.value), code: code.value.trim() ? { lang: lang.value.trim(), text: code.value.replace(/\s+$/, '') } : null, image: image.value() };
    if (post) {
      Object.assign(post, data);
      if (text !== tx(post.content)) post.content = text;
    } else {
      db.posts.unshift({ id: newId('p'), authorId: currentUser().id, content: text, ...data, createdAt: new Date().toISOString(), likes: [], bookmarks: [], comments: [], hidden: false });
    }
    save(); ui.toast(t(post ? 'toast.saved' : 'toast.published')); onDone();
  }, { wide: true });
}

export function reportDialog(type, targetId) {
  const reason = ui.select(['spam', 'offtopic', 'duplicate', 'abuse'].map((r) => [r, t(`reason.${r}`)]));
  ui.formModal(t('action.report'), [ui.field(t('report.reason'), reason), h('p', { class: 'meta' }, t('report.note'))], t('action.send'), () => {
    db.reports.unshift({ id: newId('rp'), type, targetId, reporterId: currentUser().id, reason: reason.value, status: 'open', at: new Date().toISOString() });
    save(); ui.toast(t('toast.reported'));
  });
}

export const codeBlock = (code) => h('figure', { class: 'code' },
  code.lang && h('figcaption', null, code.lang), h('pre', { tabindex: '0' }, h('code', null, code.text)));

export function commentForm(placeholder, onSubmit) {
  const box = ui.input({ placeholder, 'aria-label': placeholder, maxlength: 1000 });
  return h('form', { class: 'comment-form', onsubmit: (e) => { e.preventDefault(); const v = box.value.trim(); if (!v) { box.focus(); return; } box.value = ''; onSubmit(v); } },
    ui.avatar(currentUser(), 28), box, ui.button(t('action.send'), { type: 'submit', size: 'sm' }));
}

/** Replies under one comment or answer. `target.children` is saved with its parent. */
export function replyThread(target, link) {
  const me = currentUser();
  const wrap = h('div');
  const list = h('ul', { class: 'replies-thread' });
  const slot = h('div');
  function draw() {
    fill(list, (target.children || []).map((c) => h('li', { class: 'comment' }, ui.avatar(displayPerson(c.authorId), 24),
      h('div', null, h('p', { class: 'meta meta-row' }, personLink(c.authorId), h('time', null, ago(c.at))), h('p', { class: 'pre-line small' }, tx(c.text))),
      c.authorId === me.id && ui.iconButton('trash', t('action.delete'), () => { target.children = target.children.filter((x) => x.id !== c.id); save(); draw(); ui.toast(t('toast.deleted')); }))));
  }
  const open = h('button', { type: 'button', class: 'link-btn', onclick: () => {
    if (slot.firstChild) { fill(slot); return; }
    fill(slot, commentForm(t('comment.replyTo', { name: displayPerson(target.authorId).name }), (text) => {
      (target.children ||= []).push({ id: newId('c'), authorId: me.id, text, at: new Date().toISOString() });
      save(); notify(target.authorId, 'community', 'notif.commentReply', link); fill(slot); draw(); ui.toast(t('toast.published'));
    }));
    slot.querySelector('input').focus();
  } }, t('comment.reply'));
  draw();
  fill(wrap, open, list, slot);
  return wrap;
}

export function postItem(post, { full = false, onChange, onTag } = {}) {
  const me = currentUser();
  const mine = post.authorId === me.id;
  const root = h('article', { class: 'post' });
  const toggleBtn = (name, list, label, toastKey, onToggle) => {
    const count = h('span', null, name === 'heart' ? num(post[list].length) : '');
    const btn = h('button', { type: 'button', class: `action action-${name}`, 'aria-pressed': String(post[list].includes(me.id)), 'aria-label': label, 'data-tip': label }, icon(name, 17), count);
    btn.addEventListener('click', () => {
      const on = toggle(post[list], me.id);
      btn.setAttribute('aria-pressed', String(on));
      if (name === 'heart') count.textContent = num(post[list].length);
      if (toastKey) ui.toast(t(on ? toastKey : `${toastKey}Off`));
      onToggle?.(on);
    });
    return btn;
  };
  const commentCount = h('span', null, num(post.comments.length));
  const comments = h('div', { class: 'comments', hidden: !full });
  function drawComments() {
    commentCount.textContent = num(post.comments.length);
    fill(comments,
      h('ul', null, post.comments.map((c) => h('li', { class: 'comment' }, ui.avatar(displayPerson(c.authorId), 28),
        h('div', null, h('p', { class: 'meta meta-row' }, personLink(c.authorId), h('time', null, ago(c.at))), h('p', { class: 'pre-line small' }, tx(c.text)), replyThread(c, `/app/community/${post.id}`)),
        c.authorId === me.id && ui.iconButton('trash', t('action.delete'), () => { post.comments = post.comments.filter((x) => x.id !== c.id); save(); drawComments(); ui.toast(t('toast.deleted')); })))),
      commentForm(t('post.writeComment'), (text) => {
        post.comments.push({ id: newId('c'), authorId: me.id, text, at: new Date().toISOString() });
        save(); notify(post.authorId, 'community', 'notif.comment', `/app/community/${post.id}`); drawComments(); comments.querySelector('input').focus();
      }));
  }
  drawComments();

  fill(root,
    h('div', { class: 'post-head' },
      byline(post.authorId, post.createdAt, h('span', { class: 'pill' }, catLabel('post', post.category))),
      ui.dropdown('more', [
        mine && { label: t('action.edit'), iconName: 'edit', onClick: () => postForm(post, onChange) },
        mine && { label: t('action.delete'), iconName: 'trash', danger: true, onClick: () => ui.confirmDialog(t('confirm.deletePost'), t('action.delete'), () => { db.posts = db.posts.filter((p) => p.id !== post.id); save(); ui.toast(t('toast.deleted')); if (full) navigate('/app/community'); else onChange(); }) },
        !mine && { label: t('action.report'), iconName: 'flag', onClick: () => reportDialog('post', post.id) },
        !full && { label: t('post.open'), iconName: 'external', onClick: () => navigate(`/app/community/${post.id}`) },
      ], t('a11y.more'))),
    h('p', { class: 'post-text pre-line' }, tx(post.content)),
    post.code && codeBlock(post.code),
    post.image && h('img', { class: 'post-image', src: post.image, alt: t('post.imageAlt', { name: displayPerson(post.authorId).name }), loading: 'lazy' }),
    post.tags.length > 0 && ui.tags(post.tags, 6, onTag),
    h('div', { class: 'post-actions' },
      toggleBtn('heart', 'likes', t('action.like'), null, (on) => (on ? notify(post.authorId, 'community', 'notif.like', `/app/community/${post.id}`) : unnotify(post.authorId, 'notif.like', `/app/community/${post.id}`))),
      h('button', { type: 'button', class: 'action', 'aria-label': t('post.comments'), 'data-tip': t('post.comments'), onclick: () => { if (!full) { comments.hidden = !comments.hidden; if (!comments.hidden) comments.querySelector('input').focus(); } else comments.querySelector('input').focus(); } }, icon('comment', 17), commentCount),
      !full && h('a', { class: 'meta link-quiet', href: `#/app/community/${post.id}` }, t('post.open')),
      h('span', { class: 'spacer' }),
      toggleBtn('bookmark', 'bookmarks', t('action.bookmark'), 'toast.bookmarked', () => onChange && !full && onChange('bookmark')),
      ui.iconButton('share', t('action.share'), () => ui.copyLink(`/app/community/${post.id}`))),
    comments);
  return root;
}

export function discussionRow(d) {
  return h('article', { class: 'thread' },
    h('div', { class: 'thread-score', title: t('discussion.votes', { n: num(d.votes.length) }) }, icon('up', 14), h('span', null, num(d.votes.length))),
    h('div', { class: 'thread-main' },
      h('h3', null, h('a', { class: 'stretched', href: `#/app/discussions/${d.id}` }, tx(d.title))),
      h('p', { class: 'meta meta-row' }, h('span', null, displayPerson(d.authorId).name), h('time', null, ago(d.createdAt)), h('span', null, catLabel('discussion', d.category)), d.tags.slice(0, 2).map((x) => h('span', { class: 'tag' }, x)))),
    h('div', { class: 'thread-side' },
      d.solved && h('span', { class: 'solved' }, icon('check', 14), t('discussion.solved')),
      h('span', { class: 'meta replies' }, icon('comment', 14), h('span', null, num(d.replies.length)), h('span', { class: 'sr-only' }, t('discussion.replies')))));
}

export function eventRow(e) {
  const me = currentUser();
  return h('article', { class: 'event-row' },
    h('div', { class: 'datebox', 'aria-hidden': 'true' }, h('span', null, date(e.start, { month: 'short' })), h('strong', null, date(e.start, { day: 'numeric' }).replace('日', ''))),
    h('div', { class: 'event-main' },
      h('h3', null, h('a', { class: 'stretched', href: `#/app/events/${e.id}` }, tx(e.title))),
      h('p', { class: 'meta meta-row' }, h('time', { datetime: e.start }, date(e.start, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), h('span', null, e.location === 'online' ? t('event.online') : e.location), h('span', null, t('event.going', { n: num(e.participants.length) })))),
    me && e.participants.includes(me.id) && ui.badge(t('event.registered'), 'success'));
}

export const memberOptions = () => publicMembers().map((m) => [m.id, m.name]);
export { isPublicProfile, canSeeProject };
