import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bindTooltipBubble } from '../src/internal.js';

let visibleFocus: boolean; const bound: Array<{ destroy(): void }> = [];
beforeEach(() => {
  vi.useFakeTimers(); visibleFocus = true; const { matches } = Element.prototype;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':focus-visible' ? visibleFocus && this === document.activeElement : matches.call(this, selector); });
});
afterEach(() => { for (const binding of bound.splice(0)) binding.destroy(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren(); });

const pointer = (target: Element, type: string, kind = 'mouse') => target.dispatchEvent(new PointerEvent(type, { bubbles: !/enter|leave/.test(type), pointerType: kind, pointerId: 1 }));
const wait = (time: number) => vi.advanceTimersByTime(time);
function make(attributes = '') {
  const button = document.createElement('button'); document.body.append(button);
  button.innerHTML = `<i></i><span class="hw-tooltip" aria-hidden="true" hidden ${attributes}>Search</span>`;
  const bubble = button.querySelector('span')!, binding = bindTooltipBubble(bubble); bound.push(binding);
  return { button, bubble, binding };
}

it('[TOOLTIP-BUBBLE] opens after the pointer has rested on the control for 300 ms and closes 120 ms after it left', () => {
  const { button, bubble } = make(); pointer(button, 'pointerenter'); wait(299); expect(bubble.hidden).toBe(true); wait(1); expect(bubble.hidden).toBe(false);
  pointer(button, 'pointerleave'); wait(119); expect(bubble.hidden).toBe(false); wait(1); expect(bubble.hidden).toBe(true);
});
it('[TOOLTIP-BUBBLE] opens at once for the focus of the keyboard alone, and Escape closes it without moving the focus', () => {
  const { button, bubble } = make(); button.focus(); expect(bubble.hidden).toBe(false);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); expect(bubble.hidden).toBe(true); expect(document.activeElement).toBe(button);
  button.blur(); visibleFocus = false; button.focus(); wait(1000); expect(bubble.hidden).toBe(true);
});
it('[TOOLTIP-BUBBLE] closes on a press and stays closed while the control has its menu open', () => {
  const { button, bubble } = make(); pointer(button, 'pointerenter'); wait(300); expect(bubble.hidden).toBe(false);
  pointer(button, 'pointerdown'); expect(bubble.hidden).toBe(true); wait(1000); expect(bubble.hidden).toBe(true);
  pointer(button, 'pointerup'); pointer(button, 'pointerleave'); button.setAttribute('aria-expanded', 'true'); pointer(button, 'pointerenter'); wait(1000); expect(bubble.hidden).toBe(true);
});
it('[TOOLTIP-BUBBLE] on touch opens after a long press alone', () => {
  const { button, bubble } = make(); pointer(button, 'pointerdown', 'touch'); wait(499); expect(bubble.hidden).toBe(true); wait(1); expect(bubble.hidden).toBe(false);
});
it('[TOOLTIP-BUBBLE] marks the bubble while the script shows it, and leaves it closed when it ends', () => {
  const { button, bubble, binding } = make(); expect(bubble.hasAttribute('data-hw-bound')).toBe(true);
  pointer(button, 'pointerenter'); wait(300); expect(bubble.hidden).toBe(false);
  binding.destroy(); expect(bubble.hidden).toBe(true); expect(bubble.hasAttribute('data-hw-bound')).toBe(false);
  pointer(button, 'pointerleave'); pointer(button, 'pointerenter'); wait(1000); expect(bubble.hidden).toBe(true);
  expect(() => bindTooltipBubble(document.createElement('span')).destroy()).not.toThrow();
});
