import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, ref } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { ConfirmationPanel } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
/** Vue leaves a comment where a conditional child is absent; it is not part of the contract. */
const html = (container: Element) => container.innerHTML.replace(/<!--.*?-->/g, '');
const reference = { referenceLabel: 'Reference number', reference: 'HW-1024' };
const copy = { copyLabel: 'Copy the reference number', copiedMessage: 'Copied', failedMessage: 'Copy failed' };
const copyMarkup = '<span class="hw-copy" data-state="idle"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="Copy the reference number"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span></span>';
const markup = '<section id="sent" class="hw-confirmation" data-tone="success" aria-labelledby="sent-title"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>'
  + '<h1 class="hw-confirmation-title" id="sent-title" tabindex="-1">Request sent</h1><p class="hw-confirmation-description">We sent a copy to your email.</p>'
  + `<p class="hw-confirmation-reference"><span>Reference number</span> <bdi class="hw-confirmation-reference-value">HW-1024</bdi>${copyMarkup}</p>`
  + '<div class="hw-confirmation-content"><p>We reply within three days.</p></div><div class="hw-confirmation-actions"><a href="/requests">My requests</a></div></section>';

it('[cp-markup] renders the documented section, named by its heading', () => {
  const container = mount(() => h(ConfirmationPanel, { id: 'sent', title: 'Request sent', description: 'We sent a copy to your email.', ...reference, ...copy }, { default: () => h('p', 'We reply within three days.'), actions: () => h('a', { href: '/requests' }, 'My requests') }));
  expect(html(container)).toBe(markup); expect(warn).not.toHaveBeenCalled();
});

it('[cp-optional] renders only what is given: the title alone needs no other region', () => {
  const section = mount(() => h(ConfirmationPanel, { title: 'Request sent', headingLevel: 2, class: 'own' })).querySelector('section')!;
  expect([...section.classList].sort()).toEqual(['hw-confirmation', 'own']); expect([...section.children].map(child => child.localName)).toEqual(['span', 'h2']); expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')!.id);
});

it('[cp-tone] the tone sets data-tone and the decorative icon', async () => {
  const tone = ref<'info' | 'warning'>('info'); const container = mount(() => h(ConfirmationPanel, { title: 'Received', tone: tone.value }));
  const shown = () => [container.querySelector('section')!.dataset.tone, container.querySelector<HTMLElement>('.hw-icon')!.dataset.icon];
  expect(shown()).toEqual(['info', 'information-circle']); tone.value = 'warning'; await nextTick(); expect(shown()).toEqual(['warning', 'alert-02']);
});

it('[cp-focus] takes no focus by itself; focus() moves it to the heading, which is outside the tab order', () => {
  const panel = ref<{ focus(): void }>(); const container = mount(() => h(ConfirmationPanel, { ref: panel, title: 'Request sent' }));
  expect(document.activeElement).toBe(document.body); panel.value!.focus();
  expect(document.activeElement).toBe(container.querySelector('h1')); expect(container.querySelector('h1')!.tabIndex).toBe(-1);
});

it('[cp-copy] the button copies the reference and reports in its own status; it needs all three texts', async () => {
  const writeText = vi.fn(async () => {}); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const container = mount(() => h(ConfirmationPanel, { title: 'Request sent', ...reference, ...copy })); container.querySelector('button')!.click();
  await vi.waitFor(() => expect(container.querySelector('[role=status]')!.textContent).toBe('Copied')); expect(writeText).toHaveBeenCalledWith('HW-1024');
  expect(mount(() => h(ConfirmationPanel, { title: 'Request sent', ...reference })).querySelector('button')).toBeNull(); expect(warn).not.toHaveBeenCalled();
  expect(mount(() => h(ConfirmationPanel, { title: 'Request sent', ...reference, copyLabel: 'Copy', copiedMessage: 'Copied' })).querySelector('button')).toBeNull();
  expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: ConfirmationPanel requires "failedMessage" when copyLabel is given/)]);
});

it('[cp-copy-alone] a panel without a reference has no copy button and asks for none of its texts', () => {
  const container = mount(() => h(ConfirmationPanel, { title: 'Request sent', copyLabel: 'Copy' }));
  expect(container.querySelector('button, .hw-confirmation-reference')).toBeNull(); expect(warn).not.toHaveBeenCalled();
});

it('[cp-missing-text] a missing title or half of the reference renders nothing in its place and warns once', () => {
  const container = mount(() => [h(ConfirmationPanel as never, { referenceLabel: 'Reference number' }), h(ConfirmationPanel as never, { referenceLabel: 'Reference number' })]);
  expect(container.querySelector('h1, .hw-confirmation-reference')).toBeNull(); expect(container.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  expect(messages()).toEqual([expect.stringMatching(/requires "title"/), expect.stringMatching(/requires "reference" when referenceLabel is given/)]);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  expect(mount(() => h(ConfirmationPanel, { title: ' ' })).querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  // The reference itself is never dropped.
  expect(html(mount(() => h(ConfirmationPanel, { title: 'Request sent', reference: 'HW-1024' })).querySelector('.hw-confirmation-reference')!)).toBe('<bdi class="hw-confirmation-reference-value">HW-1024</bdi>');
  expect(messages()).toHaveLength(3); expect(messages()[2]).toMatch(/requires "referenceLabel" when reference is given/);
});

it('[cp-name] an aria-label or aria-labelledby of the application replaces the reference to the heading', () => {
  const container = mount(() => [h(ConfirmationPanel, { title: 'One', 'aria-label': 'Own' }), h(ConfirmationPanel, { title: 'Two', 'aria-labelledby': 'page' })]);
  expect([...container.querySelectorAll('section')].map(section => [section.getAttribute('aria-label'), section.getAttribute('aria-labelledby')])).toEqual([['Own', null], [null, 'page']]);
});

it('[cp-rtl] an Arabic panel isolates the reference and sets no direction', () => {
  const container = mount(() => h('div', { dir: 'rtl' }, h(ConfirmationPanel, { title: 'تم إرسال الطلب', referenceLabel: 'رقم الطلب', reference: 'HW-1024' })));
  const line = container.querySelector('.hw-confirmation-reference')!; expect(line.textContent).toBe('رقم الطلب HW-1024'); expect(line.querySelector('bdi')!.textContent).toBe('HW-1024'); expect(container.querySelector('section')!.hasAttribute('dir')).toBe(false);
});

it('[cp-ssr] renders on the server and hydrates without a mismatch or a change of focus', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const panel = ref<{ focus(): void }>();
  const page = { render: () => h(ConfirmationPanel, { ref: panel, title: 'Request sent', ...reference, ...copy }, () => h('p', 'Next')) };
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(page)); const heading = container.querySelector('h1')!, id = heading.id;
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick();
  expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('h1')).toBe(heading); expect(heading.id).toBe(id); expect(document.activeElement).toBe(document.body);
  panel.value!.focus(); expect(document.activeElement).toBe(heading);
});
