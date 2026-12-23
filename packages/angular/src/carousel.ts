import { afterNextRender, booleanAttribute, ChangeDetectorRef, Component, ElementRef, EventEmitter, inject, Injector, Input, Output, TemplateRef, ViewChild } from '@angular/core';
import type { OnChanges, SimpleChanges } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { bindCarousel, getCarouselState, getCarouselVisible, normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { CarouselMotion, CarouselState } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';
import { observeHost } from './platform';

export interface HwCarouselSlide { id?: string; title?: string; content?: string; src?: string; alt?: string; }
@Component({selector: 'hw-carousel', exportAs: 'hwCarousel', standalone: true, imports: [NgTemplateOutlet], template: `
  @let view = state; @let end = view.index + view.visible;
  <section #root class="hw-carousel" data-hw-carousel-ready [attr.data-hw-swipe]="swipe ? null : 'false'" [attr.data-hw-slides-per-view]="most > 1 ? most : null" [attr.data-hw-peek]="peek ? '' : null" [style.--hw-carousel-index]="view.index" role="region" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-roledescription]="carouselDescription || null">
    <div class="hw-carousel-viewport hw-carousel-slides"><div #track class="hw-carousel-track">
      @for (slide of slides; track slide.id || $index; let index = $index) {
        @let away = index < view.index || index >= end;
        <div class="hw-carousel-slide" role="group" [attr.aria-roledescription]="slideDescription || null" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [hidden]="away" [inert]="away" [attr.aria-hidden]="away ? 'true' : null" [attr.data-hw-peeking]="peek && index === end ? '' : null">
          @if (slideTemplate) {<ng-container [ngTemplateOutlet]="slideTemplate" [ngTemplateOutletContext]="{$implicit: slide, index: index}" />} @else {
            @if (slide.src) {<img [src]="slide.src" [alt]="slide.alt || ''">}@if (slide.title) {${headingTemplate('titleLevel', '{{ slide.title }}', ' class="hw-carousel-slide-title"')}}@if (slide.content) {<p>{{ slide.content }}</p>}
          }
        </div>
      }
    </div>@if (!slides.length) {<p class="hw-carousel-empty">{{ texts.need('emptyLabel', emptyLabel) }}</p>}</div>
    <div class="hw-carousel-controls hw-inline" [attr.data-hw-slide-count]="most > 1 ? slides.length : null">
      @if (showIndicators && slides.length) {<div class="hw-carousel-pagination" role="group" [attr.aria-label]="texts.need('indicatorsLabel', indicatorsLabel, 'showIndicators is on')">@for (start of view.starts; track $index; let page = $index) {<button class="hw-carousel-dot" type="button" [attr.aria-label]="pageLabel(view, page)" [attr.aria-current]="page === view.page ? 'true' : null" (click)="select(start)"></button>}</div>}
      <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-previous [attr.aria-label]="texts.need('previousLabel', previousLabel)" [disabled]="view.starts.length < 2" [attr.aria-disabled]="view.starts.length > 1 && view.previous === undefined ? 'true' : null" (click)="turn(-1)"></button><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-next [attr.aria-label]="texts.need('nextLabel', nextLabel)" [disabled]="view.starts.length < 2" [attr.aria-disabled]="view.starts.length > 1 && view.next === undefined ? 'true' : null" (click)="turn(1)"></button></div>
      <span class="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{{ slides.length ? pageLabel(view, view.page) : texts.need('emptyLabel', emptyLabel) }}</span>
    </div>
  </section>`})
export class HwCarouselComponent extends HwNamedRoot implements OnChanges {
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
  /** Accessible name of a slide, and of its indicator and the live status while one slide is in view; position is one-based. */
  @Input() getSlideLabel?: string | ((position: number, total: number) => string);
  /** How many slides stand side by side at most: two from 40rem of the width of the carousel, three from 64rem, four from 80rem.
   * `index` is the first one in view, and the arrows, the indicators and a swipe turn a page. */
  @Input() slidesPerView: 1 | 2 | 3 | 4 = 1;
  /** Name of each indicator and the live status while several slides are in view. Required with `slidesPerView` above 1. */
  @Input() getPageLabel?: string | ((page: number, pages: number) => string);
  /** Shows the start of the next slide at the end of the row; a press on it turns a page. */
  @Input({transform: booleanAttribute}) peek = false;
  protected readonly texts = new HwTexts('hw-carousel');
  @Output() readonly indexChange = new EventEmitter<number>();
  @ViewChild('root') private root!: ElementRef<HTMLElement>;
  @ViewChild('track') private track!: ElementRef<HTMLElement>;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private motion?: CarouselMotion;
  /** Unknown on the server and in the first render, when the stylesheet alone lays the slides out. */
  private fit?: number;
  constructor() {
    super();
    observeHost(() => this.motion = bindCarousel(this.root.nativeElement, this.track.nativeElement, {
      getState: () => this.state, canSwipe: () => this.swipe,
      onTurn: direction => { this.turn(direction); this.changeDetector.markForCheck(); },
      onFit: (room, first) => { this.widen(room, first); this.changeDetector.markForCheck(); },
    }));
  }
  ngOnChanges({ slidesPerView }: SimpleChanges): void { if (slidesPerView && this.motion) afterNextRender(() => this.motion?.measure(), { injector: this.injector }); }
  protected get most(): number { return getCarouselVisible(this.slidesPerView); }
  protected get state(): CarouselState { return getCarouselState(this.index, this.slides.length, getCarouselVisible(this.slidesPerView, this.fit), this.loop); }
  protected pageLabel({ visible, starts }: CarouselState, page: number): string | null {
    return visible > 1 ? this.texts.call('getPageLabel', this.getPageLabel, [page + 1, starts.length], 'slidesPerView is above 1') : this.texts.call('getSlideLabel', this.getSlideLabel, [starts[page]! + 1, this.slides.length]);
  }
  /** Another width keeps the first slide in view, except at the end of the row. */
  private widen(room: number, first: boolean): void {
    const { index, visible } = this.state; this.fit = room;
    const next = getCarouselState(index, this.slides.length, getCarouselVisible(this.slidesPerView, room), this.loop);
    if (!first && next.visible !== visible && next.index !== this.index) { this.index = next.index; this.indexChange.emit(next.index); }
  }
  protected select(next: number | undefined) {
    if (next === undefined || next === this.state.index) return;
    this.index = next; this.indexChange.emit(next);
  }
  protected turn(direction: -1 | 1) { const { previous, next } = this.state; this.select(direction > 0 ? next : previous); }
}
