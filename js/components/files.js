// Attachments. Chat files are small and kept in the app data; delivery files go up to 25 MB and are kept in IndexedDB.
import { h } from './dom.js';
import { icon } from './icons.js';
import * as ui from './ui.js';
import { t } from '../i18n.js';
import { putBlob, getBlob, newFileId } from '../filestore.js';

export const CHAT_MAX = 400 * 1024;
export const DELIVERY_MAX = 25 * 1024 * 1024;
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf', txt: 'text/plain', zip: 'application/zip' };
const typeOf = (name) => TYPES[String(name).split('.').pop().toLowerCase()];
export const ACCEPT = Object.keys(TYPES).map((x) => `.${x}`).join(',');

const size = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);

const idOk = (ref) => /^f-[a-z0-9-]{6,40}$/.test(String(ref));

/** Stored files are only linked if their content matches an allowed type. */
export function fileLink(file) {
  const type = typeOf(file.name);
  if (type && idOk(file.ref)) {
    const a = h('a', { class: 'attachment', href: '#', role: 'button' }, icon('clip', 14), h('span', null, file.name), h('span', { class: 'meta' }, size(file.size)));
    a.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        const blob = await getBlob(file.ref);
        if (!blob) throw new Error('missing');
        const url = URL.createObjectURL(new Blob([blob], { type }));
        const link = h('a', { download: file.name });
        link.setAttribute('href', url);
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } catch { ui.toast(t('deliver.fileMissing'), 'danger'); }
    });
    return a;
  }
  if (!type || !String(file.data).startsWith(`data:${type};base64,`)) return h('span', { class: 'attachment' }, icon('clip', 14), file.name);
  const a = h('a', { class: 'attachment', download: file.name }, icon('clip', 14), h('span', null, file.name), h('span', { class: 'meta' }, size(file.size)));
  a.setAttribute('href', file.data);
  return a;
}

/** max: CHAT_MAX keeps the file inside the app data; DELIVERY_MAX stores it in IndexedDB. */
export function readFile(file, { max = CHAT_MAX } = {}) {
  return new Promise((resolve, reject) => {
    const type = typeOf(file.name);
    if (!type || file.size > max || file.size === 0) { reject(new Error('file')); return; }
    const name = file.name.slice(-80);
    if (max > CHAT_MAX) {
      const ref = newFileId();
      putBlob(ref, file).then(() => resolve({ name, type, size: file.size, ref }), reject);
      return;
    }
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve({ name, type, size: file.size, data: `data:${type};base64,${String(reader.result).split(',')[1] || ''}` });
    reader.readAsDataURL(file);
  });
}
