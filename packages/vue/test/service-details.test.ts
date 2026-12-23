import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { ServiceDetails } from '../src/index.js';
import type { ServiceDocument, ServiceStep } from '../src/index.js';
import { authored, comparable } from '../../core/test/fixtures/comparable-markup.js';
import { columnsHtml, more, service, todayHtml } from '../../core/test/fixtures/service-details.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
const action = () => h('button', { type: 'button' }, 'Start'), contact = () => h('p', 'Call 19900'), faq = () => h('a', { href: '/faq' }, 'Questions'), content = () => h('p', 'More');
const details = (props: Record<string, unknown>, slots: Record<string, unknown> = {}) => h(ServiceDetails, { title: 'Permit', ...props } as never, slots as never);

it('[service-details-today] without the new properties the markup is the one of before', () => {
  const root = mount(() => h(ServiceDetails, service, { default: content, action }));
  expect(comparable(root.innerHTML)).toBe(authored(todayHtml)); expect(warn).not.toHaveBeenCalled();
});
it('[service-details-markup] steps, requirements, documents and the content, then the card with the facts, contact, faq and action', () => {
  const root = mount(() => h(ServiceDetails, { ...service, ...more }, { default: content, contact, faq, action }));
  expect(comparable(root.innerHTML)).toBe(authored(columnsHtml)); expect(warn).not.toHaveBeenCalled();
});
it('[service-details-parts] each new property alone brings the card, and no part without content is printed', () => {
  const layout = (props: Record<string, unknown>, slots = {}) => { const root = mount(() => details(props, slots)); return [root.querySelector('article')!.getAttribute('data-layout'), root.querySelectorAll('.hw-service-main > *').length, root.querySelector('aside')?.children.length ?? 0]; };
  expect(layout({ steps: more.steps, stepsLabel: 'Steps' })).toEqual(['columns', 1, 0]);
  expect(layout({ documents: more.documents, documentsLabel: 'Documents' })).toEqual(['columns', 1, 0]);
  expect(layout({ metadata: service.metadata, metadataLabel: 'Details' })).toEqual(['columns', 0, 2]);
  expect(layout({ metadataLabel: 'Details' }, { contact })).toEqual(['columns', 0, 2]); expect(layout({ metadataLabel: 'Details' }, { faq })).toEqual(['columns', 0, 2]);
  expect(layout({ steps: more.steps, stepsLabel: 'Steps' }, { action })).toEqual(['columns', 1, 1]);
  // A v-if that is false leaves a comment in the slot.
  expect(layout({ steps: [], stepsLabel: 'Steps', documents: [], documentsLabel: 'Documents', metadata: service.metadata }, { contact: () => null, faq: () => [] })).toEqual([null, 0, 0]);
  expect(warn).not.toHaveBeenCalled();
});
it('[service-details-level] the headings of the parts are one level below the title', () => {
  const levels = (headingLevel?: 1 | 4 | 6) => [...mount(() => h(ServiceDetails, { ...service, ...more, headingLevel })).querySelectorAll('h1, h2, h3, h4, h5, h6')].map(heading => heading.localName).join(' ');
  expect(levels()).toBe('h2 h3 h3 h3 h3'); expect(levels(1)).toBe('h1 h2 h2 h2 h2'); expect(levels(4)).toBe('h4 h5 h5 h5 h5'); expect(levels(6)).toBe('h6 h6 h6 h6 h6');
});
it('[service-details-texts] a list without its heading, and the card of the facts without its own, warn once', () => {
  const root = mount(() => [details({ steps: more.steps, documents: more.documents, metadata: service.metadata }), details({ steps: more.steps })]);
  expect(root.querySelectorAll('h3, [aria-labelledby]')).toHaveLength(0); expect(messages()).toHaveLength(3);
  for (const name of ['stepsLabel', 'documentsLabel', 'metadataLabel']) expect(messages().filter((message: string) => message.includes(`"${name}"`))).toHaveLength(1);
});
it('[service-details-items] #step and #document display an entry in its list item', () => {
  const root = mount(() => h(ServiceDetails, { ...service, ...more }, {
    step: ({ item, index }: { item: string | ServiceStep; index: number }) => h('em', `${index}: ${typeof item === 'string' ? item : item.title ?? 'none'}`),
    document: ({ item, index }: { item: ServiceDocument; index: number }) => h('em', `${index}: ${item.label}`),
  }));
  expect(root.querySelector('.hw-service-steps')!.innerHTML).toBe('<li><em>0: Fill in the form</em></li><li><em>1: Pay the fee</em></li><li><em>2: none</em></li>');
  expect(root.querySelector('.hw-service-documents')!.innerHTML).toBe('<li><em>0: Application form</em></li><li><em>1: Copy of the deed</em></li><li><em>2: Plan</em></li>');
});
it('[service-details-ssr] renders on the server and hydrates without a mismatch', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = { render: () => h(ServiceDetails, { ...service, ...more }, { default: content, contact, faq, action }) };
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(page));
  expect(comparable(container.innerHTML)).toBe(authored(columnsHtml)); const link = container.querySelector('a')!;
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick();
  expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('a')).toBe(link); expect(comparable(container.innerHTML)).toBe(authored(columnsHtml));
});
