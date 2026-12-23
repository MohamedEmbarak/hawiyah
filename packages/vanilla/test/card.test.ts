import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { createCard, enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const texts = 'data-hw-expand-label="Show the fees" data-hw-collapse-label="Hide the fees"';
const authored = (attributes = texts, expanded = 'false', label = 'Show the fees') => `<article class="hw-card" data-hw="card" ${attributes}><header class="hw-card-header"><h3 class="hw-card-title">Building permit</h3></header><div class="hw-card-expand"><button class="hw-button" aria-expanded="${expanded}">${label}</button></div><div class="hw-card-details"><p>200 SAR</p></div></article>`;
function write(...options: Parameters<typeof authored>) { document.body.innerHTML = authored(...options); return document.querySelector('article')!; }
const button = () => document.querySelector('button')!, region = () => document.querySelector('.hw-card-details')!;

describe('createCard', () => {
  it('[card-expand] the button is read with the title, controls the region and reports every change of the reader', () => {
    const root = write(), changed = vi.fn(), events: unknown[] = []; root.addEventListener('hw:change', event => events.push(event.detail));
    const card = createCard(root, { onExpandedChange: changed });
    expect([button().type, button().getAttribute('aria-expanded'), document.getElementById(button().getAttribute('aria-controls')!), region().getAttribute('hidden')]).toEqual(['button', 'false', region(), 'until-found']);
    expect(button().getAttribute('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!.textContent)).toEqual(['Show the fees', 'Building permit']);
    button().focus(); button().click(); expect(card.expanded).toBe(true); expect([button().textContent, button().getAttribute('aria-expanded'), region().hasAttribute('hidden')]).toEqual(['Hide the fees', 'true', false]); expect(document.activeElement).toBe(button());
    button().click(); expect(changed.mock.calls).toEqual([[true], [false]]); expect(events).toEqual([{ expanded: true }, { expanded: false }]); expect(region().getAttribute('hidden')).toBe('until-found'); expect(warn).not.toHaveBeenCalled();
    card.destroy();
  });

  it('[card-expand-found] what the search of the browser finds opens the card and is reported', () => {
    const changed = vi.fn(), card = createCard(write(), { onExpandedChange: changed }); region().dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(changed.mock.calls).toEqual([[true]]); expect(card.expanded).toBe(true); expect(region().hasAttribute('hidden')).toBe(false); expect(button().textContent).toBe('Hide the fees');
  });

  it('[card-expand-start] a card whose button says so starts open, setExpanded changes it, and destroy gives the authored markup back', () => {
    const root = write(texts, 'true', 'Hide <b>the fees</b>'), before = document.body.innerHTML, card = createCard(root);
    expect(card.expanded).toBe(true); expect(region().hasAttribute('hidden')).toBe(false); card.setExpanded(false); expect(region().getAttribute('hidden')).toBe('until-found'); expect(button().textContent).toBe('Show the fees');
    card.destroy(); expect(document.body.innerHTML).toBe(before); button().click(); expect(region().hasAttribute('hidden')).toBe(false); card.setExpanded(true); expect(button().getAttribute('aria-expanded')).toBe('true');
  });

  it('[card-expand-texts] the text of the state that the page starts with may be the one of the button; without the other there is no button, the part is open, and the text is reported', () => {
    createCard(write('data-hw-collapse-label="Hide the fees"')); expect(button().textContent).toBe('Show the fees'); button().click(); expect(button().textContent).toBe('Hide the fees'); expect(warn).not.toHaveBeenCalled();
    createCard(write('')); expect(button().parentElement!.hidden).toBe(true); expect(region().hasAttribute('hidden')).toBe(false); expect(warn.mock.calls.map(([message]: unknown[]) => String(message).split('.')[0])).toEqual(['Hawiyah: Card requires "collapseLabel"']);
    createCard(write(''), { expandLabel: 'Open', collapseLabel: 'Close' }); expect(button().textContent).toBe('Open');
  });

  it('[card-expand-disabled] a disabled button keeps the card as it was, from the moment it is disabled', async () => {
    const changed = vi.fn(); createCard(write(), { onExpandedChange: changed }); button().setAttribute('aria-disabled', 'true'); await new Promise(resolve => setTimeout(resolve));
    button().click(); expect(changed).not.toHaveBeenCalled(); expect(region().getAttribute('hidden')).toBe('');
    button().removeAttribute('aria-disabled'); await new Promise(resolve => setTimeout(resolve)); expect(region().getAttribute('hidden')).toBe('until-found'); button().click(); expect(changed.mock.calls).toEqual([[true]]);
    // The state of the whole card counts, too.
    document.querySelector('article')!.dataset['disabled'] = 'true'; button().click(); expect(changed).toHaveBeenCalledTimes(1);
  });

  it('[card-expand-name] a name that the page wrote stays', () => {
    document.body.innerHTML = authored().replace('<button ', '<button aria-label="Fees of the permit" '); createCard(document.querySelector('article')!); expect([button().getAttribute('aria-label'), button().hasAttribute('aria-labelledby')]).toEqual(['Fees of the permit', false]);
  });

  it('[card-expand-enhance] enhance starts it, and a card without a part that opens needs no script', () => {
    document.body.innerHTML = `${authored()}<article class="hw-card"><div class="hw-card-body">Text</div></article>`; const stop = enhance(document); button().click(); expect(region().hasAttribute('hidden')).toBe(false); stop(); expect(region().hasAttribute('hidden')).toBe(false); expect(button().textContent).toBe('Show the fees');
  });
});
