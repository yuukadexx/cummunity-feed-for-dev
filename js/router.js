// Minimal hash router with :params and ?query.
const routes = [];
let render = () => {};
let lastPath = null;

export function route(pattern, handler, options = {}) {
  const names = [];
  const rx = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '$');
  routes.push({ rx, names, handler, options });
}

function parse() {
  const [path, qs = ''] = (location.hash.slice(1) || '/').split('?');
  return { path: path.length > 1 ? path.replace(/\/$/, '') : '/', query: Object.fromEntries(new URLSearchParams(qs)) };
}

export function match() {
  const { path, query } = parse();
  for (const r of routes) {
    const m = path.match(r.rx);
    if (!m) continue;
    const params = {};
    r.names.forEach((n, i) => { try { params[n] = decodeURIComponent(m[i + 1]); } catch { params[n] = m[i + 1]; } });
    return { ...r, params, query, path };
  }
  return { path, query, params: {}, handler: null, options: {} };
}

export const navigate = (to) => { if (location.hash === '#' + to) rerender(); else location.hash = to; };

/** Drop one-shot query flags from the address; some sandboxes refuse history calls. */
export const setUrl = (to) => { try { history.replaceState(null, '', '#' + to); } catch { /* keep the old address */ } };

/** Re-draw the current page, keeping scroll position. */
export function rerender() {
  const y = window.scrollY;
  render(match(), false);
  window.scrollTo(0, y);
}

export function startRouter(fn) {
  render = fn;
  const go = () => {
    const current = match();
    const changed = current.path !== lastPath;
    lastPath = current.path;
    render(current, changed);
    if (changed) window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', go);
  go();
}
