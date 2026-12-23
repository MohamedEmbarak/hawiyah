import { afterEach, expect, it } from 'vitest';
import { restoreFocus } from '../src/internal.js';

afterEach(() => document.body.replaceChildren());

const element = (html: string) => { document.body.innerHTML = html; (document.activeElement as HTMLElement | null)?.blur(); return document.querySelector<HTMLElement>('button, a, span')!; };

it('[FOCUS-RETURN] gives the focus back to a button that is unavailable or loading but keeps its place in the tab order', () => {
  for (const html of ['<button>Send</button>', '<button aria-disabled="true">Send</button>', '<button aria-disabled="true" aria-busy="true">Send</button>', '<a role="link" aria-disabled="true" tabindex="0">Open</a>']) {
    const target = element(html); expect(restoreFocus(target), html).toBe(true); expect(document.activeElement, html).toBe(target);
  }
});
it('[FOCUS-RETURN] never gives it to what cannot be reached', () => {
  for (const html of ['<button disabled>Send</button>', '<fieldset disabled><button>Send</button></fieldset>', '<span aria-disabled="true">Send</span>', '<a role="link" aria-disabled="true" tabindex="-1">Open</a>', '<div hidden><button>Send</button></div>', '<div inert><button aria-disabled="true">Send</button></div>']) {
    expect(restoreFocus(element(html)), html).toBe(false); expect(document.activeElement, html).toBe(document.body);
  }
  expect(restoreFocus(null)).toBe(false); expect(restoreFocus(document.createElement('button'))).toBe(false);
});
