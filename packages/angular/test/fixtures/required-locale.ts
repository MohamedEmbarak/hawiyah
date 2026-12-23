// Compiled by required-locale.test.ts with the Angular compiler; no test imports it.
// provideHawiyah can give the language, the calendar and the common texts, so a template without them compiles, and a text
// with a value may be a string with its names in braces. What only the component can say stays required.
import { Component, signal } from '@angular/core';
import { HwCalendarComponent, HwDataTableComponent, HwDateFieldsComponent, HwDatePickerComponent, HwDialogComponent, HwPaginationComponent, HwStepperComponent, HwTagInputComponent, HwTreeViewComponent, provideHawiyah } from '@hawiyah/angular';
import type { HawiyahOptions, HawiyahTexts } from '@hawiyah/angular';

const imports = [HwCalendarComponent, HwDataTableComponent, HwDateFieldsComponent, HwDatePickerComponent, HwDialogComponent, HwPaginationComponent, HwStepperComponent, HwTagInputComponent, HwTreeViewComponent];
const texts: HawiyahTexts = { closeLabel: 'Close', getPageLabel: 'Page {page}', getGapLabel: (start, end) => `${start.toFixed()} to ${end.toFixed()}`, components: { Dialog: { closeLabel: 'Close window' } } };
const options: HawiyahOptions = { texts: signal(texts), locale: signal('ar-SA').asReadonly(), calendar: 'islamic-umalqura' };

@Component({ selector: 'app-provided', standalone: true, imports, providers: [provideHawiyah(options), provideHawiyah(() => ({ texts, locale: 'ar-SA' }))], template: `
<hw-calendar label="Date" />
<hw-date-picker label="Date" invalidMessage="Enter a valid date" />
<hw-date-fields label="Date" incompleteMessage="Enter all three" invalidMessage="Enter a valid date" />
<hw-data-table caption="Requests" emptyMessage="None" />
<hw-dialog title="Terms" /><hw-stepper label="Progress" [items]="[]" /><hw-tree-view label="Sections" emptyMessage="None" [items]="[]" getExpandLabel="Open {label}" />
<hw-pagination label="Results" [totalPages]="3" getPageLabel="Page {page}" [getGapLabel]="gap" />
<hw-tag-input label="Tags" getRemoveLabel="Remove {tag}" />` })
export class Provided { gap = (start: number, end: number) => `${start} to ${end}`; }

@Component({ selector: 'app-missing', standalone: true, imports, template: `
<hw-date-picker label="Date" />
<hw-date-fields label="Date" />
<hw-data-table caption="Requests" />
<hw-dialog />
<hw-tag-input label="Tags" [getRemoveLabel]="count" />` })
export class Missing { count = (count: number) => String(count); }
