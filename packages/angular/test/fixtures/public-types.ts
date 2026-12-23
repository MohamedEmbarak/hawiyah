// Compiled by public-members.test.ts with the Angular compiler; no test imports it.
// Accepted binds every list input, accepted() calls every documented method, and each line of rejected uses a member that is not public.
import { Component, signal } from '@angular/core';
import { HwAccordionComponent, HwAppliedFiltersComponent, HwButtonDirective, HwCalendarComponent, HwCarouselComponent, HwCheckboxGroupComponent, HwComboboxComponent, HwConfirmationPanelComponent, HwCopyButtonComponent, HwDateFieldsComponent, HwDescriptionListComponent, HwDialogComponent, HwDrawerComponent, HwErrorSummaryComponent, HwFileDropzoneComponent, HwFileUploadComponent, HwIconButtonComponent, HwIdentifierFieldComponent, HwItemDirective, HwLinkDirective, HwMenuComponent, HwMultiSelectComponent, HwNavigationDrawerComponent, HwNotificationListComponent, HwPopoverComponent, HwPortalHeaderComponent, HwRadioGroupComponent, HwRangeSliderComponent, HwResultsViewComponent, HwSearchFieldComponent, HwStepProgressComponent, HwSummaryListComponent, HwTabComponent, HwTabsComponent, HwTagInputComponent, HwTextFieldComponent, HwTimelineComponent, HwToastRegionComponent, HwToggleGroupComponent, HwTreeViewComponent } from '@hawiyah/angular';
import type { HwItemContext } from '@hawiyah/angular';

const group = 'label="Sites" [options]="options"';
const search = `${group} searchLabel="Filter" emptyMessage="None" [getResultsMessage]="count"`;
const tags = 'label="Tags" [getRemoveLabel]="name"';
const tree = 'label="Sections" [items]="[]" [getExpandLabel]="node" [getCollapseLabel]="node"';
const range = 'label="Fee" lowerLabel="From" upperLabel="To"';

@Component({ selector: 'app-accepted', standalone: true, imports: [HwAccordionComponent, HwCheckboxGroupComponent, HwFileDropzoneComponent, HwFileUploadComponent, HwMultiSelectComponent, HwRangeSliderComponent, HwTagInputComponent, HwToggleGroupComponent, HwTreeViewComponent], template: `
<hw-checkbox-group ${group} [value]="given" (valueChange)="held = $event" /><hw-checkbox-group ${group} [(value)]="held" /><hw-checkbox-group ${group} [(value)]="signalled" />
<hw-multi-select ${search} [value]="given" (valueChange)="held = $event" /><hw-multi-select ${search} [(value)]="held" /><hw-multi-select ${search} [(value)]="signalled" />
<hw-tag-input ${tags} [value]="given" (valueChange)="held = $event" /><hw-tag-input ${tags} [(value)]="held" /><hw-tag-input ${tags} [(value)]="signalled" />
<hw-toggle-group ${group} multiple [value]="given" (valueChange)="chosen = $event" /><hw-toggle-group ${group} multiple [(value)]="chosen" />
<hw-tree-view ${tree} [expanded]="given" (expandedChange)="held = $event" /><hw-tree-view ${tree} [(expanded)]="held" /><hw-tree-view ${tree} [(expanded)]="signalled" />
<hw-accordion [items]="[]" [expanded]="given" (expandedChange)="held = $event" /><hw-accordion [items]="[]" [(expanded)]="held" />
<hw-file-upload label="Files" [value]="givenFiles" (valueChange)="files = $event" /><hw-file-upload label="Files" [(value)]="files" />
<hw-file-dropzone label="Files" dropLabel="Drop" [value]="givenFiles" (valueChange)="files = $event" (rejected)="files = $event" /><hw-file-dropzone label="Files" dropLabel="Drop" [(value)]="files" />
<hw-range-slider ${range} [value]="givenPair" (valueChange)="pair = $event" /><hw-range-slider ${range} [(value)]="pair" />` })
export class Accepted {
  options = [{ value: 'a', label: 'A' }];
  given: readonly string[] = ['a']; held: string[] = []; signalled = signal<string[]>([]); chosen: string | string[] = [];
  givenFiles: readonly File[] = []; files: File[] = []; givenPair: readonly [number, number] = [0, 1]; pair: [number, number] = [0, 1];
  count = (value: number) => String(value); name = (value: string) => value; node = (value: { label: string }) => value.label;
}

/** A template reads a component under its selector in camel case, and a directive through the same name. */
@Component({ selector: 'app-named', standalone: true, imports: [HwButtonDirective, HwLinkDirective, HwPopoverComponent, HwTextFieldComponent], template: `
<hw-text-field #field="hwTextField" label="Name" /><a hwLink #next="hwLink" href="/next">Next</a><hw-popover #panel="hwPopover" label="Help" triggerLabel="Help">Text</hw-popover>
<button hwButton #save="hwButton" type="button" (click)="field.focus({ preventScroll: true }); next.focus(); panel.close(); save.focus()">Save</button>` })
export class Named {}

/** An entry carries fields of the application: `hwItem` gives them to its template, and a function that receives the entry knows them. */
interface Permit { id: string; value: string; label: string; title: string; term: string; description: string; message: string; office: string }
@Component({ selector: 'app-entries', standalone: true, imports: [HwAccordionComponent, HwAppliedFiltersComponent, HwCarouselComponent, HwDescriptionListComponent, HwItemDirective, HwNotificationListComponent, HwStepProgressComponent, HwSummaryListComponent, HwTimelineComponent, HwToastRegionComponent, HwTreeViewComponent], template: `
<ng-template #office [hwItem]="rows" let-item let-index="index">{{ item.office.toUpperCase() }} {{ index.toFixed() }}</ng-template>
<hw-accordion [items]="rows" [titleTemplate]="office" [contentTemplate]="office" /><hw-carousel label="A" previousLabel="B" nextLabel="N" getSlideLabel="{position}" emptyLabel="None" [slides]="rows" [slideTemplate]="office" />
<hw-description-list [items]="rows" [itemTemplate]="office" /><hw-timeline label="A" [items]="rows" [itemTemplate]="office" />
<hw-notification-list label="A" emptyMessage="None" [items]="rows" [getMarkReadLabel]="name" [getDismissLabel]="name" [itemTemplate]="office" /><hw-summary-list [items]="rows" missingMessage="None" [getActionLabel]="action" [valueTemplate]="office" />
<hw-tree-view label="A" [items]="rows" [getExpandLabel]="name" [getCollapseLabel]="name" /><hw-toast-region label="A" [messages]="rows" [getDismissLabel]="name" />
<hw-applied-filters label="A" [items]="rows" [getRemoveLabel]="name" /><hw-step-progress label="A" [items]="rows" getProgressLabel="{position}" [getNextLabel]="name" />` })
export class Entries {
  rows: Permit[] = []; name = (item: Permit) => item.office; action = (action: { label: string }, item: Permit) => action.label + item.office;
  context: HwItemContext<Permit> | undefined; first = () => this.context?.$implicit.office.toUpperCase();
}

/** Refused: the entries have no field of this name. */
@Component({ selector: 'app-unknown-field', standalone: true, imports: [HwDescriptionListComponent, HwItemDirective], template: `<ng-template #branch [hwItem]="rows" let-item>{{ item.branch }}</ng-template><hw-description-list [items]="rows" [itemTemplate]="branch" />` })
export class UnknownField { rows: Permit[] = []; }

/** The components as template references and queries give them. */
interface Page {
  dialog: HwDialogComponent; drawer: HwDrawerComponent; navigation: HwNavigationDrawerComponent; popover: HwPopoverComponent; menu: HwMenuComponent; header: HwPortalHeaderComponent;
  search: HwSearchFieldComponent; date: HwDateFieldsComponent; identifier: HwIdentifierFieldComponent; icon: HwIconButtonComponent; copy: HwCopyButtonComponent; summary: HwErrorSummaryComponent;
  confirmation: HwConfirmationPanelComponent; results: HwResultsViewComponent; combobox: HwComboboxComponent; field: HwTextFieldComponent; tabs: HwTabsComponent; tab: HwTabComponent; group: HwRadioGroupComponent; calendar: HwCalendarComponent;
}

export function accepted(page: Page, trigger: HTMLElement): void {
  for (const modal of [page.dialog, page.drawer]) { modal.show(); modal.show(trigger); modal.close(); modal.close('saved'); }
  page.navigation.show(trigger); page.navigation.close(); page.header.close();
  for (const popup of [page.popover, page.menu]) { popup.show(); popup.toggle(); popup.close(); popup.close(true); }
  for (const target of [page.search, page.date, page.identifier, page.icon, page.copy, page.summary, page.confirmation, page.combobox, page.field, page.tabs, page.group, page.calendar, page.popover, page.menu]) target.focus();
  page.results.focus({ preventScroll: true });
}

export const rejected = (page: Page, event: KeyboardEvent): unknown[] => [
  page.combobox.state,
  page.field.input,
  page.tabs.select('two'),
  page.dialog.dialog,
  page.tab.panelId,
  page.menu.triggerKey(event),
];
