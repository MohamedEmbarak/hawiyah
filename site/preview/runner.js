// Preview runner: mounts one example at a time in this document and answers the
// editor page through postMessage. Every framework module comes from the import
// map of preview.html, built from the published @hawiyah packages.
//
// Messages in:  { type: 'run', id, framework, code, css, html, env }
//               { type: 'env', env }
// Messages out: { type: 'ready' } | { type: 'ran', id, ms } | { type: 'error', id, message }

const app = document.getElementById('app');
const stage = document.getElementById('stage');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';

let current = { teardown: null, id: 0 };
let injected = [];
let env = {};

function post(message) {
  window.parent.postMessage(message, window.location.origin);
}

function report(id, error) {
  const message = error instanceof Error ? `${error.name === 'Error' ? '' : `${error.name}: `}${error.message}` : String(error);
  post({ type: 'error', id, message });
}

window.addEventListener('error', (event) => report(current.id, event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => report(current.id, event.reason));

/* ------------------------------------------------------------------ env */

function writeAttributes(next) {
  const root = document.documentElement;
  root.lang = next.lang;
  root.dir = next.dir;
  root.dataset.hwMode = next.mode;
  root.dataset.hwDensity = next.density;
  root.dataset.hwTheme = next.theme ?? 'dga';
  if (next.width) stage.dataset.width = String(next.width);
  else delete stage.dataset.width;
}

/** Elements that move as boxes: inline boxes ignore transforms. */
function movable(root) {
  const list = [];
  for (const el of root.querySelectorAll('*')) {
    if (list.length >= 400) break;
    if (el instanceof SVGElement && el.ownerSVGElement) continue;
    const display = getComputedStyle(el).display;
    if (display === 'inline' || display === 'none' || display === 'contents') continue;
    list.push(el);
  }
  return list;
}

/**
 * The direction mirror: every box glides from where it stood to its mirrored
 * place. Offsets are taken relative to the parent box, so nested motion adds up
 * to the true path instead of doubling it.
 */
function mirror(apply) {
  const elements = movable(app);
  const parentOf = (el) => el.parentElement ?? app;
  const before = new Map();
  for (const el of [app, ...elements]) before.set(el, el.getBoundingClientRect());
  apply();
  const after = new Map();
  for (const el of [app, ...elements]) after.set(el, el.getBoundingClientRect());
  for (const el of elements) {
    const parent = parentOf(el);
    const b = before.get(el);
    const a = after.get(el);
    const pb = before.get(parent) ?? before.get(app);
    const pa = after.get(parent) ?? after.get(app);
    const dx = (b.left - pb.left) - (a.left - pa.left);
    const dy = (b.top - pb.top) - (a.top - pa.top);
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: 560, easing: EASE_OUT, composite: 'add' },
    );
  }
}

function applyEnv(next, animate) {
  const previous = env;
  env = next;
  const dirChanged = previous.dir && previous.dir !== next.dir;
  const lookChanged = previous.mode && (previous.mode !== next.mode || previous.density !== next.density);
  if (!animate || reduceMotion.matches) {
    writeAttributes(next);
    return;
  }
  if (dirChanged) {
    mirror(() => writeAttributes(next));
    return;
  }
  if (lookChanged && document.startViewTransition) {
    document.startViewTransition(() => writeAttributes(next));
    return;
  }
  writeAttributes(next);
}

/* ------------------------------------------------------------------ run */

async function importCode(code) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function injectCss(css) {
  if (!css) return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  injected.push(style);
}

const firstFunction = (module) => Object.values(module).find((value) => typeof value === 'function');

const mounts = {
  async vanilla(host, message) {
    host.innerHTML = message.html;
    for (const script of host.querySelectorAll('script')) {
      const code = script.textContent ?? '';
      script.remove();
      if (script.type === 'module') await importCode(code);
      else new Function(code)();
    }
    const { enhance } = await import('@hawiyah/vanilla');
    const undo = enhance(host);
    return () => { if (typeof undo === 'function') undo(); };
  },

  async react(host, message) {
    const [module, { createRoot }, { createElement }] = await Promise.all([
      importCode(message.code), import('react-dom/client'), import('react'),
    ]);
    const App = module.default ?? firstFunction(module);
    if (!App) throw new Error('App.tsx exports no component.');
    const id = message.id;
    const root = createRoot(host, {
      onUncaughtError: (error) => report(id, error),
      onRecoverableError: (error) => report(id, error),
    });
    root.render(createElement(App));
    return () => root.unmount();
  },

  async vue(host, message) {
    injectCss(message.css);
    const [module, { createApp }] = await Promise.all([importCode(message.code), import('vue')]);
    if (!module.default) throw new Error('App.vue exports no component.');
    const id = message.id;
    const instance = createApp(module.default);
    instance.config.errorHandler = (error) => report(id, error);
    instance.config.warnHandler = () => {};
    instance.mount(host);
    return () => instance.unmount();
  },

  async angular(host, message) {
    await import('@angular/compiler');
    const [core, { bootstrapApplication }] = await Promise.all([import('@angular/core'), import('@angular/platform-browser')]);
    const module = await importCode(message.code);
    const component = module.App ?? firstFunction(module);
    if (!component) throw new Error('app.component.ts exports no component.');
    const selector = core.reflectComponentType(component)?.selector?.split(',')[0].trim() || 'app-root';
    if (!/^[a-z][\w-]*$/.test(selector)) throw new Error(`Use an element selector, such as 'app-root' (found '${selector}').`);
    host.appendChild(document.createElement(selector));
    const id = message.id;
    const providers = [{ provide: core.ErrorHandler, useValue: { handleError: (error) => report(id, error) } }];
    if (core.provideZonelessChangeDetection) providers.unshift(core.provideZonelessChangeDetection());
    const ref = await bootstrapApplication(component, { providers });
    return () => ref.destroy();
  },
};

/**
 * Waits for a frame-driven promise, but never longer than the time it should
 * take: a throttled frame (a background tab, a hidden frame) must not stall a run.
 */
function settle(promise, ms) {
  return Promise.race([promise, new Promise((resolve) => window.setTimeout(resolve, ms))]);
}

function leave() {
  if (reduceMotion.matches || !app.firstChild) return Promise.resolve();
  const fade = app.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(3px)' }], {
    duration: 110, easing: 'ease-in', fill: 'forwards',
  });
  return settle(fade.finished.catch(() => {}), 140);
}

function enter() {
  if (reduceMotion.matches) {
    app.getAnimations().forEach((a) => a.cancel());
    return;
  }
  app.getAnimations().forEach((a) => a.cancel());
  app.animate([
    { opacity: 0, transform: 'translateY(6px)', filter: 'blur(3px)' },
    { opacity: 1, transform: 'none', filter: 'blur(0)' },
  ], { duration: 280, easing: EASE_OUT });
}

let queue = Promise.resolve();

async function run(message) {
  const started = performance.now();
  current.id = message.id;
  await leave();
  try {
    current.teardown?.();
  } catch {
    // A failed teardown of the previous example must not block the next one.
  }
  current.teardown = null;
  for (const style of injected) style.remove();
  injected = [];
  applyEnv(message.env, false);
  const host = document.createElement('div');
  host.className = 'host';
  app.replaceChildren(host);
  enter();
  try {
    const mount = mounts[message.framework];
    if (!mount) throw new Error(`Unknown framework ${message.framework}`);
    current.teardown = await mount(host, message);
    // Give the first render a frame before reporting success.
    await settle(new Promise((resolve) => requestAnimationFrame(() => resolve())), 50);
    if (current.id === message.id) post({ type: 'ran', id: message.id, ms: Math.round(performance.now() - started) });
  } catch (error) {
    report(message.id, error);
  }
}

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.source !== window.parent) return;
  const message = event.data;
  if (!message || typeof message !== 'object') return;
  if (message.type === 'run') queue = queue.then(() => run(message));
  if (message.type === 'env') applyEnv(message.env, true);
});

post({ type: 'ready' });
