import { act, createRef } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { FeaturedIcon, Icon } from './src/index.js';
import type { IconName } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root | undefined;
const roots: Root[] = [];
async function render(node: ReactNode) { if (!root) roots.push(root = createRoot(container)); await act(async () => root!.render(node)); }
const html = (node: ReactNode) => renderToStaticMarkup(node);

beforeEach(() => { resetTextWarnings(); container = document.createElement('div'); document.body.append(container); });
afterEach(async () => { for (const current of roots.splice(0)) await act(async () => current.unmount()); root = undefined; container.remove(); vi.restoreAllMocks(); });

it('[ICON-04] Icon writes the markup of the stylesheet: hidden without a name, an image with one', () => {
  expect(html(<Icon name="home-01" />)).toBe('<span class="hw-icon" data-icon="home-01" aria-hidden="true"></span>');
  expect(html(<Icon name="home-01" size="sm" />)).toBe('<span class="hw-icon" data-icon="home-01" data-size="sm" aria-hidden="true"></span>');
  expect(html(<Icon name="download-01" label="Download" />)).toBe('<span class="hw-icon" data-icon="download-01" role="img" aria-label="Download"></span>');
  // A blank name is none.
  expect(html(<Icon name="download-01" label=" " />)).toBe('<span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>');
});
it('[ICON-04] a name that the application writes as an attribute makes the icon an image too, and wins over label', () => {
  expect(html(<Icon name="download-01" label="Download" aria-label="Get the file" />)).toBe('<span aria-label="Get the file" class="hw-icon" data-icon="download-01" role="img"></span>');
  expect(html(<Icon name="download-01" aria-labelledby="title" />)).toBe('<span aria-labelledby="title" class="hw-icon" data-icon="download-01" role="img"></span>');
});
it('[ICON-05] the five arrows turn with the direction, unless directional is false; another icon turns when it is asked to', () => {
  const turning = (name: IconName, directional?: boolean) => html(<Icon name={name} directional={directional} />).includes('data-directional="true"');
  for (const name of ['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01']) { expect(turning(name), name).toBe(true); expect(turning(name, false), name).toBe(false); }
  expect(html(<Icon name="arrow-left-01" directional={false} />)).toBe('<span class="hw-icon" data-icon="arrow-left-01" aria-hidden="true"></span>');
  for (const name of ['arrow-down-01', 'home-01', 'own-arrow']) expect(turning(name), name).toBe(false);
  expect(turning('own-arrow', true)).toBe(true);
});
it('[ICON-04] takes the class, the attributes, the size of authored markup and the ref of the application', async () => {
  const ref = createRef<HTMLSpanElement>(), click = vi.fn();
  await render(<Icon ref={ref} name="own-icon" id="own" className="own-artwork" style={{ color: 'red' }} data-size="2xl" onClick={click} />);
  const icon = container.querySelector('span')!; icon.click();
  expect(ref.current).toBe(icon); expect(click).toHaveBeenCalledOnce();
  expect([icon.id, icon.className, icon.style.color, icon.dataset.size, icon.dataset.icon]).toEqual(['own', 'hw-icon own-artwork', 'red', '2xl', 'own-icon']);
});
it('[ICON-06] FeaturedIcon writes the recipe of the stylesheet, and only what the application asks for', () => {
  expect(html(<FeaturedIcon icon="home-01" size="lg" tone="primary" iconStyle="light" shape="square" />)).toBe('<span class="hw-icon-background" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="home-01"></span></span>');
  expect(html(<FeaturedIcon icon="arrow-right-01" className="own" />)).toBe('<span class="hw-icon-background own" data-variant="featured" aria-hidden="true"><span class="hw-icon" data-icon="arrow-right-01" data-directional="true"></span></span>');
  expect(html(<FeaturedIcon icon="alert-02" tone="danger" aria-label="Failed" />)).toBe('<span aria-label="Failed" class="hw-icon-background" data-variant="featured" data-tone="danger" role="img"><span class="hw-icon" data-icon="alert-02"></span></span>');
});
it('[ICON-05] the icon of a tile turns as Icon does', () => {
  const turning = (icon: IconName, directional?: boolean) => html(<FeaturedIcon icon={icon} directional={directional} />).includes('data-directional="true"');
  expect([turning('arrow-right-01'), turning('arrow-right-01', false), turning('own-arrow', true)]).toEqual([true, false, true]);
});
it('[ICON-04] hydrates the server markup as it is, and follows a new name', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const page = (name: IconName) => <p><Icon name={name} label="State" size="lg" /><FeaturedIcon icon={name} tone="info" /></p>;
  container.innerHTML = renderToString(page('clock-01')); const nodes = [...container.querySelectorAll('span')];
  await act(async () => { roots.push(root = hydrateRoot(container, page('clock-01'))); });
  expect([...container.querySelectorAll('span')]).toEqual(nodes); expect(error).not.toHaveBeenCalled();
  await render(page('tick-02')); expect([...container.querySelectorAll('.hw-icon')].map(icon => icon.getAttribute('data-icon'))).toEqual(['tick-02', 'tick-02']);
  // A unit test draws nothing, so the check of the artwork stays silent there.
  expect(warn).not.toHaveBeenCalled();
});
