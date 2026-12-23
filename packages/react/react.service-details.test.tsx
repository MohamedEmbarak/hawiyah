import { act, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { ServiceDetails } from './src/index.js';
import { authored, comparable } from '../core/test/fixtures/comparable-markup.js';
import { columnsHtml, more, service, todayHtml } from '../core/test/fixtures/service-details.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root); await act(() => root.render(node)); return container;
}
const Untyped = ServiceDetails as unknown as (props: Record<string, unknown>) => ReactNode;
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message));
const action = <button type="button">Start</button>, contact = <p>Call 19900</p>, faq = <a href="/faq">Questions</a>, content = <p>More</p>;

it('[service-details-today] without the new properties the markup is the one of before', async () => {
  const root = await mount(<ServiceDetails {...service} action={action}>{content}</ServiceDetails>);
  expect(comparable(root.innerHTML)).toBe(authored(todayHtml)); expect(warn).not.toHaveBeenCalled();
});
it('[service-details-markup] steps, requirements, documents and the content, then the card with the facts, contact, faq and action', async () => {
  const root = await mount(<ServiceDetails {...service} {...more} contact={contact} faq={faq} action={action}>{content}</ServiceDetails>);
  expect(comparable(root.innerHTML)).toBe(authored(columnsHtml)); expect(warn).not.toHaveBeenCalled();
});
it('[service-details-parts] each new property alone brings the card, and no part without content is printed', async () => {
  const layout = async (props: Record<string, unknown>) => { const root = await mount(<Untyped title="Permit" {...props} />); return [root.querySelector('article')!.getAttribute('data-layout'), root.querySelectorAll('.hw-service-main > *').length, root.querySelector('aside')?.children.length ?? 0]; };
  expect(await layout({ steps: more.steps, stepsLabel: 'Steps' })).toEqual(['columns', 1, 0]);
  expect(await layout({ documents: more.documents, documentsLabel: 'Documents' })).toEqual(['columns', 1, 0]);
  expect(await layout({ metadata: service.metadata, metadataLabel: 'Details' })).toEqual(['columns', 0, 2]);
  expect(await layout({ contact, metadataLabel: 'Details' })).toEqual(['columns', 0, 2]); expect(await layout({ faq, metadataLabel: 'Details' })).toEqual(['columns', 0, 2]);
  expect(await layout({ steps: more.steps, stepsLabel: 'Steps', action })).toEqual(['columns', 1, 1]);
  expect(await layout({ steps: [], stepsLabel: 'Steps', documents: [], documentsLabel: 'Documents', metadata: service.metadata })).toEqual([null, 0, 0]);
  expect(warn).not.toHaveBeenCalled();
});
it('[service-details-level] the headings of the parts are one level below the title', async () => {
  const levels = async (headingLevel?: 1 | 4 | 6) => [...(await mount(<ServiceDetails {...service} {...more} headingLevel={headingLevel} />)).querySelectorAll('h1, h2, h3, h4, h5, h6')].map(heading => heading.localName).join(' ');
  expect(await levels()).toBe('h2 h3 h3 h3 h3'); expect(await levels(1)).toBe('h1 h2 h2 h2 h2'); expect(await levels(4)).toBe('h4 h5 h5 h5 h5'); expect(await levels(6)).toBe('h6 h6 h6 h6 h6');
});
it('[service-details-texts] a list without its heading, and the card of the facts without its own, warn once', async () => {
  const root = await mount(<><Untyped title="Permit" steps={more.steps} documents={more.documents} metadata={service.metadata} /><Untyped title="Permit" steps={more.steps} /></>);
  expect(root.querySelectorAll('h3, [aria-labelledby]')).toHaveLength(0); expect(messages()).toHaveLength(3);
  for (const name of ['stepsLabel', 'documentsLabel', 'metadataLabel']) expect(messages().filter((message: string) => message.includes(`"${name}"`))).toHaveLength(1);
});
it('[service-details-ssr] renders on the server and hydrates without a mismatch', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}), recovered = vi.fn();
  const page = <StrictMode><ServiceDetails {...service} {...more} contact={contact} faq={faq} action={action}>{content}</ServiceDetails></StrictMode>;
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(page);
  expect(comparable(container.innerHTML)).toBe(authored(columnsHtml)); const link = container.querySelector('a')!;
  await act(async () => { roots.push(hydrateRoot(container, page, { onRecoverableError: recovered })); });
  expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('a')).toBe(link); expect(comparable(container.innerHTML)).toBe(authored(columnsHtml));
});
