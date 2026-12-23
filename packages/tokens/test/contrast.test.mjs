import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const source = JSON.parse(await readFile(new URL('../tokens.json', import.meta.url), 'utf8'));
// Alpha semantic backgrounds must be measured after compositing on their surface.
const rgb = (hex, backdrop = [1, 1, 1]) => {
  assert.match(hex, /^#[\da-f]{6}([\da-f]{2})?$/i);
  const alpha = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) / 255 : 1;
  return [1, 3, 5].map((index, channel) =>
    Number.parseInt(hex.slice(index, index + 2), 16) / 255 * alpha + backdrop[channel] * (1 - alpha));
};
const luminance = (channels) => channels
  .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const ratio = (foreground, background, surface = '#ffffff') => {
  const back = rgb(background, rgb(surface));
  const [low, high] = [luminance(rgb(foreground, back)), luminance(back)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
};

for (const [name, theme] of Object.entries(source.themes)) {
  if (name.startsWith('$')) continue;
  for (const [mode, values] of Object.entries(theme)) {
    // {color.<name>} is an alias of another colour in the same group; measure what it resolves to.
    const color = Object.fromEntries(Object.entries(values.color).map(([key, value]) => [key, values.color[/^\{color\.([a-z0-9-]+)\}$/.exec(value.$value)?.[1]]?.$value ?? value.$value]));
    test(`${name} ${mode}: text and semantic status pairs meet 4.5:1`, () => {
      const pairs = [
        ...['primary', 'primary-hover', 'primary-active'].map(bg => ['on-primary', bg]),
        ...['action-default', 'action-default-hover', 'action-default-active'].map(bg => ['on-action-default', bg]),
        ...['action-secondary', 'action-secondary-hover'].map(bg => ['on-action-secondary', bg]),
        ...['action-light', 'action-light-hover'].map(bg => ['on-action-light', bg]), ['primary-text', 'primary-subtle'],
        ...['field-helper', 'field-error-text'].flatMap(text => ['surface', 'canvas'].map(surface => [text, surface])),
        ['success', 'success-subtle'], ['warning', 'warning-subtle'],
        ['notice-warning-text', 'warning-subtle'], ['notice-neutral-text', 'badge-neutral-background'],
        ['danger', 'danger-subtle'], ['info', 'info-subtle'], ['on-inverse', 'inverse'],
        ...['neutral', 'info', 'success', 'warning', 'danger'].flatMap(tone =>
          ['badge-' + tone + '-background', 'canvas', 'surface', 'surface-muted', 'surface-raised'].map(background => ['badge-' + tone + '-text', background])),
        ['badge-neutral-dot', 'badge-neutral-background'],
        ['card-text', 'card'], ['card-text', 'card-hover'],
        ...['text', 'text-muted'].flatMap(foreground => ['table-row-hover', 'table-row-hover-odd'].map(background => [foreground, background])),
        ['text', 'accordion-focus'], ['text', 'segment-hover'], ['on-segment-selected', 'segment-selected'],
        ...['text', 'text-muted', 'text-subtle', 'link', 'link-hover', 'link-active', 'link-visited', 'link-neutral', 'link-neutral-hover', 'link-neutral-active', 'breadcrumb-current'].flatMap(foreground =>
          ['canvas', 'surface', 'surface-muted', 'surface-raised'].map(background => [foreground, background])),
      ];
      for (const [foreground, background] of pairs) {
        const measured = Math.min(...['canvas', 'surface'].map(surface => ratio(color[foreground], color[background], color[surface])));
        assert.ok(measured >= 4.5, `${foreground}/${background}: ${measured.toFixed(2)}:1`);
      }
      for (const background of ['card', 'card-hover', 'accordion-focus']) {
        const measured = ratio(color['focus-contrast'], color[background]);
        assert.ok(measured >= 3, `focus-contrast/${background}: ${measured.toFixed(2)}:1`);
      }
    });
    test(`${name} ${mode}: code text and every syntax role meet 4.5:1 on the code surface`, () => {
      const roles = Object.keys(color).filter(key => key.startsWith('code-') && !['code-surface', 'code-border'].includes(key));
      assert.deepEqual(roles.sort(), ['attribute', 'comment', 'constant', 'function', 'keyword', 'property', 'punctuation', 'string', 'tag', 'text', 'type'].map(role => 'code-' + role));
      for (const role of roles) {
        const measured = ratio(color[role], color['code-surface']);
        assert.ok(measured >= 4.5, `${role}/code-surface: ${measured.toFixed(2)}:1`);
      }
      // The focus ring of a scrolling listing is drawn outside it, on the page.
      for (const background of ['canvas', 'surface', 'code-surface']) {
        const measured = ratio(color.focus, color[background]);
        assert.ok(measured >= 3, `focus/${background}: ${measured.toFixed(2)}:1`);
      }
    });
    test(`${name} ${mode}: the current navigation row and its marker`, () => {
      // navigation-row.css: the current row has the fill of the pointer, a pressed one the fill of a pressed button, and on a
      // grey panel a row is a step lighter than the panel. The marker is primary-text (non-text, 3:1), on grey in light primary-hover.
      const on = (foreground, background) => Math.min(...['canvas', 'surface'].map(surface => ratio(color[foreground], color[background], color[surface])));
      const atLeast = (minimum, foreground, background) => assert.ok(on(foreground, background) >= minimum, `${foreground}/${background}: ${on(foreground, background).toFixed(2)}:1`);
      for (const [background, minimum] of [['surface-hover', 10.1], ['action-outline-active', 7.3], ['surface-muted-hover', 7.3], ['surface-muted', 7.3]]) {
        atLeast(minimum, 'text', background); atLeast(4.5, 'text-muted', background); atLeast(3, 'primary-text', background); atLeast(3, 'focus-contrast', background);
      }
      atLeast(4.5, mode === 'dark' ? 'primary-text' : 'primary-hover', 'surface-muted');
    });
    test(`${name} ${mode}: a link and its ring on a coloured surface`, () => {
      // link.css gives the words and the ring one colour, so the pair of the words covers the 3:1 of the ring.
      for (const surface of ['primary', 'inverse', 'footer']) {
        const measured = ratio(color['on-' + surface], color[surface]);
        assert.ok(measured >= 4.5, `on-${surface}/${surface}: ${measured.toFixed(2)}:1`);
      }
    });
    test(`${name} ${mode}: the fills of hover and read-only differ from the box under them and keep their text readable`, () => {
      const on = (foreground, background) => Math.min(...['canvas', 'surface', 'surface-raised'].map(surface => ratio(color[foreground], color[background], color[surface])));
      for (const text of ['text', 'text-muted', 'text-subtle', 'link-hover', 'link-neutral', 'on-action-secondary']) assert.ok(on(text, 'surface-hover') >= 4.5, `${text}/surface-hover: ${on(text, 'surface-hover').toFixed(2)}:1`);
      // The stylesheets mix a deeper shade of primary-text for a label on this fill; control-states.test.ts measures it.
      assert.ok(on('text', 'primary-subtle-hover') >= 4.5, `text/primary-subtle-hover: ${on('text', 'primary-subtle-hover').toFixed(2)}:1`);
      for (const line of ['border-strong', 'focus', 'focus-contrast']) assert.ok(on(line, 'surface-hover') >= 3, `${line}/surface-hover: ${on(line, 'surface-hover').toFixed(2)}:1`);
      // The smallest step of the source is neutral-100 on white, 1.10:1. Less than 1.08:1 is not seen.
      const steps = [
        ...['surface', 'surface-raised'].flatMap(under => ['surface-hover', 'primary-subtle-hover', 'action-default-hover'].map(fill => [fill, under])),
        ['primary-subtle-hover', 'primary-subtle'],
      ];
      for (const [fill, under] of steps) {
        const flat = '#' + rgb(color[under], rgb(color.surface)).map(value => Math.round(value * 255).toString(16).padStart(2, '0')).join('');
        const measured = ratio(color[fill], flat);
        assert.ok(measured >= 1.08, `${fill}/${under}: ${measured.toFixed(2)}:1`);
      }
    });
    test(`${name} ${mode}: rows on a grey panel, filled fields, stars and the edge of a card`, () => {
      const on = (foreground, background) => Math.min(...['canvas', 'surface', 'surface-raised'].map(surface => ratio(color[foreground], color[background], color[surface])));
      const readable = [
        ...['text', 'text-muted', 'text-subtle', 'link-hover'].map(text => [text, 'surface-muted-hover']),
        // The placeholder of a filled field is written in field-helper.
        ...['field-background-lighter', 'field-background-darker'].flatMap(fill => ['text', 'text-muted', 'field-helper'].map(text => [text, fill])),
        ['field-placeholder', 'field-background'],
      ];
      for (const [text, fill] of readable) assert.ok(on(text, fill) >= 4.5, `${text}/${fill}: ${on(text, fill).toFixed(2)}:1`);
      // The marker of a current row and the stars are shapes, not text.
      for (const [shape, fill] of [['primary-text', 'surface-muted-hover'], ['rating-pressed', 'surface'], ['rating-pressed', 'canvas']]) assert.ok(on(shape, fill) >= 3, `${shape}/${fill}: ${on(shape, fill).toFixed(2)}:1`);
      for (const [fill, under] of [['surface-muted-hover', 'surface-muted'], ['field-background-lighter', 'field-background'], ['field-background-darker', 'field-background-lighter']])
        assert.ok(on(fill, under) >= 1.08, `${fill}/${under}: ${on(fill, under).toFixed(2)}:1`);
      // One grey for what does not react and for what is under the pointer: a second name, so an application changes both at once.
      assert.equal(values.color['surface-subtle'].$value, '{color.surface-hover}');
      // What is empty or an edge is quieter than what is filled in or written.
      for (const [quiet, loud, under, share] of [['field-placeholder', 'text', 'field-background', 0.6], ['rating-empty', 'rating-fill', 'surface', 1], ['card-border', 'card-text', 'card', 0.5]])
        assert.ok(on(quiet, under) < on(loud, under) * share, `${quiet} ${on(quiet, under).toFixed(2)}:1, ${loud} ${on(loud, under).toFixed(2)}:1 on ${under}`);
      if (mode === 'dark') assert.equal(color['card-border'].toLowerCase(), color.border.toLowerCase());
    });
    test(`${name} ${mode}: every hover colour differs from the colour at rest`, () => {
      const steps = Object.keys(color).filter(key => key.endsWith('-hover') && color[key.slice(0, -6)]);
      assert.ok(steps.length >= 11, `${steps.length} steps`);
      // Recorded in the source: danger is the darker red already, and the hawiyah links change their underline alone.
      const same = steps.filter(key => color[key].toLowerCase() === color[key.slice(0, -6)].toLowerCase());
      assert.deepEqual(same, name === 'hawiyah' ? ['link-hover'] : mode === 'light' ? ['danger-hover'] : []);
    });
    test(`${name} ${mode}: control and focus boundaries meet 3:1`, () => {
      for (const foreground of ['border-strong', 'focus', 'carousel-dot-border', 'rating-outline', 'rating-fill', 'search-clear']) {
        for (const background of ['canvas', 'surface', ...(foreground === 'carousel-dot-border' ? ['carousel-dot', 'carousel-dot-hover'] : [])]) {
          const measured = Math.min(...['canvas', 'surface'].map(surface => ratio(color[foreground], color[background], color[surface])));
          assert.ok(measured >= 3, `${foreground}/${background}: ${measured.toFixed(2)}:1`);
        }
      }
    });
  }
}
