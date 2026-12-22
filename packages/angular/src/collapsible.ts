import { booleanAttribute, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({selector: 'hw-collapsible', standalone: true, template: `<details class="hw-collapsible" [open]="open" (toggle)="toggled($event)"><summary class="hw-collapsible-trigger" [attr.aria-disabled]="disabled || null" (click)="guard($event)">{{ label }}</summary><div class="hw-collapsible-content"><ng-content /></div></details>`})
export class HwCollapsibleComponent {
  @Input({required: true}) label = ''; @Input({transform: booleanAttribute}) open = false; @Output() readonly openChange = new EventEmitter<boolean>();
  /** The summary stays in the tab order and keeps its name; the reader cannot open or close it, the application still can. */
  @Input({transform: booleanAttribute}) disabled = false;
  protected guard(event: Event) { if (this.disabled) event.preventDefault(); }
  protected toggled(event: Event) { const details = event.target as HTMLDetailsElement; if (this.disabled) { details.open = this.open; return; } const open = details.open; if (this.open !== open) { this.open = open; this.openChange.emit(open); } }
}
