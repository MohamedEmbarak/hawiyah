import { act, createRef, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { ConfirmationPanel } from './src/index.js';
import type { ConfirmationPanelHandle } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}
const Untyped = ConfirmationPanel as unknown as (props: Record<string, unknown>) => ReactNode;
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message));
const reference = { referenceLabel: 'Reference number', reference: 'HW-1024' };
const copy = { copyLabel: 'Copy the reference number', copiedMessage: 'Copied', failedMessage: 'Copy failed' };
const copyMarkup = '<span class="hw-copy" data-state="idle"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="Copy the reference number"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span></span>';
const markup = '<section id="sent" class="hw-confirmation" data-tone="success" aria-labelledby="sent-title"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>'
  + '<h1 class="hw-confirmation-title" id="sent-title" tabindex="-1">Request sent</h1><p class="hw-confirmation-description">We sent a copy to your email.</p>'
  + `<p class="hw-confirmation-reference"><span>Reference number</span> <bdi class="hw-confirmation-reference-value">HW-1024</bdi>${copyMarkup}</p>`
  + '<div class="hw-confirmation-content"><p>We reply within three days.</p></div><div class="hw-confirmation-actions"><a href="/requests">My requests</a></div></section>';

it('[cp-markup] renders the documented section, named by its heading', async () => {
  const { container } = await mount(<ConfirmationPanel id="sent" title="Request sent" description="We sent a copy to your email." {...reference} {...copy} actions={<a href="/requests">My requests</a>}><p>We reply within three days.</p></ConfirmationPanel>);
  expect(container.innerHTML).toBe(markup); expect(warn).not.toHaveBeenCalled();
});

it('[cp-optional] renders only what is given: the title alone needs no other region', async () => {
  const { container } = await mount(<ConfirmationPanel title="Request sent" headingLevel={2} className="own" actions={false}>{null}</ConfirmationPanel>);
  const section = container.querySelector('section')!;
  expect(section.className).toBe('hw-confirmation own'); expect([...section.children].map(child => child.localName)).toEqual(['span', 'h2']); expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')!.id);
});

it('[cp-tone] the tone sets data-tone and the decorative icon', async () => {
  const { container, render } = await mount(<ConfirmationPanel title="Received" tone="info" />);
  const shown = () => [container.querySelector('section')!.dataset.tone, container.querySelector<HTMLElement>('.hw-icon')!.dataset.icon];
  expect(shown()).toEqual(['info', 'information-circle']); await render(<ConfirmationPanel title="Received" tone="warning" />); expect(shown()).toEqual(['warning', 'alert-02']);
});

it('[cp-focus] takes no focus by itself; focus() moves it to the heading, which is outside the tab order', async () => {
  const ref = createRef<ConfirmationPanelHandle>(); const { container } = await mount(<ConfirmationPanel ref={ref} title="Request sent" />);
  expect(document.activeElement).toBe(document.body); ref.current!.focus();
  expect(document.activeElement).toBe(container.querySelector('h1')); expect(container.querySelector('h1')!.tabIndex).toBe(-1); expect(ref.current!.element).toBe(container.querySelector('section'));
});

it('[cp-copy] the button copies the reference and reports in its own status; it needs all three texts', async () => {
  const writeText = vi.fn(async () => {}); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  const { container, render } = await mount(<ConfirmationPanel title="Request sent" {...reference} {...copy} />);
  await act(async () => { container.querySelector('button')!.click(); });
  expect(writeText).toHaveBeenCalledWith('HW-1024'); expect(container.querySelector('[role=status]')!.textContent).toBe('Copied');
  await render(<ConfirmationPanel title="Request sent" {...reference} />); expect(container.querySelector('button')).toBeNull(); expect(warn).not.toHaveBeenCalled();
  await render(<Untyped title="Request sent" {...reference} copyLabel="Copy" copiedMessage="Copied" />); expect(container.querySelector('button')).toBeNull();
  expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: ConfirmationPanel requires "failedMessage" when copyLabel is given/)]);
});

it('[cp-copy-alone] a panel without a reference has no copy button and asks for none of its texts', async () => {
  const { container } = await mount(<Untyped title="Request sent" copyLabel="Copy" />);
  expect(container.querySelector('button, .hw-confirmation-reference')).toBeNull(); expect(warn).not.toHaveBeenCalled();
});

it('[cp-missing-text] a missing title or half of the reference renders nothing in its place and warns once', async () => {
  const { container, render } = await mount(<Untyped referenceLabel="Reference number" />); await render(<Untyped referenceLabel="Reference number" />);
  expect(container.querySelector('h1, .hw-confirmation-reference')).toBeNull(); expect(container.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  expect(messages()).toEqual([expect.stringMatching(/requires "title"/), expect.stringMatching(/requires "reference" when referenceLabel is given/)]);
  // A blank title is a missing one: the section refers to no heading that does not exist.
  await render(<Untyped title=" " />); expect(container.querySelector('section')!.hasAttribute('aria-labelledby')).toBe(false);
  // The reference itself is never dropped.
  await render(<Untyped title="Request sent" reference="HW-1024" />); expect(container.querySelector('.hw-confirmation-reference')!.innerHTML).toBe('<bdi class="hw-confirmation-reference-value">HW-1024</bdi>');
  expect(messages()).toHaveLength(3); expect(messages()[2]).toMatch(/requires "referenceLabel" when reference is given/);
});

it('[cp-name] an aria-label or aria-labelledby of the application replaces the reference to the heading', async () => {
  const { container } = await mount(<><ConfirmationPanel title="One" aria-label="Own" /><ConfirmationPanel title="Two" aria-labelledby="page" /></>);
  expect([...container.querySelectorAll('section')].map(section => [section.getAttribute('aria-label'), section.getAttribute('aria-labelledby')])).toEqual([['Own', null], [null, 'page']]);
});

it('[cp-rtl] an Arabic panel isolates the reference and sets no direction', async () => {
  const { container } = await mount(<div dir="rtl"><ConfirmationPanel title="تم إرسال الطلب" referenceLabel="رقم الطلب" reference="HW-1024" /></div>);
  const line = container.querySelector('.hw-confirmation-reference')!; expect(line.textContent).toBe('رقم الطلب HW-1024'); expect(line.querySelector('bdi')!.textContent).toBe('HW-1024'); expect(container.querySelector('section')!.hasAttribute('dir')).toBe(false);
});

it('[cp-ssr] renders on the server and hydrates without a mismatch or a change of focus', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const recovered = vi.fn(); const ref = createRef<ConfirmationPanelHandle>();
  const page = <StrictMode><ConfirmationPanel ref={ref} title="Request sent" {...reference} {...copy}><p>Next</p></ConfirmationPanel></StrictMode>;
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(page); const heading = container.querySelector('h1')!, id = heading.id;
  await act(async () => { roots.push(hydrateRoot(container, page, { onRecoverableError: recovered })); });
  expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('h1')).toBe(heading); expect(heading.id).toBe(id); expect(document.activeElement).toBe(document.body);
  ref.current!.focus(); expect(document.activeElement).toBe(heading);
});
