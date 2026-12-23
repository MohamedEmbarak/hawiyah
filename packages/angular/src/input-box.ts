import type { SimpleChanges } from '@angular/core';

/** An icon that lies over the input. A press on it reaches the input. The component has an input called `name`. */
export function inputIcon(name: 'icon' | 'iconEnd', position: 'start' | 'end'): string { return `@if (${name}) {<hw-icon class="hw-input-icon" data-position="${position}" [name]="${name}" size="md" />}`; }
/** The input of a field together with what stands beside its text. The component imports HwIconComponent and NgTemplateOutlet. */
export function inputBox(input: string): string { return `<ng-template #bare>${input}</ng-template>@if (boxed) {<div class="hw-input-control">${inputIcon('icon', 'start')}<ng-container [ngTemplateOutlet]="bare" />${inputIcon('iconEnd', 'end')}</div>} @else {<ng-container [ngTemplateOutlet]="bare" />}`; }

const parts = ['icon', 'iconEnd'];
/** Whether the application binds something that stands beside the text, also with an undefined value. The box then stands from
 * the first render on, and it stays: a box that came or went would replace the input and take its focus and its text. */
export const needsBox = (changes: SimpleChanges): boolean => parts.some(part => part in changes);
