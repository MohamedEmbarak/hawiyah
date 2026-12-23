import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, vi } from 'vitest';
import { page } from './fixtures/page';
import { carouselTexts, slideNames, testCarousel } from '../../core/test/fixtures/carousel.js';

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const slides = (count: number) => slideNames(count).map(title => ({ id: title, title }));

testCarousel(async ({ count = 3, ...given }) => {
  const changed: number[] = [];
  const { root, update, fixture } = page('<ng-template #slide let-item><a href="#story">{{ item.title }}</a></ng-template><hw-carousel [label]="texts.label" [previousLabel]="texts.previousLabel" [nextLabel]="texts.nextLabel" [indicatorsLabel]="texts.indicatorsLabel" [getSlideLabel]="texts.getSlideLabel" [emptyLabel]="texts.emptyLabel" [slides]="slides" [slideTemplate]="slide" [(index)]="index" (indexChange)="changed.push($event)" [loop]="!!loop" [swipe]="swipe ?? true" [slidesPerView]="slidesPerView ?? 1" [getPageLabel]="getPageLabel" [peek]="!!peek" />',
    { texts: carouselTexts, slides: slides(count), index: 0, loop: undefined as boolean | undefined, swipe: undefined as boolean | undefined, slidesPerView: undefined as 1 | 2 | 3 | 4 | undefined, getPageLabel: carouselTexts.getPageLabel, peek: undefined as boolean | undefined, ...given, changed });
  const settled = async () => { await fixture.whenStable(); update(); };
  return { root: root.querySelector<HTMLElement>('.hw-carousel')!, changed, run: async step => { step(); await settled(); }, end: () => fixture.destroy(), update: async ({ count: more, ...next }) => { update({ ...next, ...(more === undefined ? {} : { slides: slides(more) }) }); await settled(); } };
});
