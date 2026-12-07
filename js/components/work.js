// What a developer has actually built: rating, purpose, technology and features per job.
import { h } from './dom.js';
import * as ui from './ui.js';
import { stars, noRating } from './rating.js';
import { t, tx, date } from '../i18n.js';
import { publicReviews } from '../orders.js';

export const featureList = (list) => h('ul', { class: 'features' }, list.map((f) => h('li', null, h('strong', null, tx(f.title)), tx(f.desc) && h('span', { class: 'sub small' }, tx(f.desc)))));

const item = ({ title, href, rating, meta, purpose, stack, features, quote }) => h('li', { class: 'work' },
  h('div', { class: 'work-head' }, h('div', null, h('h3', null, href ? h('a', { href }, title) : title), meta && h('p', { class: 'meta' }, meta)), rating),
  h('div', null, h('h4', null, t('work.purpose')), h('p', { class: 'sub small pre-line' }, purpose || t('work.notFilled'))),
  h('div', null, h('h4', null, t('work.stack')), stack.length ? ui.tags(stack, 12) : h('p', { class: 'sub small' }, t('work.notFilled'))),
  h('div', null, h('h4', null, t('work.features')), features?.length ? featureList(features) : h('p', { class: 'sub small' }, t('work.notFilled'))),
  quote && h('blockquote', { class: 'quote' }, quote));

/** Reviewed client jobs appear by themselves. The client is never named. */
const clientJob = (i) => item({
  title: tx(i.subject), rating: stars(i.order.review.stars), meta: `${t('work.verified')} · ${t('review.client')} · ${date(i.order.completedAt)}`,
  purpose: i.order.delivery?.purpose || i.order.scope, stack: i.order.delivery?.stack || [], features: i.order.delivery?.features, quote: i.order.review.text,
});

export function workHistory(m, projects) {
  const jobs = publicReviews(m.id).map(clientJob);
  const own = projects.map((p) => item({
    title: p.title, href: `#/projects/${p.id}`, rating: p.sampleRating ? stars(p.sampleRating, { sample: true }) : noRating(), meta: t('work.showcase'),
    purpose: tx(p.purpose) || tx(p.summary), stack: p.stack, features: p.features,
  }));
  return jobs.length || own.length ? h('ul', { class: 'work-list' }, jobs, own) : h('p', { class: 'sub' }, t('work.empty'));
}

export function reviewList(m) {
  const reviews = publicReviews(m.id);
  if (!reviews.length) return h('p', { class: 'sub small' }, t('review.none'));
  return h('ul', { class: 'rows' }, reviews.map((i) => h('li', { class: 'row' }, h('div', { class: 'grow stack' },
    h('div', { class: 'order-head' }, h('strong', null, t('review.client')), stars(i.order.review.stars)),
    i.order.review.text && h('p', { class: 'small pre-line' }, i.order.review.text),
    h('p', { class: 'meta' }, `${tx(i.subject)} · ${date(i.order.review.at)}`)))));
}

/** Client jobs only, for a developer who has hidden the rest of their portfolio. */
export const clientHistory = (m) => h('ul', { class: 'work-list' }, publicReviews(m.id).map(clientJob));
