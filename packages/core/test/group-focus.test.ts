import { afterEach, expect, it } from 'vitest';
import { moveGroupFocus } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); });

/** A group of buttons whose keydown moves the focus. The third one is natively disabled, the fourth says why it is unavailable. */
function part(dir = 'ltr', around: (content: string) => string = content => content) {
  document.body.innerHTML = `<div dir="${dir}">${around('<p><button>a</button><button>b</button><button disabled>c</button><button aria-disabled="true">d</button></p><input value="text">')}</div>`;
  const group = document.body.firstElementChild!, controls = [...group.querySelectorAll('button')]; group.addEventListener('keydown', event => moveGroupFocus(event as KeyboardEvent, controls));
  const press = (key: string, more: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }); document.activeElement!.dispatchEvent(event); return [document.activeElement!.textContent, event.defaultPrevented]; };
  return { controls, group, press };
}
it('[GROUP-FOCUS-01] moves in the direction of the text and, for up and down, of the document, around both ends', () => {
  for (const [dir, next, previous] of [['ltr', 'ArrowRight', 'ArrowLeft'], ['rtl', 'ArrowLeft', 'ArrowRight']] as const) {
    const { controls, press } = part(dir); controls[0]!.focus();
    expect([next, next, next, previous, previous, 'Home', 'End', 'ArrowDown', 'ArrowUp'].map(key => press(key)), dir).toEqual([['b', true], ['d', true], ['a', true], ['d', true], ['b', true], ['a', true], ['d', true], ['a', true], ['d', true]]);
  }
});
it('[GROUP-FOCUS-02] leaves other keys, keys with a modifier, a used key and a composition alone', () => {
  const { controls, group, press } = part(); controls[0]!.focus();
  for (const [key, more] of [['Enter'], [' '], ['Tab'], ['ArrowRight', { altKey: true }], ['ArrowRight', { ctrlKey: true }], ['ArrowRight', { metaKey: true }], ['ArrowRight', { shiftKey: true }], ['ArrowRight', { isComposing: true }]] as [string, KeyboardEventInit?][]) expect(press(key, more), key).toEqual(['a', false]);
  group.firstElementChild!.addEventListener('keydown', event => event.preventDefault()); expect(press('ArrowRight')).toEqual(['a', true]);
});
it('[GROUP-FOCUS-03] does nothing for another control, nor in a toolbar, which moves the focus itself', () => {
  const { group, press } = part(); group.querySelector('input')!.focus(); expect(press('ArrowRight')).toEqual(['', false]);
  const inside = part('ltr', content => `<div role="toolbar">${content}</div>`); inside.controls[0]!.focus(); expect(inside.press('ArrowRight')).toEqual(['a', false]);
});
