import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const wide = '(min-width: 40rem)', palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
type Look = (typeof palettes)[number];
/** A complete, a wrong, the current and an upcoming step; `inside` puts the list into a StepProgress. */
function steps(attributes = '', inside = ''): HTMLElement[] {
  const step = (state: string, name: string) => `<li class="hw-step" data-state="${state}"${name.startsWith('<span') && state === 'current' ? ' aria-current="step"' : ''}>${name}<p class="hw-hint">About it</p></li>`;
  const list = `<ol class="hw-stepper" ${attributes}>${step('complete', '<button class="hw-step-trigger">Account</button>')}${step('error', '<span>Details</span>')}${step('current', '<span>Files</span>')}${step('upcoming', '<span>Send</span>')}</ol>`;
  document.body.innerHTML = inside ? `<div class="hw-stepper-responsive" ${inside}><hw-stepper>${list}</hw-stepper></div>` : list; return [...document.querySelectorAll('li')];
}
const forms = [['side by side', '', ''], ['below each other', 'data-orientation="vertical"', ''], ['names below', 'data-label-placement="bottom"', ''], ['in StepProgress', '', 'data-tone="primary"']] as const;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[stepper-orientation] the disc, the sign and the line of a complete step have one colour, the same in every form', () => {
    for (const [name, attributes, inside] of forms) {
      const [complete, wrong, current, upcoming] = steps(attributes, inside) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
      const disc = (step: Element) => [look.style(step, 'background-color', '::before'), look.style(step, 'border-color', '::before'), look.style(step, 'box-shadow', '::before'), look.style(step, 'inline-size', '::before'), look.style(step, 'content', '::before')], line = (step: Element) => look.style(step, 'background-color', '::after');
      expect(disc(complete), name).toEqual([look.token('color-primary-text'), look.token('color-primary-text'), '', '2rem', "''"]); expect(line(complete), name).toBe(look.token('color-primary-text'));
      expect(disc(wrong), name).toEqual([look.token('color-danger'), look.token('color-danger'), '', '2rem', "''"]); expect(line(wrong), name).toBe(look.token('color-border'));
      expect(disc(current), name).toEqual([look.token('color-primary'), look.token('color-primary'), 'none', '2rem', 'counter(hw-step)']); expect(line(current), name).toBe(look.token('color-border'));
      // The sign is cut out of its disc, so it has the colour of what is under the marker.
      const under = look.token(inside ? 'color-canvas' : 'color-surface');
      for (const [sign, on, least] of [[look.style(complete, 'background-color', '::before'), under, 4.5], [look.style(wrong, 'background-color', '::before'), under, 4.5], [look.style(current, 'color', '::before'), look.token('color-primary'), 4.5], [look.style(upcoming, 'border-color', '::before'), under, 3]] as const) expect(look.ratio(sign, on), `${name}: ${sign} on ${on}`).toBeGreaterThanOrEqual(least);
    }
  });

  it('[stepper-label-placement] the current name is strong and coloured, its description is as quiet as any other one', () => {
    for (const [name, attributes, inside] of forms) for (const [index, step] of steps(attributes, inside).entries()) {
      const hint = step.querySelector('p')!; expect([look.style(hint, 'color'), look.style(hint, 'font-weight'), look.style(hint, 'margin')], name).toEqual([look.token('color-text-muted'), '400', '0']);
      expect([look.style(step.firstElementChild!, 'color'), look.style(step.firstElementChild!, 'font-weight')], name).toEqual(index === 2 ? [look.token('color-primary-text'), '600'] : [look.token('color-text-muted'), index ? '' : 'inherit'].map((value, at) => at && value !== '600' ? expect.not.stringMatching(/600/) : value));
    }
  });

  it('[stepper-controls] a control has the look of the name, answers to the pointer in words that stand out, and its ring goes round the whole step', () => {
    const control = (state = '', current = '') => { document.body.innerHTML = `<ol class="hw-stepper"><li class="hw-step" data-state="${current ? 'error' : 'complete'}"><button class="hw-step-trigger" data-is="${state}" ${current}>Account</button></li></ol>`; return document.querySelector('button')!; };
    const read = (element: Element) => [look.style(element, 'color'), look.style(element, 'text-decoration'), look.style(element, 'cursor')];
    expect(read(control())).toEqual([look.token('color-text-muted'), 'none', 'pointer']); expect(read(control('hover'))).toEqual([look.token('color-primary-text'), 'underline', 'pointer']);
    // The step where the reader is: also with an error its name is the strong one, and a press on it does nothing.
    for (const state of ['', 'hover']) { const element = control(state, 'aria-current="step"'); expect([...read(element), look.style(element, 'font-weight')]).toEqual([look.token('color-primary-text'), 'none', 'default', '600']); }
    const focused = control('focus focus-visible'); expect(look.style(focused, 'outline-style')).toBe('none'); expect(['style', 'width', 'color'].map(part => look.style(focused, `outline-${part}`, '::after'))).toEqual(['solid', '2px', look.token('color-focus-contrast')]); expect([look.style(focused, 'position', '::after'), look.style(focused, 'inset-inline', '::after')]).toEqual(['absolute', '0']);
  });
});

/** How the steps stand: the direction of the list, the columns of a step, the place of its line, and whether the last one has a line. */
function layout(look: Look, attributes = '', inside = '') {
  const [first, , , last] = steps(attributes, inside) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  return { list: look.style(first.parentElement!, 'flex-direction'), line: look.style(first, 'position', '::after'), size: ['inline-size', 'block-size'].map(size => look.style(first, size, '::after')).join(' '), last: look.style(last, 'content', '::after') };
}
it('[stepper-orientation] steps stand below each other on a small screen, in StepProgress and where the application says so, with a line to the next one and none after the last', () => {
  const small = palettes[0]!, large = palette('dga', 'light', [wide]);
  const upright = { list: 'column', line: 'absolute', size: '2px ', last: '' }, across = { list: 'row', line: 'static', size: 'auto 2px', last: '' };
  for (const [name, attributes, inside] of forms) expect(layout(small, attributes, inside), name).toEqual(upright);
  expect(layout(large)).toEqual(across); expect(layout(large, 'data-orientation="vertical"')).toEqual(upright); expect(layout(large, '', 'data-display="list"')).toEqual(upright);
  // The placement of the names belongs to steps side by side, whose line then runs from marker to marker.
  expect(layout(large, 'data-orientation="vertical" data-label-placement="bottom"')).toEqual(upright); expect(layout(large, 'data-label-placement="bottom"', 'data-display="list"')).toEqual(upright);
  expect(layout(large, 'data-label-placement="bottom"')).toMatchObject({ list: 'row', line: 'absolute', last: '' });
});

it('[stepper-digits] a marker prints the number of the application, and a tick and an exclamation mark stay', () => {
  const marker = (state: string) => { document.body.innerHTML = `<ol class="hw-stepper"><li class="hw-step" data-state="${state}" data-hw-step-number="١"><span>Account</span></li></ol>`; return palettes[0]!.style(document.querySelector('li')!, 'content', '::before'); };
  expect(['upcoming', 'current', 'complete', 'error'].map(marker)).toEqual(['attr(data-hw-step-number)', 'attr(data-hw-step-number)', "''", "''"]);
});

it('[stepper-error] in forced colours a sign keeps its disc, every line is drawn, and the current step has the thick ring', () => {
  for (const media of [['(forced-colors: active)'], ['(forced-colors: active)', wide]]) for (const [name, attributes, inside] of [...forms, ['neutral', '', 'data-tone="neutral"']] as const) {
    const look = palette('dga', 'light', media), [complete, wrong, current, upcoming] = steps(attributes, inside) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    const read = (step: Element, pseudo: string) => [look.style(step, 'background-color', pseudo), look.style(step, 'forced-color-adjust', pseudo)];
    expect([read(complete, '::before'), read(wrong, '::before'), read(complete, '::after'), read(current, '::after')], name).toEqual(Array(4).fill(['CanvasText', 'none']));
    expect([look.style(current, 'border-width', '::before'), look.style(current, 'border-color', '::before'), look.style(upcoming, 'border-color', '::before')], name).toEqual(['3px', 'Highlight', 'CanvasText']);
  }
});
