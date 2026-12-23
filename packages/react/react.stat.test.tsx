// @vitest-environment jsdom
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Stat } from './src/index.js';
import { contentMarkup, openRequests, statMarkup } from '../core/test/fixtures/content-markup.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const inside = (element: Element) => [...element.childNodes].map(contentMarkup).join('');
const render = async (node: ReactNode) => { await act(async () => root.render(node)); return inside(container.firstElementChild!); };
const full = <Stat {...openRequests} labelEnd={<button>What counts?</button>} chart={<b>chart</b>} actions={<a href="/requests">All requests</a>}><p>Updated today</p></Stat>;

it('[STAT-03] every part stands in its place: icon, label, help, value with its unit, description, trend with its direction in words, chart, own content, action', async () => {
  expect(await render(full)).toBe(statMarkup.full); expect(container.querySelector('.hw-stat-value')!.textContent).toBe('1,240 requests'); expect(warn).not.toHaveBeenCalled();
  expect(await render(<Stat label="Fees" value="90" unit={<i className="hw-riyal" aria-hidden="true" />} unitPlacement="start" trend={<><b>3%</b> less than in May</>} trendDirection="none" trendLabel="Change:" chart={<b>chart</b>} chartLabel={openRequests.chartLabel} />)).toBe(statMarkup.start);
  expect(warn).not.toHaveBeenCalled();
});
it('[STAT-04] a part without content is not there, also when its texts are given', async () => {
  expect(await render(<Stat label="Fees" value={90} trendDirection="up" trendLabel="Up:" chartLabel="Fees" chartPlacement="bottom" unitPlacement="start" labelEnd={false} chart={null} actions={false} />)).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong>');
  expect(warn).not.toHaveBeenCalled();
});
it('[STAT-05] an arrow without its words and a chart without a name are reported once each', async () => {
  const node = <Stat label="Fees" value="90" trend="12%" trendDirection="down" trendTone="success" chart={<b>chart</b>} />;
  expect(await render(node)).toBe('<span class="hw-stat-label">Fees</span><strong class="hw-stat-value">90</strong><span class="hw-stat-trend" data-direction="down" data-tone="success"><span aria-hidden="true" class="hw-icon" data-icon="arrow-down-02"></span>12%</span><div class="hw-stat-chart"><b>chart</b></div>');
  await render(<div>{node}</div>);
  expect(warn.mock.calls.map(([message]) => String(message))).toEqual([expect.stringContaining('Stat requires "trendLabel" when trendDirection is "down"'), expect.stringContaining('Stat requires "chartLabel" when chart is given')]);
});
it('[STAT-06] the server prints the same markup, and hydration changes nothing', async () => {
  const host = document.createElement('div'); host.innerHTML = renderToString(full); document.body.append(host); expect(inside(host.firstElementChild!)).toBe(statMarkup.full);
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
  await act(async () => { hydrated = hydrateRoot(host, full, { onRecoverableError: errors }); });
  expect(inside(host.firstElementChild!)).toBe(statMarkup.full); expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled();
  await act(async () => hydrated!.unmount()); host.remove();
});
