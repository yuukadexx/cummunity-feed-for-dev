// Project covers: the uploaded image, or a deterministic wireframe of the kind of product it is.
import { h, s, safeUrl } from './dom.js';

const hash = (str) => [...str].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

function drawing(category, seed) {
  let n = seed;
  const rand = (min, max) => { n = (n * 1103515245 + 12345) >>> 0; return min + ((n >>> 8) % (max - min + 1)); };
  const box = (x, y, w, hgt, cls = 'cv-panel', rx = 4) => s('rect', { x, y, width: w, height: hgt, rx, class: cls });
  const bar = (x, y, w, cls = 'cv-line') => box(x, y, w, 5, cls, 2.5);
  const out = [];
  const frame = (x, y, w, hgt) => { out.push(box(x, y, w, hgt, 'cv-frame', 8)); };

  if (category === 'mobile') {
    [62, 160, 258].forEach((x, i) => {
      const y = i === 1 ? 26 : 48;
      frame(x, y, 80, 180);
      out.push(bar(x + 26, y + 8, 28), box(x + 8, y + 22, 64, rand(34, 52), i === 1 ? 'cv-accent-soft' : 'cv-panel'));
      for (let r = 0; r < 4; r++) out.push(bar(x + 8, y + 88 + r * 16, rand(30, 64)));
      if (i === 1) out.push(box(x + 8, y + 154, 64, 16, 'cv-accent'));
    });
  } else if (category === 'devtool' || category === 'infra') {
    frame(40, 28, 320, 190);
    [0, 1, 2].forEach((i) => out.push(s('circle', { cx: 54 + i * 11, cy: 42, r: 3, class: 'cv-line' })));
    for (let r = 0; r < 9; r++) {
      const indent = [0, 0, 1, 1, 2, 1, 0, 1, 0][r] * 18;
      out.push(bar(56 + indent, 62 + r * 17, 10, r % 3 === 0 ? 'cv-accent' : 'cv-line'), bar(74 + indent, 62 + r * 17, rand(50, 150)));
      if (rand(0, 2) === 0) out.push(bar(240 + rand(0, 20), 62 + r * 17, rand(30, 70), 'cv-green'));
    }
  } else if (category === 'ai') {
    frame(30, 34, 140, 180);
    for (let r = 0; r < 8; r++) out.push(bar(46, 54 + r * 19, rand(60, 108)));
    out.push(box(42, 88, 116, 16, 'cv-outline'), s('path', { d: 'M170 96 C200 96 200 96 228 96', class: 'cv-wire' }));
    frame(230, 34, 140, 180);
    for (let r = 0; r < 6; r++) out.push(bar(246, 58 + r * 24, 24, 'cv-accent'), bar(278, 58 + r * 24, rand(40, 76)));
  } else if (category === 'design') {
    frame(32, 30, 336, 188);
    ['cv-accent', 'cv-accent-soft', 'cv-green', 'cv-amber', 'cv-panel'].forEach((c, i) => out.push(box(48 + i * 62, 46, 54, 44, c, 6)));
    out.push(box(48, 108, 120, 10, 'cv-line-strong'), bar(48, 128, 150), bar(48, 142, 132), box(48, 168, 66, 24, 'cv-accent', 6), box(122, 168, 66, 24, 'cv-outline', 6));
    out.push(box(226, 108, 126, 26, 'cv-outline', 6), box(226, 142, 126, 26, 'cv-outline', 6), box(226, 176, 36, 18, 'cv-accent-soft', 9), box(268, 176, 36, 18, 'cv-panel', 9));
  } else {
    frame(32, 28, 336, 190);
    out.push(box(42, 38, 66, 170), bar(52, 50, 36, 'cv-accent'));
    for (let r = 0; r < 5; r++) out.push(bar(52, 74 + r * 18, rand(26, 46)));
    [0, 1, 2].forEach((i) => out.push(box(120 + i * 80, 40, 72, 42), bar(130 + i * 80, 50, 30), box(130 + i * 80, 64, rand(30, 50), 9, 'cv-line-strong', 3)));
    out.push(box(120, 92, 232, 70, 'cv-panel'));
    for (let i = 0; i < 12; i++) { const v = rand(12, 52); out.push(box(132 + i * 18, 154 - v, 9, v, i === 8 ? 'cv-accent' : 'cv-accent-soft', 2)); }
    for (let r = 0; r < 3; r++) out.push(bar(120, 174 + r * 13, rand(60, 120)), bar(300, 174 + r * 13, rand(24, 52)));
  }
  return out;
}

export function cover(project, alt = '', fit = 'slice') {
  if (project.cover && safeUrl(project.cover)) return h('img', { class: 'cover', src: project.cover, alt, loading: 'lazy' });
  return s('svg', { class: 'cover', viewBox: '0 0 400 225', preserveAspectRatio: `xMidYMid ${fit}`, role: alt ? 'img' : null, 'aria-label': alt || null, 'aria-hidden': alt ? null : 'true' },
    s('rect', { width: 400, height: 225, class: 'cv-bg' }), drawing(project.category, hash(project.id)));
}
