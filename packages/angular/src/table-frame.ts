// What hw-table and hw-data-table share: the inputs, the columns, the rows and their groups, and the scrolling area.
// Internal: only the types are exported from public-api.ts.
import { afterNextRender, booleanAttribute, DestroyRef, Directive, ElementRef, EventEmitter, inject, Input, numberAttribute, Output, Renderer2, RendererStyleFlags2, signal, TemplateRef, ViewChild } from '@angular/core';
import type { AfterViewChecked, DoCheck } from '@angular/core';
import { bindRowLinks, sameValue } from '@hawiyah/core';
import type { RowLinks } from '@hawiyah/core';
import { arrangeTableRows, checkTableVariant, getTableCellName, getTableColumns, getTableMinSize, getTableRowAttributes, hasText, isMissingValue, observeTableArea } from '@hawiyah/core/internal';
import type { SortDirection, SortValue, TableArea, TableAreaObserver } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { injectId } from './ids';
import { injectIsBrowser } from './platform';
import type { HwTexts } from './text';

export type HwTableRow = Record<string, unknown>;
/** What an application may add to a row. Handlers are not passed on, because a row is no control; they belong to a button or
 * a link inside it. `style` holds CSS properties by their names, such as `inset-inline-start`. */
export interface HwTableRowProps {
  class?: string; style?: Readonly<Record<string, string>>; title?: string; lang?: string; dir?: string;
  [name: `data-${string}` | `aria-${string}`]: string | number | boolean | null | undefined;
}
/** What the template of a cell receives. `labelledBy` holds the ids of the heading of the row and of the column, for the
 * aria-labelledby of a control in the cell. */
export interface HwTableCellContext<Row = HwTableRow> { $implicit: Row; index: number; column: HwTableColumn<Row>; labelledBy: string }
export interface HwTableColumn<Row = HwTableRow> {
  /** The field of the row that the column shows, or any name for a column with a `cell`. */
  key: string;
  /** The text of the column. A heading of other content is a `header` beside it. */
  label: string;
  /** Content of the heading in place of `label`. */
  header?: TemplateRef<{$implicit: HwTableColumn<Row>}>;
  /** Controls after the heading, such as a menu or a filter button. Each has a name of its own with the column in it. */
  headerActions?: TemplateRef<{$implicit: HwTableColumn<Row>}>;
  /** Prints the heading for screen readers alone, for a column of actions, avatars or status icons. */
  labelHidden?: boolean;
  /** Displays the cell of each row in place of the row value as text. Its context is an HwTableCellContext. */
  cell?: TemplateRef<Omit<HwTableCellContext<Row>, 'labelledBy'>>;
  /** The cell names its row and is a `th`. */
  rowHeader?: boolean;
  /** Figures: they stand at the right edge in both directions, so that the units line up, and do not wrap. */
  numeric?: boolean;
  /** Wins over `numeric`. */
  align?: 'start' | 'center' | 'end';
  /** Keeps the cells on one line, for dates, reference numbers and amounts. */
  nowrap?: boolean;
  /** A CSS length or a percentage. A wish with `layout="auto"`, the width with `layout="fixed"`. */
  width?: string;
  minWidth?: string;
  /** A word in place of a missing value, such as "Not provided". Wins over that of the table. */
  missingMessage?: string;
  /** What stands below the rows, such as a sum. The application calculates it. */
  footer?: string | TemplateRef<{$implicit: HwTableColumn<Row>; rows: readonly Row[]}>;
  /** Keeps the first column (`start`) or the last one (`end`) in view while the others scroll. */
  sticky?: 'start' | 'end';
}

/** Writes on a row what `getRowProps` gives for it, and whether it is chosen. What the table writes itself wins. */
@Directive({selector: 'tr[hwTableRow]', standalone: true})
export class HwTableRowDirective<Row = HwTableRow> implements DoCheck {
  @Input('hwTableRow') attributes?: (row: Row, index: number) => HwTableRowProps | undefined;
  @Input() row!: Row;
  @Input() index = 0;
  /** Absent where rows cannot be chosen. */
  @Input() chosen?: boolean;
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private written = new Map<string, string>();
  private styles: Readonly<Record<string, string>> = {};
  ngDoCheck(): void {
    const { style = {}, ...given } = getTableRowAttributes(this.attributes?.(this.row, this.index));
    const next = new Map<string, string>();
    for (const [name, value] of Object.entries({ ...given, ...this.chosen === undefined ? {} : { 'data-selected': this.chosen ? 'true' : undefined } })) if (value !== undefined && value !== null) next.set(name, String(value));
    for (const name of this.written.keys()) if (!next.has(name)) this.renderer.removeAttribute(this.element, name);
    for (const [name, value] of next) if (this.written.get(name) !== value) this.renderer.setAttribute(this.element, name, value);
    for (const name of Object.keys(this.styles)) if (!(name in style)) this.renderer.removeStyle(this.element, name, RendererStyleFlags2.DashCase);
    for (const [name, value] of Object.entries(style)) if (this.styles[name] !== value) this.renderer.setStyle(this.element, name, value, RendererStyleFlags2.DashCase);
    this.written = next; this.styles = style;
  }
}

/** One row as the template draws it. `name` is its key as a text, which is what the lists of keys hold. */
export interface HwTableEntry<Row> { row: Row; index: number; key: string | number; name: string }

/** Generated ids are the same on the server and after hydration. aria-label, aria-labelledby and aria-describedby written on
 * the host reach the table; the host keeps none of them. */
@Directive({host: forwardedAriaHost})
export abstract class HwTableFrame<Row extends object> implements DoCheck, AfterViewChecked {
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** Name of the table and of its scrolling area. */
  abstract caption: string;
  abstract columns: readonly HwTableColumn<Row>[];
  abstract rows: readonly Row[];
  /** Content of the caption in place of its text, such as a caption with inline markup. */
  @Input() captionTemplate?: TemplateRef<unknown>;
  /** Hides the caption and the description visually. The caption stays the name of the table. */
  @Input({transform: booleanAttribute}) captionHidden = false;
  /** A line below the caption that describes the table. */
  @Input() description = '';
  @Input() descriptionTemplate?: TemplateRef<unknown>;
  /** Text of the single cell of a table without rows. Required, unless `emptyTemplate` is given. */
  @Input() emptyMessage = '';
  /** Content of the table without rows, such as an hw-empty-state with `variant="plain"`, in place of `emptyMessage`. */
  @Input() emptyTemplate?: TemplateRef<unknown>;
  /** Identity of a row. Without it rows are tracked by their position, and a new order rewrites them in place. */
  @Input() rowKey?: (row: Row, index: number) => string | number;
  /** Further attributes of a row: `class`, `style`, `data-*`, `aria-*`. What the table writes itself wins. */
  @Input() getRowProps?: (row: Row, index: number) => HwTableRowProps | undefined;
  @Input() variant?: 'default' | 'striped';
  /** `sm` is the compact and `lg` the spacious row of the Platforms Code. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** The lines between the cells. Default `rows`. */
  @Input() dividers?: 'rows' | 'columns' | 'grid' | 'none';
  /** `false` takes the border and the surface away and lines the text up with the page. */
  @Input({transform: booleanAttribute}) container = true;
  /** `fixed`: the widths come from the columns alone, so nothing moves when other rows come. */
  @Input() layout: 'auto' | 'fixed' = 'auto';
  /** `stack` shows each row as a block of labels and values while the table is narrower than `stackAt`. */
  @Input() responsive: 'scroll' | 'stack' = 'scroll';
  /** 40, 48 or 64rem, measured on the table itself. Default `sm`. */
  @Input() stackAt?: 'sm' | 'md' | 'lg';
  /** Keeps the header in view: at the top of the area with `maxHeight`, else at the top of the page while the table fits its width. */
  @Input({transform: booleanAttribute}) stickyHeader = false;
  /** Keeps the totals in view. Only with `maxHeight`. */
  @Input({transform: booleanAttribute}) stickyFooter = false;
  /** A CSS length. The table then scrolls in both directions inside it. */
  @Input() maxHeight = '';
  /** A press anywhere in a row follows the link in its row header cell, or the link with `data-hw-row-link`. */
  @Input({transform: booleanAttribute}) clickableRows = false;
  /** The heading under which a row stands. Rows with the same one form a group, in the order in which the headings first appear. */
  @Input() getRowGroup?: (row: Row) => string;
  /** Content of the heading of a group in place of its text. */
  @Input() rowGroupTemplate?: TemplateRef<{$implicit: string; group: string; rows: readonly Row[]}>;
  /** Makes the heading of a group a button that closes and opens it. */
  @Input({transform: booleanAttribute}) collapsibleGroups = false;
  /** The headings of the groups that are closed. */
  @Input() collapsedGroups: readonly string[] = [];
  @Output() readonly collapsedGroupsChange = new EventEmitter<string[]>();
  /** A word in place of a missing value, in every column without a `cell`. */
  @Input() missingMessage = '';
  /** Shows that rows are on their way: placeholders while there are none, and a line below the header beside those that are there. */
  @Input({transform: booleanAttribute}) loading = false;
  /** The number of placeholder rows. */
  @Input({transform: numberAttribute}) skeletonRows = 5;

  protected abstract readonly component: 'hw-table' | 'hw-data-table';
  protected abstract readonly texts: HwTexts;
  protected readonly id = injectId('hw-table');
  protected readonly browser = injectIsBrowser();
  /** The edges that hide something, and whether the area is a tab stop. Nothing before the first measurement: the area then
   * has its tab stop, its role and its name, so that a table without script stays usable. */
  protected readonly edges = signal<TableArea | undefined>(undefined);
  protected readonly isMissing = isMissingValue;
  @ViewChild('area') private readonly area?: ElementRef<HTMLElement>;
  @ViewChild('table') protected readonly table?: ElementRef<HTMLTableElement>;
  private observer?: TableAreaObserver;
  private links?: RowLinks;
  private members: Record<string, readonly Row[]> = {};
  private readonly contexts = new Map<string, HwTableCellContext<Row>>();
  constructor() {
    // Once the page is drawn: a table inside @if is checked before the component around it hides or shows its place.
    afterNextRender(() => { this.observer = observeTableArea(this.area!.nativeElement, edges => this.edges.set(edges)); });
    inject(DestroyRef).onDestroy(() => { this.observer?.destroy(); this.links?.destroy(); });
  }

  ngDoCheck(): void {
    checkTableVariant(this.component, this.variant);
    if (!this.captionTemplate && !this.ariaLabel && !this.ariaLabelledby) this.texts.has('caption', this.caption);
    if (!this.emptyTemplate) this.texts.has('emptyMessage', this.emptyMessage);
  }
  ngAfterViewChecked(): void {
    if (!this.browser) return;
    if (this.clickableRows) this.links ??= bindRowLinks(this.table!.nativeElement); else { this.links?.destroy(); this.links = undefined; }
  }

  protected get stacks(): boolean { return this.responsive === 'stack'; }
  protected get scrolls(): boolean { return this.edges()?.scrolls !== false; }
  /** The number of the columns that the table adds itself. */
  protected get controls(): number { return 0; }
  /** The order of the rows, where the table sorts them itself. */
  protected get order(): { by: string | ((row: Row) => SortValue); direction: SortDirection; locale: string } | undefined { return undefined; }
  protected get placeholders(): unknown[] { return Array.from({ length: this.skeletonRows }); }
  /** What the template draws, worked out once for each check. */
  protected get frame() {
    const parts = getTableColumns(this.component, this.columns), titleAt = this.columns.findIndex(column => column.rowHeader);
    const named = hasText(this.caption) || Boolean(this.captionTemplate), described = named && (hasText(this.description) || Boolean(this.descriptionTemplate));
    return {
      parts, titleAt, named, described, reasonAt: Math.max(titleAt, 0), width: parts.length + this.controls || 1,
      description: [this.ariaDescribedby, described && `${this.id}-description`].filter(Boolean).join(' ') || null,
      // Beside a first column that stays in view the columns of the table itself stay as well.
      held: parts[0]?.head['data-sticky'] === 'start' ? 'start' : null,
      sized: this.columns.some(column => column.width), minSize: getTableMinSize(this.columns, this.controls) ?? null,
      totals: this.rows.length > 0 && this.columns.some(column => column.footer !== undefined),
      groups: this.rows.length ? arrangeTableRows(this.rows, { getRowGroup: this.getRowGroup, sort: this.order }).map(({ group: title, rows }) => ({
        title, closed: title !== undefined && this.collapsibleGroups && this.collapsedGroups.includes(title), members: title === undefined ? [] : this.keep(title, rows.map(({ row }) => row)),
        rows: rows.map(({ row, index }): HwTableEntry<Row> => { const key = this.rowKey?.(row, index) ?? index; return { row, index, key, name: String(key) }; }),
      })) : [],
    };
  }
  /** The same list as long as it holds the same rows: a template would otherwise see a new one in every check. */
  private keep(title: string, rows: readonly Row[]): readonly Row[] { const held = this.members[title]; return held && sameValue(held, rows) ? held : this.members[title] = rows; }
  protected template(value: unknown): TemplateRef<unknown> | null { return value instanceof TemplateRef ? value : null; }
  protected missingText(column: HwTableColumn<Row>): string | null { return this.texts.own('missingMessage', column.missingMessage, []) ?? this.texts.own('missingMessage', this.missingMessage, []); }
  /** One object for each cell as long as it shows the same row, because a template would otherwise see a new one in every check. */
  protected cellContext(row: Row, index: number, column: HwTableColumn<Row>, position: number): HwTableCellContext<Row> {
    const key = `${position} ${index}`, held = this.contexts.get(key);
    if (held?.$implicit === row && held.column === column) return held;
    const name = () => getTableCellName(this.component, `${this.id}-column-${position}`, this.columns.some(column => column.rowHeader) ? `${this.id}-row-${index}` : undefined);
    const context = { $implicit: row, index, column, get labelledBy() { return name(); } };
    this.contexts.set(key, context);
    return context;
  }
  protected toggleGroup(title: string): void {
    const groups = this.collapsedGroups.includes(title) ? this.collapsedGroups.filter(other => other !== title) : [...this.collapsedGroups, title];
    this.collapsedGroups = groups; this.collapsedGroupsChange.emit([...groups]);
  }
}
