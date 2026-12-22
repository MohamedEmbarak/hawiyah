import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bindFragmentLink } from '../src/fragment-link.js';
import { cancelMissingErrorLink, focusErrorTarget, getErrorSummaryEntries, getErrorTarget } from '../src/error-summary.js';
import { resetTextWarnings } from '../src/text.js';

beforeEach(() => resetTextWarnings());
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const page = (html: string) => { document.body.innerHTML = html; };
const byId = (id: string) => document.getElementById(id)!;
const target = (id: string) => getErrorTarget(byId(id))?.id ?? null;

describe('getErrorTarget', () => {
  it('returns the element itself when it can take focus', () => {
    page('<input id="input"><select id="select"></select><textarea id="area"></textarea><button id="button"></button><a id="link" href="#x"></a><div id="tab" tabindex="-1"><input></div><div id="edit" contenteditable="true"></div>');
    for (const id of ['input', 'select', 'area', 'button', 'link', 'tab', 'edit']) expect(target(id), id).toBe(id);
  });
  it('returns the first enabled, visible control of a group or wrapper', () => {
    page(`<fieldset id="group"><legend>Legend</legend><input type="hidden"><input disabled><div hidden><input></div><div style="visibility: hidden"><input></div><div inert><input></div><div style="display: none"><input></div>
      <fieldset disabled><input></fieldset><input id="first"><input id="second"></fieldset>`);
    expect(target('group')).toBe('first');
  });
  it('prefers a form field to a button that comes before it, and takes a button when there is no field', () => {
    page('<div id="field"><button id="open">Open</button><input id="date"></div><div id="buttons"><button tabindex="-1"></button><button id="yes">Yes</button><button>No</button></div>');
    expect(target('field')).toBe('date'); expect(target('buttons')).toBe('yes');
  });
  it('the checked radio of a group wins over the first one; a radio of another group does not', () => {
    page('<fieldset id="group"><input type="radio" name="a" id="a1"><input type="radio" name="a" id="a2"><input type="radio" name="b" id="b1" checked></fieldset>');
    expect(target('group')).toBe('a1'); (byId('a2') as HTMLInputElement).checked = true; expect(target('group')).toBe('a2'); (byId('a2') as HTMLInputElement).disabled = true; expect(target('group')).toBe('a1');
  });
  it('counts a control in a closed details, which focusErrorTarget opens', () => {
    page('<details id="more"><summary id="summary">More</summary><input id="inside"></details>'); expect(target('more')).toBe('inside');
  });
  it('returns null when nothing can take focus', () => {
    page('<div id="empty"><p>Text</p></div><fieldset id="off" disabled><input><button></button></fieldset><input id="disabled" disabled>');
    for (const id of ['empty', 'off', 'disabled']) expect(target(id), id).toBeNull();
  });
});

describe('focusErrorTarget', () => {
  it('opens every closed details around the field, the outermost first, and then moves focus', () => {
    page('<details id="outer"><summary>Outer</summary><details id="inner"><summary>Inner</summary><fieldset id="group"><input id="field"></fieldset></details></details>');
    const seen: boolean[] = []; byId('field').addEventListener('focus', () => seen.push((byId('outer') as HTMLDetailsElement).open, (byId('inner') as HTMLDetailsElement).open));
    focusErrorTarget(byId('group')); expect(seen).toEqual([true, true]); expect(document.activeElement).toBe(byId('field'));
  });
  it('leaves an open details open, and a details whose own summary is the target closed', () => {
    page('<details id="open" open><summary>Open</summary><input id="field"></details><details id="closed"><summary><button id="help">Help</button></summary>Text</details>');
    focusErrorTarget(byId('field')); expect((byId('open') as HTMLDetailsElement).open).toBe(true); focusErrorTarget(byId('help')); expect((byId('closed') as HTMLDetailsElement).open).toBe(false); expect(document.activeElement).toBe(byId('help'));
  });
  it('opens a details through its summary, so that its owner keeps the state', () => {
    page('<details id="more"><summary id="summary">More</summary><input id="field"></details>'); const clicked = vi.fn(); byId('summary').addEventListener('click', clicked);
    focusErrorTarget(byId('field')); expect(clicked).toHaveBeenCalledTimes(1); expect((byId('more') as HTMLDetailsElement).open).toBe(true);
  });
  it('waits a frame when the content is still inert after its details opened', () => {
    page('<details open><summary>More</summary><div id="content" inert><input id="field"></div></details>'); let frame: (() => void) | undefined; vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { frame = () => callback(0); return 1; });
    focusErrorTarget(byId('field')); expect(document.activeElement).toBe(document.body); byId('content').removeAttribute('inert'); frame!(); expect(document.activeElement).toBe(byId('field'));
  });
  it('scrolls the whole field into view, so that its label is seen', () => {
    page('<div class="hw-field" id="wrap"><label for="field">Label</label><input id="field"></div><fieldset id="group"><input id="plain"></fieldset><div class="hw-field" id="outer"><label>Label</label><fieldset class="hw-field" id="inner"><input id="option"></fieldset></div>'); const seen: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('[id]')) element.scrollIntoView = () => { seen.push(element.id); };
    focusErrorTarget(byId('field')); focusErrorTarget(byId('group')); focusErrorTarget(byId('inner')); expect(seen).toEqual(['wrap', 'group', 'outer']);
  });
  it('focuses an element without a control until it loses focus', () => {
    page('<div id="empty">Text</div><button id="next"></button>'); focusErrorTarget(byId('empty')); expect(document.activeElement).toBe(byId('empty')); byId('next').focus(); expect(byId('empty').hasAttribute('tabindex')).toBe(false);
  });
  it('leaves no tabindex on an element that cannot take focus', () => {
    page('<input id="off" disabled>'); focusErrorTarget(byId('off')); expect(byId('off').hasAttribute('tabindex')).toBe(false); expect(document.activeElement).toBe(document.body);
  });
});

describe('getErrorSummaryEntries', () => {
  it('keeps the key of an error after an earlier one left, and tells two errors of one field apart', () => {
    const items = [{ fieldId: 'a', message: '1' }, { fieldId: 'b', message: '2' }, { fieldId: 'b', message: '3' }]; const keys = (list: typeof items) => getErrorSummaryEntries(list).map(entry => entry.key);
    expect(new Set(keys(items)).size).toBe(3); expect(keys(items.slice(1))).toEqual(keys(items).slice(1)); expect(getErrorSummaryEntries(items)[1]).toMatchObject(items[1]!);
  });
});

describe('cancelMissingErrorLink', () => {
  const activate = (link: Element, init: MouseEventInit = {}) => { const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init }); let taken = false; document.addEventListener('click', caught => { taken = caught.defaultPrevented; caught.preventDefault(); }, { once: true }); link.dispatchEvent(event); return taken; };
  it('cancels a link to a missing field and reports it once per field; leaves the others alone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    page('<ul id="list"><li><a id="gone" href="#missing"><span id="text">Message</span></a></li><li><a id="other" href="#also-missing">Other</a></li><li><a id="good" href="#field">Good</a></li><li><a id="blank" href="#">Blank</a></li></ul><input id="field">');
    byId('list').addEventListener('click', cancelMissingErrorLink);
    expect(activate(byId('text'))).toBe(true); expect(activate(byId('gone'))).toBe(true); expect(activate(byId('other'))).toBe(true); expect(activate(byId('blank'))).toBe(true);
    expect(activate(byId('good'))).toBe(false); expect(activate(byId('gone'), { ctrlKey: true })).toBe(false); expect(activate(byId('list'))).toBe(false);
    expect(warn.mock.calls.map(([message]) => String(message).slice(0, 48))).toEqual(['Hawiyah: ErrorSummary links to "#missing", but n', 'Hawiyah: ErrorSummary links to "#also-missing", ', 'Hawiyah: ErrorSummary links to "#", but no eleme']);
  });
  it('works after bindFragmentLink with focusErrorTarget as its navigate option', () => {
    page('<p id="list"><a id="link" href="#group">Message</a></p><fieldset id="group"><input id="field"></fieldset>'); const binding = bindFragmentLink(byId('link') as HTMLAnchorElement, { navigate: (_id, element) => focusErrorTarget(element) }); byId('list').addEventListener('click', cancelMissingErrorLink);
    expect(activate(byId('link'))).toBe(true); expect(document.activeElement).toBe(byId('field')); expect(location.hash).toBe(''); binding.destroy();
  });
});
