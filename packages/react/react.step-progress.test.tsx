import { act, createRef, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { placeText, stepProgressCases, stepTexts, type StepsProps } from '../core/test/fixtures/stepper.js';
import { StepProgress } from './src/index.js';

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
const items = [{ value: 'details', label: 'Details' }, { value: 'documents', label: 'Documents' }, { value: 'review', label: 'Review' }, { value: 'send', label: 'Send' }];
const texts = { label: 'Application progress', completeLabel: 'Complete', upcomingLabel: 'Not started', getProgressLabel: (position: number, total: number) => `Step ${position} of ${total}`, getNextLabel: (item: { label: string }) => `Next: ${item.label}` };
const markup = '<div class="hw-stepper-responsive" data-display="responsive" data-tone="primary"><ol aria-label="Application progress" class="hw-stepper">'
  + '<li class="hw-step" data-state="complete"><span>Details</span><span class="hw-sr-only" data-hw-step-status=""> Complete</span></li><li class="hw-step" data-state="current" aria-current="step"><span>Documents</span></li>'
  + '<li class="hw-step" data-state="upcoming"><span>Review</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li><li class="hw-step" data-state="upcoming"><span>Send</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li></ol>'
  + '<div class="hw-stepper-mobile" role="group" aria-label="Application progress"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%;">2/4</span>'
  + '<div class="hw-stepper-summary"><p class="hw-stepper-position">Step 2 of 4</p><strong>Documents</strong><p class="hw-stepper-next">Next: Review</p></div></div></div>';
/** The radial view: ring share, ring text and the lines of the summary. */
const radial = (container: Element) => { const ring = container.querySelector<HTMLElement>('.hw-stepper-ring')!; return [ring.style.getPropertyValue('--hw-step-progress'), ring.textContent, ...[...container.querySelector('.hw-stepper-summary')!.children].map(line => line.textContent)]; };

stepProgressCases(async ({ items: steps = [], listens, describedby, ...props }) => {
  const chosen: string[] = [], node = (next: Partial<StepsProps>) => <StepProgress {...stepTexts} getProgressLabel={placeText} items={steps} {...props} {...next} aria-describedby={describedby} onStepSelect={listens ? value => chosen.push(value) : undefined} />;
  const { container, render } = await mount(node({}));
  return { root: container.firstElementChild!, chosen, act: run => act(async () => run()), go: current => render(node({ current })) };
});

it('[sp-markup] renders the Stepper list and the radial view of the same steps, both with the same name', async () => {
  const { container } = await mount(<StepProgress {...texts} items={items} current="documents" />);
  expect(container.innerHTML).toBe(markup); expect(warn).not.toHaveBeenCalled();
});

it('[sp-root] passes className, native attributes and ref to the root and adds no id and no tab stop', async () => {
  const ref = createRef<HTMLDivElement>(); const { container } = await mount(<StepProgress {...texts} ref={ref} className="own" id="progress" items={items} current="documents" display="radial" tone="neutral" />);
  const root = container.firstElementChild as HTMLElement;
  expect([root.className, root.id, root.dataset.display, root.dataset.tone]).toEqual(['hw-stepper-responsive own', 'progress', 'radial', 'neutral']); expect(ref.current).toBe(root);
  expect(root.querySelector('[id], a, button, [tabindex]')).toBeNull();
});

it('[sp-state] the ring, the position and the next step follow the current step, from not started to complete', async () => {
  const { container, render } = await mount(<StepProgress {...texts} items={items} />);
  expect(radial(container)).toEqual(['0%', '0/4', 'Step 0 of 4', 'Next: Details']); expect(container.querySelector('[aria-current]')).toBeNull();
  await render(<StepProgress {...texts} items={items} current="details" />); expect(radial(container)).toEqual(['25%', '1/4', 'Step 1 of 4', 'Details', 'Next: Documents']);
  await render(<StepProgress {...texts} items={items} current="details" activeIndex={3} />); expect(radial(container)).toEqual(['100%', '4/4', 'Step 4 of 4', 'Send']);
  expect(container.querySelector('[aria-current]')!.textContent).toBe('Send');
  await render(<StepProgress {...texts} items={items} activeIndex={4} />); expect(radial(container)).toEqual(['100%', '4/4', 'Step 4 of 4']); expect(container.querySelectorAll('[data-state=complete]')).toHaveLength(4);
});

it('[sp-status] with explicit statuses and no current step, both views agree: no step is current and the next one is the first open step', async () => {
  const { container } = await mount(<StepProgress {...texts} items={items.map((item, index) => ({ ...item, status: index < 2 ? 'complete' as const : 'upcoming' as const }))} />);
  expect(container.querySelector('[aria-current]')).toBeNull(); expect(radial(container)).toEqual(['50%', '2/4', 'Step 2 of 4', 'Next: Review']);
});

it('[sp-format] formatValue prints the numbers of the ring; without getNextLabel no next line is rendered', async () => {
  const { container } = await mount(<StepProgress {...texts} getNextLabel={undefined} formatValue={value => `#${value}`} items={items} current="documents" />);
  expect(radial(container)).toEqual(['50%', '#2/#4', 'Step 2 of 4', 'Documents']);
});

it('[sp-name] an aria-label or aria-labelledby of the application names both views and does not stay on the root', async () => {
  const { container } = await mount(<><StepProgress {...texts} label={undefined} aria-label="Own" items={items} /><StepProgress {...texts} label={undefined} aria-labelledby="heading" items={items} /></>);
  const names = [...container.querySelectorAll('.hw-stepper-responsive')].map(root => [root, root.querySelector('ol')!, root.querySelector('[role=group]')!].map(element => element.getAttribute('aria-label') ?? element.getAttribute('aria-labelledby')));
  expect(names).toEqual([[null, 'Own', 'Own'], [null, 'heading', 'heading']]); expect(warn).not.toHaveBeenCalled();
});

it('[sp-missing-text] a missing text renders nothing in its place and warns once, under the name of this component and not of the Stepper inside it', async () => {
  const Untyped = StepProgress as unknown as (props: Record<string, unknown>) => ReactNode;
  const { container, render } = await mount(<Untyped items={items} current="documents" />); await render(<Untyped items={items} current="review" />);
  expect(container.querySelector('[aria-label], .hw-sr-only, p')).toBeNull(); expect(radial(container)).toEqual(['75%', '3/4', 'Review']);
  const reported = warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
  expect(reported.map((message: string) => /^Hawiyah: (\w+ requires "\w+")/.exec(message)?.[1]).sort()).toEqual(['completeLabel', 'getProgressLabel', 'label', 'upcomingLabel'].map(name => `StepProgress requires "${name}"`));
});

it('[sp-rtl] Arabic texts are printed as given and no direction is set', async () => {
  const { container } = await mount(<div dir="rtl"><StepProgress label="تقدم الطلب" completeLabel="مكتملة" upcomingLabel="لم تبدأ" getProgressLabel={(position, total) => `الخطوة ${position} من ${total}`} getNextLabel={item => `التالي: ${item.label}`} items={[{ value: 'a', label: 'البيانات' }, { value: 'b', label: 'المراجعة' }]} current="a" /></div>);
  expect(radial(container)).toEqual(['50%', '1/2', 'الخطوة 1 من 2', 'البيانات', 'التالي: المراجعة']); expect(container.querySelector('[role=group]')!.getAttribute('aria-label')).toBe('تقدم الطلب'); expect(container.querySelector('div > div [dir]')).toBeNull(); expect(warn).not.toHaveBeenCalled();
});

it('[sp-ssr] renders on the server and hydrates without a mismatch', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const recovered = vi.fn();
  const page = (current: string) => <StrictMode><StepProgress {...texts} items={items.slice(0, 3)} current={current} /></StrictMode>;
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(page('details')); const ring = container.querySelector('.hw-stepper-ring')!;
  let root!: ReturnType<typeof hydrateRoot>; await act(async () => { root = hydrateRoot(container, page('details'), { onRecoverableError: recovered }); roots.push(root); });
  expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('.hw-stepper-ring')).toBe(ring);
  await act(() => root.render(page('documents'))); expect(ring.textContent).toBe('2/3');
});
