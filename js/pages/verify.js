import { h, fill } from '../components/dom.js';
import * as ui from '../components/ui.js';
import { t } from '../i18n.js';
import { currentUser, homePath, signOut } from '../state.js';
import { isVerified, requestCode, confirmCode } from '../verify.js';
import { navigate } from '../router.js';

export function verifyEmail(_, query) {
  const me = currentUser();
  const next = query.next?.startsWith('/') && !query.next.startsWith('/verify') ? query.next : homePath();
  const root = h('div', { class: 'wrap auth' });
  const email = ui.input({ type: 'email', required: true, maxlength: 120, autocomplete: 'email', value: me.contacts.email || '' });
  const code = ui.input({ required: true, maxlength: 6, inputmode: 'numeric', autocomplete: 'off' });
  let sent = null;

  const send = (e) => {
    e.preventDefault();
    const result = requestCode(email.value);
    if (result.error) { ui.toast(t(result.error), 'danger'); return; }
    sent = result; code.value = ''; draw(); code.focus();
  };
  const confirm = (e) => {
    e.preventDefault();
    const error = confirmCode(code.value);
    if (error) { ui.toast(t(error), 'danger'); if (error !== 'verify.wrong') { sent = null; draw(); } return; }
    ui.toast(t('verify.done'));
    navigate(next);
  };

  function draw() {
    fill(root,
      h('h1', null, t('verify.title')),
      h('p', { class: 'sub' }, t(isVerified(me) ? 'verify.changeLead' : 'verify.lead', { name: me.name })),
      h('form', { class: 'form', novalidate: true, onsubmit: send }, ui.field('Email', email), ui.button(t(sent ? 'verify.resend' : 'verify.send'), { type: 'submit', variant: sent ? 'secondary' : 'primary' })),
      sent && h('div', { class: 'inbox', role: 'status' }, h('p', { class: 'meta' }, t('verify.inbox', { email: sent.email })), h('p', { class: 'inbox-code' }, sent.code)),
      sent && h('form', { class: 'form', novalidate: true, onsubmit: confirm }, ui.field(t('verify.code'), code), ui.button(t('verify.confirm'), { type: 'submit', variant: 'primary' })),
      h('p', { class: 'meta' }, t('verify.note')),
      h('div', null, ui.button(t('action.logout'), { variant: 'ghost', iconName: 'logout', onClick: () => { signOut(); navigate('/'); } })));
  }
  draw();
  return root;
}
