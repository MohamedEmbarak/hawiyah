import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { placeText, stepProgressCases, stepTexts } from '../../core/test/fixtures/stepper.js';
import { createStepProgress, enhance } from '../src/index.js';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

const steps = [['details', 'Details'], ['documents', 'Documents'], ['review', 'Review'], ['send', 'Send']] as const;
const texts = 'data-hw-label="Application progress" data-hw-complete-label="Complete" data-hw-upcoming-label="Not started" data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}"';
/** The least markup an author writes: the list, the ring and an empty summary. */
const authored = (attributes = texts, current = '') => `<div class="hw-stepper-responsive" data-display="responsive" data-tone="primary" ${attributes}><ol class="hw-stepper">${steps.map(([value, label]) => `<li class="hw-step" data-hw-value="${value}"${value === current ? ' aria-current="step"' : ''}><span>${label}</span></li>`).join('')}</ol><div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div></div>`;
function setup(source = authored()) { document.body.innerHTML = source; return document.querySelector<HTMLElement>('.hw-stepper-responsive')!; }
/** The radial view: ring share, ring text and the lines of the summary. */
const radial = (root: Element) => { const ring = root.querySelector<HTMLElement>('.hw-stepper-ring')!; return [ring.style.getPropertyValue('--hw-step-progress'), ring.textContent, ...[...root.querySelector('.hw-stepper-summary')!.children].map(line => line.textContent)]; };

stepProgressCases(async ({ items = [], listens, current, activeIndex, describedby, orientation: _orientation, labelPlacement: _placement, ...options }) => {
  const chosen: string[] = [], about = describedby ? ` aria-describedby="${describedby}"` : '';
  const root = setup(`<div class="hw-stepper-responsive"><ol class="hw-stepper"${about}>${items.map(({ value, label, description, status, href, selectable }) => `<li class="hw-step" data-hw-value="${value}"${status ? ` data-status="${status}"` : ''}${selectable === undefined ? '' : ` data-hw-selectable="${selectable}"`}>${href ? `<a class="hw-step-trigger" href="${href}">${label}</a>` : `<span>${label}</span>`}${description ? `<p class="hw-hint">${description}</p>` : ''}</li>`).join('')}</ol><div class="hw-stepper-mobile" role="group"${about}><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div></div>`);
  const progress = createStepProgress(root, { ...stepTexts, getProgressLabel: placeText, ...options, current, activeIndex, onStepSelect: listens ? value => chosen.push(value) : undefined });
  return { root, chosen, act: async run => run(), go: async value => progress.setCurrent(value) };
});

it('[step-progress-complete] in the markup the end has a text of its own, and the previous step a template', () => {
  const root = setup(authored(`${texts} data-hw-progress-complete-label="All {total} steps are done" data-hw-previous-label="Before: {label}"`)); const progress = createStepProgress(root, { current: 'send' });
  expect(radial(root).slice(2)).toEqual(['Step 4 of 4', 'Send', 'Before: Review']); progress.setActiveIndex(4); expect(radial(root).slice(2)).toEqual(['All 4 steps are done']); progress.destroy();
  const own = createStepProgress(root, { activeIndex: 4, getProgressLabel: (position, total, complete) => `${position} ${total} ${complete}` }); expect(radial(root)[2]).toBe('4 4 true'); own.destroy();
});

it('[step-progress-context] the parts of the summary that the author wrote are filled and given back', () => {
  const root = setup(authored(`${texts} data-hw-previous-label="Before: {label}"`)); root.querySelector('[data-hw-value=documents]')!.insertAdjacentHTML('beforeend', '<p class="hw-hint">One PDF each</p>');
  root.querySelector('.hw-stepper-summary')!.innerHTML = '<p class="hw-stepper-position">…</p><strong>…</strong><p class="hw-stepper-description">…</p><p class="hw-stepper-previous">…</p><p class="hw-stepper-next">…</p>'; const before = root.cloneNode(true), lines = [...root.querySelector('.hw-stepper-summary')!.children];
  const progress = createStepProgress(root, { current: 'documents' }); expect([...root.querySelector('.hw-stepper-summary')!.children]).toEqual(lines); expect(lines.map(line => line.textContent)).toEqual(['Step 2 of 4', 'Documents', 'One PDF each', 'Before: Details', 'Next: Review']);
  progress.setCurrent('details'); expect(radial(root).slice(2)).toEqual(['Step 1 of 4', 'Details', 'Next: Documents']); progress.destroy(); expect(root.isEqualNode(before)).toBe(true);
});

it('[step-progress-controls] hw:change comes from the root of the component and once', () => {
  const root = setup(), heard: unknown[] = [], progress = createStepProgress(root, { current: 'review', onStepSelect: value => heard.push(value) }); document.body.addEventListener('hw:change', event => heard.push([(event.target as Element).className, (event as CustomEvent).detail]), { once: true });
  root.querySelector('button')!.click(); expect(heard).toEqual([['hw-stepper-responsive', { stepSelect: 'details' }], 'details']); expect(radial(root)[3]).toBe('Review'); progress.destroy(); expect(root.querySelector('button')).toBeNull();
});

it('[sp-markup] completes the authored markup to the documented one, both views with the same name', () => {
  const root = setup(); const progress = createStepProgress(root, { current: 'documents' });
  expect(root.querySelector('ol')!.getAttribute('aria-label')).toBe('Application progress');
  expect([...root.querySelectorAll('li')].map(step => [step.dataset.state, step.getAttribute('aria-current'), step.textContent])).toEqual([['complete', null, 'Details Complete'], ['current', 'step', 'Documents'], ['upcoming', null, 'Review Not started'], ['upcoming', null, 'Send Not started']]);
  expect(root.lastElementChild!.outerHTML).toBe('<div class="hw-stepper-mobile" role="group" aria-label="Application progress"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%;">2/4</span><div class="hw-stepper-summary"><p class="hw-stepper-position">Step 2 of 4</p><strong>Documents</strong><p class="hw-stepper-next">Next: Review</p></div></div>');
  expect(root.querySelector('[id], a, button, [tabindex]')).toBeNull(); expect(warn).not.toHaveBeenCalled(); progress.destroy();
});

it('[sp-state] setCurrent() and setActiveIndex() move both views together, from not started to complete', () => {
  const root = setup(); const progress = createStepProgress(root);
  expect([progress.current, progress.activeIndex]).toEqual([undefined, -1]); expect(radial(root)).toEqual(['0%', '0/4', 'Step 0 of 4', 'Next: Details']);
  progress.setCurrent('details'); expect(progress.current).toBe('details'); expect(radial(root)).toEqual(['25%', '1/4', 'Step 1 of 4', 'Details', 'Next: Documents']);
  progress.setCurrent('send'); expect(radial(root)).toEqual(['100%', '4/4', 'Step 4 of 4', 'Send']); expect(root.querySelector('[aria-current]')!.getAttribute('data-hw-value')).toBe('send');
  progress.setActiveIndex(4); expect([progress.current, progress.activeIndex]).toEqual([undefined, 4]); expect(radial(root)).toEqual(['100%', '4/4', 'Step 4 of 4']); expect(root.querySelectorAll('[data-state=complete]')).toHaveLength(4);
  progress.setCurrent('review'); expect(radial(root)).toEqual(['75%', '3/4', 'Step 3 of 4', 'Review', 'Next: Send']);
  progress.setCurrent('unknown'); expect(progress.activeIndex).toBe(-1); expect(root.querySelector('[aria-current]')).toBeNull(); progress.destroy();
});

it('[sp-authored] without an option the step marked aria-current is current, and refresh() reads added steps', () => {
  const root = setup(authored(texts, 'review')); const progress = createStepProgress(root); expect(progress.current).toBe('review');
  root.querySelector('ol')!.insertAdjacentHTML('beforeend', '<li class="hw-step" data-hw-value="pay"><span>Pay</span></li>'); progress.refresh();
  expect(radial(root)).toEqual(['60%', '3/5', 'Step 3 of 5', 'Review', 'Next: Send']); progress.destroy(); expect(root.querySelector('[data-hw-value=pay]')!.hasAttribute('data-state')).toBe(false);
});

it('[sp-status] with explicit statuses and no current step, both views agree: no step is current and the next one is the first open step', () => {
  const root = setup(); root.querySelectorAll('li').forEach((step, index) => { step.dataset.status = index < 2 ? 'complete' : 'upcoming'; });
  const progress = createStepProgress(root); expect(progress.current).toBeUndefined();
  expect(root.querySelector('[aria-current]')).toBeNull(); expect(radial(root)).toEqual(['50%', '2/4', 'Step 2 of 4', 'Next: Review']); progress.destroy();
});

it('[sp-format] the options win over the attributes, and formatValue prints the numbers of the ring', () => {
  const root = setup(); const progress = createStepProgress(root, { activeIndex: 1, current: 'send', label: 'Own', getProgressLabel: (position, total) => `${position} / ${total}`, getNextLabel: item => `Then ${item.value}`, formatValue: value => `#${value}` });
  expect(radial(root)).toEqual(['50%', '#2/#4', '2 / 4', 'Documents', 'Then review']); expect([...root.querySelectorAll('[aria-label]')].map(element => element.getAttribute('aria-label'))).toEqual(['Own', 'Own']); progress.destroy();
});

it('[sp-name] names written in the markup are kept', () => {
  const root = setup(authored(texts.replace('data-hw-label="Application progress"', ''))); root.querySelector('ol')!.setAttribute('aria-labelledby', 'heading'); root.querySelector('.hw-stepper-mobile')!.setAttribute('aria-labelledby', 'heading');
  const progress = createStepProgress(root); expect(root.querySelector('[aria-label]')).toBeNull(); expect(warn).not.toHaveBeenCalled(); progress.destroy();
});

it('[sp-missing-text] a missing text renders nothing in its place and warns once, under the name of this component and not of the Stepper inside it', () => {
  const root = setup(authored('')); const progress = createStepProgress(root, { current: 'documents' }); progress.setCurrent('review');
  expect(root.querySelector('[aria-label], .hw-sr-only, p')).toBeNull(); expect(radial(root)).toEqual(['75%', '3/4', 'Review']);
  const reported = warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
  expect(reported.map((message: string) => /^Hawiyah: (\w+ requires "\w+")/.exec(message)?.[1]).sort()).toEqual(['completeLabel', 'getProgressLabel', 'label', 'upcomingLabel'].map(name => `StepProgress requires "${name}"`)); progress.destroy();
});

it('[sp-cleanup] [sp-rtl] enhance() fills the Arabic server markup, and cleanup restores it so that it can be enhanced again', () => {
  const root = setup('<div dir="rtl" class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-hw-label="تقدم الطلب" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ" data-hw-progress-label="الخطوة {position} من {total}" data-hw-next-label="التالي: {label}"><ol class="hw-stepper"><li class="hw-step" data-hw-value="a" aria-current="step"><span>البيانات</span></li><li class="hw-step" data-hw-value="b"><span>المراجعة</span></li></ol>'
    + '<div class="hw-stepper-mobile" role="group"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 10%">…</span><div class="hw-stepper-summary"><p class="hw-stepper-position">…</p><strong>…</strong><p class="hw-stepper-next">…</p></div></div></div>');
  const before = root.cloneNode(true); const line = root.querySelector('.hw-stepper-position');
  for (let turn = 1; turn <= 2; turn++) {
    const cleanup = enhance(document.body); expect(radial(root)).toEqual(['50%', '1/2', 'الخطوة 1 من 2', 'البيانات', 'التالي: المراجعة']); expect(root.querySelector('.hw-stepper-position')).toBe(line);
    cleanup(); expect(root.isEqualNode(before)).toBe(true);
  }
  const progress = createStepProgress(root); progress.setCurrent('b'); expect(root.querySelector('.hw-stepper-next')).toBeNull();
  progress.destroy(); progress.destroy(); progress.setCurrent('a'); progress.refresh(); expect(root.isEqualNode(before)).toBe(true); expect(warn).not.toHaveBeenCalled();
});

it('[sp-label] a step written as plain text, or with a hint, is named by its own label and not by the state text or the hint', () => {
  const root = setup(authored()); root.querySelector('ol')!.innerHTML = '<li class="hw-step" data-hw-value="a">Details<p class="hw-hint">Your data</p></li><li class="hw-step" data-hw-value="b">Review</li>';
  const progress = createStepProgress(root, { current: 'a' }); expect(radial(root)).toEqual(['50%', '1/2', 'Step 1 of 2', 'Details', 'Your data', 'Next: Review']);
  progress.setCurrent('b'); expect(radial(root)).toEqual(['100%', '2/2', 'Step 2 of 2', 'Review']); progress.destroy();
});

it('[sp-refresh] refresh() keeps the current step when a step is added before it', () => {
  const root = setup(); const progress = createStepProgress(root, { current: 'documents' });
  root.querySelector('ol')!.insertAdjacentHTML('afterbegin', '<li class="hw-step" data-hw-value="terms"><span>Terms</span></li>'); progress.refresh();
  expect(progress.current).toBe('documents'); expect(root.querySelector('[aria-current]')!.getAttribute('data-hw-value')).toBe('documents'); expect(radial(root)).toEqual(['60%', '3/5', 'Step 3 of 5', 'Documents', 'Next: Review']);
  // All steps stay complete when one of them is removed.
  progress.setActiveIndex(5); root.querySelector('li')!.remove(); progress.refresh(); expect(radial(root)).toEqual(['100%', '4/4', 'Step 4 of 4']); progress.destroy();
});
