// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { layoutItemStyles, layoutStyles, type LayoutDirection, type LayoutItemProps, type LayoutProps } from '../src/layout.js';

// Developer diagnostics stay in English and carry the "Hawiyah:" prefix.
describe('layout errors', () => {
  const cases: Array<[string, LayoutProps, ErrorConstructor]> = [
    ['an empty CSS length', { maxWidth: ' ' }, TypeError],
    ['a spacing number outside the token scale', { gap: 17 }, RangeError],
    ['a column count below one', { columns: 0 }, RangeError],
    ['a ratio that is not positive', { ratio: 0 }, RangeError],
    ['a gap between the rows outside the token scale', { rowGap: { md: 17 as 16 } }, RangeError],
    ['a gap between the columns that is empty', { columnGap: '' }, TypeError],
    ['half a step of the scale', { paddingBlock: 1.5 as 1 }, RangeError],
    ['a negative padding', { paddingInline: -1 as 1 }, RangeError],
    ['a reversed direction', { direction: { md: 'row-reverse' as LayoutDirection } }, RangeError],
  ];
  for (const [name, props, type] of cases) it(`reports ${name} with the Hawiyah prefix`, () => {
    expect(() => layoutStyles(props)).toThrow(type);
    expect(() => layoutStyles(props)).toThrow(/^Hawiyah: Layout /);
  });
  const items: Array<[string, LayoutItemProps]> = [['a span below one', { span: 0 }], ['half a column', { span: { md: 1.5 } }], ['a start below one', { start: 0 }], ['a span below one behind a start', { start: 2, span: -1 }]];
  for (const [name, props] of items) it(`[LAYOUT-33] reports ${name} with the Hawiyah prefix`, () => {
    expect(() => layoutItemStyles(props)).toThrow(RangeError);
    expect(() => layoutItemStyles(props)).toThrow(/^Hawiyah: Layout (?:spans|starts) must be positive integers\.$/);
  });
});
