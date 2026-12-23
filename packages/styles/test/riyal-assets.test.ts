// @vitest-environment node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
const root = fileURLToPath(new URL('../', import.meta.url));
const tokens = fileURLToPath(new URL('../../tokens/', import.meta.url));
const read = (path: string) => readFileSync(root + path, 'utf8');
const provenance = JSON.parse(read('src/assets/fonts/riyal-provenance.json'));
const css = read('src/riyal.css').replace(/\/\*[\s\S]*?\*\//g, '');

describe('Saudi riyal assets', () => {
  it('ships the SVG that the font provenance records, drawn from the same glyph', () => {
    expect(provenance.derivatives).toHaveLength(1);
    const [svg] = provenance.derivatives;
    expect(svg.path).toBe('assets/saudi-riyal.svg');
    const bytes = readFileSync(`${root}src/${svg.path}`);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(svg.sha256);
    expect(bytes.length).toBe(svg.bytes);
    const text = bytes.toString('utf8');
    expect(text).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24" fill="currentColor"><path d="[^"]+"\/><\/svg>\n$/);
    // The glyph has two contours, so the path has two subpaths.
    expect(text.match(/M/g)).toHaveLength(2);
    expect(svg.license).toContain(provenance.license);
    expect(svg.notAnOfficialSvgExport).toBe(true);
    expect(svg.reproduction.pythonScript).toContain('0x20C1');
  });

  it('maps data-icon="saudi-riyal" to the SVG, outside the Hugeicons set', () => {
    expect(css).toMatch(/\.hw-icon\[data-icon='saudi-riyal'\]\s*\{\s*--hw-icon-image:\s*url\('\.\/assets\/saudi-riyal\.svg'\);\s*\}/);
    expect(read('src/icons.css')).not.toContain('saudi-riyal');
    expect(JSON.parse(read('src/assets/icons/provenance.json')).icons.map((icon: { name: string }) => icon.name)).not.toContain('saudi-riyal');
  });

  // fonts-and-code.test.ts checks the family name of the one face.
  it('declares one riyal face for U+20C1 only, serving every weight', () => {
    const declared = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => body);
    expect(declared).toHaveLength(1);
    const descriptor = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(declared[0])?.[1].trim();
    expect(descriptor('font-weight')).toBe('100 900');
    expect(descriptor('unicode-range')).toBe('U+20C1');
    expect(descriptor('src')).toBe("url('./assets/fonts/riyal.woff2') format('woff2')");
  });

  it('names the riyal face first in both font stacks of every theme', () => {
    const stacks = [...readFileSync(`${tokens}src/tokens.css`, 'utf8').matchAll(/--hw-font-(sans|mono):\s*([^;]+);/g)];
    expect(stacks.length).toBeGreaterThanOrEqual(6);
    for (const [, name, value] of stacks) expect(value, name).toMatch(/^"HawiyahRiyal", "IBM Plex /);
  });
});
