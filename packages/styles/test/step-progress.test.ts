import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { cascade, sheet } from './cascade.js';

// The sheets with stepper rules, in the order of styles.css.
const css = ['components.css', 'dga.css', 'stepper.css', 'step-progress.css'].map(sheet).join('\n');
const below60 = ['(max-width: 59.999rem)'], below40 = [...below60, '(max-width: 40rem)'];
afterEach(() => { document.body.replaceChildren(); });
/** Which of the two views is displayed. */
function shown(attributes: string, media: readonly string[]) {
  // Angular renders its hw-stepper host around the list.
  document.body.innerHTML = `<div class="hw-stepper-responsive" ${attributes}><hw-stepper><ol class="hw-stepper"></ol></hw-stepper><div class="hw-stepper-mobile" role="group"></div></div>`;
  return ['ol', '[role=group]'].filter(selector => cascade(css, document.querySelector(selector)!, 'display', media) !== 'none');
}

it('[sp-display] exactly one view is displayed at any width, so the name is announced once', () => {
  for (const media of [[], below60, below40]) {
    expect(shown('data-display="responsive"', media)).toEqual([media.length ? '[role=group]' : 'ol']);
    expect(shown('data-display="radial"', media)).toEqual(['[role=group]']);
    expect(shown('data-display="list"', media)).toEqual(['ol']);
    // Pages that write these classes by hand keep the switch by width.
    expect(shown('', media)).toEqual([media.length ? '[role=group]' : 'ol']);
  }
});

it('[sp-ring] no stop of a conic gradient is a min(), a max() or a clamp(): WebKit takes such a stop as 100%, so the ring was full at every step', () => {
  // A stop below 0% or above 100% needs no limit: it draws an empty or a full ring in every browser.
  const gradients = readdirSync(resolve(import.meta.dirname, '../src')).filter(name => name.endsWith('.css')).flatMap(name => [...sheet(name).matchAll(/conic-gradient\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g)].map(([gradient]) => gradient));
  expect(gradients.length).toBeGreaterThan(0); expect(gradients.filter(gradient => /\b(?:min|max|clamp)\(/.test(gradient))).toEqual([]);
});

it('[sp-connector] the list view keeps the line between its steps on a narrow screen', () => {
  document.body.innerHTML = '<div class="hw-stepper-responsive" data-display="list"><ol class="hw-stepper"><li class="hw-step"><i></i></li><li class="hw-step"><i></i></li></ol></div>';
  // An element, which weighs as much, stands for the ::after of a step.
  const [between, last] = [...document.querySelectorAll('i')].map(line => cascade(css.replace(/::after/g, ' > i'), line, 'display', below40)); expect(between).toBe('block'); expect(last).toBeUndefined();
});

it('[sp-tone] the neutral tone replaces every brand colour of the markers, the lines and the ring', () => {
  const [steps, ring] = [...sheet('step-progress.css').matchAll(/\[data-tone='neutral'\][^{]*\{([^}]*)\}/g)].map(([, body]) => [...body!.matchAll(/(--hw-[\w-]+):/g)].map(([, name]) => name));
  // The hooks of stepper.css whose default is a brand colour; the halo of the current step is off in this layout.
  const brand = [...new Set([...sheet('stepper.css').matchAll(/var\((--hw-step-[\w-]+), [^;]*-primary/g)].map(([, name]) => name))].filter(name => name !== '--hw-step-current-ring');
  expect(brand).toHaveLength(8); expect([...steps!].sort()).toEqual(brand.sort());
  expect(ring).toEqual(['--hw-color-primary']); expect(sheet('dga.css')).toMatch(/\.hw-stepper-ring::before \{[^}]*conic-gradient\(var\(--hw-color-primary\)/);
});
