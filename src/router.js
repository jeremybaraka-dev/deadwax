// A small router. Each page is a module with render(params) → { el, mount?, destroy? }.
// Page changes run inside a view transition where the browser has them, so a cover you
// click can travel into the record page.
const routes = [];
let current = null;
let busy = false;

export function route(pattern, load) {
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/\/:([a-z]+)/g, (_, k) => (keys.push(k), '/([^/]+)')) + '/?$');
  routes.push({ rx, keys, load });
}

function match(path) {
  for (const r of routes) {
    const m = path.match(r.rx);
    if (m) return { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

const hooks = { before: [], after: [] };
export const onRoute = (when, f) => hooks[when].push(f);

export async function go(url, { replace = false, scroll = true, transition = true } = {}) {
  const u = new URL(url, location.origin);
  if (u.origin !== location.origin) return (location.href = url);
  if (replace) history.replaceState({}, '', u.pathname + u.search + u.hash);
  else if (u.pathname + u.search !== location.pathname + location.search) history.pushState({}, '', u.pathname + u.search + u.hash);
  await render({ scroll, transition });
}

async function render({ scroll = true, transition = true } = {}) {
  if (busy) return;
  busy = true;
  const path = location.pathname;
  const found = match(path) || match('/404');
  const params = { ...found.params, query: new URLSearchParams(location.search) };
  const mod = await found.r.load();
  const view = document.getElementById('view');
  const swap = () => {
    current?.destroy?.();
    hooks.before.forEach((f) => f(path));
    const page = mod.render(params);
    view.replaceChildren(page.el);
    current = page;
    if (scroll) window.scrollTo(0, 0);
    document.title = page.title ? `${page.title} · Deadwax` : 'Deadwax · Records, mostly.';
  };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (transition && document.startViewTransition && !reduce) {
    const vt = document.startViewTransition(swap);
    await vt.updateCallbackDone.catch(() => {});
  } else swap();
  current?.mount?.();
  hooks.after.forEach((f) => f(path, current));
  busy = false;
}

export function start() {
  addEventListener('popstate', () => render({ scroll: false }));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link], a[href^="/"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('//') || href.startsWith('http')) return;
    e.preventDefault();
    go(href);
  });
  render({ transition: false });
}
