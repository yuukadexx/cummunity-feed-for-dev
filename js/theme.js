import { read, write } from './storage.js';

const MODES = ['dark', 'light', 'system'];
const media = window.matchMedia('(prefers-color-scheme: light)');

export function getTheme() {
  const saved = read('theme', 'system');
  return MODES.includes(saved) ? saved : 'system';
}

function apply() {
  const mode = getTheme();
  document.documentElement.dataset.accent = getAccent();
  document.documentElement.dataset.theme = mode === 'system' ? (media.matches ? 'light' : 'dark') : mode;
}

export function setTheme(mode) { write('theme', mode); apply(); }

export const ACCENTS = ['teal', 'blue', 'orange', 'mono'];
export const getAccent = () => (ACCENTS.includes(read('accent')) ? read('accent') : 'teal');
export function setAccent(name) { write('accent', name); apply(); }

export function initTheme() {
  apply();
  media.addEventListener('change', apply);
}
