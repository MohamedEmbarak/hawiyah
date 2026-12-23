import { booleanAttribute, Component, Directive, ElementRef, HostAttributeToken, inject, Input, Renderer2 } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { layoutItemStyles, layoutStyles } from '@hawiyah/core';
import type { LayoutAlign, LayoutBreakpoint, LayoutDirection, LayoutItemProps, LayoutJustify, LayoutOwnProps, LayoutSpacing, Responsive } from '@hawiyah/core';
import { checkLayoutProps, getLayoutAttributes, getLayoutRole, layoutAttributeNames } from '@hawiyah/core/internal';
import { injectHostAttribute } from './host-attributes';

/** What every layout and the cell of a grid share. */
@Directive()
export abstract class HwLayoutElement implements DoCheck {
  /** Below this step the element is not on the page: not for the eye, not for a screen reader and not for the Tab key. */
  @Input() hideBelow?: LayoutBreakpoint;
  /** From this step on the element is not on the page. */
  @Input() hideFrom?: LayoutBreakpoint;
  /** What has steps inside this element counts the width of the element in place of the window. */
  @Input({transform: booleanAttribute}) queryContainer = false;
  private readonly written = layoutAttributeNames.map(name => [name, injectHostAttribute(name)] as const);
  constructor() {
    const host: Element = inject(ElementRef).nativeElement, role = getLayoutRole(host.tagName.toLowerCase());
    // A list without markers is no list for WebKit. A role that the application binds comes later and stays.
    if (role && inject(new HostAttributeToken('role'), {optional: true}) === null) inject(Renderer2).setAttribute(host, 'role', role);
  }
  // Not host bindings: a host binding would remove an attribute that the application writes itself.
  ngDoCheck(): void {
    const values = this.attributes();
    for (const [name, attribute] of this.written) attribute.set(values[name] ?? null);
  }
  /** The data attributes of the host. */
  protected attributes(): Record<string, string> { return getLayoutAttributes(this); }
}

/** Responsive sizing is expressed as CSS custom properties; no viewport script. */
@Directive()
export abstract class HwLayout extends HwLayoutElement {
  @Input() gap?: Responsive<LayoutSpacing>;
  /** Space between the rows. It wins over `gap` at its own step and at every wider one. */
  @Input() rowGap?: Responsive<LayoutSpacing>;
  /** Space between the columns. It wins over `gap` at its own step and at every wider one. */
  @Input() columnGap?: Responsive<LayoutSpacing>;
  @Input() padding?: Responsive<LayoutSpacing>;
  /** Padding above and below. It wins over `padding` at its own step and at every wider one. */
  @Input() paddingBlock?: Responsive<LayoutSpacing>;
  /** Padding at the start and the end of the line. It wins over `padding` at its own step and at every wider one. */
  @Input() paddingInline?: Responsive<LayoutSpacing>;
  /** Children of a stack below each other or side by side; there is no reverse order. */
  @Input() direction?: Responsive<LayoutDirection>;
  @Input() align?: Responsive<LayoutAlign>;
  @Input() justify?: Responsive<LayoutJustify>;
  /** The bare attribute means true; an unset input writes no --hw-layout-wrap. */
  @Input({transform: (value: unknown) => value === undefined || value === null ? undefined : typeof value === 'object' ? value as Responsive<boolean> : booleanAttribute(value)}) wrap?: Responsive<boolean>;
  @Input() columns?: Responsive<number>;
  @Input() minItemWidth?: string;
  @Input() maxWidth?: string;
  @Input() sidebarWidth?: string;
  @Input() ratio?: number;
  protected get styles(): Record<string, string | number> { return layoutStyles(this); }
}

// The host element is the layout box: it carries the hw- class and the layout custom properties, and the
// template is the projected content alone. class, id, aria-* and data-* written on the element therefore
// sit on the element the stylesheet styles. The attribute selectors place the same box on a native element.
/** The width of the page with the space at its sides. */
@Component({selector: 'hw-container, [hwContainer]', exportAs: 'hwContainer', standalone: true, host: {class: 'hw-container', '[style]': 'styles'}, template: `<ng-content />`})
export class HwContainerComponent extends HwLayout {
  /** `narrow` is a width for reading (52rem), `default` the width of the theme (80rem), `fluid` the whole width without space at the sides. */
  @Input() size: NonNullable<LayoutOwnProps['size']> = 'default';
}
/** Children below each other, or side by side with `direction`. */
@Component({selector: 'hw-stack, [hwStack]', exportAs: 'hwStack', standalone: true, host: {class: 'hw-stack', '[style]': 'styles'}, template: `<ng-content />`})
export class HwStackComponent extends HwLayout {
  /** A line in the middle of each gap. The lines are decoration and are not read. A row with lines does not wrap. */
  @Input({transform: booleanAttribute}) dividers = false;
  override ngDoCheck(): void { checkLayoutProps('hw-stack', this); super.ngDoCheck(); }
}
/** Children in a row that wraps, centred on each other. */
@Component({selector: 'hw-inline, [hwInline]', exportAs: 'hwInline', standalone: true, host: {class: 'hw-inline', '[style]': 'styles'}, template: `<ng-content />`})
export class HwInlineComponent extends HwLayout {
  /** A line in the middle of each gap. The lines are decoration and are not read. A row with lines does not wrap. */
  @Input({transform: booleanAttribute}) dividers = false;
  override ngDoCheck(): void { checkLayoutProps('hw-inline', this); super.ngDoCheck(); }
}
/** Columns of equal width: a number for each step, or `minItemWidth` for as many as fit. */
@Component({selector: 'hw-grid, [hwGrid]', exportAs: 'hwGrid', standalone: true, host: {class: 'hw-grid', '[style]': 'styles'}, template: `<ng-content />`})
export class HwGridComponent extends HwLayout {}
/** A cell of a grid that takes several columns or begins in one of them. A directive, so that a layout can be the cell itself:
 * `<hw-stack hwGridItem [span]="2">`. */
@Directive({selector: 'hw-grid-item, [hwGridItem]', exportAs: 'hwGridItem', standalone: true, host: {class: 'hw-grid-item', '[style]': 'styles'}})
export class HwGridItemDirective extends HwLayoutElement {
  /** Columns that the item takes, 1 without a value. In a grid that has fewer it takes all of them; "full" is the whole row. */
  @Input() span?: LayoutItemProps['span'];
  /** Column in which the item begins, counted from 1 at the start of the line. */
  @Input() start?: LayoutItemProps['start'];
  protected get styles(): Record<string, string> { return layoutItemStyles(this); }
}
/** Columns of equal width, or a main column with a narrower one beside it. */
@Component({selector: 'hw-columns, [hwColumns]', exportAs: 'hwColumns', standalone: true, host: {class: 'hw-columns', '[style]': 'styles'}, template: `<ng-content />`})
export class HwColumnsComponent extends HwLayout {
  /** `main-aside` and `aside-main` are one wide and one narrow column (2 to 1) for exactly two children, in the order of the document. */
  @Input() template: NonNullable<LayoutOwnProps['template']> = 'equal';
  /** With a template: the narrow column stays in view beside the wide one. It is never taller than the window. */
  @Input({transform: booleanAttribute}) sticky = false;
  /** With a template: the step from which the two columns stand side by side, `lg` without it. */
  @Input() collapseAt?: 'sm' | 'md' | 'lg';
  override ngDoCheck(): void { checkLayoutProps('hw-columns', this); super.ngDoCheck(); }
}
/** The element marked hwSidebar and the one content element are the two children of the host grid, sidebar first. */
@Component({selector: 'hw-sidebar, [hwSidebarLayout]', exportAs: 'hwSidebar, hwSidebarLayout', standalone: true, host: {class: 'hw-sidebar', '[style]': 'styles'}, template: `<ng-content select="[hwSidebar]" /><ng-content />`})
export class HwSidebarComponent extends HwLayout {
  /** The side of the narrow column; `start` without it. */
  @Input() side?: 'start' | 'end';
  /** The step from which the two columns stand side by side; `md` without it. */
  @Input() collapseAt?: 'sm' | 'md' | 'lg';
}
@Component({selector: 'hw-center, [hwCenter]', exportAs: 'hwCenter', standalone: true, host: {class: 'hw-center', '[style]': 'styles'}, template: `<ng-content />`})
export class HwCenterComponent extends HwLayout {}
/** Free space between two children of a row or a column. It has no content and is not read. */
@Component({selector: 'hw-spacer', exportAs: 'hwSpacer', standalone: true, host: {class: 'hw-spacer', 'aria-hidden': 'true', '[style]': 'styles'}, template: ''})
export class HwSpacerComponent extends HwLayout {}
/** A box of a fixed ratio for one picture, video or map, 16 to 9 without `ratio`. */
@Component({selector: 'hw-aspect-ratio, [hwAspectRatio]', exportAs: 'hwAspectRatio', standalone: true, host: {class: 'hw-aspect-ratio', '[style]': 'styles'}, template: `<ng-content />`})
export class HwAspectRatioComponent extends HwLayout {
  /** `cover` fills the box and cuts the picture, `contain` shows all of it, for a document or a logo. */
  @Input() fit: NonNullable<LayoutOwnProps['fit']> = 'cover';
}
/** A part of the page with space around its content. */
@Component({selector: 'hw-section, [hwSection]', exportAs: 'hwSection', standalone: true, host: {class: 'hw-section', '[style]': 'styles'}, template: `<ng-content />`})
export class HwSectionComponent extends HwLayout {
  /** Optional name of the section. On hw-section it also makes the host a region; a native section needs no role. With a
   * heading `aria-labelledby` is better. */
  @Input() label = '';
  /** The ground behind the section. */
  @Input() tone: NonNullable<LayoutOwnProps['tone']> = 'default';
  private readonly generic = ['hw-section', 'div'].includes((inject(ElementRef).nativeElement as Element).tagName.toLowerCase());
  // aria-label and role are not host bindings: a host binding owns its attribute and would remove what the
  // application binds there. The component writes them only while label is given and the application has none.
  private readonly name = injectHostAttribute('aria-label');
  private readonly role = injectHostAttribute('role');
  // Runs after the bindings of the application on this element, in every pass, so its values are known.
  override ngDoCheck(): void {
    super.ngDoCheck();
    this.name.offer(this.label || null);
    this.role.offer(this.label && this.generic ? 'region' : null);
  }
}
