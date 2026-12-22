// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { focusClickedTrigger } from '../src/trigger-focus.js';

afterEach(() => document.body.replaceChildren());

it('[TRIGGER-08] a clicked trigger that the browser did not focus takes focus, without scrolling the page', () => {
  document.body.innerHTML = '<button id="trigger"><span tabindex="-1">Help</span></button><input>'; const trigger = document.querySelector<HTMLElement>('#trigger')!; const focus = vi.spyOn(trigger, 'focus');
  focusClickedTrigger(trigger); expect(document.activeElement).toBe(trigger); expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  focusClickedTrigger(trigger); expect(focus).toHaveBeenCalledOnce();
  trigger.querySelector('span')!.focus(); focusClickedTrigger(trigger); expect(focus).toHaveBeenCalledOnce();
  document.querySelector('input')!.focus(); focusClickedTrigger(trigger); expect(document.activeElement).toBe(trigger);
});
it('[TRIGGER-08] works inside a shadow root and does nothing without a trigger or outside the document', () => {
  const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<button>Help</button>'; const trigger = root.querySelector('button')!;
  focusClickedTrigger(trigger); expect(root.activeElement).toBe(trigger);
  expect(() => { focusClickedTrigger(null); focusClickedTrigger(undefined); focusClickedTrigger(document.createElement('button')); }).not.toThrow();
});
