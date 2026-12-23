// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('../src/components/error-summary.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = JSON.parse(readFileSync(fileURLToPath(new URL('../../tokens/tokens.json', import.meta.url)), 'utf8')) as { themes: Record<string, Record<string, { color: Record<string, { $value: string }> }>> };
const physical = /(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|text-align:\s*(?:left|right))\s*:/;
// The subtle background is translucent in one theme: it is composited on the surface below it first.
const channels = (hex: string, backdrop = [1, 1, 1]) => { const alpha = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) / 255 : 1; return [1, 3, 5].map((index, channel) => Number.parseInt(hex.slice(index, index + 2), 16) / 255 * alpha + backdrop[channel]! * (1 - alpha)); };
const luminance = (rgb: number[]) => rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
const ratio = (foreground: string, background: string, surface: string) => { const back = channels(background, channels(surface)); const [low, high] = [luminance(channels(foreground, back)), luminance(back)].sort((a, b) => a - b); return (high! + 0.05) / (low! + 0.05); };

describe('[es-css] error summary', () => {
  it('uses logical properties and semantic tokens, has one border on every side, shows focus from a script, and keeps the hidden root hidden', () => {
    expect(css).not.toMatch(physical); expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(css).toContain('border: 1px solid var(--hw-color-danger);'); expect(css).not.toMatch(/border-(?:inline|block)/); expect(css).toContain('background: var(--hw-color-danger-subtle);');
    expect(css).toContain('.hw-error-summary:focus { outline: var(--hw-focus-width) solid var(--hw-color-focus);'); expect(css).toContain('.hw-error-summary[hidden] { display: none; }');
    expect(css.slice(css.indexOf('@media (forced-colors: active)'))).toContain('border-color: CanvasText;');
    // The mark of the list stands beside the last line of an inline-block, unless the link starts at the top of its line.
    expect(css).toMatch(/\.hw-error-summary-list \.hw-link \{[^}]*display: inline-block;[^}]*vertical-align: top;/);
  });
  for (const [name, theme] of Object.entries(tokens.themes).filter(([key]) => !key.startsWith('$'))) for (const [mode, { color }] of Object.entries(theme)) {
    it(`${name} ${mode}: text, title and links reach 4.5:1 on the background, and the border 3:1`, () => {
      const value = (key: string) => color[key]!.$value;
      for (const surface of ['surface', 'canvas']) {
        for (const text of ['text', 'danger', 'link', 'link-hover', 'link-active', 'link-visited']) expect(ratio(value(text), value('danger-subtle'), value(surface)), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
        expect(ratio(value('danger'), value(surface), value(surface)), `border on ${surface}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
