// The "Needs your action" block shown on the overview pages. Shows nothing when nothing waits.
import { h } from './dom.js';
import * as ui from './ui.js';
import { t, ago, num } from '../i18n.js';

export function actionCenter(tasks, { limit = 5 } = {}) {
  if (!tasks.length) return null;
  return h('section', { class: 'section actions', 'aria-label': t('task.title') },
    h('div', { class: 'section-head' }, h('h2', null, t('task.title')), ui.badge(num(tasks.length), 'warning')),
    h('ul', { class: 'rows' }, tasks.slice(0, limit).map((x) => h('li', { class: 'row' },
      h('div', { class: 'grow' }, h('a', { class: 'strong truncate', href: x.href }, x.title || t(x.label)), h('p', { class: 'meta truncate' }, [x.who, x.at && ago(x.at)].filter(Boolean).join(' · '))),
      ui.badge(t(x.label), 'warning'), ui.button(t('task.open'), { size: 'sm', href: x.href })))),
    tasks.length > limit && h('p', { class: 'meta' }, t('task.more', { n: num(tasks.length - limit) })));
}
