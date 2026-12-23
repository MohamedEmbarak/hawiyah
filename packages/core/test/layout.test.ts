// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { layoutBreakpoints, layoutItemStyles, layoutStyles, type LayoutItemProps } from '../src/index.js';
import { checkLayoutProps, getLayoutAttributes, getLayoutRole } from '../src/internal.js';

const space = (step: number) => `var(--hw-space-${step}, ${step === 0 ? '0px' : `${step / 4}rem`})`;

describe('layoutStyles', () => {
  const cases: Array<[string, Parameters<typeof layoutStyles>[0], Record<string, string | number>]> = [
    ['nothing without a prop', {}, {}],
    ['one value for every width', { gap: 4, padding: '2rem' }, { '--hw-layout-gap': space(4), '--hw-layout-padding': '2rem' }],
    ['[LAYOUT-34] only the steps that are given', { direction: { base: 'column', md: 'row' } }, { '--hw-layout-direction': 'column', '--hw-layout-direction-md': 'row', '--hw-layout-row': 0, '--hw-layout-row-md': 1 }],
    ['[LAYOUT-34] align at each step', { align: { base: 'stretch', sm: 'start', md: 'center', lg: 'end', xl: 'baseline' } }, { '--hw-layout-align': 'stretch', '--hw-layout-align-sm': 'start', '--hw-layout-align-md': 'center', '--hw-layout-align-lg': 'end', '--hw-layout-align-xl': 'baseline' }],
    ['[LAYOUT-34] justify at each step', { justify: { base: 'start', sm: 'center', md: 'end', lg: 'between', xl: 'evenly' } }, { '--hw-layout-justify': 'start', '--hw-layout-justify-sm': 'center', '--hw-layout-justify-md': 'end', '--hw-layout-justify-lg': 'space-between', '--hw-layout-justify-xl': 'space-evenly' }],
    ['[LAYOUT-34] wrap at each step, false included', { wrap: { base: true, sm: false, lg: true, xl: false } }, { '--hw-layout-wrap': 'wrap', '--hw-layout-wrap-sm': 'nowrap', '--hw-layout-wrap-lg': 'wrap', '--hw-layout-wrap-xl': 'nowrap' }],
    ['[LAYOUT-34] a first step above the narrowest width', { justify: { md: 'between' } }, { '--hw-layout-justify-md': 'space-between' }],
    ['one value of align, justify and wrap as before', { align: 'center', justify: 'around', wrap: false }, { '--hw-layout-align': 'center', '--hw-layout-justify': 'space-around', '--hw-layout-wrap': 'nowrap' }],
    ['[LAYOUT-61] a value of its own for rows, beside the common one', { gap: 4, rowGap: { md: 6 } }, { '--hw-layout-gap': space(4), '--hw-layout-row-gap-md': space(6) }],
    ['[LAYOUT-61] the two axes at each step', { rowGap: { base: 0, sm: 2 }, columnGap: { base: '10px', xl: 16 } }, { '--hw-layout-row-gap': space(0), '--hw-layout-row-gap-sm': space(2), '--hw-layout-column-gap': '10px', '--hw-layout-column-gap-xl': space(16) }],
    ['[LAYOUT-61] padding of the two axes', { paddingBlock: 2, paddingInline: { base: 4, lg: '3rem' } }, { '--hw-layout-padding-block': space(2), '--hw-layout-padding-inline': space(4), '--hw-layout-padding-inline-lg': '3rem' }],
    ['adaptive columns in place of a number', { columns: 3, minItemWidth: '14rem' }, { '--hw-layout-min-item': '14rem', '--hw-layout-columns': 'auto-fit' }],
    ['sizes and the ratio', { maxWidth: '40rem', sidebarWidth: '20rem', ratio: 2 }, { '--hw-layout-sidebar-width': '20rem', '--hw-layout-max-width': '40rem', '--hw-layout-ratio': 2 }],
    ['[SHELL-03] the width of the second area of a shell', { asideWidth: '24rem' }, { '--hw-layout-aside-width': '24rem' }],
    ['nothing for what adapters write as attributes', { side: 'end', collapseAt: 'lg', hideBelow: 'md', hideFrom: 'xl', queryContainer: true }, {}],
  ];
  it.each(cases)('writes %s', (_, props, styles) => expect(layoutStyles(props)).toEqual(styles));
});

describe('layoutItemStyles', () => {
  const columns = 'var(--hw-layout-grid-columns)';
  const cases: Array<[string, LayoutItemProps, Record<string, string>]> = [
    ['nothing without a prop', {}, {}],
    ['a span that is never wider than the grid', { span: 2 }, { '--hw-item-column': `auto / span min(2, ${columns})` }],
    ['the whole row', { span: 'full' }, { '--hw-item-column': '1 / -1' }],
    ['the start with the columns that are left behind it', { start: 3, span: 2 }, { '--hw-item-column': `min(3, ${columns}) / span min(2, ${columns} - min(3, ${columns}) + 1)` }],
    ['a start alone', { start: 2 }, { '--hw-item-column': `min(2, ${columns}) / span min(1, ${columns} - min(2, ${columns}) + 1)` }],
    ['the two props of a step together, each with the value of the step below it', { span: { base: 'full', md: 2 }, start: { lg: 3 } }, {
      '--hw-item-column': '1 / -1',
      '--hw-item-column-md': `auto / span min(2, ${columns})`,
      '--hw-item-column-lg': `min(3, ${columns}) / span min(2, ${columns} - min(3, ${columns}) + 1)`,
    }],
    ['a first step above the narrowest width', { span: { sm: 4 } }, { '--hw-item-column-sm': `auto / span min(4, ${columns})` }],
  ];
  it.each(cases)('[LAYOUT-33] writes %s', (_, props, styles) => expect(layoutItemStyles(props)).toEqual(styles));
});

it('[LAYOUT-63] names the widths of the steps for a media query of the application', () => {
  expect(layoutBreakpoints).toEqual({ sm: '40rem', md: '48rem', lg: '64rem', xl: '80rem' });
});

it('[LAYOUT-60][LAYOUT-63][LAYOUT-64] gives an attribute for each prop that differs from the default, and none for the others', () => {
  expect(getLayoutAttributes({ hideBelow: 'md', hideFrom: 'xl', queryContainer: true })).toEqual({ 'data-hw-hide-below': 'md', 'data-hw-hide-from': 'xl', 'data-hw-query-container': '' });
  expect(getLayoutAttributes({ size: 'narrow', dividers: true, template: 'main-aside', sticky: true, side: 'start', collapseAt: 'lg', fit: 'contain', tone: 'brand' })).toEqual({
    'data-size': 'narrow', 'data-dividers': 'true', 'data-template': 'main-aside', 'data-sticky': 'true', 'data-side': 'start', 'data-collapse-at': 'lg', 'data-fit': 'contain', 'data-tone': 'brand',
  });
  expect(getLayoutAttributes({})).toEqual({});
  // A shell says which of its parts stay in view.
  expect((['none', 'header', 'sidebar', 'all'] as const).map(sticky => getLayoutAttributes({ sticky })['data-sticky'])).toEqual([undefined, 'header', 'sidebar', 'all']);
  expect(getLayoutAttributes({ size: 'default', dividers: false, template: 'equal', sticky: false, fit: 'cover', tone: 'default', queryContainer: false, hideBelow: undefined })).toEqual({});
});

it('[LAYOUT-32] gives a list its role back, and no role to another element', () => {
  expect(['ul', 'ol'].map(getLayoutRole)).toEqual(['list', 'list']);
  expect(['div', 'nav', 'dl', 'section'].map(getLayoutRole)).toEqual([undefined, undefined, undefined, undefined]);
});

describe('checkLayoutProps', () => {
  afterEach(() => vi.restoreAllMocks());
  it('[LAYOUT-62] reports lines together with a row that wraps, once for each component', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    checkLayoutProps('Inline', { dividers: true }); checkLayoutProps('Inline', { dividers: true, wrap: false }); checkLayoutProps('Inline', { wrap: true }); checkLayoutProps('Inline', { dividers: false, wrap: true });
    expect(warn).not.toHaveBeenCalled();
    checkLayoutProps('Inline', { dividers: true, wrap: true }); checkLayoutProps('Inline', { dividers: true, wrap: true });
    expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toMatch(/^Hawiyah: Inline does not wrap with "dividers"/);
    checkLayoutProps('Stack', { dividers: true, wrap: { base: false, md: true } });
    expect(warn).toHaveBeenCalledTimes(2); expect(warn.mock.calls[1]![0]).toMatch(/^Hawiyah: Stack does not wrap/);
  });
  it('[LAYOUT-35] reports a number of columns together with a template', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    checkLayoutProps('Columns', { template: 'main-aside' }); checkLayoutProps('Columns', { template: 'equal', columns: 3 }); checkLayoutProps('Columns', { columns: 3 });
    expect(warn).not.toHaveBeenCalled();
    checkLayoutProps('Columns', { template: 'aside-main', minItemWidth: '10rem' });
    expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toMatch(/^Hawiyah: Columns has two columns with template="aside-main"/);
  });
});
