import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import { prepareRemovalFocus } from '@hawiyah/core';
import { HwIconComponent } from './icon';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';

/** The host is the chip. The remove button is rendered while a (removed) listener is bound; the application removes the chip.
 * A chip removed while its button had focus hands focus to the remove button of the next chip beside it, else of the previous one. */
@Component({selector: 'hw-chip', exportAs: 'hwChip', standalone: true, imports: [HwIconComponent], host: {class: 'hw-chip', '[attr.data-tone]': 'tone', '[attr.data-variant]': 'variant', '[attr.data-size]': 'size'}, template: `<ng-content />@if (hasRemoveListener()) {<button type="button" [disabled]="disabled" [attr.aria-label]="texts.need('removeLabel', removeLabel, 'a removed listener is bound')" (click)="remove($event)"><hw-icon name="cancel-01" size="md" /></button>}`})
export class HwChipComponent implements OnDestroy {
  @Input() tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' = 'neutral'; @Input() variant?: 'soft' | 'outline'; @Input() size?: 'sm' | 'md' | 'lg';
  @Input({transform: booleanAttribute}) disabled = false;
  /** Accessible name of the remove button. Required while a (removed) listener is bound. */
  @Input() removeLabel = '';
  protected readonly hasRemoveListener = signal(false);
  @Output() readonly removed: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasRemoveListener.set(observed));
  protected readonly texts = new HwTexts('hw-chip');
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private pending?: () => void;
  protected remove(event: Event): void {
    const parent = this.host.parentElement;
    this.pending = parent ? prepareRemovalFocus(parent, event.currentTarget as HTMLElement, {item: ':scope > .hw-chip', control: ':scope > button'}) : undefined;
    this.removed.emit();
  }
  // After the render that removed the chip: the node is detached once the destroy hooks have run.
  ngOnDestroy(): void { const run = this.pending; if (run) queueMicrotask(run); }
}
