import { Directive, Input } from '@angular/core';

/** The application's `itemTemplate`, displayed for each item of a list. */
export const itemOutlet = '<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" />';

/** What the template of an entry receives. The optional values are there only where the component says so. */
export interface HwItemContext<Item> { $implicit: Item; index: number; level?: number; current?: boolean; selected?: boolean; expanded?: boolean }

/** Gives `let-item` the type of the entries in a strict template, `<ng-template #row [hwItem]="requests" let-item>`. Only the
 * compiler reads it: nothing changes at run time. */
@Directive({selector: 'ng-template[hwItem]', exportAs: 'hwItem', standalone: true})
export class HwItemDirective<Item> {
  /** The list whose entries the template draws. */
  @Input({required: true}) hwItem: readonly Item[] | null | undefined;
  static ngTemplateContextGuard<Item>(_directive: HwItemDirective<Item>, context: unknown): context is HwItemContext<Item> { return true; }
}
