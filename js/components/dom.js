// Safe DOM construction: text always becomes text nodes; URLs are protocol-checked. No innerHTML anywhere.
const SAFE_URL = /^(https?:|mailto:|#|assets\/|data:image\/(png|jpe?g|webp|gif);)/i;
export const safeUrl = (url) => (typeof url === 'string' && SAFE_URL.test(url.trim()) ? url.trim() : '');

const PROPS = new Set(['value', 'checked', 'selected', 'disabled', 'required', 'multiple', 'open', 'hidden', 'readOnly']);

function apply(el, props) {
  for (const [key, val] of Object.entries(props || {})) {
    if (val === undefined || val === null || (val === false && !PROPS.has(key))) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), val);
    else if (key === 'class') el.setAttribute('class', val);
    else if (key === 'style') el.setAttribute('style', val);
    else if (key === 'href' || key === 'src') { const u = safeUrl(val); if (u) el.setAttribute(key, u); }
    else if (PROPS.has(key)) el[key] = val;
    else el.setAttribute(key, val === true ? '' : val);
  }
}

function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue;
    if (Array.isArray(child)) append(el, child);
    else el.append(child instanceof Node ? child : String(child));
  }
}

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  const late = props && 'value' in props && tag === 'select';
  apply(el, props);
  append(el, children);
  if (late) el.value = props.value;
  return el;
}

export function s(tag, attrs, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== undefined && v !== null) el.setAttribute(k, v);
  append(el, children);
  return el;
}

export const fill = (el, ...children) => { el.replaceChildren(); append(el, children); return el; };

// Sandboxed previews block native form submission, so the `submit` event never fires.
// Deliver it ourselves: handlers behave the same everywhere and the page never navigates.
const submitForm = (form, submitter) => form.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter }));
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('button[type="submit"]');
  if (!btn?.form || btn.disabled) return;
  e.preventDefault();
  submitForm(btn.form, btn);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches?.('form input:not([type="checkbox"]):not([type="radio"]):not([type="file"])')) return;
  e.preventDefault();
  submitForm(e.target.form);
});
