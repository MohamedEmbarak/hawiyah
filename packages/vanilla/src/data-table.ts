import { announce, bindRowLinks, normalizeDigits, observeFormReset, sameValue, sortRows } from '@hawiyah/core';
import type { Option } from '@hawiyah/core';
import { createCleanup, createSortReport, formatTextTemplate, getNextSortDirection, getSelectAllState, getSortIcon, isDisabled, observeReadonlyChoice, observeTableArea, observeTableBulk, prepareAnnouncer, toggleAllOptions, toggleOption, warnInDevelopment } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, named, ownText, remember, requireText, templated, text, buttonType, blocked } from './dom.js';
import { bindSettings } from './provider.js';

export type SortDirection = 'ascending' | 'descending';
/** The two states of a sort in one value. */
export interface DataTableSort { sortKey: string; sortDirection: SortDirection }
/** What a message about a sort can name: the key of the column, and the text of its button. */
export interface DataTableSortColumn { key: string; label: string }
export interface DataTableOptions {
  /** Collates text when a column is sorted (data-hw-locale). Required when the table has a [data-hw-sort] button, unless a
   * server sorts. Without it the controller warns in development, updates aria-sort and emits as usual, and keeps the rows
   * in their source order. */
  locale?: string;
  /** `server` (data-hw-sort-mode="server"): the rows stay where they are. Default `client`. */
  sortMode?: 'client' | 'server';
  onSortKeyChange?: (key: string) => void;
  onSortDirectionChange?: (direction: SortDirection) => void;
  /** Once for each activation of a sort button: the place for a request to a server. */
  onSort?: (sort: DataTableSort) => void;
  /** Said to screen readers once after each sort by the reader (data-hw-sort-ascending-message and
   * data-hw-sort-descending-message, with "{column}" for the text of the button). */
  getSortMessage?: string | ((column: DataTableSortColumn, direction: SortDirection) => string);
  /** The text with the number of chosen rows, for .hw-table-selected (data-hw-selected-message, with "{count}"). */
  getSelectedMessage?: string | ((count: number) => string);
  /** Submits the choice with a form: each chosen key under this name (data-hw-selection-name). */
  selectionName?: string;
  onSelectedKeysChange?: (keys: string[]) => void;
  onExpandedKeysChange?: (keys: string[]) => void;
  onCollapsedGroupsChange?: (groups: string[]) => void;
  /** Said to screen readers when loading begins (data-hw-loading-message). */
  loadingMessage?: string;
  /** The number of placeholder rows while the table loads without rows (data-hw-skeleton-rows). Default 5. */
  skeletonRows?: number;
}
/** `sortKey` and `sortDirection` are '' while the table is not sorted. */
export interface DataTableController {
  readonly sortKey: string;
  readonly sortDirection: SortDirection | '';
  /** Sorts and reports it. Without a direction as an activation of the button does. */
  sort(key: string, direction?: SortDirection): void;
  /** Shows the order in which a server has given the rows: no row moves and nothing is reported. '' for none. */
  setSort(sortKey: string, sortDirection: SortDirection): void;
  /** The keys (data-hw-row-key) of the chosen rows, also of rows that are not in the table now. */
  readonly selectedKeys: readonly string[];
  setSelectedKeys(keys: readonly string[]): void;
  /** The keys of the rows whose details are open. */
  readonly expandedKeys: readonly string[];
  setExpandedKeys(keys: readonly string[]): void;
  /** The headings (data-hw-group) of the groups that are closed. */
  readonly collapsedGroups: readonly string[];
  setCollapsedGroups(groups: readonly string[]): void;
  /** Marks the table as busy (data-hw-loading on the root for the beginning), with placeholders while it has no rows. */
  setLoading(loading: boolean): void;
  destroy(): void;
}

const NO_ENTRY = '.hw-table-details, .hw-table-group, [data-hw-placeholder]';
const SECTION_ROLE = 'rowgroup';
/** The text of a heading without the controls behind it. */
const headingText = (header: Element | undefined) => (header?.querySelector('[data-hw-sort], .hw-table-heading-label') ?? header)?.textContent?.trim() ?? '';
/** The rows with an entry: not those with details, with a heading or with a placeholder. */
const entriesOf = (body: HTMLTableSectionElement) => [...body.rows].filter(row => !row.matches(NO_ENTRY));
/** The single row that says that there are no entries is no entry either. */
const isEntry = ({ cells }: HTMLTableRowElement) => !(cells.length === 1 && cells[0]!.colSpan > 1);
const detailsOf = ({ nextElementSibling: next }: HTMLTableRowElement) => next?.matches('.hw-table-details') ? next as HTMLTableRowElement : undefined;

/**
 * Sorts, chooses, opens and closes the rows of an authored table. `root` is the div.hw-data-table around the toolbar, the
 * scrolling area and the footer, or the scrolling area or the table alone. The rows may be replaced at any time: the
 * choice stays, and the new rows show it.
 */
export function createDataTable(root: HTMLElement, options: DataTableOptions = {}): DataTableController {
  const table = root.tagName === 'TABLE' ? root as HTMLTableElement : root.querySelector<HTMLTableElement>('table');
  if (!table || !table.tBodies.length) throw new Error('Hawiyah: a data table requires a native table and tbody.');
  const scope = createCleanup();
  // A table inside the details of a row is not a part of this one.
  const own = <T extends HTMLElement>(selector: string) => [...table.querySelectorAll<T>(selector)].filter(element => element.closest('table') === table);
  const buttons = own('[data-hw-sort]'), headers = own<HTMLTableCellElement>('thead th[data-hw-key]');
  const buttonOf = (key: string | undefined) => buttons.find(button => button.dataset.hwSort === key);
  const bodies = () => [...table.tBodies], rows = () => bodies().flatMap(entriesOf).filter(isEntry);
  const area = table.closest<HTMLElement>('.hw-table-wrap');
  const setting = <T extends string>(name: string) => root.getAttribute(name) as T | null ?? undefined;

  headers.forEach(header => { remember(scope, header, ['aria-sort', 'scope']); header.scope = 'col'; });
  buttons.forEach(button => buttonType(scope, button));
  // Preserve authored row nodes, handlers, and inter-row text/comments on cleanup.
  const source = new Map(bodies().map(body => [body, { rows: entriesOf(body), children: [...body.childNodes] }]));
  source.forEach(({ rows, children }, body) => {
    for (const row of [...rows, ...body.querySelectorAll('.hw-table-details')]) remember(scope, row, ['data-selected', 'hidden']);
    scope.add(() => { const added = [...body.childNodes].filter(node => !children.includes(node)); body.replaceChildren(...children, ...added); });
  });
  bindSettings(scope, root, 'DataTable', () => { arrange(); showSelection(); });

  // ---- The sort
  const server = (options.sortMode ?? setting('data-hw-sort-mode')) === 'server', locale = () => text(root, 'locale', options.locale);
  if (buttons.length && !server) requireText('DataTable', 'locale', locale(), 'a column is sortable');
  let sortKey = ''; let sortDirection: SortDirection | '' = '';
  /** What the message after a sort says. */
  const sortMessage = (key: string, direction: SortDirection) => {
    const label = headingText(buttonOf(key)), given = options.getSortMessage ?? ownText(root, direction === 'ascending' ? 'sortAscendingMessage' : 'sortDescendingMessage');
    return typeof given === 'function' ? given({ key, label }, direction) : given && formatTextTemplate(given, { column: label, label });
  };
  const showSort = () => {
    for (const header of headers) if (buttonOf(header.dataset.hwKey)) header.setAttribute('aria-sort', header.dataset.hwKey === sortKey && sortDirection ? sortDirection : 'none');
    for (const button of buttons) for (const icon of button.querySelectorAll<HTMLElement>('.hw-icon[data-icon]')) icon.dataset.icon = getSortIcon(button.dataset.hwSort === sortKey ? sortDirection : undefined);
  };
  for (const button of buttons) for (const icon of button.querySelectorAll('.hw-icon[data-icon]')) remember(scope, icon, ['data-icon']);
  const sortValue = (row: HTMLTableRowElement, header: HTMLTableCellElement) => {
    const cell = row.cells[header.cellIndex];
    if (cell?.querySelector('.hw-table-missing')) return null;
    const written = [...cell?.childNodes ?? []].filter(node => !(node as Element).matches?.('.hw-table-cell-label, .hw-table-reason')).map(node => node.textContent).join('').trim();
    const raw = cell?.dataset.hwSortValue ?? written;
    if (header.dataset.hwType !== 'number') return raw;
    const numeric = Number(normalizeDigits(raw).replace(/[,٬\s]/gu, '').replace(/٫/gu, '.'));
    return raw && Number.isFinite(numeric) ? numeric : null;
  };
  // The rows in the order of the sorted column, each with its details. Without a locale they stay where they are.
  const arrange = () => {
    const header = headers.find(header => header.dataset.hwKey === sortKey), direction = sortDirection, collation = server ? undefined : locale();
    if (!header || !direction || collation === undefined) return;
    for (const body of bodies()) {
      const current = entriesOf(body), known = source.get(body)?.rows ?? [];
      const ordered = [...known.filter(row => current.includes(row)), ...current.filter(row => !known.includes(row))];
      const sorted = sortRows(ordered.map(row => ({ row, value: sortValue(row, header) })), 'value', direction, collation);
      // A row that is moved loses the focus inside it, so an order that stays is left alone.
      if (sorted.some(({ row }, index) => row !== current[index])) body.append(...sorted.flatMap(({ row }) => { const details = detailsOf(row); return details ? [row, details] : [row]; }));
    }
    mutations?.takeRecords();
  };
  const report = createSortReport(); let loading = false; let shown = {};
  /** Says the new order once it is on the page: with a server when other rows have come or loading has ended. */
  const settle = () => {
    if (!report.settle({ sortKey, sortDirection, rows: shown, loading, server }) || !sortDirection) return;
    const message = sortMessage(sortKey, sortDirection); if (message) announce(message);
  };
  const sort = (key: string, direction?: SortDirection) => {
    const header = headers.find(header => header.dataset.hwKey === key), button = buttonOf(key);
    if (scope.destroyed || blocked(root) || !header || !button || isDisabled(button)) return;
    const previousKey = sortKey; const previousDirection = sortDirection;
    const next = sortDirection = direction ?? getNextSortDirection({ key, sortStart: button.dataset.hwSortStart === 'descending' ? 'descending' : 'ascending' }, sortKey, sortDirection); sortKey = key;
    showSort(); arrange(); report.ask({ sortKey, sortDirection: next }, shown);
    const both = { sortKey, sortDirection: next };
    emit<'DataTable'>(root, { sortKey, sortDirection: next, sort: both });
    if (previousKey !== key) options.onSortKeyChange?.(key);
    if (previousDirection !== next) options.onSortDirectionChange?.(next);
    options.onSort?.(both);
    settle();
  };
  scope.listen(table, 'click', event => { const button = eventElement(event)?.closest<HTMLElement>('[data-hw-sort]'); if (button && buttons.includes(button)) { event.preventDefault(); sort(button.dataset.hwSort!); } });

  // ---- The choice of rows
  const mode = setting<'single' | 'multiple'>('data-hw-selection-mode'), selectionName = options.selectionName ?? setting('data-hw-selection-name');
  const choiceOf = (row: HTMLTableRowElement) => row.querySelector<HTMLInputElement>(':scope > .hw-table-select input');
  const chooseAll = mode === 'multiple' ? own<HTMLInputElement>('thead .hw-table-select input')[0] : undefined;
  const bar = root.querySelector<HTMLElement>('.hw-table-bulk'), counter = bar?.querySelector<HTMLElement>('.hw-table-selected'), actions = [...root.querySelectorAll<HTMLElement>('[data-hw-bulk-actions]')];
  const selectedMessage = templated(root, 'getSelectedMessage', options.getSelectedMessage, count => ({ count }));
  /** The rows with a key, as entries of a list. */
  const keyed = (part: (row: HTMLTableRowElement) => { disabled: boolean } | undefined): (Option & { row: HTMLTableRowElement })[] => rows().flatMap(row => {
    const found = part(row), key = row.dataset.hwRowKey;
    if (found && key === undefined) warnInDevelopment('DataTable\0rowKey', 'Hawiyah: DataTable requires "data-hw-row-key" on each row that the reader chooses or opens, because the position of a row names another row after a sort.');
    return found && key !== undefined ? [{ row, value: key, label: '', disabled: found.disabled }] : [];
  });
  const choices = () => keyed(row => { const input = choiceOf(row); return input ? { disabled: input.disabled || input.getAttribute('aria-disabled') === 'true' } : undefined; });
  // A server writes the chosen keys of other pages as hidden inputs, as this does.
  const holder = root === table ? table.parentElement : root;
  const given = !mode || !selectionName ? [] : [...holder?.children ?? []].filter((child): child is HTMLInputElement => child.matches('input[type="hidden"]') && (child as HTMLInputElement).name === selectionName);
  const places = given.map(input => [input, input.nextSibling] as const).reverse();
  let selected: readonly string[] = mode ? [...choices().filter(({ row }) => choiceOf(row)!.checked).map(({ value }) => value), ...given.map(({ value }) => value)] : [];
  const initial = selected; let hidden = given; const guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  const bulk = mode === 'multiple' ? observeTableBulk(root) : undefined; if (bulk) scope.add(() => bulk.destroy());
  if (counter) { const written = [...counter.childNodes]; remember(scope, counter, ['role']); scope.add(() => counter.replaceChildren(...written)); counter.setAttribute('role', 'status'); }
  if (chooseAll) { const { checked, indeterminate } = chooseAll; scope.add(() => { chooseAll.checked = checked; chooseAll.indeterminate = indeterminate; }); }
  const seen = new WeakSet<HTMLInputElement>();
  const showSelection = () => {
    if (!mode || scope.destroyed) return;
    const options = choices();
    for (const { row, value } of options) {
      const input = choiceOf(row)!, chosen = selected.includes(value);
      input.checked = chosen; if (chosen) row.dataset.selected = 'true'; else row.removeAttribute('data-selected');
      if (selectionName) { if (!seen.has(input)) { seen.add(input); remember(scope, input, ['name', 'value']); } input.value = value; if (!input.disabled && input.getAttribute('aria-disabled') !== 'true') input.name = selectionName; }
    }
    if (chooseAll) { const state = getSelectAllState(options, selected); chooseAll.checked = state === 'all'; chooseAll.indeterminate = state === 'some'; }
    if (bar) { if (selected.length) bar.dataset.active = 'true'; else bar.removeAttribute('data-active'); }
    if (counter) { const message = selected.length ? selectedMessage(selected.length) ?? '' : ''; if (selected.length) requireText('DataTable', 'getSelectedMessage', message, 'the table has a .hw-table-selected'); if (counter.textContent !== message) counter.textContent = message; }
    for (const region of actions) region.hidden = !selected.length;
    // The keys of rows that are not here now are submitted as well.
    for (const input of hidden) input.remove();
    hidden = !selectionName ? [] : selected.filter(key => !options.some(({ value }) => value === key)).map(key => { const input = root.ownerDocument.createElement('input'); input.type = 'hidden'; input.name = selectionName; input.value = key; return input; });
    holder?.append(...hidden);
    bulk?.settle();
  };
  const select = (keys: readonly string[]) => {
    if (scope.destroyed || !mode) return;
    const next = mode === 'single' ? keys.slice(0, 1) : [...new Set(keys)], changed = !sameValue(selected, next);
    selected = next; showSelection();
    if (changed) { emit<'DataTable'>(root, { selectedKeys: [...next] }); options.onSelectedKeysChange?.([...next]); }
  };
  if (mode) {
    for (const region of actions) remember(scope, region, ['hidden']);
    if (bar) remember(scope, bar, ['data-active']);
    scope.listen(table, 'change', event => {
      const input = eventElement(event)?.closest<HTMLInputElement>('.hw-table-select input');
      if (!input || input.closest('table') !== table) return;
      if (blocked(root)) { showSelection(); return; }
      if (input === chooseAll) { select(toggleAllOptions(choices(), selected)); return; }
      const key = input.closest('tr')!.dataset.hwRowKey;
      if (key !== undefined) select(mode === 'single' ? [key] : toggleOption(choices(), selected, key, input.checked));
    });
    scope.listen(root, 'click', event => { if (eventElement(event)?.closest('[data-hw-clear-selection]')) select([]); });
    const reset = observeFormReset(table, () => select(initial));
    scope.add(() => { reset.destroy(); for (const input of hidden) input.remove(); for (const [input, next] of places) holder?.insertBefore(input, next?.parentNode === holder ? next : null); for (const guard of guards) guard.destroy(); });
  }

  // ---- Details and groups
  const expanderOf = (row: HTMLTableRowElement) => row.querySelector<HTMLElement>(':scope > .hw-table-expand button'), expandAll = own('thead .hw-table-expand button')[0];
  const foldable = () => keyed(row => detailsOf(row) && expanderOf(row) ? { disabled: false } : undefined);
  const toggleOf = (body: HTMLTableSectionElement) => body.querySelector<HTMLElement>(':scope > .hw-table-group [data-hw-group-toggle]');
  let expanded: readonly string[] = foldable().filter(({ row }) => !detailsOf(row)!.hidden).map(({ value }) => value);
  let collapsed: readonly string[] = bodies().filter(body => toggleOf(body)?.getAttribute('aria-expanded') === 'false').map(body => body.dataset.hwGroup ?? '');
  // Only what a closed group has hidden is shown again: the application may hide rows itself.
  const folded = new WeakSet<HTMLTableRowElement>();
  const showFolds = () => {
    for (const body of bodies()) {
      const toggle = toggleOf(body), closed = toggle !== null && collapsed.includes(body.dataset.hwGroup ?? '');
      toggle?.setAttribute('aria-expanded', String(!closed));
      for (const row of entriesOf(body)) if (closed) { if (!row.hidden) { folded.add(row); row.hidden = true; } } else if (folded.delete(row)) row.hidden = false;
    }
    const entries = foldable();
    for (const { row, value } of entries) {
      const details = detailsOf(row)!, button = expanderOf(row)!, open = expanded.includes(value);
      button.setAttribute('aria-expanded', String(open)); details.hidden = !open || row.hidden;
      if (open) button.setAttribute('aria-controls', ensureId(scope, details, 'table-details')); else button.removeAttribute('aria-controls');
    }
    expandAll?.setAttribute('aria-expanded', String(getSelectAllState(entries, expanded) === 'all'));
  };
  const expand = (keys: readonly string[]) => {
    if (scope.destroyed) return;
    const next = [...new Set(keys)], changed = !sameValue(expanded, next); expanded = next; showFolds();
    if (changed) { emit<'DataTable'>(root, { expandedKeys: [...next] }); options.onExpandedKeysChange?.([...next]); }
  };
  const collapse = (groups: readonly string[]) => {
    if (scope.destroyed) return;
    const next = [...new Set(groups)], changed = !sameValue(collapsed, next); collapsed = next; showFolds();
    if (changed) { emit<'DataTable'>(root, { collapsedGroups: [...next] }); options.onCollapsedGroupsChange?.([...next]); }
  };
  for (const button of [expandAll, ...rows().map(expanderOf), ...bodies().map(toggleOf)]) if (button) { buttonType(scope, button); remember(scope, button, ['aria-expanded', 'aria-controls']); }
  scope.listen(table, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('.hw-table-expand button, [data-hw-group-toggle]');
    if (!button || button.closest('table') !== table || blocked(root) || isDisabled(button)) return;
    if (button === expandAll) { expand(toggleAllOptions(foldable(), expanded)); return; }
    const row = button.closest('tr')!, group = row.closest('tbody')?.dataset.hwGroup ?? '', key = row.dataset.hwRowKey;
    if (button.matches('[data-hw-group-toggle]')) collapse(collapsed.includes(group) ? collapsed.filter(other => other !== group) : [...collapsed, group]);
    else if (key !== undefined) expand(toggleOption(foldable(), expanded, key, !expanded.includes(key)));
  });

  // ---- The rows as blocks on a small screen: the roles that a browser takes away from them, and the labels
  const added = new WeakMap<Element, string[]>(); const labels = new WeakSet<Element>();
  const give = (element: Element, name: string, value: string) => { if (element.hasAttribute(name)) return; element.setAttribute(name, value); added.set(element, [...added.get(element) ?? [], name]); };
  const addLabel = (cell: Element, text: string, before: Node | null) => {
    if (!text || cell.querySelector(':scope > .hw-table-cell-label')) return;
    const label = root.ownerDocument.createElement('span'); label.className = 'hw-table-cell-label'; label.setAttribute('aria-hidden', 'true'); label.textContent = text; labels.add(label);
    cell.insertBefore(label, before);
  };
  const showStack = () => {
    if (area?.dataset.responsive !== 'stack') return;
    give(table, 'role', 'table');
    const titles = [...table.tHead?.rows ?? []].at(-1)?.cells;
    for (const section of [table.tHead, ...bodies(), table.tFoot]) for (const row of section ? [section, ...section.rows] : []) {
      give(row, 'role', row === section ? SECTION_ROLE : 'row');
      if (row === section) continue;
      let titled = false;
      for (const cell of (row as HTMLTableRowElement).cells) {
        const title: boolean = cell.localName === 'th' && !titled && section !== table.tHead; titled ||= title;
        give(cell, 'role', cell.localName === 'td' ? 'cell' : section === table.tHead ? 'columnheader' : 'rowheader');
        if (section === table.tHead || title || cell.colSpan > 1 || cell.matches('.hw-table-select, .hw-table-expand') || (section === table.tFoot && !cell.hasChildNodes())) continue;
        addLabel(cell, headingText(titles?.[cell.cellIndex]), cell.firstChild);
      }
    }
    if (chooseAll) addLabel(chooseAll.parentElement!, chooseAll.getAttribute('aria-label') ?? '', chooseAll.nextSibling);
  };
  scope.add(() => { for (const element of [table, ...table.querySelectorAll('*')]) { for (const name of added.get(element) ?? []) element.removeAttribute(name); if (labels.has(element)) element.remove(); } });

  // ---- Loading
  const loadingMessage = () => ownText(root, 'loadingMessage', options.loadingMessage);
  let placeholders: HTMLTableRowElement[] = []; let replaced: HTMLTableRowElement[] = [];
  const showLoading = () => {
    if (loading) { table.dataset.loading = 'true'; table.setAttribute('aria-busy', 'true'); } else { table.removeAttribute('data-loading'); table.removeAttribute('aria-busy'); }
    const wanted = loading && !rows().length;
    if (wanted === placeholders.length > 0) return;
    if (!wanted) { for (const row of placeholders) row.remove(); for (const row of replaced) row.hidden = false; placeholders = []; replaced = []; return; }
    const document = root.ownerDocument, titles = [...[...table.tHead?.rows ?? []].at(-1)?.cells ?? []];
    placeholders = Array.from({ length: options.skeletonRows ?? Number(root.dataset.hwSkeletonRows ?? 5) }, () => {
      const row = document.createElement('tr'); row.dataset.hwPlaceholder = '';
      for (const title of titles) {
        const cell = document.createElement('td'), control = ['hw-table-expand', 'hw-table-select'].find(name => title.classList.contains(name));
        for (const name of ['numeric', 'align', 'sticky']) { const value = title.dataset[name]; if (value !== undefined) cell.dataset[name] = value; }
        if (control) cell.className = control; else { const bone = document.createElement('span'); bone.className = 'hw-skeleton'; bone.dataset.variant = 'text'; bone.setAttribute('aria-hidden', 'true'); cell.append(bone); }
        row.append(cell);
      }
      return row;
    });
    replaced = bodies().flatMap(entriesOf).filter(row => !row.hidden); for (const row of replaced) row.hidden = true;
    table.tBodies[0]!.prepend(...placeholders); showStack();
  };
  const setLoading = (next: boolean) => {
    if (scope.destroyed || loading === next) return;
    loading = next; showLoading(); mutations?.takeRecords();
    const message = next && loadingMessage(); if (message) announce(message);
    settle();
  };
  remember(scope, table, ['data-loading', 'aria-busy']); scope.add(() => { loading = false; showLoading(); });

  // ---- The rows may be replaced at any time, and the scrolling area is a tab stop only while something is hidden
  const show = () => {
    showStack(); showSelection(); showFolds();
    for (const guard of guards.splice(0)) guard.destroy();
    if (mode) for (const row of rows()) { const input = choiceOf(row); if (input?.getAttribute('aria-disabled') === 'true') guards.push(observeReadonlyChoice(input)); }
  };
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  const mutations = Observer && new Observer(records => {
    if (scope.destroyed || !records.some(({ target }) => target === table || (target.nodeName === 'TBODY' && target.parentNode === table))) return;
    shown = {}; showLoading(); show(); mutations?.takeRecords(); settle();
  });
  showSort(); show();
  if (root.dataset.hwLoading === 'true') setLoading(true);
  mutations?.observe(table, { childList: true, subtree: true }); scope.add(() => mutations?.disconnect());
  if (options.getSortMessage || ownText(root, 'sortAscendingMessage') || ownText(root, 'sortDescendingMessage') || loadingMessage()) prepareAnnouncer();
  if (table.dataset.clickableRows === 'true') { const links = bindRowLinks(table); scope.add(() => links.destroy()); }
  if (area) {
    const given = ['tabindex', 'role', 'aria-label', 'aria-labelledby']; remember(scope, area, [...given, 'data-overflow']);
    const caption = named(area) || !table.caption ? null : ensureId(scope, table.caption, 'table-caption');
    const authored = new Map(given.map(name => [name, area.getAttribute(name)]));
    if (caption) authored.set('aria-labelledby', caption);
    authored.set('tabindex', authored.get('tabindex') ?? '0'); if (caption || named(area)) authored.set('role', authored.get('role') ?? 'region');
    const observer = observeTableArea(area, ({ overflow, scrolls }) => {
      area.dataset.overflow = overflow;
      for (const [name, value] of authored) if (scrolls && value !== null) area.setAttribute(name, value); else area.removeAttribute(name);
    });
    scope.add(() => observer.destroy());
  }
  return {
    get sortKey() { return sortKey; }, get sortDirection() { return sortDirection; }, sort,
    setSort(key, direction) { if (scope.destroyed) return; sortKey = key; sortDirection = key ? direction : ''; showSort(); },
    get selectedKeys() { return selected; }, setSelectedKeys: select,
    get expandedKeys() { return expanded; }, setExpandedKeys: expand,
    get collapsedGroups() { return collapsed; }, setCollapsedGroups: collapse,
    setLoading, destroy: () => scope.destroy(),
  };
}
