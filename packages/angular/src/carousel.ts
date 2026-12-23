import { booleanAttribute, Component, EventEmitter, Input, Output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { HeadingLevel } from '@hawiyah/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import { headingTemplate } from './heading-template';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

export interface HwCarouselSlide { id?: string; title?: string; content?: string; src?: string; alt?: string; }
@Component({selector: 'hw-carousel', exportAs: 'hwCarousel', standalone: true, imports: [NgTemplateOutlet], template: `
  <section class="hw-carousel" data-hw-carousel-ready [style.--hw-carousel-index]="indexValue" role="region" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.aria-roledescription]="carouselDescription || null">
    <div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track">
      @for (slide of slides; track slide.id || $index; let index = $index) {
        <div class="hw-carousel-slide" role="group" [attr.aria-roledescription]="slideDescription || null" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [hidden]="index !== indexValue" [inert]="index !== indexValue" [attr.aria-hidden]="index !== indexValue ? 'true' : null">
          @if (slideTemplate) {<ng-container [ngTemplateOutlet]="slideTemplate" [ngTemplateOutletContext]="{$implicit: slide, index: index}" />} @else {
            @if (slide.src) {<img [src]="slide.src" [alt]="slide.alt || ''">}@if (slide.title) {${headingTemplate('titleLevel', '{{ slide.title }}', ' class="hw-carousel-slide-title"')}}@if (slide.content) {<p>{{ slide.content }}</p>}
          }
        </div>
      }
    </div>@if (!slides.length) {<p class="hw-carousel-empty">{{ texts.need('emptyLabel', emptyLabel) }}</p>}</div>
    <div class="hw-carousel-controls hw-inline">
      @if (showIndicators && slides.length) {<div class="hw-carousel-pagination" role="group" [attr.aria-label]="texts.need('indicatorsLabel', indicatorsLabel, 'showIndicators is on')">@for (slide of slides; track slide.id || $index; let index = $index) {<button class="hw-carousel-dot" type="button" [attr.aria-label]="texts.call('getSlideLabel', getSlideLabel, [index + 1, slides.length])" [attr.aria-current]="index === indexValue ? 'true' : null" (click)="select(index)"></button>}</div>}
      <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-previous [attr.aria-label]="texts.need('previousLabel', previousLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && !loop && indexValue === 0 ? 'true' : null" (click)="move(-1)"></button><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-next [attr.aria-label]="texts.need('nextLabel', nextLabel)" [disabled]="slides.length < 2" [attr.aria-disabled]="slides.length > 1 && !loop && indexValue === slides.length - 1 ? 'true' : null" (click)="move(1)"></button></div>
      <span class="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{{ slides.length ? texts.call('getSlideLabel', getSlideLabel, [indexValue + 1, slides.length]) : texts.need('emptyLabel', emptyLabel) }}</span>
    </div>
  </section>`})
export class HwCarouselComponent<Slide extends HwCarouselSlide = HwCarouselSlide> extends HwNamedRoot {
  @Input() slides: readonly Slide[] = [];
  @Input() slideTemplate?: TemplateRef<{$implicit: Slide; index: number}>;
  @Input() index = 0;
  /** Level of the slide titles, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  @Input({transform: booleanAttribute}) loop = false;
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
  protected get indexValue() { return Math.max(0, Math.min(this.slides.length - 1, Number.isFinite(this.index) ? Math.floor(this.index) : 0)); }
  protected select(requested: number) {
    const total = this.slides.length;
    if (!total || !Number.isFinite(requested)) return;
    const rounded = Math.floor(requested);
    const next = this.loop ? ((rounded % total) + total) % total : Math.max(0, Math.min(total - 1, rounded));
    if (next === this.indexValue) return;
    this.index = next; this.indexChange.emit(next);
  }
  protected move(amount: number) { this.select(this.indexValue + amount); }
}
