import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindRowLinks } from '../src/index.js';
import { resetTextWarnings } from '../src/text.js';
import { countListeners } from './fixtures/layout';

let warnings: string[] = []; let followed: string[] = []; let ends: Array<() => void> = [];
beforeEach(() => { resetTextWarnings(); warnings = []; followed = []; vi.spyOn(console, 'warn').mockImplementation((message: string) => { warnings.push(message); }); });
afterEach(() => { for (const end of ends.splice(0)) end(); vi.restoreAllMocks(); document.body.replaceChildren(); });

/** A table whose links only write down that they were followed. */
function table(rows: string) {
  document.body.innerHTML = `<div class="hw-table-wrap"><table><tbody>${rows}</tbody></table></div>`; const root = document.querySelector('table')!;
  // Of the page, as a router listens. Nothing may leave the page of the test.
  const router = (event: Event) => { const link = (event.target as Element).closest('a'); if (link) { followed.push(link.getAttribute('href')!); event.preventDefault(); } };
  document.addEventListener('click', router); const links = bindRowLinks(root); ends.push(() => { document.removeEventListener('click', router); links.destroy(); });
  const press = (selector: string, init: MouseEventInit = {}, type = 'click') => { const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init }); root.querySelector(selector)!.dispatchEvent(event); return event; };
  return { root, links, press };
}
const ROW = '<tr><td class="hw-table-select"><input type="checkbox"></td><th scope="row"><a href="#1">1</a></th><td id="cell"><span id="text">Open</span></td><td><button>Delete</button> <label>Mark <input></label></td></tr>';

describe('bindRowLinks', () => {
  it('[ROW-LINK-01] a press in a row follows the link of the row, once', () => {
    const { press } = table(ROW); press('#cell'); expect(followed).toEqual(['#1']); press('#text'); expect(followed).toEqual(['#1', '#1']); press('a'); expect(followed).toHaveLength(3); expect(warnings).toEqual([]);
  });
  it('[ROW-LINK-01] the link with the mark comes before the one in the row header', () => {
    const { press } = table('<tr><th scope="row"><a href="#1">1</a></th><td id="cell">Open</td><td><a href="#other">Other</a> <a href="#main" data-hw-row-link>Main</a></td></tr>'); press('#cell'); expect(followed).toEqual(['#main']);
  });
  it('[ROW-LINK-02] a control, a box, a prevented press and a marked text keep the press for themselves', () => {
    const { root, press } = table(ROW); for (const selector of ['button', 'label', 'label input', '.hw-table-select', '.hw-table-select input']) press(selector); expect(followed).toEqual([]);
    const prevent = (event: Event) => event.preventDefault(); root.querySelector('#text')!.addEventListener('click', prevent); press('#text'); expect(followed).toEqual([]);
    vi.spyOn(document, 'getSelection').mockReturnValue({ isCollapsed: false, toString: () => 'Open' } as unknown as Selection); press('#cell'); expect(followed).toEqual([]);
  });
  it('[ROW-LINK-03] with Ctrl, Cmd or the middle button the link opens in a new tab', () => {
    const { press } = table(ROW); const open = vi.spyOn(window, 'open').mockReturnValue(null); press('#cell', { ctrlKey: true }); press('#cell', { metaKey: true }); press('#cell', { button: 1 }, 'auxclick');
    expect(open.mock.calls.map(([href, target, features]) => [new URL(String(href)).hash, target, features])).toEqual(Array.from({ length: 3 }, () => ['#1', '_blank', 'noopener'])); expect(followed).toEqual([]);
    // The right button opens the menu of the browser, and Shift and Alt have a meaning of their own.
    press('#cell', { button: 2 }, 'auxclick'); press('#cell', { shiftKey: true }); press('#cell', { altKey: true }); expect(open).toHaveBeenCalledTimes(3); expect(followed).toEqual([]);
  });
  it('[ROW-LINK-03] the middle button does not scroll the page, and a press with Ctrl does not mark the cell, as Firefox would', () => {
    const { press } = table(ROW); const held = (selector: string, init: MouseEventInit) => press(selector, init, 'mousedown').defaultPrevented;
    expect([held('#cell', { button: 1 }), held('#cell', { ctrlKey: true }), held('#cell', { metaKey: true })]).toEqual([true, true, true]);
    // A plain press can mark text, the right button opens a menu, and a control keeps every press.
    expect([held('#cell', {}), held('#cell', { button: 2 }), held('button', { button: 1 }), held('button', { ctrlKey: true })]).toEqual([false, false, false, false]);
  });
  it('[ROW-LINK-03] a text that was marked before does not stop a press for a new tab', () => {
    const { press } = table(ROW); const open = vi.spyOn(window, 'open').mockReturnValue(null); vi.spyOn(document, 'getSelection').mockReturnValue({ isCollapsed: false, toString: () => 'Open' } as unknown as Selection);
    press('#cell', { ctrlKey: true }); press('#cell', { button: 1 }, 'auxclick'); expect(open).toHaveBeenCalledTimes(2);
  });
  it('[ROW-LINK-04] a row without a link is reported once and does nothing, and what is no entry says nothing', () => {
    const { press } = table('<tr><th scope="row">Tax return</th><td id="cell">Open</td></tr><tr><td colspan="4" id="empty">No requests</td></tr><tr><td><span class="hw-skeleton"></span></td><td></td></tr><tr class="hw-table-group"><th colspan="2" id="group">North</th></tr><tr class="hw-table-details"><td id="details">More</td></tr>');
    expect(warnings).toEqual([expect.stringContaining('the row "Tax return Open" has no link')]); for (const selector of ['#cell', '#empty', '#group', '#details']) press(selector); expect(warnings).toHaveLength(1); expect(followed).toEqual([]);
  });
  it('[ROW-LINK-04] a table inside a cell keeps its presses, and the area around the table can be bound as well', () => {
    const { root, press } = table('<tr><th scope="row"><a href="#1">1</a></th><td id="cell"><table><tbody><tr><td id="inner">Inner</td></tr></tbody></table></td></tr>'); press('#inner'); expect(followed).toEqual([]); press('#cell'); expect(followed).toEqual(['#1']);
    const area = bindRowLinks(root.parentElement!); press('#cell'); expect(followed).toEqual(['#1', '#1', '#1']); area.destroy();
  });
  it('[ROW-LINK-05] leaves nothing behind', () => { const left = countListeners(); const { links, press } = table(ROW); links.destroy(); expect(left()).toEqual(['document:click']); press('#cell'); expect(followed).toEqual([]); });
});
