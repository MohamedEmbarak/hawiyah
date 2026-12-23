'use client';
import { useEffect, useRef } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import { bindCarousel, getCarouselState } from '@hawiyah/core/internal';
import type { CarouselState } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { cssValue, cx, rootLabel, text, useControllable, useControlRef } from './shared.js';
import type { RootName } from './shared.js';

interface CarouselBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'onChange'> {
  slides: readonly ReactNode[]; index?: number; defaultIndex?: number;
  onIndexChange?: (index: number) => void; previousLabel?: string; nextLabel?: string;
  /** Name of each slide and indicator and the live status; `position` is one-based. */
  getSlideLabel?: string | ((position: number, total: number) => string); loop?: boolean;
  emptyLabel: string; carouselDescription?: string; slideDescription?: string;
  /** Whether a finger or a pen turns the slides. Default true. */
  swipe?: boolean;
}
/** `indicatorsLabel` names the indicator group and is required unless `showIndicators` is false. */
export type CarouselProps = CarouselBaseProps & RootName & { showIndicators?: boolean; indicatorsLabel?: string };
export function Carousel({ slides, label, index, defaultIndex = 0, onIndexChange,
  previousLabel, nextLabel, getSlideLabel, loop = false, showIndicators = true, indicatorsLabel, emptyLabel,
  carouselDescription, slideDescription, swipe = true, className, style, ref, ...props
}: CarouselProps) {
  const copy = { label: rootLabel('Carousel', props, label), previous: text('Carousel', 'previousLabel', previousLabel), next: text('Carousel', 'nextLabel', nextLabel), slide: text('Carousel', 'getSlideLabel', getSlideLabel), empty: text('Carousel', 'emptyLabel', emptyLabel), indicators: showIndicators ? text('Carousel', 'indicatorsLabel', indicatorsLabel, 'showIndicators is on') : undefined };
  const slideLabel = (number: number) => copy.slide?.(number + 1, total) || undefined;
  const [stored, setIndex] = useControllable(index, defaultIndex, onIndexChange);
  const total = slides.length;
  const stateOf = (held: number) => getCarouselState(held, total, 1, loop);
  const state = stateOf(stored), current = state.index;
  const [root, attach] = useControlRef<HTMLElement>(ref), track = useRef<HTMLDivElement>(null);
  useEffect(() => { cssValue('--hw-carousel-index', current).ref(root.current); }, [root, current]);
  const select = (request: (from: CarouselState) => number | undefined) => setIndex(held => {
    const from = stateOf(held), next = request(from);
    return next === undefined || next === from.index ? held : next;
  });
  const latest = useRef({ state, swipe, select }); latest.current = { state, swipe, select };
  useEffect(() => bindCarousel(root.current!, track.current!, {
    getState: () => latest.current.state, canSwipe: () => latest.current.swipe,
    onTurn: direction => latest.current.select(from => direction > 0 ? from.next : from.previous),
  }).destroy, [root]);
  return <section {...props} ref={attach} className={cx('hw-carousel', className)} data-hw-carousel-ready="" data-hw-swipe={swipe ? undefined : 'false'} style={{...style, '--hw-carousel-index': current} as CSSProperties} role="region" aria-roledescription={carouselDescription || undefined} aria-label={copy.label}>
    <div className="hw-carousel-viewport hw-carousel-slides"><div className="hw-carousel-track" ref={track}>{slides.map((slide, number) => <div className="hw-carousel-slide" key={number} role="group" aria-roledescription={slideDescription || undefined} aria-label={slideLabel(number)} hidden={current !== number} inert={current !== number} aria-hidden={current !== number ? 'true' : undefined}>{slide}</div>)}</div>{!total && copy.empty && <p className="hw-carousel-empty">{copy.empty}</p>}</div>
    <div className="hw-carousel-controls hw-inline">
      {showIndicators && total > 0 && <div className="hw-carousel-pagination" role="group" aria-label={copy.indicators}>{slides.map((_, number) => <button className="hw-carousel-dot" key={number} type="button" aria-label={slideLabel(number)} aria-current={number === current ? 'true' : undefined} onClick={() => select(() => number)} />)}</div>}
      <div className="hw-carousel-arrows"><Button className="hw-carousel-arrow" variant="secondary" type="button" data-hw-previous="" aria-label={copy.previous} disabled={total < 2} aria-disabled={total > 1 && state.previous === undefined ? true : undefined} onClick={() => select(from => from.previous)} /><Button className="hw-carousel-arrow" variant="secondary" type="button" data-hw-next="" aria-label={copy.next} disabled={total < 2} aria-disabled={total > 1 && state.next === undefined ? true : undefined} onClick={() => select(from => from.next)} /></div>
      <span className="hw-carousel-status hw-sr-only" role="status" aria-live="polite">{total ? slideLabel(current) : copy.empty}</span>
    </div>
  </section>;
}
