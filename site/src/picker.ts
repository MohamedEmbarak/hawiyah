/*
 * The component picker: a search field over a category browser. An empty field
 * lists the categories beside the components of one of them; typing searches
 * every category by Arabic and English names, other libraries' names and
 * everyday Arabic terms. Focus stays in the field; the list follows it with
 * aria-activedescendant, as in the WAI-ARIA combobox pattern.
 */
import { escapeHtml, type Lang, type Texts } from './i18n';
import { SYNONYMS } from './synonyms';

export interface PickerEntry { id: string; name: string; nameAr: string; category: string }
export interface PickerCatalog { categories: Record<Lang, Record<string, string>>; components: PickerEntry[] }

/** Whole pages first, then the Platforms Code's own patterns, then the building blocks. */
export const CATEGORY_ORDER: readonly string[] = [
  'templates', 'platforms', 'forms', 'actions', 'navigation', 'overlays', 'feedback', 'content', 'data-display', 'disclosure', 'layout',
];
const TEMPLATES = 'templates';
/** The search tab that holds every result; categories use their catalog id. */
const ALL = '';

/* ------------------------------------------------------------------ search */

const MARKS = /[̀-ͯؐ-ًؚ-ٰٟۖ-ۭـ]/g;

/**
 * Folds what a reader may type differently: case, Latin accents, Arabic diacritics and
 * tatweel, hamza forms (decomposed, then dropped), ة as ه and ى as ي.
 */
export function fold(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(MARKS, '')
    .replace(/ٱ/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىی]/g, 'ي')
    .replace(/ک/g, 'ك');
}

const compact = (folded: string) => folded.replace(/[^\p{L}\p{N}]+/gu, '');

function words(folded: string) {
  const list = folded.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  // An Arabic word also matches without its article: «التاريخ» starts with «تاريخ».
  for (const word of [...list]) if (word.length > 3 && word.startsWith('ال')) list.push(word.slice(2));
  return list;
}

type Kind = 'name' | 'synonym' | 'category';
const WEIGHT: Record<Kind, number> = { name: 30, synonym: 20, category: 8 };

interface Field { text: string; kind: Kind; lang?: Lang; compact: string; words: string[] }
interface Indexed { entry: PickerEntry; fields: Field[] }
interface Match { score: number; via?: Field }

function field(text: string, kind: Kind, lang?: Lang): Field {
  const folded = fold(text);
  return { text, kind, lang, compact: compact(folded), words: words(folded) };
}

/**
 * How well one field matches: whole, from its start, from a word's start, anywhere. A whole
 * match counts most, so a word typed in full («نافذة», modal) beats a name it only starts.
 */
function level(f: Field, q: string) {
  if (f.compact === q) return 5;
  if (f.compact.startsWith(q)) return 3;
  if (f.words.some((w) => w.startsWith(q))) return 2.5;
  // One letter matches only at a start: anywhere would be most of the catalog.
  if (q.length > 1 && f.compact.includes(q)) return 2;
  return 0;
}

/** The best field decides; a match in the name as well breaks ties («date»: DatePicker before Calendar). */
function best(item: Indexed, q: string): Match {
  let match: Match = { score: 0 };
  let byName = 0;
  for (const f of item.fields) {
    const score = level(f, q) * WEIGHT[f.kind];
    if (f.kind === 'name') byName = Math.max(byName, score);
    if (score > match.score) match = { score, via: f };
  }
  return match.score ? { score: match.score + byName / 10, via: match.via } : match;
}

/** The whole query first, spaces ignored; failing that, every word of it somewhere. */
function match(item: Indexed, query: string): Match {
  const folded = fold(query);
  const whole = best(item, compact(folded));
  const tokens = folded.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (whole.score || tokens.length < 2) return whole;
  let score = Infinity;
  for (const token of tokens) {
    const found = best(item, token).score;
    if (!found) return { score: 0 };
    score = Math.min(score, found);
  }
  return { score: score * 0.8 };
}

const isArabic = (text: string) => /[؀-ۿ]/.test(text);

/* ------------------------------------------------------------------ picker */

export interface PickerOptions {
  /** The .pick-component element: the field, then the panel. */
  root: HTMLElement;
  catalog: () => PickerCatalog;
  lang: () => Lang;
  texts: () => Texts;
  /** The component shown now. */
  current: () => string;
  onPick: (id: string) => void;
}

export interface Picker {
  /** Builds the categories and the search index; again when the guide's language changes. */
  render(): void;
  /** Shows the current component: its name in the closed field, its tick in the open list. */
  sync(): void;
  /** Ids in browsing order, for the previous and next buttons. */
  order(): string[];
  /** Focuses the field and opens the panel on the current component. */
  focus(): void;
}

export function createPicker(options: PickerOptions): Picker {
  const { root } = options;
  const find = <E extends Element = HTMLElement>(selector: string) => root.querySelector(selector) as E;
  const input = find<HTMLInputElement>('.pick-input');
  const panel = find('.pick-panel');
  const rail = find('.pick-rail');
  const pane = find('.pick-pane');
  const head = find('.pick-pane-head');
  const list = find('.pick-options');
  const empty = find('.pick-empty');
  const keys = find('.pick-keys');
  const status = find('.pick-status');
  const narrow = window.matchMedia('(max-width: 47rem)');

  let index: Indexed[] = [];
  let categories: string[] = [];
  /** Each category's entries in browsing order: templates as the catalog lists them, the rest by name. */
  let byCategory = new Map<string, PickerEntry[]>();
  let isOpen = false;
  /** What the reader typed since the panel opened; empty while browsing. */
  let query = '';
  let browsing = '';
  /** The category a search is narrowed to, or ALL. */
  let scope = ALL;
  let counts = new Map<string, number>();
  let shown: string[] = [];
  let active = -1;
  let announceTimer = 0;

  const T = () => options.texts();
  const ui = () => options.lang();
  const nameOf = (e: PickerEntry) => (ui() === 'ar' ? e.nameAr : e.name);
  const categoryName = (id: string) => options.catalog().categories[ui()][id] ?? id;
  const entryOf = (id: string) => options.catalog().components.find((c) => c.id === id);
  const searching = () => query.trim() !== '';

  function render() {
    const { categories: names, components } = options.catalog();
    const present = new Set(components.map((c) => c.category));
    categories = [...CATEGORY_ORDER.filter((c) => present.has(c)), ...[...present].filter((c) => !CATEGORY_ORDER.includes(c))];
    byCategory = new Map(categories.map((category) => {
      const entries = components.filter((c) => c.category === category);
      return [category, category === TEMPLATES ? entries : entries.sort((a, b) => nameOf(a).localeCompare(nameOf(b), ui()))];
    }));
    index = components.map((entry) => ({
      entry,
      fields: [
        field(entry.name, 'name', 'en'),
        field(entry.nameAr, 'name', 'ar'),
        field(entry.id.replace(/-/g, ' '), 'synonym', 'en'),
        ...(SYNONYMS[entry.id] ?? []).map((s) => field(s, 'synonym', isArabic(s) ? 'ar' : 'en')),
        field(names.en[entry.category] ?? entry.category, 'category', 'en'),
        field(names.ar[entry.category] ?? entry.category, 'category', 'ar'),
      ],
    }));
    rail.setAttribute('aria-label', T().pickCategories);
    keys.innerHTML = keysHtml();
    sync();
  }

  function keysHtml() {
    const t = T();
    const kbd = (label: string) => `<kbd lang="en" dir="ltr">${label}</kbd>`;
    const arrow = (icon: string) => `<kbd><span class="hw-icon" data-icon="${icon}" data-size="sm" aria-hidden="true"></span></kbd>`;
    return [
      `${arrow('arrow-up-01')}${arrow('arrow-down-01')} ${escapeHtml(t.pickKeyMove)}`,
      `${kbd('Enter')} ${escapeHtml(t.pickKeyOpen)}`,
      `${kbd('PgUp')}${kbd('PgDn')} ${escapeHtml(t.pickKeyCategory)}`,
      `${kbd('Esc')} ${escapeHtml(t.pickKeyClose)}`,
    ].map((item) => `<span class="pick-keys-item">${item}</span>`).join('');
  }

  function sync() {
    const current = entryOf(options.current());
    if (!isOpen) input.value = current ? nameOf(current) : '';
    else update();
  }

  const order = () => categories.flatMap((c) => byCategory.get(c)!.map((e) => e.id));

  /* ---------------------------------------------------------------- open and close */

  function open() {
    if (isOpen) return;
    isOpen = true;
    query = '';
    scope = ALL;
    browsing = entryOf(options.current())?.category ?? categories[0];
    // A phone has little room under the field: the field goes to the top of the screen.
    if (narrow.matches) {
      const top = root.getBoundingClientRect().top;
      if (top > 8) window.scrollBy({ top: top - 8, behavior: 'instant' });
    }
    // Placed before it shows: never wider than the screen, even for a frame.
    place();
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    update();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    window.visualViewport?.addEventListener('resize', place);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    query = '';
    scope = ALL;
    active = -1;
    sync();
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place);
    window.visualViewport?.removeEventListener('resize', place);
  }

  function choose(id: string) {
    close();
    if (id !== options.current()) options.onPick(id);
    if (document.activeElement === input) input.select();
  }

  /** Under the field, as wide as the screen allows, and no taller than the room below it. */
  function place() {
    if (!isOpen) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const gutter = 0.5 * rem;
    const viewWidth = document.documentElement.clientWidth;
    const view = window.visualViewport;
    const viewBottom = view ? view.offsetTop + view.height : window.innerHeight;
    const box = root.getBoundingClientRect();
    const rtl = getComputedStyle(root).direction === 'rtl';
    const width = Math.min(50 * rem, viewWidth - 2 * gutter);
    const left = Math.min(Math.max(rtl ? box.right - width : box.left, gutter), viewWidth - gutter - width);
    panel.style.setProperty('--pick-start', `${rtl ? box.right - (left + width) : left - box.left}px`);
    panel.style.setProperty('--pick-width', `${width}px`);
    panel.style.setProperty('--pick-room', `${Math.max(viewBottom - box.bottom - 1.5 * gutter, 14 * rem)}px`);
    rail.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
  }

  /* ---------------------------------------------------------------- the panel */

  function update() {
    const t = T();
    let rows: string[];
    if (searching()) {
      const results = index
        .map((item) => ({ entry: item.entry, ...match(item, query) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score || rank(a.entry) - rank(b.entry));
      counts = new Map();
      for (const r of results) counts.set(r.entry.category, (counts.get(r.entry.category) ?? 0) + 1);
      if (scope !== ALL && !counts.get(scope)) scope = ALL;
      const inScope = scope === ALL ? results : results.filter((r) => r.entry.category === scope);
      shown = inScope.map((r) => r.entry.id);
      rows = inScope.map((r) => optionHtml(r.entry, r.via, true));
      head.textContent = scope === ALL ? t.results(results.length) : `${categoryName(scope)} · ${t.results(inScope.length)}`;
      active = shown.length ? 0 : -1;
    } else {
      const entries = byCategory.get(browsing) ?? [];
      shown = entries.map((e) => e.id);
      rows = entries.map((e) => optionHtml(e, undefined, false));
      head.textContent = categoryName(browsing);
      active = shown.indexOf(options.current());
    }
    list.innerHTML = rows.join('');
    list.classList.toggle('is-browsing', !searching());
    list.hidden = shown.length === 0;
    empty.hidden = shown.length > 0;
    empty.textContent = t.noMatch(query.trim());
    renderRail();
    setActive(active);
    if (active < 0) list.parentElement!.scrollTop = 0;
  }

  /** Category order, then browsing order: how equal scores are listed. */
  function rank(e: PickerEntry) {
    return categories.indexOf(e.category) * 1000 + (byCategory.get(e.category)?.indexOf(e) ?? 0);
  }

  function optionHtml(e: PickerEntry, via: Field | undefined, withCategory: boolean) {
    const t = T();
    const current = e.id === options.current();
    const label = nameOf(e);
    // The second name is the English one in the Arabic guide; a result found by another
    // word shows that word instead, so the reader sees why it matched.
    let alt = ui() === 'ar' ? e.name : '';
    const byOtherWord = via?.kind === 'synonym' || (via?.kind === 'name' && via.lang !== ui());
    if (via && byOtherWord && via.text !== e.id.replace(/-/g, ' ') && !compact(fold(label)).includes(via.compact)) alt = via.text;
    if (fold(alt) === fold(label)) alt = '';
    const altLang: Lang = isArabic(alt) ? 'ar' : 'en';
    const sep = '<span class="visually-hidden">, </span>';
    return `<li class="pick-option" role="option" id="pick-option-${e.id}" data-id="${e.id}" aria-selected="false"${current ? ' data-current' : ''}>`
      + `<span class="hw-icon pick-tick" data-icon="tick-02" aria-hidden="true"></span>`
      + `<span class="pick-name">${escapeHtml(label)}${current ? `<span class="visually-hidden">, ${escapeHtml(t.pickCurrent)}</span>` : ''}</span>`
      + (alt ? `<span class="pick-alt" lang="${altLang}" dir="${altLang === 'ar' ? 'rtl' : 'ltr'}">${sep}${escapeHtml(alt)}</span>` : '')
      + (withCategory ? `<span class="pick-cat">${sep}${escapeHtml(categoryName(e.category))}</span>` : '')
      + '</li>';
  }

  function renderRail() {
    const t = T();
    const hadFocus = rail.contains(document.activeElement);
    const selected = searching() ? scope : browsing;
    const tabs = searching()
      ? [{ id: ALL, label: t.pickAll, count: [...counts.values()].reduce((a, b) => a + b, 0) }, ...categories.map((c) => ({ id: c, label: categoryName(c), count: counts.get(c) ?? 0 }))]
      : categories.map((c) => ({ id: c, label: categoryName(c), count: byCategory.get(c)!.length }));
    rail.innerHTML = tabs.map((tab) => {
      const on = tab.id === selected;
      return `<button type="button" class="pick-tab" role="tab" id="pick-tab-${tab.id || 'all'}" data-category="${tab.id}" aria-selected="${on}" aria-controls="pick-pane" tabindex="${on ? 0 : -1}"${tab.count ? '' : ' aria-disabled="true"'}>`
        + `<span class="pick-tab-name">${escapeHtml(tab.label)}</span><span class="pick-tab-count">${tab.count}</span></button>`;
    }).join('');
    pane.setAttribute('aria-labelledby', `pick-tab-${selected || 'all'}`);
    const tab = find<HTMLButtonElement>('.pick-tab[aria-selected="true"]');
    if (tab) reveal(tab, rail);
    if (hadFocus) tab?.focus({ preventScroll: true });
  }

  /** Scrolls a row or a tab into view inside its own list, never the page under the panel. */
  function reveal(el: HTMLElement, box: HTMLElement) {
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const pad = 4;
    if (a.top < b.top + pad) box.scrollTop -= b.top + pad - a.top;
    else if (a.bottom > b.bottom - pad) box.scrollTop += a.bottom - b.bottom + pad;
    if (a.left < b.left + pad) box.scrollLeft -= b.left + pad - a.left;
    else if (a.right > b.right - pad) box.scrollLeft += a.right - b.right + pad;
  }

  /** The ring of the active row shows only while the keyboard drives the list. */
  const byKeyboard = (on: boolean) => panel.classList.toggle('is-keyboard', on);

  function setActive(next: number, scroll = true) {
    active = next;
    list.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
    const option = next >= 0 ? (list.children[next] as HTMLElement | undefined) : undefined;
    if (!option) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    option.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', option.id);
    if (scroll) reveal(option, list.parentElement!);
  }

  function move(delta: number) {
    if (!shown.length) return;
    setActive(active < 0 ? (delta > 0 ? 0 : shown.length - 1) : Math.min(shown.length - 1, Math.max(0, active + delta)));
  }

  /** The tabs a reader can go to: every category while browsing, those with results while searching. */
  function tabIds() {
    return searching() ? [ALL, ...categories.filter((c) => counts.get(c))] : categories;
  }

  function showCategory(id: string) {
    if (searching()) scope = id;
    else browsing = id;
    update();
    const count = searching() ? (scope === ALL ? [...counts.values()].reduce((a, b) => a + b, 0) : counts.get(scope) ?? 0) : shown.length;
    announce(`${id === ALL ? T().pickAll : categoryName(id)}: ${searching() ? T().results(count) : T().pickItems(count)}`);
  }

  function step(delta: number) {
    const ids = tabIds();
    const at = ids.indexOf(searching() ? scope : browsing);
    showCategory(ids[(at + delta + ids.length) % ids.length]);
  }

  function announce(text: string) {
    window.clearTimeout(announceTimer);
    announceTimer = window.setTimeout(() => {
      status.textContent = text;
    }, 400);
  }

  /* ---------------------------------------------------------------- events */

  input.addEventListener('focus', () => input.select());
  input.addEventListener('click', () => {
    if (isOpen) return;
    byKeyboard(false);
    open();
    input.select();
  });

  input.addEventListener('input', () => {
    if (!isOpen) open();
    byKeyboard(true);
    query = input.value;
    if (!searching()) scope = ALL;
    update();
    if (searching()) announce(T().results(shown.length));
  });

  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!isOpen) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      byKeyboard(true);
      open();
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) byKeyboard(true);
    switch (event.key) {
      case 'ArrowDown':
        move(1);
        break;
      case 'ArrowUp':
        move(-1);
        break;
      case 'PageDown':
        step(1);
        break;
      case 'PageUp':
        step(-1);
        break;
      case 'Enter': {
        const id = shown[active] ?? (searching() ? shown[0] : undefined);
        if (id) choose(id);
        break;
      }
      case 'Escape':
        // First the search, then the panel.
        if (searching()) {
          input.value = '';
          query = '';
          scope = ALL;
          update();
        } else {
          close();
          input.select();
        }
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  // The field keeps focus while the pointer chooses: typing goes on where it was. The two
  // scrolling areas take their own presses, so their scroll bars still drag.
  panel.addEventListener('mousedown', (event) => {
    if (event.target !== rail && event.target !== list.parentElement) event.preventDefault();
  });

  list.addEventListener('pointermove', (event) => {
    const option = (event.target as Element).closest<HTMLElement>('.pick-option');
    if (!option) return;
    byKeyboard(false);
    const at = shown.indexOf(option.dataset.id!);
    if (at !== active) setActive(at, false);
  });

  list.addEventListener('click', (event) => {
    const option = (event.target as Element).closest<HTMLElement>('.pick-option');
    if (option) choose(option.dataset.id!);
  });

  rail.addEventListener('click', (event) => {
    const tab = (event.target as Element).closest<HTMLElement>('.pick-tab');
    if (!tab || tab.getAttribute('aria-disabled') === 'true') return;
    showCategory(tab.dataset.category!);
    if (!root.contains(document.activeElement)) input.focus();
  });

  // The tabs are one stop in the Tab order; arrows move between them and show each category.
  rail.addEventListener('keydown', (event) => {
    const ids = tabIds();
    const at = ids.indexOf((event.target as HTMLElement).dataset.category ?? '');
    const rtl = getComputedStyle(rail).direction === 'rtl';
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = at + 1;
        break;
      case 'ArrowUp':
        next = at - 1;
        break;
      case 'ArrowRight':
        next = rtl ? at - 1 : at + 1;
        break;
      case 'ArrowLeft':
        next = rtl ? at + 1 : at - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = ids.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        input.focus();
        if (active < 0) move(1);
        return;
      case 'Escape':
        event.preventDefault();
        close();
        input.focus();
        return;
      default:
        return;
    }
    event.preventDefault();
    showCategory(ids[(next + ids.length) % ids.length]);
  });

  // A click elsewhere, or focus going to another control or into the preview, closes the panel.
  document.addEventListener('pointerdown', (event) => {
    if (isOpen && !root.contains(event.target as Node)) close();
  });
  root.addEventListener('focusout', (event) => {
    const next = event.relatedTarget as Node | null;
    if (!isOpen || (next && root.contains(next))) return;
    if (next) close();
    else requestAnimationFrame(() => {
      if (isOpen && document.activeElement instanceof HTMLIFrameElement) close();
    });
  });
  window.addEventListener('blur', () => {
    requestAnimationFrame(() => {
      if (isOpen && document.activeElement instanceof HTMLIFrameElement) close();
    });
  });
  narrow.addEventListener('change', place);

  return {
    render,
    sync,
    order,
    focus() {
      input.focus();
      byKeyboard(true);
      open();
    },
  };
}
