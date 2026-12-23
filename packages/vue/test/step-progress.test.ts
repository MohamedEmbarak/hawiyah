import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, ref } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { placeText, stepProgressCases, stepTexts } from '../../core/test/fixtures/stepper.js';
import { StepProgress } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const items = [{ value: 'details', label: 'Details' }, { value: 'documents', label: 'Documents' }, { value: 'review', label: 'Review' }, { value: 'send', label: 'Send' }];
const texts = { label: 'Application progress', completeLabel: 'Complete', upcomingLabel: 'Not started', getProgressLabel: (position: number, total: number) => `Step ${position} of ${total}`, getNextLabel: (item: { label: string }) => `Next: ${item.label}` };
const { label: _label, ...unnamed } = texts;
const markup = '<div class="hw-stepper-responsive" data-display="responsive" data-tone="primary"><ol class="hw-stepper" aria-label="Application progress">'
  + '<li class="hw-step" data-state="complete"><span>Details</span><span class="hw-sr-only" data-hw-step-status=""> Complete</span></li><li class="hw-step" data-state="current" aria-current="step"><span>Documents</span></li>'
  + '<li class="hw-step" data-state="upcoming"><span>Review</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li><li class="hw-step" data-state="upcoming"><span>Send</span><span class="hw-sr-only" data-hw-step-status=""> Not started</span></li></ol>'
  + '<div class="hw-stepper-mobile" role="group" aria-label="Application progress"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%;">2/4</span>'
  + '<div class="hw-stepper-summary"><p class="hw-stepper-position">Step 2 of 4</p><strong>Documents</strong><p class="hw-stepper-next">Next: Review</p></div></div></div>';
/** Attributes in name order: their order is not part of the contract, nor are the comments Vue leaves for absent children. */
const normal = (source: string) => { const holder = document.createElement('template'); holder.innerHTML = source.replace(/<!--.*?-->/g, ''); for (const element of holder.content.querySelectorAll('*')) { const attributes = [...element.attributes].map(({ name, value }) => [name, value] as const).sort(([a], [b]) => a < b ? -1 : 1); for (const [name] of attributes) element.removeAttribute(name); for (const [name, value] of attributes) element.setAttribute(name, value); } return holder.innerHTML; };
/** The radial view: ring share, ring text and the lines of the summary. */
const radial = (container: Element) => { const ring = container.querySelector<HTMLElement>('.hw-stepper-ring')!; return [ring.style.getPropertyValue('--hw-step-progress'), ring.textContent, ...[...container.querySelector('.hw-stepper-summary')!.children].map(line => line.textContent)]; };

stepProgressCases(async ({ items: steps = [], listens, describedby, current: first, ...props }) => {
  const chosen: string[] = [], current = ref(first);
  const container = mount(() => h(StepProgress, { ...stepTexts, getProgressLabel: placeText, items: steps, ...props, current: current.value, 'aria-describedby': describedby, ...listens && { onStepSelect: (value: string) => { chosen.push(value); } } }));
  return { root: container.firstElementChild!, chosen, act: async run => { run(); await nextTick(); }, go: async value => { current.value = value; await nextTick(); } };
});

it('[sp-markup] renders the Stepper list and the radial view of the same steps, both with the same name', () => {
  const container = mount(() => h(StepProgress, { ...texts, items, current: 'documents' }));
  expect(normal(container.innerHTML)).toBe(normal(markup)); expect(warn).not.toHaveBeenCalled();
});

it('[sp-root] passes class and native attributes to the root and adds no id and no tab stop', () => {
  const root = mount(() => h(StepProgress, { ...texts, class: 'own', id: 'progress', items, current: 'documents', display: 'radial', tone: 'neutral' })).firstElementChild as HTMLElement;
  expect([[...root.classList].sort(), root.id, root.dataset.display, root.dataset.tone]).toEqual([['hw-stepper-responsive', 'own'], 'progress', 'radial', 'neutral']);
  expect(root.querySelector('[id], a, button, [tabindex]')).toBeNull();
});

it('[sp-state] the ring, the position and the next step follow the current step, from not started to complete', async () => {
  const state = ref<{ current?: string; activeIndex?: number }>({}); const container = mount(() => h(StepProgress, { ...texts, items, ...state.value }));
  const set = async (next: typeof state.value) => { state.value = next; await nextTick(); };
  expect(radial(container)).toEqual(['0%', '0/4', 'Step 0 of 4', 'Next: Details']); expect(container.querySelector('[aria-current]')).toBeNull();
  await set({ current: 'details' }); expect(radial(container)).toEqual(['25%', '1/4', 'Step 1 of 4', 'Details', 'Next: Documents']);
  await set({ current: 'details', activeIndex: 3 }); expect(radial(container)).toEqual(['100%', '4/4', 'Step 4 of 4', 'Send']);
  expect(container.querySelector('[aria-current]')!.textContent).toBe('Send');
  await set({ activeIndex: 4 }); expect(radial(container)).toEqual(['100%', '4/4', 'Step 4 of 4']); expect(container.querySelectorAll('[data-state=complete]')).toHaveLength(4);
});

it('[sp-status] with explicit statuses and no current step, both views agree: no step is current and the next one is the first open step', () => {
  const container = mount(() => h(StepProgress, { ...texts, items: items.map((item, index) => ({ ...item, status: index < 2 ? 'complete' as const : 'upcoming' as const })) }));
  expect(container.querySelector('[aria-current]')).toBeNull(); expect(radial(container)).toEqual(['50%', '2/4', 'Step 2 of 4', 'Next: Review']);
});

it('[sp-format] formatValue prints the numbers of the ring; without getNextLabel no next line is rendered', () => {
  const container = mount(() => h(StepProgress, { ...texts, getNextLabel: undefined, formatValue: (value: number) => `#${value}`, items, current: 'documents' }));
  expect(radial(container)).toEqual(['50%', '#2/#4', 'Step 2 of 4', 'Documents']);
});

it('[sp-name] an aria-label or aria-labelledby of the application names both views and does not stay on the root', () => {
  const container = mount(() => [h(StepProgress, { ...unnamed, 'aria-label': 'Own', items }), h(StepProgress, { ...unnamed, 'aria-labelledby': 'heading', items })]);
  const names = [...container.querySelectorAll('.hw-stepper-responsive')].map(root => [root, root.querySelector('ol')!, root.querySelector('[role=group]')!].map(element => element.getAttribute('aria-label') ?? element.getAttribute('aria-labelledby')));
  expect(names).toEqual([[null, 'Own', 'Own'], [null, 'heading', 'heading']]); expect(warn).not.toHaveBeenCalled();
});

it('[sp-missing-text] a missing text renders nothing in its place and warns once, under the name of this component and not of the Stepper inside it', async () => {
  const current = ref('documents'); const container = mount(() => h(StepProgress as never, { items, current: current.value })); current.value = 'review'; await nextTick();
  expect(container.querySelector('[aria-label], .hw-sr-only, p')).toBeNull(); expect(radial(container)).toEqual(['75%', '3/4', 'Review']);
  const reported = warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
  expect(reported.map((message: string) => /^Hawiyah: (\w+ requires "\w+")/.exec(message)?.[1]).sort()).toEqual(['completeLabel', 'getProgressLabel', 'label', 'upcomingLabel'].map(name => `StepProgress requires "${name}"`));
});

it('[sp-rtl] Arabic texts are printed as given and no direction is set', () => {
  const container = mount(() => h('div', { dir: 'rtl' }, h(StepProgress, { label: 'تقدم الطلب', completeLabel: 'مكتملة', upcomingLabel: 'لم تبدأ', getProgressLabel: (position, total) => `الخطوة ${position} من ${total}`, getNextLabel: item => `التالي: ${item.label}`, items: [{ value: 'a', label: 'البيانات' }, { value: 'b', label: 'المراجعة' }], current: 'a' })));
  expect(radial(container)).toEqual(['50%', '1/2', 'الخطوة 1 من 2', 'البيانات', 'التالي: المراجعة']); expect(container.querySelector('[role=group]')!.getAttribute('aria-label')).toBe('تقدم الطلب'); expect(container.querySelector('div > div [dir]')).toBeNull(); expect(warn).not.toHaveBeenCalled();
});

it('[sp-ssr] renders on the server and hydrates without a mismatch', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}); const current = ref('details');
  const page = { render: () => h(StepProgress, { ...texts, items: items.slice(0, 3), current: current.value }) };
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(page)); const ring = container.querySelector('.hw-stepper-ring')!;
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick();
  expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('.hw-stepper-ring')).toBe(ring);
  current.value = 'documents'; await nextTick(); expect(ring.textContent).toBe('2/3');
});
