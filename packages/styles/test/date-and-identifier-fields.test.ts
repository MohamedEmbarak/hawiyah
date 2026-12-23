import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { birthDate, birthDateMarkup } from '../../core/test/fixtures/field-markup.js';
import { sheet } from './cascade';

const source = (path: string) => readFileSync(resolve(__dirname, '..', path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const dates = source('src/components/date-fields.css'), identifier = source('src/components/identifier-field.css'), tokens = source('../tokens/dist/tokens.css');
const rules = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector!.trim(), body: body! }));
afterEach(() => document.body.replaceChildren());

describe('date-fields.css and identifier-field.css', () => {
  it('marks the inputs of a group with an error of the application, and leaves a disabled group as a disabled input is', () => {
    document.body.innerHTML = birthDateMarkup; const group = document.querySelector('fieldset')!, day = group.querySelector('input')!;
    const danger = rules(dates).filter(rule => rule.body.includes('border-color: var(--hw-color-danger)')); expect(danger).toHaveLength(1);
    const marked = () => danger.some(rule => day.matches(rule.selector));
    expect(marked()).toBe(false); group.setAttribute('aria-invalid', 'true'); expect(marked()).toBe(true); group.disabled = true; expect(marked()).toBe(false);
  });
  it('shows the error without color in forced colors', () => {
    const [forced] = rules(dates.slice(dates.indexOf('@media (forced-colors: active)')).replace(/^[^{]*\{/, '')); expect(forced!.body).toContain('border-style: dashed;'); expect(forced!.body).toContain('background-image: none;');
    // The rule for every mode must not outweigh it, or its colored line stays.
    const weight = (selector: string) => (selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').match(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g) ?? []).length;
    for (const rule of rules(dates.slice(0, dates.indexOf('@media (forced-colors: active)')))) if (rule.body.includes('background-image')) expect(weight(rule.selector)).toBeLessThanOrEqual(weight(forced!.selector));
  });
  it('shrinks the inputs before the year moves to a second row, and keeps their largest widths', () => {
    const part = rules(dates).find(rule => rule.selector === '.hw-date-fields-part')!.body, year = rules(dates).find(rule => rule.selector.startsWith(".hw-date-fields-part[data-part='year']"))!.body;
    const size = (body: string) => Number(/, ([\d.]+)rem\)/.exec(body)![1]), factor = Number(/flex: 1 1 calc\(var\(--_hw-part-size\) \* ([\d.]+)\)/.exec(part)![1]);
    expect(part).toContain('max-inline-size: var(--_hw-part-size);'); expect(part).toContain('min-inline-size: 0;');
    // In rem with two gaps of --hw-space-2: a page of 320px has 18rem of content, a card of 16rem has 13.75rem.
    const row = 2 * size(part) + size(year) + 1; expect(row).toBe(18); expect((row - 1) * factor + 1).toBeLessThanOrEqual(13.75);
  });
  it('keeps the line of the inputs neutral while the date is not valid, before the rules for an error', () => {
    const lines = rules(dates.slice(0, dates.indexOf('@media (forced-colors: active)'))).filter(rule => rule.body.includes('background-image'));
    expect(lines.map(rule => [rule.selector, /--hw-color-[a-z-]+/.exec(rule.body)![0]])).toEqual([['.hw-date-fields:invalid .hw-input:where(:valid)', '--hw-color-field-active'], [".hw-date-fields[aria-invalid='true'] .hw-input:where(:not(:disabled))", '--hw-color-danger']]);
  });
  it('leaves the red of an input to the group, which marks it together with its message', () => {
    const selectors = rules(sheet('field-control.css')).flatMap(rule => rule.selector.split(/,\s*(?![^(]*\))/)).filter(selector => selector.includes(':user-invalid'));
    // The line of autofill waits for the browser.
    const general = selectors.filter(selector => !/@supports|autofill/.test(selector)); expect(general).toHaveLength(4);
    document.body.innerHTML = `${birthDateMarkup}<input class="hw-input" id="other">`; const day = document.querySelector('fieldset .hw-input')!, other = document.querySelector('#other')!;
    for (const input of [day, other]) input.setAttribute('data-variant', 'filled');
    for (const selector of general) { const rest = selector.replace(':user-invalid', '').replace(/:is\(:hover[^)]*\)/, ''); expect([selector, day.matches(rest), other.matches(rest)]).toEqual([selector, false, true]); }
  });
  it('keeps a date of the message in one piece', () => {
    const [rule] = rules(dates).filter(({ body }) => body.includes('white-space: nowrap;')); document.body.innerHTML = birthDateMarkup; const group = document.querySelector('fieldset')!;
    group.insertAdjacentHTML('beforeend', '<p class="hw-error" role="alert">From <bdi dir="ltr">1900-01-01</bdi></p><p class="hw-error"><bdi>A text of the application</bdi></p>');
    expect([...group.querySelectorAll(rule!.selector)].map(node => node.textContent)).toEqual(['1900-01-01']);
  });
  it('keeps the required mark with the last word of a label', () => {
    const [mark] = rules(sheet('field.css')).filter(rule => rule.selector === '.hw-label > .hw-required-marker'); expect(mark!.body).toContain('white-space: nowrap;');
    // The browser breaks a line behind the space, so the space belongs inside the element that does not wrap.
    document.body.innerHTML = birthDateMarkup; expect(document.querySelector('.hw-required-marker')!.textContent).toBe(' *');
  });
  it('uses logical properties and declared tokens only', () => {
    const css = `${dates}\n${identifier}`;
    expect(css).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border|inset)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|(?:min|max)-(?:width|height))\s*:/); expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    for (const [, name, fallback] of css.matchAll(/var\((--hw-[a-z0-9-]+)(,?)/g)) expect(fallback === ',' || tokens.includes(`${name}:`), name).toBe(true);
  });
});
