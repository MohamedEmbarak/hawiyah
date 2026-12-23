import { booleanAttribute, ChangeDetectorRef, Component, ElementRef, EventEmitter, inject, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { bindCarousel, getCarouselState, normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { CarouselState } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';
import { observeHost } from './platform';

export interface HwCarouselSlide { id?: string; title?: string; content?: string; src?: string; alt?: string; }
@Component({selector: 'hw-carousel', standalone: true, imports: [NgTemplateOutlet], template: `
  @let view = state;
  <section #root class="hw-carousel" data-hw-carousel-ready [attr.data-hw-swipe]="swipe ? null : 'false'" [style.--hw-carousel-index]="view.index" role="region" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-roledescription]="carouselDescription || null">
    <div class="hw-carousel-viewport hw-carousel-slides"><div #track class="hw-carousel-track">
      @for (slide of slides; track slide.id || $index; let index = $index) {
        <div class="hw-carousel-slide" role="group" [attr.aria-roledescription]="slideDescription || null" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [hidden]="index !== view.index" [inert]="index !== view.index" [attr.aria-hidden]="index !== view.index ? 'true' : null">
          @if (slideTemplate) {<ng-container [ngTemplateOutlet]="slideTemplate" [ngTemplateOutletContext]="{$implicit: slide, index: index}" />} @else {
            @if (slide.src) {<img [src]="slide.src" [alt]="slide.alt || ''">}@if (slide.title) {${headingTemplate('titleLevel', '{{ slide.title }}', ' class="hw-carousel-slide-title"')}}@if (slide.content) {<p>{{ slide.content }}</p>}
          }
        </div>
      }
    </div>@if (!slides.length) {<p class="hw-carousel-empty">{{ texts.need('emptyLabel', emptyLabel) }}</p>}</div>
    <div class="hw-carousel-controls hw-inline">
      @if (showIndicators && slides.length) {<div class="hw-carousel-pagination" role="group" [attr.aria-label]="texts.need('indicatorsLabel', indicatorsLabel, 'showIndicators is on')">@for (slide of slides; track slide.id || $index; let index = $index) {<button class="hw-carousel-dot" type="button" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [attr.aria-current]="index === view.index ? 'true' : null" (click)="select(index)"></button>}</div>}
      <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-previous [attr.aria-label]="texts.need('previousLabel', previousLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && view.previous === undefined ? 'true' : null" (click)="turn(-1)"></button><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-next [attr.aria-label]="texts.need('nextLabel', nextLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && view.next === undefined ? 'true' : null" (click)="turn(1)"></button></div>
      <span class="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{{ slides.length ? texts.call('getSlideLabel', getSlideLabel, [view.index + 1, slides.length]) : texts.need('emptyLabel', emptyLabel) }}</span>
    </div>
  </section>`})
export class HwCarouselComponent extends HwNamedRoot {
  @Input() slides: readonly HwCarouselSlide[] = [];
  @Input() slideTemplate?: TemplateRef<{$implicit: HwCarouselSlide; index: number}>;
  @Input() index = 0;
  /** Level of the slide titles, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  @Input({transform: booleanAttribute}) loop = false;
  /** Whether a finger or a pen turns the slides. */
  @Input({transform: booleanAttribute}) swipe = true;
  @Input({transform: booleanAttribute}) showIndicators = true;
  /** Accessible name of the indicator group. Required unless showIndicators is off. */
  @Input() indicatorsLabel = '';
  @Input() previousLabel = '';
  @Input() nextLabel = '';
  /** Status text when there are no slides. */
  @Input({required: true}) emptyLabel = '';
  /** Optional aria-roledescription of the root; the attribute is omitted without it. */
  @Input() carouselDescription = '';
  /** Optional aria-roledescription of each slide; the attribute is omitted without it. */
  @Input() slideDescription = '';
  /** Accessible name of a slide and of its indicator, and the live status text; position is one-based. */
  @Input() getSlideLabel?: string | ((position: number, total: number) => string);
  protected readonly texts = new HwTexts('hw-carousel');
  @Output() readonly indexChange = new EventEmitter<number>();
  @ViewChild('root') private root!: ElementRef<HTMLElement>;
  @ViewChild('track') private track!: ElementRef<HTMLElement>;
  private readonly changeDetector = inject(ChangeDetectorRef);
  constructor() {
    super();
    observeHost(() => bindCarousel(this.root.nativeElement, this.track.nativeElement, {
      getState: () => this.state, canSwipe: () => this.swipe,
      onTurn: direction => { this.turn(direction); this.changeDetector.markForCheck(); },
    }));
  }
  protected get state(): CarouselState { return getCarouselState(this.index, this.slides.length, 1, this.loop); }
  protected select(next: number | undefined) {
    if (next === undefined || next === this.state.index) return;
    this.index = next; this.indexChange.emit(next);
  }
  protected turn(direction: -1 | 1) { const { previous, next } = this.state; this.select(direction > 0 ? next : previous); }
}
