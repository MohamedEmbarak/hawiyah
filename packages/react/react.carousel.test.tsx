import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { Carousel } from './src/index.js';
import type { CarouselProps } from './src/index.js';
import { carouselTexts, inView, slideNames, testCarousel } from '../core/test/fixtures/carousel.js';
import { drag, giveSize, slowly } from '../core/test/fixtures/swipe.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const slides = (count: number) => slideNames(count).map(name => <a key={name} href="#story">{name}</a>);
const place = () => { const container = document.createElement('main'); document.body.append(container); return container; };

testCarousel(async ({ index, ...given }) => {
  const container = place(), root = createRoot(container), changed: number[] = []; roots.push(root); let props = given;
  const draw = () => act(() => { const { count = 3, ...rest } = props; root.render(<Carousel {...carouselTexts} {...rest} slides={slides(count)} defaultIndex={index} onIndexChange={next => { changed.push(next); }} />); }); draw();
  return { root: container.querySelector<HTMLElement>('.hw-carousel')!, changed, update: async next => { props = { ...props, ...next }; draw(); }, run: async step => { await act(async () => step()); }, end: () => act(() => root.unmount()) };
});

it('[carousel-swipe] a slide that the application keeps comes back after the swipe', async () => {
  const container = place(), root = createRoot(container), changed = vi.fn(); roots.push(root); act(() => root.render(<Carousel {...carouselTexts} slides={slides(3)} index={1} onIndexChange={changed} />));
  const viewport = container.querySelector<HTMLElement>('.hw-carousel-viewport')!; giveSize(viewport, { clientWidth: 300 }); const finger = drag(viewport, slowly(-100)); await act(async () => finger.lift());
  expect(changed.mock.calls).toEqual([[2]]); expect(inView(viewport.parentElement!)).toEqual([1]); expect(viewport.parentElement!.style.getPropertyValue('--hw-carousel-index')).toBe('1'); expect(viewport.querySelector<HTMLElement>('.hw-carousel-track')!.hasAttribute('style')).toBe(false);
});

it('[carousel-ssr] renders on the server and hydrates without a mismatch', async () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {}), node = <Carousel {...carouselTexts as CarouselProps} slides={slides(7)} defaultIndex={2} slidesPerView={3} peek swipe={false} />;
  const container = place(); container.innerHTML = renderToString(node); const served = container.querySelector<HTMLElement>('.hw-carousel')!, before = served.outerHTML; expect(inView(served)).toEqual([2, 3, 4]); expect(served.dataset.hwSwipe).toBe('false'); expect(served.querySelector('[role="status"]')!.textContent).toBe('Page 1 of 3'); expect(served.querySelector('[data-hw-peeking] a')!.textContent).toBe('Story 6');
  await act(async () => { roots.push(hydrateRoot(container, node)); }); expect(container.querySelector('.hw-carousel')).toBe(served); expect(served.outerHTML).toBe(before); expect(errors).not.toHaveBeenCalled();
});
