import { act, StrictMode, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Breadcrumb } from './src/index.js';
import type { BreadcrumbProps } from './src/index.js';
import { mixedTrail, readTrail, shownTrails, trailOf, trailTexts } from '../core/test/fixtures/breadcrumb.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}
const shows = (container: ParentNode) => { const { truncated, items } = readTrail(container); return { truncated, items }; };

it('[breadcrumb-truncation] keeps every item in the list and marks the middle of a trail of more than three', async () => {
  const { container, render } = await mount(<Breadcrumb {...trailTexts} items={trailOf(3)} />); expect(shows(container)).toEqual(shownTrails.three);
  await render(<Breadcrumb {...trailTexts} items={trailOf(5)} />); expect(shows(container)).toEqual(shownTrails.five); await render(<Breadcrumb {...trailTexts} items={trailOf(6)} />); expect(shows(container)).toEqual(shownTrails.six);
  await render(<Breadcrumb {...trailTexts} items={trailOf(6)} visibleItems={6} />); expect(readTrail(container).truncated).toBe('no'); await render(<Breadcrumb label={trailTexts.label} items={trailOf(6)} visibleItems={false} />); expect(shows(container)).toEqual(shownTrails.whole); expect(warn).not.toHaveBeenCalled();
});

it('[breadcrumb-truncation] the button brings every item back, reports it once and hands the focus to the first of them', async () => {
  const onExpandedChange = vi.fn(); const { container } = await mount(<StrictMode><Breadcrumb {...trailTexts} items={trailOf(6)} onExpandedChange={onExpandedChange} /></StrictMode>); const { more, link } = readTrail(container);
  more!.focus(); await act(() => more!.click()); expect(shows(container)).toEqual(shownTrails.whole); expect(onExpandedChange.mock.calls).toEqual([[true]]); expect(document.activeElement).toBe(link('Page 2'));
});

it('[breadcrumb-truncation] a bound trail opens when the application agrees, and never takes the focus from elsewhere', async () => {
  const asked = vi.fn(); const { container, render } = await mount(<Breadcrumb {...trailTexts} items={trailOf(6)} expanded={false} onExpandedChange={asked} />);
  await act(() => { readTrail(container).more!.focus(); readTrail(container).more!.click(); }); expect(asked.mock.calls).toEqual([[true]]); expect(shows(container)).toEqual(shownTrails.six); expect(document.activeElement).toBe(readTrail(container).more);
  await render(<Breadcrumb {...trailTexts} items={trailOf(6)} expanded onExpandedChange={asked} />); expect(shows(container)).toEqual(shownTrails.whole); expect(document.activeElement).toBe(readTrail(container).link('Page 2'));
  (document.activeElement as HTMLElement).blur(); await render(<Breadcrumb {...trailTexts} items={trailOf(6)} expanded={false} />); await render(<Breadcrumb {...trailTexts} items={trailOf(6)} expanded />); expect(document.activeElement).toBe(document.body); expect(asked).toHaveBeenCalledTimes(1);
  function Bound() { const [open, setOpen] = useState(false); return <Breadcrumb {...trailTexts} items={trailOf(6)} expanded={open} onExpandedChange={setOpen} />; }
  await render(<Bound key="bound" />); await act(() => readTrail(container).more!.click()); expect(document.activeElement).toBe(readTrail(container).link('Page 2'));
});

it('[breadcrumb-truncation] without a name for the button the whole trail shows, and the text is asked for once', async () => {
  const { container, render } = await mount(<Breadcrumb {...{ label: 'Breadcrumb', items: trailOf(6) } as unknown as BreadcrumbProps} />); await render(<Breadcrumb {...{ label: 'Breadcrumb', items: trailOf(7) } as unknown as BreadcrumbProps} />);
  expect(readTrail(container).more).toBeNull(); expect(readTrail(container).truncated).toBe('no'); expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]!.join(' ')).toContain('expandLabel');
});

it('[breadcrumb-back-link] the link back leads to the nearest page above that has a link, in the words of the application', async () => {
  const { container, render } = await mount(<Breadcrumb {...trailTexts} items={mixedTrail} />); expect([readTrail(container).back, readTrail(container).backIsFirst]).toEqual(['/services [arrow-left-01 turns sm true]Services', true]);
  await render(<Breadcrumb {...trailTexts} items={mixedTrail} getBackLabel={item => `Back to ${String(item.label)}`} />); expect(readTrail(container).back).toBe('/services [arrow-left-01 turns sm true]Back to Services');
  await render(<Breadcrumb {...trailTexts} items={[{ label: <b>Services</b>, href: '/services' }, { label: 'Renewal' }]} getBackLabel="To {label}" />); expect(readTrail(container).back).toBe('/services [arrow-left-01 turns sm true]To Services');
  await render(<Breadcrumb {...trailTexts} items={[{ label: 'Archive' }, { label: 'Off', href: '/off', disabled: true }, { label: 'Renewal' }]} />); expect(readTrail(container).back).toBeNull(); await render(<Breadcrumb {...trailTexts} items={trailOf(1)} />); expect(readTrail(container).back).toBeNull();
});

it('[breadcrumb-item-content] an icon stands before the label, and the states of an item stay', async () => {
  const { container } = await mount(<Breadcrumb {...trailTexts} items={mixedTrail} />); expect(readTrail(container).items).toEqual(shownTrails.mixed);
});

it('[breadcrumb-on-color] the trail says that it stands on a coloured surface', async () => {
  const { container, render } = await mount(<Breadcrumb {...trailTexts} items={trailOf(3)} onColor className="own" />); const { nav } = readTrail(container); expect([nav.className, nav.dataset.onColor, nav.getAttribute('aria-label')]).toEqual(['hw-breadcrumb own', 'true', 'Breadcrumb']);
  await render(<Breadcrumb {...trailTexts} items={trailOf(3)} />); expect(nav.hasAttribute('data-on-color')).toBe(false); await render(<Breadcrumb {...trailTexts} items={trailOf(3)} data-on-color="false" />); expect(nav.dataset.onColor).toBe('false');
});

it('[breadcrumb-ssr] renders the same trail on the server and hydrates without a mismatch', async () => {
  const node = <Breadcrumb {...trailTexts} items={trailOf(6)} />; const container = document.createElement('div'); container.innerHTML = renderToString(node); document.body.append(container); const served = container.innerHTML; expect(shows(container)).toEqual(shownTrails.six); expect(readTrail(container).back).toBe('/page-5 [arrow-left-01 turns sm true]Page 5');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); await act(() => { roots.push(hydrateRoot(container, node)); }); expect(error).not.toHaveBeenCalled(); expect(container.innerHTML).toBe(served);
});
