import { afterEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, shallowReactive } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Carousel } from '../src/index.js';
import { carouselTexts, inView, slideNames, testCarousel } from '../../core/test/fixtures/carousel.js';
import { drag, giveSize, slowly } from '../../core/test/fixtures/swipe.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const slides = (count: number) => slideNames(count).map(name => ({ id: name, content: h('a', { href: '#story' }, name) }));
const place = () => { const container = document.createElement('div'); document.body.append(container); return container; };
const settled = async () => { await nextTick(); await nextTick(); };

testCarousel(async ({ index, ...given }) => {
  const container = place(), changed: number[] = [], props = shallowReactive({ ...given });
  const app = createApp({ render: () => { const { count = 3, ...rest } = props; return h(Carousel, { ...carouselTexts, ...rest, slides: slides(count), defaultIndex: index, 'onUpdate:index': (next: number) => { changed.push(next); } }); } }); apps.push(app); app.mount(container); await settled();
  return { root: container.querySelector<HTMLElement>('.hw-carousel')!, changed, update: async next => { Object.assign(props, next); await settled(); }, run: async step => { step(); await settled(); }, end: () => { apps.splice(apps.indexOf(app), 1); app.unmount(); } };
});

it('[carousel-swipe] a slide that the application keeps comes back after the swipe', async () => {
  const container = place(), changed = vi.fn(), app = createApp({ render: () => h(Carousel, { ...carouselTexts, slides: slides(3), index: 1, 'onUpdate:index': changed }) }); apps.push(app); app.mount(container);
  const viewport = container.querySelector<HTMLElement>('.hw-carousel-viewport')!; giveSize(viewport, { clientWidth: 300 }); drag(viewport, slowly(-100)).lift(); await settled();
  expect(changed.mock.calls).toEqual([[2]]); expect(inView(viewport.parentElement!)).toEqual([1]); expect(viewport.parentElement!.style.getPropertyValue('--hw-carousel-index')).toBe('1'); expect(viewport.querySelector<HTMLElement>('.hw-carousel-track')!.hasAttribute('style')).toBe(false);
});

it('[carousel-ssr] renders on the server and hydrates without a mismatch', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  const make = () => createSSRApp({ render: () => h(Carousel, { ...carouselTexts, slides: slides(7), defaultIndex: 2, slidesPerView: 3, peek: true, swipe: false }) });
  const container = place(); container.innerHTML = await renderToString(make()); const served = container.querySelector<HTMLElement>('.hw-carousel')!, before = served.outerHTML; expect(inView(served)).toEqual([2, 3, 4]); expect(served.dataset.hwSwipe).toBe('false'); expect(served.querySelector('[role="status"]')!.textContent).toBe('Page 1 of 3'); expect(served.querySelector('[data-hw-peeking] a')!.textContent).toBe('Story 6');
  const app = make(); apps.push(app); app.mount(container); await settled(); expect(container.querySelector('.hw-carousel')).toBe(served); expect(served.outerHTML).toBe(before); expect([...warn.mock.calls, ...errors.mock.calls]).toEqual([]);
});
