import { afterEach, expect, it, vi } from 'vitest';
import { createCarousel } from '../src/index.js';
import type { CarouselOptions } from '../src/index.js';
import { carouselTexts, inView, slideNames, testCarousel } from '../../core/test/fixtures/carousel.js';
import { drag, giveSize, slowly } from '../../core/test/fixtures/swipe.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const { label, previousLabel, nextLabel, indicatorsLabel, ...written } = carouselTexts;
/** The markup an author writes: a named section with its slides, the dots, the arrows and the status. */
function authored(count = 3, attributes = '') {
  const slides = slideNames(count).map((name, index) => `<div class="hw-carousel-slide" data-hw-slide${index ? ' hidden' : ''}><a href="#story">${name}</a></div>`).join('');
  const dots = Array.from({ length: count }, (_, index) => `<button class="hw-carousel-dot" type="button" data-hw-carousel-dot="${index}"></button>`).join('');
  return `<section class="hw-carousel" data-hw="carousel" aria-label="${label}"${attributes}><div class="hw-carousel-viewport"><div class="hw-carousel-track" data-hw-carousel-track>${slides}</div></div><div class="hw-carousel-controls hw-inline"><div class="hw-carousel-pagination" role="group" aria-label="${indicatorsLabel}">${dots}</div><div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-previous aria-label="${previousLabel}"></button><button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-next aria-label="${nextLabel}"></button></div><span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span></div></section>`;
}
function setup(source: string, options: CarouselOptions = {}) {
  const holder = document.createElement('div'); holder.innerHTML = source; document.body.append(holder); const root = holder.querySelector<HTMLElement>('.hw-carousel')!, before = root.outerHTML, controller = createCarousel(root, options); ends.push(() => controller.destroy()); return { root, controller, before };
}

testCarousel(async ({ count, ...options }) => {
  const changed: number[] = [], settled = () => new Promise<void>(done => { setTimeout(done); }); let given = options, mounted = setup(authored(count), { ...written, ...given, onIndexChange: index => changed.push(index) });
  // A controller keeps its options, so the application starts it again with others.
  return { root: mounted.root, changed, end: () => mounted.controller.destroy(), run: async step => { step(); await settled(); }, update: async next => { const { root, controller } = mounted, { index } = controller; given = { ...given, ...next }; controller.destroy(); mounted = { ...mounted, controller: createCarousel(root, { ...written, ...given, index, onIndexChange: at => changed.push(at) }) }; ends.push(() => mounted.controller.destroy()); await settled(); } };
});

it('[carousel-swipe] the attribute turns it off, a disabled root does not answer, and destroy gives the markup back', () => {
  const { root, controller, before } = setup(authored(3, ' data-hw-swipe="false"'), written), viewport = root.querySelector('.hw-carousel-viewport')!; giveSize(viewport, { clientWidth: 300 }); drag(viewport, slowly(-100)).lift(); expect(controller.index).toBe(0); controller.destroy(); expect(root.outerHTML).toBe(before);
  const second = setup(authored(), written), area = second.root.querySelector('.hw-carousel-viewport')!; giveSize(area, { clientWidth: 300 }); second.root.setAttribute('aria-disabled', 'true'); drag(area, slowly(-100)).lift(); expect(second.controller.index).toBe(0);
  second.root.removeAttribute('aria-disabled'); drag(area, slowly(-100)); second.controller.destroy(); expect(second.root.outerHTML).toBe(second.before); expect(inView(second.root.cloneNode(false) as HTMLElement)).toEqual([]);
});
