// Small flags drawn as SVG, so they look the same on every system (emoji flags do not on Windows).
import { s } from './dom.js';

const box = (children, label) => s('svg', { viewBox: '0 0 24 16', width: 22, height: 15, class: 'flag', role: 'img', 'aria-label': label }, s('clipPath', { id: `fc-${label}` }, s('rect', { width: 24, height: 16, rx: 2.5 })), s('g', { 'clip-path': `url(#fc-${label})` }, children));

const FLAGS = {
  id: (n) => box([s('rect', { width: 24, height: 8, fill: '#E70011' }), s('rect', { y: 8, width: 24, height: 8, fill: '#FFFFFF' }), s('rect', { width: 24, height: 16, rx: 2.5, fill: 'none', stroke: 'rgba(128,128,128,.45)' })], n),
  en: (n) => box([
    s('rect', { width: 24, height: 16, fill: '#012169' }),
    s('path', { d: 'M0 0l24 16M24 0L0 16', stroke: '#FFFFFF', 'stroke-width': 3.2 }),
    s('path', { d: 'M0 0l24 16M24 0L0 16', stroke: '#C8102E', 'stroke-width': 1.2 }),
    s('path', { d: 'M12 0v16M0 8h24', stroke: '#FFFFFF', 'stroke-width': 5.2 }),
    s('path', { d: 'M12 0v16M0 8h24', stroke: '#C8102E', 'stroke-width': 3 })], n),
  ja: (n) => box([s('rect', { width: 24, height: 16, fill: '#FFFFFF' }), s('circle', { cx: 12, cy: 8, r: 4.6, fill: '#BC002D' }), s('rect', { width: 24, height: 16, rx: 2.5, fill: 'none', stroke: 'rgba(128,128,128,.45)' })], n),
};

export const flag = (lang, name) => (FLAGS[lang] || FLAGS.en)(`${lang}-${name || 'flag'}`.replace(/[^a-z0-9-]/gi, ''));
