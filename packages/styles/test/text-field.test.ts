import { afterEach, describe, expect, it } from 'vitest';
import { sheet } from './cascade';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string, selector: string): Element => { document.body.innerHTML = html; return document.querySelector(selector)!; };
const controls = [['<input class="hw-input"', 'input'], ['<textarea class="hw-textarea"', 'textarea'], ['<select class="hw-select"', 'select']] as const;
afterEach(() => { document.body.innerHTML = ''; });

it('[tf-icon-room] a browser without :has(), such as Firefox 120, keeps both sides of the text free', () => {
  const [, fallback] = /@supports not selector\(:has\(\*\)\) \{\s*\.hw-input-control \{([^}]*)\}/.exec(sheet('text-field.css'))!;
  for (const side of ['start', 'end']) expect(fallback).toContain(`--_hw-room-${side}: calc(var(--_hw-input-${side}) + var(--_hw-input-icon) + var(--hw-space-2));`);
});

describe.each(palettes.map(look => [look.name, look] as const))('the two filled tones in %s', (_, look) => {
  const token = (name: string) => look.token(`color-${name}`);
  const tones = [['filled', token('field-background-lighter')], ['filled-darker', token('field-background-darker')]] as const;
  /** What a state changes on a field of one tone. */
  const state = ([html, selector]: (typeof controls)[number], variant: string, more: string) => {
    const field = show(`${html} data-variant="${variant}" placeholder="name@example.com" ${more}>`, selector);
    return Object.fromEntries(['background-color', 'border-color', 'background-image', 'background-size', 'color', 'outline-style', 'box-shadow'].map(property => [property, look.style(field, property)]));
  };

  it('[tf-tone] each has its fill, on which the text, the placeholder and the line of a state can be read', () => {
    for (const control of controls) for (const [variant, fill] of tones) {
      const [html, selector] = control, at = `${html} ${variant}`, field = show(`${html} data-variant="${variant}">`, selector);
      expect([look.style(field, 'background-color'), look.style(field, 'border-color')], at).toEqual([fill, 'transparent']);
      expect(look.ratio(look.style(field, 'color'), fill), at).toBeGreaterThanOrEqual(4.5);
      if (selector !== 'select') { expect(look.style(field, 'color', '::placeholder'), at).toBe(token('field-helper')); expect(look.ratio(token('field-helper'), fill), at).toBeGreaterThanOrEqual(4.5); }
      // The line under the text while the field has the focus or a valid value. The edge of an error stands between the fill and the card.
      for (const line of ['field-active', 'primary-text']) expect(look.ratio(token(line), fill), `${at} ${line}`).toBeGreaterThanOrEqual(3);
      expect(look.ratio(token('danger')), `${at} error`).toBeGreaterThanOrEqual(3);
    }
    const [lighter, darker] = tones.map(([, fill]) => fill); expect(look.distance(lighter!)).toBeGreaterThanOrEqual(3.9); expect(look.distance(darker!, lighter)).toBeGreaterThanOrEqual(3.9);
  });
  it('[tf-tone-states] the darker one has every state of the lighter one, and only the fill differs', () => {
    const [lighter, darker] = tones.map(([, fill]) => fill);
    for (const control of controls) for (const more of ['', 'data-is="hover"', 'data-is="focus"', 'data-is="focus focus-visible"', 'data-is="focus active"', 'data-hw-filled="true"', 'aria-invalid="true"', 'aria-invalid="true" data-is="focus"', 'data-is="user-invalid"', 'disabled', 'data-is="autofill focus"', ...control[1] === 'select' ? [] : ['readonly', 'readonly data-is="focus focus-visible"', 'readonly aria-invalid="true"', 'readonly data-is="autofill"']]) {
      const one = state(control, 'filled', more), other = state(control, 'filled-darker', more), at = `${control[0]} ${more}`;
      expect(other, at).toEqual(JSON.parse(JSON.stringify(one).replaceAll(lighter!, darker!)));
      // A field that takes no text keeps its tone, an unavailable one has the quiet look of the others.
      if (more.startsWith('readonly')) expect(other['background-color'], at).toBe(darker);
      if (more === 'disabled') expect(other, at).toEqual(state(control, 'outline', more));
    }
  });
});
it('[tf-tone-forced] a field without a stroke has an edge in forced colours', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']);
  for (const [html, selector] of controls) for (const variant of ['filled', 'filled-darker']) {
    const edge = (more = '') => look.style(show(`${html} data-variant="${variant}" ${more}>`, selector), 'border-color');
    expect([edge(), edge('disabled')], `${html} ${variant}`).toEqual(['ButtonText', 'GrayText']);
  }
});
