import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createToastRegion } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const texts = { label: 'Notifications', getDismissLabel: 'Dismiss {title}' };
const toast = (id: string, attributes = '', content = '') => `<article class="hw-toast" data-hw-toast="${id}" ${attributes}><div class="hw-toast-content" ${content}><strong>${id}</strong><p>Text</p></div><button type="button" class="hw-button hw-toast-dismiss" data-hw-dismiss></button></article>`;
function setup(source: string) { document.body.innerHTML = source; return document.querySelector<HTMLElement>('.hw-toast-region')!; }
const atomic = (root: Element, selector: string) => [...root.querySelectorAll(selector)].map(node => node.getAttribute('aria-atomic'));

it('[TOAST-NEW-01] both groups announce what is added and nothing else, and a message is read as a whole, also one that is added later; destroy gives the markup back', async () => {
  const root = setup(`<section class="hw-toast-region"><div data-hw-live="assertive"></div><div data-hw-live="polite">${toast('one')}${toast('own', '', 'aria-atomic="false"')}</div></section>`); const before = root.outerHTML;
  const region = createToastRegion(root, texts);
  expect(atomic(root, '[data-hw-live]')).toEqual(['false', 'false']); expect(root.hasAttribute('aria-atomic')).toBe(false);
  // What the author wrote stays.
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', 'false']);
  root.querySelector('[data-hw-live="polite"]')!.insertAdjacentHTML('afterbegin', toast('two')); await Promise.resolve();
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', 'true', 'false']);
  const gone = root.querySelector('[data-hw-toast="two"]')!; gone.remove(); await Promise.resolve();
  expect(atomic(gone, '.hw-toast-content')).toEqual([null]);
  region.destroy(); expect(root.outerHTML).toBe(before); expect(warn).not.toHaveBeenCalled();
});

it('[TOAST-NEW-02] without groups the region itself is the live region; an authored value stays, and a region inside it is not touched', () => {
  const inner = '<div class="hw-toast-region"><div class="hw-toast-content">Inner</div></div>';
  const root = setup(`<section class="hw-toast-region">${toast('one')}${inner}</section>`); const before = root.outerHTML;
  const region = createToastRegion(root, texts);
  expect([root.getAttribute('role'), root.getAttribute('aria-live'), root.getAttribute('aria-atomic')]).toEqual(['status', 'polite', 'false']);
  expect(atomic(root, '.hw-toast-content')).toEqual(['true', null]); region.destroy(); expect(root.outerHTML).toBe(before);
  const own = setup(`<section class="hw-toast-region" aria-atomic="true"><div data-hw-live="polite" aria-atomic="true"></div></section>`); const kept = own.outerHTML;
  const other = createToastRegion(own, texts); expect([own.getAttribute('aria-atomic'), ...atomic(own, '[data-hw-live]')]).toEqual(['true', 'true']); other.destroy(); expect(own.outerHTML).toBe(kept);
});
