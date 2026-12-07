import { h } from './dom.js';
import { t, num } from '../i18n.js';

const fmt = (v) => num(Math.round(v * 10) / 10);

/** Stars with the number beside them, e.g. 4,5/5. */
export function stars(value, { count, sample } = {}) {
  return h('span', { class: 'rating' },
    h('span', { class: 'stars', 'aria-hidden': 'true', style: `--fill:${(value / 5) * 100}%` }, '★★★★★'),
    h('strong', null, `${fmt(value)}/5`),
    count > 1 && h('span', { class: 'meta' }, t('rating.count', { n: num(count) })),
    sample && h('span', { class: 'badge badge-neutral' }, t('rating.sample')));
}
export const noRating = () => h('span', { class: 'meta' }, t('rating.none'));
