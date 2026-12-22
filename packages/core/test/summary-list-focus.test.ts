import { afterEach, expect, it } from 'vitest';
import { prepareSummaryListFocus } from '../src/internal.js';

afterEach(() => { document.body.replaceChildren(); });

/** Two rows with a button; the first one was activated, and the dialog that asks for confirmation holds focus. */
function confirming() {
  const row = (id: string) => `<div class="hw-summary-row"><dt>${id}</dt><dd class="hw-summary-actions"><button data-hw-action="remove" id="${id}">Remove</button></dd></div>`;
  document.body.innerHTML = `<dl tabindex="-1">${row('north')}${row('south')}</dl><button id="elsewhere">Elsewhere</button><dialog open><button id="confirm">Remove the branch</button></dialog>`;
  const button = document.getElementById('north')!, dialog = document.querySelector('dialog')!;
  button.focus(); const restore = prepareSummaryListFocus(button); document.getElementById('confirm')!.focus(); restore();
  return { restore, remove: () => { button.closest('.hw-summary-row')!.remove(); restore(); }, hide: () => { dialog.open = false; }, closed: () => { dialog.dispatchEvent(new Event('close')); }, focused: () => document.activeElement!.id };
}

it('[sl-focus-dialog] while the confirmation is open, focus stays in it; it moves to the next row once the dialog has closed', () => {
  const { restore, remove, hide, closed, focused } = confirming();
  remove(); restore(); expect(focused()).toBe('confirm');
  hide(); restore(); closed(); expect(focused()).toBe('south');
  // The work is done: a later render moves nothing.
  document.getElementById('elsewhere')!.focus(); restore(); closed(); expect(focused()).toBe('elsewhere');
});

it('[sl-focus-dialog] a row that leaves after the dialog has closed takes no focus with it, although a closed dialog can still hold focus', () => {
  const { remove, hide, focused } = confirming();
  hide(); expect(focused()).toBe('confirm'); remove(); expect(focused()).toBe('south');
});

it('[sl-focus-dialog] a dialog that the application removes without closing it gives way at the next render', () => {
  const { restore, remove, focused } = confirming();
  remove(); document.querySelector('dialog')!.remove(); restore(); expect(focused()).toBe('south');
});

it('[sl-focus-dialog] focus that the application placed elsewhere when the dialog closed stays there', () => {
  const { remove, hide, closed, focused } = confirming();
  remove(); hide(); document.getElementById('elsewhere')!.focus(); closed(); expect(focused()).toBe('elsewhere');
});

it('[sl-focus-dialog] a list inside a dialog does not wait for that dialog', () => {
  const { remove, focused } = confirming(); const dialog = document.querySelector('dialog')!, list = document.querySelector('dl')!;
  dialog.append(list); document.getElementById('confirm')!.focus(); remove(); expect(focused()).toBe('confirm');
  dialog.replaceChildren(list); list.innerHTML = '<div class="hw-summary-row"><dd class="hw-summary-actions"><button data-hw-action="remove" id="last">Remove</button></dd></div>';
  const last = document.getElementById('last')!; last.focus(); const restore = prepareSummaryListFocus(last); last.closest('.hw-summary-row')!.remove(); restore();
  expect(document.activeElement).toBe(list);
});

it('[sl-focus-click] a clicked button that the browser did not focus, as in Safari, takes focus at once, and focus moves on from there', () => {
  const row = (id: string) => `<div class="hw-summary-row"><dd class="hw-summary-actions"><button data-hw-action="remove" id="${id}">Remove</button></dd></div>`;
  document.body.innerHTML = `<dl tabindex="-1">${row('north')}${row('south')}</dl>`;
  const list = document.querySelector('dl')!, north = document.getElementById('north')!;
  // Safari focuses the closest ancestor that can take focus, which is the list, or nothing.
  for (const place of [list, document.body]) {
    if (place === list) list.focus(); else (document.activeElement as HTMLElement).blur();
    expect(document.activeElement).toBe(place); prepareSummaryListFocus(north); expect(document.activeElement).toBe(north);
  }
  list.focus(); const restore = prepareSummaryListFocus(north); north.closest('.hw-summary-row')!.remove(); restore();
  expect(document.activeElement!.id).toBe('south');
});
