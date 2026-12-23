import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createBreadcrumb, enhance } from '../src/index.js';
import type { BreadcrumbOptions } from '../src/index.js';
import { mixedTrail, readTrail, shownTrails, trailOf, trailTexts } from '../../core/test/fixtures/breadcrumb.js';

const ends: Array<() => void> = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); vi.restoreAllMocks(); });

/** The markup an author writes: a named nav, its list and the items. */
type Item = { label: string; href?: string; icon?: string; disabled?: boolean; current?: boolean };
const authored = (items: readonly Item[], attributes = `data-hw="breadcrumb" data-hw-expand-label="${trailTexts.expandLabel}"`) => `<nav class="hw-breadcrumb" aria-label="${trailTexts.label}" ${attributes}><ol>${items.map(({ label, href, icon, disabled, current }, index) => {
  const content = `${icon ? `<span class="hw-icon" data-icon="${icon}" data-size="sm" aria-hidden="true"></span>` : ''}${label}`;
  return `<li>${current || (index === items.length - 1 && !items.some(item => item.current)) ? `<span aria-current="page">${content}</span>` : disabled ? `<span role="link" aria-disabled="true">${content}</span>` : href ? `<a href="${href}">${content}</a>` : `<span>${content}</span>`}</li>`;
}).join('')}</ol></nav>`;
function setup(source: string, options: BreadcrumbOptions = {}) { document.body.innerHTML = source; const root = document.querySelector<HTMLElement>('.hw-breadcrumb')!, controller = createBreadcrumb(root, options); ends.push(controller.destroy); return { root, controller }; }
const shows = () => { const { truncated, items } = readTrail(document); return { truncated, items }; };

it('[breadcrumb-truncation] keeps every item in the list and marks the middle of a trail of more than three', () => {
  setup(authored(trailOf(3))); expect(shows()).toEqual(shownTrails.three); setup(authored(trailOf(5))); expect(shows()).toEqual(shownTrails.five); setup(authored(trailOf(6))); expect(shows()).toEqual(shownTrails.six);
  setup(authored(trailOf(6)), { visibleItems: 6 }); expect(readTrail(document).truncated).toBe('no'); setup(authored(trailOf(6), 'data-hw-visible-items="6"'), { expandLabel: 'All' }); expect(readTrail(document).truncated).toBe('no');
  setup(authored(trailOf(6), ''), { visibleItems: false }); expect(shows()).toEqual(shownTrails.whole); setup(authored(trailOf(6), 'data-hw-visible-items="false"')); expect(shows()).toEqual(shownTrails.whole); expect(warn).not.toHaveBeenCalled();
});

it('[breadcrumb-truncation] the button brings every item back, reports it once and hands the focus to the first of them', () => {
  const heard: unknown[] = [], onExpandedChange = vi.fn(); const { root, controller } = setup(authored(trailOf(6)), { onExpandedChange }); root.addEventListener('hw:change', event => heard.push((event as CustomEvent).detail)); const { more, link } = readTrail(document); expect(controller.expanded).toBe(false);
  more!.click(); expect(shows()).toEqual(shownTrails.whole); expect(controller.expanded).toBe(true); expect(heard).toEqual([{ expanded: true }]); expect(onExpandedChange.mock.calls).toEqual([[true]]); expect(document.activeElement).toBe(link('Page 2'));
  (document.activeElement as HTMLElement).blur(); controller.setExpanded(false); expect(shows()).toEqual(shownTrails.six); controller.setExpanded(false); controller.setExpanded(true); expect(document.activeElement).toBe(document.body); expect(onExpandedChange.mock.calls).toEqual([[true], [false], [true]]);
  setup(authored(trailOf(6)), { expanded: true }); expect(shows()).toEqual(shownTrails.whole);
});

it('[breadcrumb-truncation] without a name for the button the whole trail shows, and the text is asked for once', () => {
  setup(authored(trailOf(6), '')); setup(authored(trailOf(7), '')); expect(readTrail(document).more).toBeNull(); expect(readTrail(document).truncated).toBe('no'); expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]!.join(' ')).toContain('expandLabel');
});

it('[breadcrumb-back-link] the link back leads to the nearest page above that has a link, in the words of the application', () => {
  const back = () => readTrail(document).back; setup(authored(mixedTrail)); expect([back(), readTrail(document).backIsFirst]).toEqual(['/services [arrow-left-01 turns sm true]Services', true]);
  setup(authored(mixedTrail), { getBackLabel: item => `Back to ${item.label}` }); expect(back()).toBe('/services [arrow-left-01 turns sm true]Back to Services'); setup(authored(mixedTrail, `data-hw-expand-label="All" data-hw-back-label="To {label}"`)); expect(back()).toBe('/services [arrow-left-01 turns sm true]To Services');
  setup(authored([{ label: 'Archive' }, { label: 'Off', disabled: true }, { label: 'Renewal' }])); expect(back()).toBeNull(); setup(authored(trailOf(1))); expect(back()).toBeNull();
  const own = authored(trailOf(3)).replace('<ol>', '<a class="hw-breadcrumb-back" href="/own">Back</a><ol>'), { controller } = setup(own); expect(back()).toBe('/own Back'); expect(document.querySelectorAll('.hw-breadcrumb-back')).toHaveLength(1); controller.destroy(); expect(document.body.innerHTML).toBe(own);
});

it('[breadcrumb-item-content] the icon of an item stays with it, and is no part of the link back', () => { setup(authored(mixedTrail)); expect(readTrail(document).items).toEqual(shownTrails.mixed); });

it('[breadcrumb-truncation] enhance finds the trail, and what it adds goes with it', () => {
  const source = authored(trailOf(6)); document.body.innerHTML = source; const end = enhance(document); expect(shows()).toEqual(shownTrails.six); end(); expect(document.body.innerHTML).toBe(source);
  const { controller } = setup(source); readTrail(document).more!.click(); controller.destroy(); expect(document.body.innerHTML).toBe(source); controller.setExpanded(false); expect(document.body.innerHTML).toBe(source);
});
