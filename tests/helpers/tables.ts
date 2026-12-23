// Draws one described table with each of the adapters, so that a case is written once: tests/table-cases.test.ts. Content of
// the application is given as HTML text, because the adapters take it as nodes, as slots and as templates. For vanilla the
// markup is the one of React, with the data attributes that an author adds.
import '@angular/compiler';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { TemplateRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { act, createElement as r } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToStaticMarkup, renderToString as renderReact } from 'react-dom/server';
import { createApp, createSSRApp, h, nextTick, shallowRef } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';
import { HwDataTableComponent, HwTableComponent, HwTableDirective, HwTableWrapDirective } from '../../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import { DataTable as ReactDataTable } from '../../packages/react/src/data-table';
import { Table as ReactTable } from '../../packages/react/src/table';
import { DataTable as VueDataTable } from '../../packages/vue/src/data-table';
import { Table as VueTable } from '../../packages/vue/src/table';
import { createDataTable } from '../../packages/vanilla/src/data-table';
import type { DataTableController } from '../../packages/vanilla/src/data-table';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export type Kind = 'Table' | 'DataTable';
export type Adapter = 'react' | 'vue' | 'angular' | 'vanilla';
export interface Row { id: string; [field: string]: unknown }
export interface Column {
  key: string; label: string;
  /** Content of a cell. `control` also receives the ids that name a control in the cell. */
  cell?: (row: Row, index: number) => string; control?: (row: Row, labelledBy: string) => string;
  header?: string; headerActions?: string; footer?: string | ((rows: readonly Row[]) => string);
  [option: string]: unknown;
}
export interface Selection { selectedKeys: readonly string[]; allSelected: boolean; clear: () => void }
export interface Description {
  kind?: Kind;
  /** The table stands in a form. */
  form?: boolean;
  columns: readonly Column[]; rows: readonly Row[];
  /** Props that have the same name in the frameworks. */
  props?: Record<string, unknown>;
  /** What a state holds at the beginning. The table changes it itself. */
  start?: Record<string, unknown>;
  parts?: { toolbar?: string; footer?: string; empty?: string; caption?: string; description?: string; bulk?: (selection: Selection) => string; details?: (row: Row, index: number) => string; group?: (group: string, rows: readonly Row[]) => string };
}
export interface View {
  adapter: Adapter; host: HTMLElement;
  /** What the table has reported, by the name of the state or the action. */
  log: [name: string, value: unknown][];
  readonly root: HTMLElement; readonly table: HTMLTableElement; readonly area: HTMLElement;
  /** Runs something that the reader does and waits for what the table draws after it. */
  act(run: () => unknown): Promise<void>;
  update(changes: Partial<Description>): Promise<void>;
  controller?: DataTableController;
}

const STATES = ['sortKey', 'sortDirection', 'selectedKeys', 'expandedKeys', 'collapsedGroups'];
const capital = (name: string) => name[0]!.toUpperCase() + name.slice(1);
const cleanups: (() => unknown)[] = [];
/** The hidden regions for announcements stay: a page keeps them too. */
export async function removeTables(): Promise<void> { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); TestBed.resetTestingModule(); for (const part of [...document.body.children]) if (!part.matches('[data-hw-announcer]')) part.remove(); }

/** The columns without the content that each adapter takes in its own way. */
const plain = ({ cell: _cell, control: _control, header: _header, headerActions: _actions, footer, ...column }: Column) => ({ ...column, ...typeof footer === 'string' && !footer.includes('<') ? { footer } : {} });
const own = (column: Column) => typeof column.footer === 'function' || (typeof column.footer === 'string' && column.footer.includes('<')) ? column.footer : undefined;
const totalOf = (footer: string | ((rows: readonly Row[]) => string), rows: readonly Row[]) => typeof footer === 'string' ? footer : footer(rows);

// ---- React
const node = (html: string) => r('i', { 'data-own': '', dangerouslySetInnerHTML: { __html: html } });
function reactElement({ kind = 'DataTable', columns, rows, props, start, parts = {} }: Description, report?: (name: string, value: unknown) => void) {
  return r((kind === 'Table' ? ReactTable : ReactDataTable) as never, {
    rows, ...props, ...Object.fromEntries(Object.entries(start ?? {}).map(([name, value]) => [`default${capital(name)}`, value])),
    columns: columns.map(column => { const { cell, control, header, headerActions } = column, footer = own(column); return {
      ...plain(column), ...cell && { cell: (row: Row, index: number) => node(cell(row, index)) }, ...control && { cell: (row: Row, _: number, context: { labelledBy: string }) => node(control(row, context.labelledBy)) },
      ...header && { header: node(header) }, ...headerActions && { headerActions: node(headerActions) }, ...footer && { footer: (rows: readonly Row[]) => node(totalOf(footer, rows)) },
    }; }),
    ...Object.fromEntries((['toolbar', 'footer', 'empty', 'caption', 'description'] as const).flatMap(name => parts[name] ? [[name, node(parts[name]!)]] : [])),
    ...parts.bulk && { bulkActions: (selection: Selection) => node(parts.bulk!(selection)) }, ...parts.details && { renderRowDetails: (row: Row, index: number) => node(parts.details!(row, index)) }, ...parts.group && { renderRowGroup: (group: string, rows: readonly Row[]) => node(parts.group!(group, rows)) },
    ...report && Object.fromEntries([...STATES.map(name => [`on${capital(name)}Change`, (value: unknown) => report(name, value)]), ['onSort', (value: unknown) => report('sort', value)]].slice(kind === 'Table' ? 4 : 0, kind === 'Table' ? 5 : undefined)),
  } as never);
}
async function mountReact(description: Description, host: HTMLElement, report: View['log']): Promise<Pick<View, 'act' | 'update'>> {
  const root = createRoot(host), draw = () => root.render(reactElement(description, (name, value) => { report.push([name, value]); }));
  await act(async () => { draw(); });
  cleanups.push(() => act(async () => root.unmount()));
  return { act: run => act(async () => { await run(); }), update: changes => act(async () => { description = { ...description, ...changes }; draw(); }) };
}

// ---- Vue
const vnode = (html: string) => h('i', { 'data-own': '', innerHTML: html });
function vueElement({ kind = 'DataTable', columns, rows, props, start, parts = {} }: Description, report?: (name: string, value: unknown) => void) {
  const slots: Record<string, (scope: never) => unknown> = {};
  for (const column of columns) {
    const { key, cell, control, header, headerActions } = column, footer = own(column);
    if (cell) slots[`cell-${key}`] = ({ row, index }: { row: Row; index: number }) => vnode(cell(row, index));
    if (control) slots[`cell-${key}`] = ({ row, labelledBy }: { row: Row; labelledBy: string }) => vnode(control(row, labelledBy));
    if (header) slots[`header-${key}`] = () => vnode(header);
    if (headerActions) slots[`header-actions-${key}`] = () => vnode(headerActions);
    if (footer) slots[`footer-${key}`] = ({ rows }: { rows: readonly Row[] }) => vnode(totalOf(footer, rows));
  }
  for (const name of ['toolbar', 'footer', 'empty', 'caption', 'description'] as const) if (parts[name]) slots[name] = () => vnode(parts[name]!);
  if (parts.bulk) slots['bulk-actions'] = (selection: Selection) => vnode(parts.bulk!(selection));
  if (parts.details) slots['row-details'] = ({ row, index }: { row: Row; index: number }) => vnode(parts.details!(row, index));
  if (parts.group) slots['row-group'] = ({ group, rows }: { group: string; rows: Row[] }) => vnode(parts.group!(group, rows));
  return h((kind === 'Table' ? VueTable : VueDataTable) as never, {
    rows, ...props, columns: columns.map(plain), ...Object.fromEntries(Object.entries(start ?? {}).map(([name, value]) => [`default${capital(name)}`, value])),
    ...report && Object.fromEntries([...STATES.map(name => [`onUpdate:${name}`, (value: unknown) => report(name, value)]), ['onSort', (value: unknown) => report('sort', value)]].slice(kind === 'Table' ? 4 : 0, kind === 'Table' ? 5 : undefined)),
  } as never, slots as never);
}
async function mountVue(first: Description, host: HTMLElement, report: View['log']): Promise<Pick<View, 'act' | 'update'>> {
  const description = shallowRef(first), app = createApp({ render: () => vueElement(description.value, (name, value) => { report.push([name, value]); }) });
  app.mount(host); cleanups.push(() => app.unmount());
  const rendered = async () => { await nextTick(); await nextTick(); };
  await rendered();
  return { act: async run => { await run(); await rendered(); }, update: async changes => { description.value = { ...description.value, ...changes }; await rendered(); } };
}

// ---- Angular
let pages = 0;
const TEMPLATES = `<ng-template #cell let-row let-index="index" let-column="column"><i data-own [innerHTML]="html(of(column).cell(row, index))"></i></ng-template><ng-template #control let-row let-column="column" let-names="labelledBy"><i data-own [innerHTML]="html(of(column).control(row, names))"></i></ng-template><ng-template #header let-column><i data-own [innerHTML]="html(of(column).header)"></i></ng-template><ng-template #actions let-column><i data-own [innerHTML]="html(of(column).headerActions)"></i></ng-template><ng-template #total let-column let-rows="rows"><i data-own [innerHTML]="html(sum(column, rows))"></i></ng-template><ng-template #empty><i data-own [innerHTML]="html(shown.parts.empty)"></i></ng-template><ng-template #caption><i data-own [innerHTML]="html(shown.parts.caption)"></i></ng-template><ng-template #note><i data-own [innerHTML]="html(shown.parts.description)"></i></ng-template><ng-template #bulk let-selection let-all="allSelected" let-clear="clear"><i data-own [innerHTML]="html(shown.parts.bulk({ selectedKeys: selection, allSelected: all, clear: clear }))"></i></ng-template><ng-template #details let-row let-index="index"><i data-own [innerHTML]="html(shown.parts.details(row, index))"></i></ng-template><ng-template #group let-title let-rows="rows"><i data-own [innerHTML]="html(shown.parts.group(title, rows))"></i></ng-template>`;
async function mountAngular(first: Description, host: HTMLElement, report: View['log']): Promise<Pick<View, 'act' | 'update'>> {
  const normal = (description: Description) => ({ ...description, parts: description.parts ?? {} });
  class Page {
    shown = normal(first); private readonly sanitizer = inject(DomSanitizer); private held?: { from: readonly Column[]; columns: unknown[] };
    html(text: string) { return this.sanitizer.bypassSecurityTrustHtml(text); }
    of(column: { key: string }) { return this.shown.columns.find(({ key }) => key === column.key)!; }
    sum(column: { key: string }, rows: readonly Row[]) { return totalOf(this.of(column).footer!, rows); }
    // One list as long as the description has the same one, as an application holds it.
    columns(cell: TemplateRef<unknown>, control: TemplateRef<unknown>, header: TemplateRef<unknown>, actions: TemplateRef<unknown>, total: TemplateRef<unknown>) {
      const from = this.shown.columns;
      if (this.held?.from !== from) this.held = { from, columns: from.map(column => ({ ...plain(column), ...column.cell && { cell }, ...column.control && { cell: control }, ...column.header && { header }, ...column.headerActions && { headerActions: actions }, ...own(column) && { footer: total } })) };
      return this.held.columns;
    }
    report(name: string, value: unknown) { report.push([name, value]); }
  }
  const { kind = 'DataTable', props = {}, start = {}, parts = {} } = first, selector = kind === 'Table' ? 'hw-table' : 'hw-data-table';
  // The names of the inputs come from the first description; a later one changes their values.
  const inputs = [...Object.keys(props).map(name => `[${name}]="shown.props['${name}']"`), ...Object.keys(start).map(name => `[${name}]="shown.start['${name}']"`),
    ...[['empty', 'emptyTemplate', 'empty'], ['caption', 'captionTemplate', 'caption'], ['description', 'descriptionTemplate', 'note'], ['bulk', 'bulkActionsTemplate', 'bulk'], ['details', 'rowDetailsTemplate', 'details'], ['group', 'rowGroupTemplate', 'group']].flatMap(([part, input, template]) => parts[part as keyof typeof parts] ? [`[${input}]="${template}"`] : [])];
  const outputs = [...kind === 'Table' ? ['collapsedGroups'] : STATES].map(name => `(${name}Change)="report('${name}', $event)"`);
  if (kind === 'DataTable') outputs.push(`(sorted)="report('sort', $event)"`);
  const projected = `${parts.toolbar ? '<i hwDataTableToolbar data-own [innerHTML]="html(shown.parts.toolbar)"></i>' : ''}${parts.footer ? '<i hwDataTableFooter data-own [innerHTML]="html(shown.parts.footer)"></i>' : ''}`;
  Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, host: { 'data-page': String(++pages) }, imports: [HwTableComponent, HwDataTableComponent] as never[],
    template: `${TEMPLATES}<${selector} [columns]="columns(cell, control, header, actions, total)" [rows]="shown.rows" ${[...inputs, ...outputs].join(' ')}>${projected}</${selector}>` })(Page);
  const fixture = TestBed.createComponent(Page); host.append(fixture.nativeElement); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  cleanups.push(() => fixture.destroy());
  const render = async () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges(); };
  return { act: async run => { await run(); await render(); }, update: async changes => { fixture.componentInstance.shown = normal({ ...fixture.componentInstance.shown, ...changes }); await render(); } };
}

// ---- Vanilla: the markup that an author writes
const element = (html: string) => { const holder = document.createElement('template'); holder.innerHTML = html; return holder.content.firstElementChild as HTMLElement; };
function authored(description: Description): HTMLElement {
  const { columns, rows, props = {}, start = {}, parts = {} } = description, { rowKey } = props as { rowKey?: (row: Row, index: number) => string };
  const all = { ...description, start: { ...start, sortKey: '', ...parts.details && { expandedKeys: [] }, ...start.collapsedGroups ? { collapsedGroups: [] } : {} }, props: { ...props, loading: false } };
  const root = element(renderToStaticMarkup(reactElement(all))), table = root.querySelector('table')!, heads = [...table.tHead!.rows[0]!.cells].filter(cell => !cell.matches('.hw-table-select, .hw-table-expand'));
  // What createDataTable adds itself.
  for (const part of root.querySelectorAll('.hw-table-wrap [role]:not([role="region"])')) part.removeAttribute('role');
  for (const label of root.querySelectorAll('.hw-table-cell-label')) label.remove();
  heads.forEach((head, index) => {
    const column = columns[index]!, button = head.querySelector<HTMLElement>('[data-hw-sort]'); head.dataset.hwKey = column.key; head.removeAttribute('aria-sort');
    if (column.numeric) head.dataset.hwType = 'number'; if (column.sortStart && button) button.dataset.hwSortStart = column.sortStart as string;
  });
  const groups = (props.getRowGroup ? [...new Set(rows.map(props.getRowGroup as (row: Row) => string))] : [undefined]) as (string | undefined)[];
  const order = groups.flatMap(group => rows.filter(row => group === undefined || (props.getRowGroup as (row: Row) => string)(row) === group));
  const lines = [...table.tBodies].flatMap(body => [...body.rows]).filter(row => !row.matches('.hw-table-group') && row.cells[0]!.colSpan === 1);
  lines.forEach((line, index) => {
    const row = order[index]!, cells = [...line.cells].filter(cell => !cell.matches('.hw-table-select, .hw-table-expand')); line.dataset.hwRowKey = String(rowKey?.(row, index) ?? index);
    columns.forEach((column, position) => { if (column.sortValue) { const value = (column.sortValue as (row: Row) => unknown)(row); cells[position]!.dataset.hwSortValue = value instanceof Date ? Number.isNaN(value.getTime()) ? '' : value.toISOString() : String(value ?? ''); } });
    if (parts.details && line.querySelector('.hw-table-expand button')) line.after(element(`<table><tr class="hw-table-details" ${(start.expandedKeys as string[] | undefined)?.includes(line.dataset.hwRowKey) ? '' : 'hidden'}><td colspan="${line.cells.length}"><i data-own>${parts.details(row, index)}</i></td></tr></table>`).querySelector('tr')!);
  });
  if (props.collapsibleGroups) [...table.tBodies].forEach((body, index) => { body.dataset.hwGroup = groups[index]!; const toggle = body.querySelector<HTMLElement>('.hw-table-group-toggle')!; toggle.dataset.hwGroupToggle = ''; toggle.setAttribute('aria-expanded', String(!(start.collapsedGroups as string[] | undefined)?.includes(groups[index]!))); });
  if (parts.bulk) { root.querySelector('.hw-table-bulk-actions')?.remove(); root.querySelector('.hw-table-bulk')!.append(element(`<div class="hw-table-bulk-actions" data-hw-bulk-actions><i data-own>${parts.bulk({ selectedKeys: [], allSelected: false, clear() {} }).replace('data-act="clear"', 'data-act="clear" data-hw-clear-selection')}</i></div>`)); }
  if (props.selectionMode) root.dataset.hwSelectionMode = props.selectionMode as string;
  return root;
}
async function mountVanilla(description: Description, host: HTMLElement, report: View['log']): Promise<Pick<View, 'act' | 'update' | 'controller'>> {
  const { props = {}, start = {}, columns } = description, root = authored(description), column = (key: string) => columns.find(column => column.key === key)!;
  host.append(root);
  const message = props.getSortMessage as ((column: Column, direction: string) => string) | undefined;
  const controller = createDataTable(root, {
    ...Object.fromEntries(['locale', 'sortMode', 'getSelectedMessage', 'selectionName', 'loadingMessage', 'skeletonRows'].flatMap(name => props[name] === undefined ? [] : [[name, props[name]]])),
    ...message && { getSortMessage: ({ key }: { key: string }, direction: string) => message(column(key), direction) },
    ...Object.fromEntries([...STATES.map(name => [`on${capital(name)}Change`, (value: unknown) => { report.push([name, value]); }]), ['onSort', (value: unknown) => { report.push(['sort', value]); }]]),
  });
  cleanups.push(() => controller.destroy());
  // What the markup cannot say: the order at the beginning, and the keys of rows that are not here.
  if (start.sortKey) controller.sort(start.sortKey as string, (start.sortDirection ?? 'ascending') as 'ascending');
  if (start.selectedKeys) controller.setSelectedKeys(start.selectedKeys as string[]);
  if (start.expandedKeys) controller.setExpandedKeys(start.expandedKeys as string[]);
  report.length = 0;
  const settled = async () => { await Promise.resolve(); await Promise.resolve(); };
  if (props.loading) controller.setLoading(true);
  await settled();
  return {
    controller, act: async run => { await run(); await settled(); },
    async update(changes) {
      // As an application does it: new rows in the place of the old ones, and a call for each state.
      const next = { ...description, ...changes, props: { ...description.props, ...changes.props } };
      if (changes.rows) { const bodies = [...authored(next).querySelectorAll('tbody')], table = root.querySelector('table')!; for (const [index, body] of [...table.tBodies].entries()) body.replaceChildren(...bodies[index]?.childNodes ?? []); }
      description = next;
      if (changes.props && 'loading' in changes.props) controller.setLoading(Boolean(changes.props.loading));
      await settled();
    },
  };
}

export async function mountTable(adapter: Adapter, description: Description): Promise<View> {
  const host = document.createElement(description.form ? 'form' : 'div'), log: View['log'] = []; document.body.append(host);
  const mounted = await ({ react: mountReact, vue: mountVue, angular: mountAngular, vanilla: mountVanilla })[adapter](description, host, log);
  return {
    adapter, host, log, ...mounted,
    get root() { return host.querySelector<HTMLElement>('.hw-data-table, .hw-table-wrap')!; }, get table() { return host.querySelector('table')!; }, get area() { return host.querySelector<HTMLElement>('.hw-table-wrap')!; },
  };
}

/** A table whose rows the application writes itself. In Angular the options of the area stand on the element around the table.
 * Returns the scrolling areas. */
export async function ownRows(body: string, options: Record<string, unknown>, adapters: readonly Adapter[] = ['react', 'vue', 'angular']): Promise<[Adapter, HTMLElement][]> {
  const areas: [Adapter, HTMLElement][] = [], parts = [...element(`<table>${body}</table>`).children], caption = parts.shift()!.textContent!;
  for (const adapter of adapters) {
    const host = document.createElement('div'); document.body.append(host);
    if (adapter === 'react') { const root = createRoot(host); await act(async () => { root.render(r(ReactTable as never, { ...options, caption } as never, ...parts.map(part => r(part.localName, { key: part.localName, dangerouslySetInnerHTML: { __html: part.innerHTML } })))); }); cleanups.push(() => act(async () => root.unmount())); }
    else if (adapter === 'vue') { const app = createApp({ render: () => h(VueTable as never, { ...options, caption } as never, () => parts.map(part => h(part.localName, { innerHTML: part.innerHTML }))) }); app.mount(host); cleanups.push(() => app.unmount()); await nextTick(); }
    else {
      const wrapped = ['responsive', 'stackAt', 'container', 'maxHeight'], inputs = (own: boolean) => Object.keys(options).filter(name => wrapped.includes(name) === own).map(name => `[${name}]="options['${name}']"`).join(' ');
      class Page { options = options; }
      Component({ standalone: true, host: { 'data-page': String(++pages) }, imports: [HwTableDirective, HwTableWrapDirective] as never[], template: `<div hwTableWrap ${inputs(true)}><table hwTable ${inputs(false)}>${body}</table></div>` })(Page);
      const fixture = TestBed.createComponent(Page); host.append(fixture.nativeElement); fixture.detectChanges(); await fixture.whenStable(); cleanups.push(() => fixture.destroy());
    }
    areas.push([adapter, host.querySelector<HTMLElement>('.hw-table-wrap')!]);
  }
  return areas;
}

/** The markup of the server, then the same table on top of it. Returns the server markup and what was reported meanwhile. */
export async function hydrateTable(adapter: 'react' | 'vue', description: Description): Promise<{ server: string; host: HTMLElement; problems: string[]; kept: boolean }> {
  const problems: string[] = [], { error, warn } = console, host = document.createElement('div'); document.body.append(host);
  console.error = console.warn = (...values: unknown[]) => { problems.push(values.map(String).join(' ')); };
  try {
    const app = () => createSSRApp({ render: () => vueElement(description) }), server = adapter === 'react' ? renderReact(reactElement(description)) : await renderVue(app());
    host.innerHTML = server; const before = [...host.querySelectorAll('*')];
    if (adapter === 'react') { let root: ReturnType<typeof hydrateRoot>; await act(async () => { root = hydrateRoot(host, reactElement(description), { onRecoverableError: problem => { problems.push(String(problem)); } }); }); cleanups.push(() => act(async () => root.unmount())); }
    else { const client = app(); client.mount(host); cleanups.push(() => client.unmount()); await nextTick(); }
    return { server, host, problems, kept: before.every(part => host.contains(part)) };
  } finally { console.error = error; console.warn = warn; }
}

/** The markup of a table as text that can be compared between the adapters: ids by their order, attributes and classes by their
 * names, without what a framework writes for itself and without the empty regions of Angular. */
export function shapeOf(root: Element): string {
  const ids = new Map<string, string>(), all = [root, ...root.querySelectorAll('*')];
  all.forEach(part => { if (part.id) ids.set(part.id, `id-${ids.size + 1}`); });
  const value = (name: string, text: string) => name === 'id' || /^aria-(labelledby|describedby|controls)$/.test(name) ? text.split(' ').map(id => ids.get(id) ?? id).join(' ') : name === 'name' && /^hw-table-/.test(text) ? 'generated' : name === 'class' ? text.split(' ').sort().join(' ') : name === 'style' ? text.replace(/\s*([:;])\s*/g, '$1').replace(/;$/, '') : text;
  const write = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent!;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const part = node as Element, icon = part.localName === 'hw-icon', inner = [...part.childNodes].map(write).join('');
    if (!inner && part.matches('.hw-table-tools, .hw-table-footer, .hw-table-toolbar')) return '';
    const attributes = [...part.attributes].filter(({ name, value }) => !/^(ng-|_ng|ngh$|data-v-app$|hw(data|table)|checked$|value$)/i.test(name) && !(icon && /^(name|size)$/.test(name)) && !((name === 'style' || name === 'class') && !value)).map(({ name, value: text }) => ` ${name}="${value(name, text)}"`).sort().join('');
    return `<${icon ? 'span' : part.localName}${attributes}>${inner}`;
  };
  return write(root);
}
