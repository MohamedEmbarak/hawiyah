import { afterEach, describe, expect, it } from 'vitest';
import { closeFilterPanel, prepareAppliedFilterFocus, prepareFilterClearFocus } from '../src/internal.js';

const chip = (id: string) => `<li data-id="${id}"><span class="hw-chip">${id}<button type="button" id="remove-${id}">x</button></span></li>`;
const list = (...ids: string[]) => `<div class="hw-applied-filters"><ul>${ids.map(chip).join('')}</ul></div>`;
const panel = (content = '<input id="first">', toggle = '') => `<form class="hw-filter-panel"><button type="button" class="hw-filter-panel-toggle" id="toggle"${toggle}>Filter</button><div class="hw-filter-panel-content">${content}<button id="apply">Apply</button></div></form>`;
const hidden = ' style="display:none"';
const root = () => document.querySelector<HTMLElement>('.hw-applied-filters')!;
/** Focuses the remove button of a chip, removes the chip and runs the prepared step. */
function remove(id: string) {
  document.getElementById(`remove-${id}`)!.focus();
  const restore = prepareAppliedFilterFocus(root());
  document.querySelector(`[data-id="${id}"]`)!.remove();
  restore();
  return document.activeElement!.id;
}
afterEach(() => document.body.replaceChildren());

describe('closeFilterPanel', () => {
  const close = (focused?: string) => {
    if (focused) document.getElementById(focused)!.focus();
    const seen: string[] = []; closeFilterPanel(document.querySelector<HTMLElement>('form')!, () => { seen.push(document.activeElement!.id); });
    return [seen.length, document.activeElement!.id];
  };
  it('closes and moves focus from the panel, or from nowhere, to the displayed toggle', () => {
    document.body.innerHTML = panel(); expect(close('apply')).toEqual([1, 'toggle']);
    document.body.innerHTML = panel(); expect(close()).toEqual([1, 'toggle']);
  });
  it('leaves focus that is outside the panel', () => { document.body.innerHTML = `${panel()}<button id="outside">Show</button>`; expect(close('outside')).toEqual([1, 'outside']); });
  it('does nothing while CSS hides the toggle or an ancestor of the panel', () => {
    document.body.innerHTML = panel('<input id="first">', hidden); expect(close('first')).toEqual([0, 'first']);
    document.body.innerHTML = `<div${hidden}>${panel()}</div>`; expect(close()).toEqual([0, '']);
  });
  it('works inside a shadow tree', () => {
    document.body.innerHTML = '<div id="host"></div>'; const tree = document.getElementById('host')!.attachShadow({ mode: 'open' }); tree.innerHTML = panel();
    tree.getElementById('apply')!.focus(); closeFilterPanel(tree.querySelector<HTMLElement>('form')!, () => {}); expect(tree.activeElement!.id).toBe('toggle');
  });
});

describe('prepareFilterClearFocus', () => {
  const clear = (removed: boolean, focused = 'clear') => {
    document.body.innerHTML = '<div><button type="submit" id="apply">Apply</button><button type="button" id="clear">Clear</button></div>'; document.getElementById(focused)!.focus();
    const button = document.getElementById('clear')!, restore = prepareFilterClearFocus(button); if (removed) button.remove(); restore(); return document.activeElement!.id;
  };
  it('moves focus from the removed button to the submit button beside it, and nothing otherwise', () => {
    expect(clear(true)).toBe('apply'); expect(clear(false)).toBe('clear'); document.body.replaceChildren(); expect(clear(true, 'apply')).toBe('apply');
  });
});

describe('prepareAppliedFilterFocus', () => {
  it('moves focus to the next chip, else to the previous one', () => {
    document.body.innerHTML = panel() + list('a', 'b', 'c');
    expect(remove('b')).toBe('remove-c'); expect(remove('c')).toBe('remove-a');
  });
  it('moves focus to the displayed toggle after the last chip, and to the first control while the toggle is hidden', () => {
    document.body.innerHTML = panel() + list('a'); expect(remove('a')).toBe('toggle');
    document.body.innerHTML = panel('<input id="first">', hidden) + list('a'); expect(remove('a')).toBe('first');
  });
  it('skips controls the reader cannot reach', () => {
    document.body.innerHTML = panel(`<input type="hidden" id="value"><fieldset disabled><input id="off"></fieldset><details><summary>Closed</summary><input id="closed"></details><div${hidden}><input id="unseen"></div><button tabindex="-1" id="roving">x</button><details open><summary>Open</summary><select id="reached"></select></details>`, hidden) + list('a');
    expect(remove('a')).toBe('reached');
  });
  it('uses the panel around the list, and never a button of the list itself', () => {
    document.body.innerHTML = panel('<input id="other">', hidden) + `<section>${panel(`${list('a')}<input id="inside">`, hidden).replaceAll('id="toggle"', '').replace('id="apply"', '')}</section>`;
    expect(remove('a')).toBe('inside');
  });
  it('uses the nearest panel when the list is beside it', () => {
    document.body.innerHTML = panel('<input id="far">', hidden) + `<main>${panel('<input id="near">', hidden)}<div>${list('a')}</div></main>`;
    expect(remove('a')).toBe('near');
  });
  it('finds the panel again when the removal replaced it', () => {
    document.body.innerHTML = `<div id="filters">${panel()}</div>` + list('a');
    document.getElementById('remove-a')!.focus(); const restore = prepareAppliedFilterFocus(root());
    root().remove(); document.getElementById('filters')!.innerHTML = panel('<input id="first">', hidden); restore();
    expect(document.activeElement!.id).toBe('first');
  });
  it('leaves focus alone when it is not in the list, was placed elsewhere, or there is no panel', () => {
    document.body.innerHTML = '<input id="elsewhere">' + panel() + list('a', 'b');
    document.getElementById('elsewhere')!.focus(); prepareAppliedFilterFocus(root())(); expect(document.activeElement!.id).toBe('elsewhere');
    document.getElementById('remove-a')!.focus(); const restore = prepareAppliedFilterFocus(root());
    document.querySelector('[data-id="a"]')!.remove(); document.getElementById('elsewhere')!.focus(); restore();
    expect(document.activeElement!.id).toBe('elsewhere');
    document.body.innerHTML = list('a'); remove('a'); expect(document.activeElement).toBe(document.body);
  });
});
