import { afterEach, describe, expect, it } from 'vitest';
import { cascade, list, sheet, sheets } from './cascade';
import { palette } from './look';

const source = sheet('table.css') + sheet('data-table.css'), all = sheets.map(sheet).join('\n');
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string) => { document.body.innerHTML = html; return (selector: string) => { const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; }; };
const table = (rows: string, attributes = '', area = '') => show(`<div class="hw-table-wrap" ${area}><table class="hw-table" ${attributes}><caption><span class="hw-table-caption-title">Requests</span><span class="hw-table-description">Since January</span></caption>
<thead><tr><th scope="col">Number</th><th scope="col" aria-sort="ascending"><button class="hw-button" type="button" data-variant="ghost" data-size="md" data-hw-sort="fee">Fee</button></th></tr></thead><tbody>${rows}</tbody><tfoot><tr><th scope="row">Total</th><td data-numeric="true">40</td></tr></tfoot></table></div>`);
const ROW = '<th scope="row">1<span class="hw-table-reason">Closed</span></th><td><span class="hw-table-missing">Not set yet</span></td>';
/** The rules of a container query: its condition and its body. */
const blocks = (name: string) => [...source.matchAll(new RegExp(`@container ${name} \\(([^)]*)\\) \\{\\n([\\s\\S]*?)\\n\\}`, 'g'))].map(match => [match[1]!, match[2]!] as const);
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[table-css-text] every text of a table is readable on every ground that it stands on', () => {
    const at = table(`<tr>${ROW}</tr><tr class="hover" data-is="hover">${ROW}</tr><tr data-is="hover">${ROW}</tr><tr data-selected="true">${ROW}</tr><tr class="hw-table-group"><th colspan="2" scope="rowgroup">North</th></tr>`);
    const head = look.style(at('thead'), 'background-color'); const ratio = (selector: string, ground: string) => look.ratio(look.style(at(selector), 'color'), ground);
    expect(ratio('thead th', head)).toBeGreaterThanOrEqual(4.5); expect(ratio('[data-hw-sort]', head)).toBeGreaterThanOrEqual(4.5); expect(ratio('.hw-table-description', look.token('color-surface'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio('.hw-table-group th', look.style(at('.hw-table-group th'), 'background-color'))).toBeGreaterThanOrEqual(4.5);
    for (const row of ['tr:first-child', '.hover', 'tr:nth-child(3)', '[data-selected]']) for (const part of ['th', '.hw-table-reason', '.hw-table-missing']) expect(ratio(`tbody > ${row} ${part}`, look.style(at(`tbody > ${row}`), 'background-color') || 'transparent'), `${row} ${part}`).toBeGreaterThanOrEqual(4.5);
  });
  it('[table-css-text] the labels of stacked rows are readable in a chosen row as well', () => {
    const at = table(`<tr data-selected="true">${ROW}</tr>`); const chosen = at('[data-selected]'); const label = [...source.matchAll(/> \.hw-table-cell-label \{[^}]*?[^-]color: ([^;]+);/g)].map(match => match[1]);
    expect(new Set(label)).toEqual(new Set(['var(--_hw-table-muted, var(--hw-color-text-muted))'])); expect(look.ratio(look.style(chosen, '--_hw-table-muted'), look.style(chosen, 'background-color'))).toBeGreaterThanOrEqual(4.5);
  });
  it('[table-css-fills] the header and a chosen row stand out from the other rows, and the pointer does not hide the choice', () => {
    const at = table(`<tr>${ROW}</tr><tr data-selected="true">${ROW}</tr><tr class="both" data-selected="true" data-is="hover">${ROW}</tr>`); const chosen = look.style(at('[data-selected]'), 'background-color');
    expect(look.distance(look.style(at('thead'), 'background-color'))).toBeGreaterThan(1.8); expect(look.distance(chosen)).toBeGreaterThan(3.9); expect(look.distance(chosen, look.style(at('thead'), 'background-color'))).toBeGreaterThan(3); expect(look.style(at('.both'), 'background-color')).toBe(chosen);
  });
});

it('[table-css-stack] the rows become blocks by the same rules at each of the three widths', () => {
  const stacks = blocks('hw-table-stack'); expect(stacks.map(([width]) => width)).toEqual(['max-width: 40rem', 'max-width: 48rem', 'max-width: 64rem']);
  // Each selector names the value of data-stack-at, without weight, and beside it the rules are the same.
  const values = [":where(:not([data-stack-at='md'], [data-stack-at='lg']))", ":where([data-stack-at='md'])", ":where([data-stack-at='lg'])"]; const stack = "[data-responsive='stack']";
  for (const [index, [, body]] of stacks.entries()) expect(body.split(stack).slice(1).every(rest => rest.startsWith(values[index]!))).toBe(true);
  const [small, medium, large] = stacks.map(([, body], index) => body.replaceAll(values[index]!, '')); expect(small!.length).toBeGreaterThan(2000); expect(medium).toBe(small); expect(large).toBe(small); expect(small).not.toContain('data-stack-at');
  // A browser without :has() drops a whole rule, so a heading that is hidden from the eye has one of its own.
  const hides = [...small!.matchAll(/([^{}]+)\{[^}]*clip-path/g)].map(match => match[1]!.trim()); expect(hides).toHaveLength(1); expect(list(hides[0]!)).toHaveLength(1); expect(hides[0]).toContain(':not(:has(');
});
it('[table-css-press] the box of a row is pressed anywhere in its cell, beside a label that frames its own cover elsewhere', () => {
  const at = show('<label class="other"><input type="checkbox" class="hw-checkbox">Mark</label><table class="hw-table"><tbody><tr><td class="hw-table-select"><label class="hw-table-select-target"><input type="checkbox" class="hw-checkbox"></label></td></tr></tbody></table>');
  const [look] = palettes; const label = at('.hw-table-select-target'); expect(look!.style(at('.other'), 'position')).toBe('relative'); expect(look!.style(label, 'position')).toBe('static'); expect(look!.style(at('td'), 'position')).toBe('relative');
  expect(look!.style(label, 'position', '::after')).toBe('absolute'); expect(look!.style(label, 'inset', '::after')).toBe('0'); expect(look!.style(label, 'min-block-size')).toBe('1.5rem');
});
it('[table-css-figures] figures end at the right edge in both directions, and "align" wins over that', () => {
  const at = table('<tr><td data-numeric="true" class="figure">1</td><td data-numeric="true" data-align="start">1</td></tr><tr><td data-numeric="true" data-align="center">1</td><td data-align="end">1</td></tr>');
  expect(['.figure', '[data-align="start"]', '[data-align="center"]', '[data-align="end"]'].map(selector => cascade(all, at(selector), 'text-align'))).toEqual(['right', 'start', 'center', 'end']); expect(cascade(all, at('.figure'), 'font-variant-numeric')).toBe('tabular-nums');
});
it('[table-css-size] the small table has small text and rows of 40px, and only a compact heading has the smallest text', () => {
  const at = table(`<tr>${ROW}</tr>`, 'data-size="sm"'); const [look] = palettes; expect(look!.style(at('table'), 'font-size')).toBe(look!.token('text-sm')); expect(look!.style(at('td'), 'block-size')).toBe('2.5rem');
  const head = show('<div class="hw-table-heading"></div><div class="hw-table-heading-compact"></div>'); expect(cascade(all, head('.hw-table-heading'), 'font-size')).toBeUndefined(); expect(cascade(all, head('.hw-table-heading-compact'), 'font-size')).toBe('.75rem');
});
it('[table-css-height] on paper and in a low window an area has the height of its rows, and nothing stays in view', () => {
  const at = table(`<tr>${ROW}</tr>`, 'data-sticky-header="true" data-sticky-footer="true"', 'data-max-height="true"');
  const height = (media: string[] = []) => cascade(all, at('.hw-table-wrap'), 'max-block-size', media); expect([height(), height(['print']), height(['(max-height: 30rem)'])]).toEqual(['var(--hw-table-max-block-size, none)', 'none', 'none']);
  for (const cell of ['thead th', 'tfoot td']) { expect(cascade(all, at(cell), 'position')).toBe('sticky'); for (const media of ['print', '(max-height: 30rem)']) expect(cascade(all, at(cell), 'inset-block', [media])).toBe('auto !important'); }
});
it('[table-css-page-header] a header at the top of the page stands below that of the page, and a control keeps free only what the table adds', () => {
  const at = table('<tr><th scope="row"><a href="#1">1</a></th></tr>', 'data-sticky-header="true"');
  expect(cascade(all, at('thead th'), 'inset-block-start')).toBe('var(--hw-table-sticky-offset, var(--hw-sticky-offset, 0px))'); expect(cascade(all, at('a'), 'scroll-margin-block-start')).toBe('calc(var(--hw-table-sticky-offset, 0px) + var(--hw-table-header-size, 3rem))');
});
it('[table-css-still] the line of a loading table and the arrows of its rows stand still under reduced motion', () => {
  const at = table(`<tr class="hw-table-group"><th><button class="hw-table-group-toggle" aria-expanded="true">North</button></th></tr><tr><td class="hw-table-expand"><button class="hw-button" aria-expanded="true"><span class="hw-icon"></span></button></td></tr>`, 'data-loading="true"'); const still = ['(prefers-reduced-motion: reduce)'];
  expect(cascade(all, at('thead th'), 'animation')).toContain('infinite'); expect(cascade(all, at('thead th'), 'animation', still)).toBe('none'); expect(cascade(all, at('.hw-table-expand .hw-icon'), 'transition', still)).toBe('none');
});
it('[table-css-logical] uses logical properties, and a raw colour only for the shadow', () => {
  expect(source).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(source.match(/text-align: right/g)).toHaveLength(1);
  expect(source.split('\n').filter(line => !line.includes('--_hw-table-shadow:')).join('\n')).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
