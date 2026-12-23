import { Component, contentChild, Directive } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { observeAngularFieldPresence } from './field-presence';

/** Marks the content of an hw-input-group before the input, and after it. */
@Directive({selector: '[hwInputStart]', exportAs: 'hwInputStart', standalone: true})
export class HwInputStartDirective {}
@Directive({selector: '[hwInputEnd]', exportAs: 'hwInputEnd', standalone: true})
export class HwInputEndDirective {}
/** An addon element exists only with content, which the two directives report. Marked content whose directive is not imported is shown without the addon. */
@Component({selector: 'hw-input-group', exportAs: 'hwInputGroup', standalone: true, imports: [NgTemplateOutlet], template: `<div class="hw-input-group"><ng-template #startContent><ng-content select="[hwInputStart]" /></ng-template><ng-template #endContent><ng-content select="[hwInputEnd]" /></ng-template>@if (start()) {<span class="hw-input-addon"><ng-container [ngTemplateOutlet]="startContent" /></span>} @else {<ng-container [ngTemplateOutlet]="startContent" />}<ng-content />@if (end()) {<span class="hw-input-addon"><ng-container [ngTemplateOutlet]="endContent" /></span>} @else {<ng-container [ngTemplateOutlet]="endContent" />}</div>`})
export class HwInputGroupComponent {
  constructor() { observeAngularFieldPresence(); }
  // Signal queries: marked content that appears or leaves in the application's own template renders the group again.
  protected readonly start = contentChild(HwInputStartDirective);
  protected readonly end = contentChild(HwInputEndDirective);
}
