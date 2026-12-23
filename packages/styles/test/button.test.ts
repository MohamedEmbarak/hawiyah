import { describe, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';
import { palette } from './look';

/* The look of Button, IconButton and ButtonGroup, computed from the sheets in the four palettes.
   tests/host/button.spec.ts looks at them in a browser. */
const palettes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const variants = ['primary', 'default', 'secondary', 'outline', 'outline-white', 'light', 'danger', 'outline-danger', 'ghost-danger', 'ghost', 'soft', 'link'];
const states = { rest: '', hover: 'data-is="hover"', active: 'data-is="hover active"', pressed: 'aria-pressed="true"', 'pressed, under the pointer': 'aria-pressed="true" data-is="hover"', busy: 'aria-busy="true" aria-disabled="true"' };
const show = (variant: string, more = '', [open, close] = ['', '']) => {
  document.body.innerHTML = `${open}<button class="hw-button" data-variant="${variant}" ${more}>Send</button>${close}`;
  return document.querySelector('button')!;
};

describe.each(palettes)('%s %s', (theme, mode) => {
  const look = palette(theme, mode);
  const paint = (button: Element) => ({ text: look.style(button, 'color'), fill: look.style(button, 'background-color'), edge: look.style(button, 'border-color') });

  it.each([
    ['the primary colour', '<div data-on-color="true">', '</div>', 'color-primary'],
    // The attribute means the primary colour. An inverse ground is white in the dark mode of dga, so it names its own text.
    ['an inverse ground', '<div data-on-color="true" style="--hw-on-color: var(--hw-color-on-inverse)">', '</div>', 'color-inverse'],
    ['the footer', '<footer class="hw-portal-footer">', '</footer>', 'color-footer'],
  ])('[button-on-color] on %s the text of every variant has 4.5:1, its edge and its ring 3:1, in every state', (_, open, close, ground) => {
    const under = look.token(ground), low: string[] = [];
    for (const variant of variants) {
      for (const [state, attributes] of Object.entries(states)) {
        const { text, fill, edge } = paint(show(variant, attributes, [open, close]));
        if (look.ratio(text, fill, under) < 4.5) low.push(`${variant}, ${state}: text ${look.ratio(text, fill, under).toFixed(2)}`);
        if (edge !== 'transparent' && look.ratio(edge, 'transparent', under) < 3) low.push(`${variant}, ${state}: edge ${look.ratio(edge, 'transparent', under).toFixed(2)}`);
      }
      for (const attributes of ['data-is="focus focus-visible"', 'data-is="focus focus-visible" aria-disabled="true"', 'data-is="focus focus-visible" aria-pressed="true"']) {
        const ring = look.style(show(variant, attributes, [open, close]), 'outline-color');
        if (look.ratio(ring, 'transparent', under) < 3) low.push(`${variant}: ring ${look.ratio(ring, 'transparent', under).toFixed(2)}`);
      }
    }
    expect(low).toEqual([]);
  });

  it('[button-on-color] fills only the main action and danger there, and says "unavailable" with a pale text', () => {
    const surface = ['<div data-on-color="true">', '</div>'];
    const filled = variants.filter(variant => paint(show(variant, '', surface)).fill.startsWith('#'));
    expect(filled).toEqual(['primary', 'default', 'light', 'danger', 'outline-danger', 'ghost-danger']);
    const [text, light] = [look.token('color-on-primary'), paint(show('light'))];
    for (const variant of ['primary', 'default']) expect(paint(show(variant, '', surface)), variant).toEqual(light);
    for (const variant of ['secondary', 'outline', 'outline-white', 'ghost', 'soft', 'link']) expect(paint(show(variant, '', surface)).text, variant).toBe(text);
    for (const variant of variants) {
      const { text: pale, fill } = paint(show(variant, 'disabled', surface));
      expect([pale.toLowerCase(), fill], variant).toEqual([`${text}99`.toLowerCase(), 'transparent']);
    }
  });

  it('[button-on-color] gives the usual colours back on a surface of its own, and takes the attribute on the button itself', () => {
    for (const variant of variants) for (const attributes of Object.values(states)) {
      const usual = paint(show(variant, attributes));
      expect(paint(show(variant, attributes, ['<div data-on-color="true"><div data-on-color="false">', '</div></div>'])), variant).toEqual(usual);
      expect(paint(show(variant, attributes, ['<div data-on-color="true"><div class="hw-dialog">', '</div></div>'])), variant).toEqual(usual);
      expect(paint(show(variant, `${attributes} data-on-color="true"`)), variant).toEqual(paint(show(variant, attributes, ['<div data-on-color="true">', '</div>'])));
    }
  });

  it('[button-danger-quiet] the quiet red variants can be read on every ground, and only the outlined one has an edge', () => {
    for (const variant of ['outline-danger', 'ghost-danger']) {
      for (const ground of ['color-surface', 'color-surface-muted', 'color-canvas']) for (const [state, attributes] of Object.entries(states)) {
        const { text, fill, edge } = paint(show(variant, attributes)), under = look.token(ground);
        expect(text, state).toBe(look.token('color-danger'));
        expect(look.ratio(text, fill, under), `${variant} on ${ground}, ${state}`).toBeGreaterThanOrEqual(4.5);
        if (variant === 'ghost-danger') expect(edge, state).toBe('transparent');
        else expect(look.ratio(edge, 'transparent', under), `${variant} on ${ground}, ${state}`).toBeGreaterThanOrEqual(3);
      }
      expect(paint(show(variant)).fill).toBe('transparent');
      expect(paint(show(variant, 'data-is="hover"')).fill).toBe(look.token('color-danger-subtle'));
      expect(paint(show(variant, 'disabled'))).toEqual({ text: look.token('color-on-disabled'), fill: 'transparent', edge: variant === 'outline-danger' ? look.token('color-border') : 'transparent' });
    }
  });

  it('[button-toggle] a pressed button has the chosen colours and an edge; a filled variant has no such look', () => {
    for (const attributes of ['data-variant="secondary"', 'data-variant="outline"', 'data-variant="ghost"', 'data-variant="soft"', 'data-variant="primary" data-icon-only']) {
      const measure = (more: string) => { document.body.innerHTML = `<button class="hw-button" ${attributes} ${more}>B</button>`; return paint(document.querySelector('button')!); };
      const pressed = measure('aria-pressed="true"'), over = measure('aria-pressed="true" data-is="hover"');
      expect(pressed, attributes).toEqual({ text: look.token('color-primary-text'), fill: look.token('color-primary-subtle'), edge: look.token('color-primary') });
      expect(over.fill, attributes).toBe(look.token('color-primary-subtle-hover')); expect(over.edge, attributes).toBe(pressed.edge);
      for (const { text, fill } of [pressed, over]) expect(look.ratio(text, fill), attributes).toBeGreaterThanOrEqual(4.5);
      expect(look.ratio(pressed.edge), attributes).toBeGreaterThanOrEqual(3);
      // The state stays visible while it is saved, and aria-pressed="false" is a button at rest.
      expect(measure('aria-pressed="true" aria-busy="true" aria-disabled="true"'), attributes).toEqual(pressed);
      expect(measure('aria-pressed="false"'), attributes).toEqual(measure(''));
      expect(measure('aria-pressed="true" disabled').text, attributes).toBe(look.token('color-on-disabled'));
    }
    for (const variant of ['primary', 'default', 'light', 'danger', 'link']) expect(paint(show(variant, 'aria-pressed="true"')), variant).toEqual(paint(show(variant)));
  });
});

describe('forced colours', () => {
  const forced = palette('dga', 'light', ['(forced-colors: active)']), ring = (button: Element) => [look(button, 'outline-style'), look(button, 'outline-color')], look = (button: Element, property: string) => forced.style(button, property);

  it('[button-toggle] a pressed button has a ring only with the focus: around it, or inside its edge on the selection colour where it is joined', () => {
    const joined = ['<div class="hw-button-group" data-variant="attached">', '</div>'];
    for (const variant of ['secondary', 'outline', 'ghost', 'soft']) for (const around of [undefined, joined]) {
      expect(look(show(variant, 'aria-pressed="true"', around), 'background-color')).toBe('Highlight'); expect(ring(show(variant, 'aria-pressed="true"', around)), variant).toEqual(['', '']);
      expect(ring(show(variant, 'aria-pressed="true" data-is="focus focus-visible"', around)), `${variant} ${Boolean(around)}`).toEqual(['solid', around ? 'HighlightText' : 'Highlight']);
    }
    // A filled variant has no pressed look, so its ring is that of the others.
    expect(ring(show('primary', 'aria-pressed="true" data-is="focus focus-visible"', joined))).toEqual(['solid', 'Highlight']);
  });
});

describe('the layout', () => {
  const css = sheet('button.css') + sheet('button-group.css'), narrow = '(max-width: 39.999rem)';
  const value = (html: string, selector: string, property: string, media: string[] = []) => { document.body.innerHTML = html; return cascade(css, document.querySelector(selector)!, property, media); };

  it('[button-full-width] fills its line always, or below 40rem alone, and grows in no other direction', () => {
    const button = (attribute: string) => `<button class="hw-button" ${attribute}>Send</button>`;
    expect(value(button('data-full-width="true"'), 'button', 'inline-size')).toBe('100%');
    expect(value(button('data-full-width="narrow"'), 'button', 'inline-size')).toBeUndefined();
    expect(value(button('data-full-width="narrow"'), 'button', 'inline-size', [narrow])).toBe('100%');
    for (const attribute of ['data-full-width="true"', 'data-full-width="narrow"']) expect(value(button(attribute), 'button', 'flex', [narrow])).toBeUndefined();
    expect(value(button(''), 'button', 'inline-size', [narrow])).toBeUndefined();
  });

  it('[button-group-narrow-layout] stacks its buttons below 40rem when it says so', () => {
    const group = (attribute: string) => `<div class="hw-button-group" role="group" ${attribute}><button class="hw-button">Save</button><button class="hw-button">Cancel</button></div>`;
    for (const [attribute, media, direction] of [['', [narrow], undefined], ['data-narrow-layout="stack"', [], undefined], ['data-narrow-layout="stack"', [narrow], 'column']] as const) {
      expect(value(group(attribute), '.hw-button-group', 'flex-direction', [...media]), `${attribute} ${media}`).toBe(direction);
    }
  });
});
