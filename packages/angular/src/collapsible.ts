import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { HwAccordionMotionDirective } from './accordion';
import { injectId } from './ids';

@Component({selector: 'hw-collapsible', exportAs: 'hwCollapsible', standalone: true, imports: [HwAccordionMotionDirective], template: `<details class="hw-collapsible" [hwAccordionOpen]="open" (hwAccordionOpenChange)="request($event)">
  <summary #summary class="hw-collapsible-trigger" [attr.aria-disabled]="disabled || null" [attr.aria-controls]="contentId">{{ label }}</summary>
  <div class="hw-collapsible-content" [id]="contentId"><ng-content /></div>
</details>`})
export class HwCollapsibleComponent {
  @Input({required: true}) label = ''; @Input({transform: booleanAttribute}) open = false; @Output() readonly openChange = new EventEmitter<boolean>();
  /** The summary stays in the tab order and keeps its name; the reader cannot open or close it, the application still can. */
  @Input({transform: booleanAttribute}) disabled = false;
  @ViewChild('summary') private readonly summary?: ElementRef<HTMLElement>;
  /** Moves the focus to the summary. */
  focus(options?: FocusOptions): void { this.summary?.nativeElement.focus(options); }
  protected readonly contentId = injectId('hw-collapsible');
  protected request(open: boolean) { if (this.open !== open) { this.open = open; this.openChange.emit(open); } }
  @ViewChild(HwAccordionMotionDirective) private readonly details?: HwAccordionMotionDirective;
  ngAfterViewChecked() { this.details?.follow(this.open); }
}
