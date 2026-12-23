import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkItemContent } from '../src/internal.js';
import { resetTextWarnings } from '../src/text.js';

const flags = globalThis as { __HAWIYAH_DEV__?: boolean };
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllEnvs(); delete flags.__HAWIYAH_DEV__; resetTextWarnings(); });
const entries = (html: string) => { document.body.innerHTML = html; return [...document.body.children]; };
const listen = () => { const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); return () => warn.mock.calls.map(([text]) => String(text)); };

describe('checkItemContent', () => {
  it('[ITEM-CONTENT-01] names the component, the control and the words of the entry', () => {
    const warnings = listen();
    checkItemContent('Combobox', entries('<li role="option">Riyadh</li><li role="option">  Makkah\n <button>Show the map</button></li>'));
    expect(warnings()).toEqual(['Hawiyah: Combobox has a "button" inside "Makkah Show the map". An option, a menu item, a tab or a link is one control, so the keyboard and a screen reader do not reach another one in it. Place it beside the entry.']);
  });
  it.each(['<button></button>', '<a href="/more">More</a>', '<input>', '<select></select>', '<textarea></textarea>', '<details><summary>More</summary></details>', '<span tabindex="0">More</span>'])('[ITEM-CONTENT-01] finds %s at any depth', html => {
    const warnings = listen(); checkItemContent('Tabs', entries(`<div role="tab"><span>${html}</span></div>`)); expect(warnings()).toHaveLength(1);
  });
  it('[ITEM-CONTENT-02] accepts everything that is no control: an icon, a badge, an image, a second line', () => {
    const warnings = listen();
    checkItemContent('Menu', entries('<button role="menuitem"><span class="hw-icon" aria-hidden="true"></span><img alt=""><span>Print</span><small>One page</small><span class="hw-badge">New</span></button>'));
    checkItemContent('Menu', [null, undefined]); expect(warnings()).toEqual([]);
  });
  it('[ITEM-CONTENT-03] says it once for each component and kind of control, however often the list is drawn', () => {
    const warnings = listen(), list = entries('<a href="/a">A <button></button></a><a href="/b">B <button></button></a><a href="/c">C <input></a>');
    checkItemContent('Link', list); checkItemContent('Link', list); expect(warnings()).toHaveLength(2);
    checkItemContent('Card', list); expect(warnings()).toHaveLength(4);
  });
  it('[ITEM-CONTENT-04] looks at nothing in a production build', () => {
    const warnings = listen(), unread: Iterable<Element> = { [Symbol.iterator]() { throw new Error('read'); } };
    vi.stubEnv('NODE_ENV', 'production'); expect(() => checkItemContent('Combobox', unread)).not.toThrow();
    vi.unstubAllEnvs(); flags.__HAWIYAH_DEV__ = false; expect(() => checkItemContent('Combobox', unread)).not.toThrow();
    flags.__HAWIYAH_DEV__ = true; expect(() => checkItemContent('Combobox', unread)).toThrow('read'); expect(warnings()).toEqual([]);
  });
});
