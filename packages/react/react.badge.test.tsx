// @vitest-environment jsdom
import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Badge } from './src/index.js';
import { badgeMarkup, contentMarkup } from '../core/test/fixtures/content-markup.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root; let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const render = async (node: ReactNode) => { await act(async () => root.render(node)); return contentMarkup(container.firstElementChild!); };

it('[BADGE-05] an icon stands before or after the text and is hidden from a screen reader; without one the markup is what it was', async () => {
  expect(await render(<Badge tone="success" icon="checkmark-circle-02">Verified</Badge>)).toBe(badgeMarkup.before);
  expect(await render(<Badge tone="primary" variant="outline" iconEnd="link-square-02">Opens the municipality site</Badge>)).toBe(badgeMarkup.after);
  expect(await render(<Badge>Draft</Badge>)).toBe(badgeMarkup.plain); expect(warn).not.toHaveBeenCalled();
});
it('[BADGE-06] an icon without words is reported once', async () => {
  await render(<Badge icon="checkmark-circle-02" />); await render(<Badge icon="alert-02">{' '}</Badge>);
  expect(warn).toHaveBeenCalledTimes(1); expect(String(warn.mock.calls[0]![0])).toMatch(/^Hawiyah: Badge has an icon and no text/);
});
it('[BADGE-07] the server prints the same markup, and hydration changes nothing', async () => {
  const node = <Badge tone="success" icon="checkmark-circle-02">Verified</Badge>, host = document.createElement('div'); host.innerHTML = renderToString(node); document.body.append(host);
  const errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined); let hydrated: Root;
  await act(async () => { hydrated = hydrateRoot(host, node, { onRecoverableError: errors }); });
  expect(contentMarkup(host.firstElementChild!)).toBe(badgeMarkup.before); expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled();
  await act(async () => hydrated!.unmount()); host.remove();
});
