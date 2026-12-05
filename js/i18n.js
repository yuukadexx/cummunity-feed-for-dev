import { read, write } from './storage.js';
import { dict } from './i18n/dictionary.js';

export const LANGS = ['id', 'en', 'ja'];
export const LANG_NAMES = { id: 'Bahasa Indonesia', en: 'English', ja: '日本語' };
const LOCALES = { id: 'id-ID', en: 'en-US', ja: 'ja-JP' };

let lang = LANGS.includes(read('lang')) ? read('lang') : 'id';

export const getLang = () => lang;
export function setLang(next) {
  if (!LANGS.includes(next)) return;
  lang = next;
  write('lang', next);
  document.documentElement.lang = next;
}

/** UI string. Dictionary rows are [id, en, ja]; English is the fallback. */
export function t(key, vars) {
  const row = dict[key];
  let out = row ? (row[LANGS.indexOf(lang)] || row[1]) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  return out;
}

/** Content value: seeded content is {id,en,ja}; user-written content is a plain string. */
export function tx(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || value.id || '';
}

export const num = (n) => new Intl.NumberFormat(LOCALES[lang]).format(n);
export const money = (n) => new Intl.NumberFormat(LOCALES[lang], { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
export const date = (v, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(LOCALES[lang], opts).format(new Date(v));
export const dateTime = (v) => date(v, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function ago(v) {
  const diff = (new Date(v) - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(LOCALES[lang], { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 14) return rtf.format(Math.round(diff / 86400), 'day');
  return date(v);
}

document.documentElement.lang = lang;
