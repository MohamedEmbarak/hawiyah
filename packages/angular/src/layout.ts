import { booleanAttribute, Component, Directive, ElementRef, inject, Input } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { layoutStyles } from '@hawiyah/core';
import type { LayoutSpacing, Responsive } from '@hawiyah/core';
import { injectHostAttribute } from './host-attributes';

/** Responsive sizing is expressed as CSS custom properties; no viewport script. */
@Directive()
export abstract class HwLayout {
  @Input() gap?: Responsive<LayoutSpacing>;
  @Input() padding?: Responsive<LayoutSpacing>;
  @Input() align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline';
  @Input() justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
  /** The bare attribute means true; an unset input writes no --hw-layout-wrap. */
  @Input({transform: (value: unknown) => value === undefined || value === null ? undefined : booleanAttribute(value)}) wrap?: boolean;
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
@Component({selector: 'hw-container, [hwContainer]', exportAs: 'hwContainer', standalone: true, host: {class: 'hw-container', '[style]': 'styles'}, template: `<ng-content />`})
export class HwContainerComponent extends HwLayout {}
@Component({selector: 'hw-stack, [hwStack]', exportAs: 'hwStack', standalone: true, host: {class: 'hw-stack', '[style]': 'styles'}, template: `<ng-content />`})
export class HwStackComponent extends HwLayout {}
@Component({selector: 'hw-inline, [hwInline]', exportAs: 'hwInline', standalone: true, host: {class: 'hw-inline', '[style]': 'styles'}, template: `<ng-content />`})
export class HwInlineComponent extends HwLayout {}
@Component({selector: 'hw-grid, [hwGrid]', exportAs: 'hwGrid', standalone: true, host: {class: 'hw-grid', '[style]': 'styles'}, template: `<ng-content />`})
export class HwGridComponent extends HwLayout {}
@Component({selector: 'hw-columns, [hwColumns]', exportAs: 'hwColumns', standalone: true, host: {class: 'hw-columns', '[style]': 'styles'}, template: `<ng-content />`})
export class HwColumnsComponent extends HwLayout {}
/** The element marked hwSidebar and the one content element are the two children of the host grid, sidebar first. */
@Component({selector: 'hw-sidebar', exportAs: 'hwSidebar', standalone: true, host: {class: 'hw-sidebar', '[style]': 'styles', '[attr.data-side]': 'side', '[attr.data-collapse-at]': 'collapseAt'}, template: `<ng-content select="[hwSidebar]" /><ng-content />`})
export class HwSidebarComponent extends HwLayout { @Input() side: 'start' | 'end' = 'start'; @Input() collapseAt: 'sm' | 'md' | 'lg' = 'md'; }
@Component({selector: 'hw-center, [hwCenter]', exportAs: 'hwCenter', standalone: true, host: {class: 'hw-center', '[style]': 'styles'}, template: `<ng-content />`})
export class HwCenterComponent extends HwLayout {}
@Component({selector: 'hw-spacer', exportAs: 'hwSpacer', standalone: true, host: {class: 'hw-spacer', 'aria-hidden': 'true', '[style]': 'styles'}, template: ''})
export class HwSpacerComponent extends HwLayout {}
@Component({selector: 'hw-aspect-ratio, [hwAspectRatio]', exportAs: 'hwAspectRatio', standalone: true, host: {class: 'hw-aspect-ratio', '[style]': 'styles'}, template: `<ng-content />`})
export class HwAspectRatioComponent extends HwLayout { override ratio = 16 / 9; }
@Component({selector: 'hw-section, [hwSection]', exportAs: 'hwSection', standalone: true, host: {class: 'hw-section', '[style]': 'styles'}, template: `<ng-content />`})
export class HwSectionComponent extends HwLayout implements DoCheck {
  /** Optional name of the section. On hw-section it also makes the host a region; a native section needs no role. */
  @Input() label = '';
  private readonly native = (inject(ElementRef).nativeElement as Element).tagName.toLowerCase() === 'section';
  // aria-label and role are not host bindings: a host binding owns its attribute and would remove what the
  // application binds there. The component writes them only while label is given and puts back what the
  // application had, whether it was written as an attribute or bound.
  private readonly name = injectHostAttribute('aria-label');
  private readonly role = injectHostAttribute('role');
  // Runs after the bindings of the application on this element, in every pass, so label keeps its place.
  ngDoCheck(): void {
    this.name.set(this.label || null);
    this.role.set(this.label && !this.native ? 'region' : null);
  }
}
