// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { minifyCss } from '../../../scripts/minify-css.mjs';

const file = (name: string) => new URL(`../dist/${name}`, import.meta.url);
const read = (name: string) => readFileSync(file(name), 'utf8');

it.each([
  ['comments and spaces', '/* note */\n.a ,\n.b {\n  color : red ;\n  margin: 0 auto;\n}\n\n.c { }', '.a,.b{color :red;margin:0 auto}.c{}'],
  ['the space that is a descendant combinator', '.a :hover, .a :is(.b, .c) > .d { top: 0 }', '.a :hover,.a :is(.b,.c) > .d{top:0}'],
  ['the spaces of an expression', '.a { width: calc( 100% - ( 2 * var( --x ) ) ) }', '.a{width:calc(100% - (2 * var(--x)))}'],
  ['strings and addresses', `.a::after { content: "a ; b /* c */  { d" ; background: url( './x y.svg' ) , url(./a.svg) }`, `.a::after{content:"a ; b /* c */  { d";background:url('./x y.svg'),url(./a.svg)}`],
  ['a custom property that is empty', ':root {\n  --on: ;\n  --off: initial;\n}\n.a { --last: ; }', ':root{--on: ;--off:initial}.a{--last: }'],
  ['the inner spaces of a custom property', ':root { --font: "A B",\n    Arial; --shadow: 0 1px 2px rgb( 0 0 0 / 5% ) }', ':root{--font:"A B", Arial;--shadow:0 1px 2px rgb( 0 0 0 / 5% )}'],
  ['rules with a condition', '@media (min-width: 40rem) and (prefers-reduced-motion: reduce) {\n  .a { top: 1px !important; }\n}', '@media (min-width:40rem) and (prefers-reduced-motion:reduce){.a{top:1px!important}}'],
])('[MIN-CSS-01] removes what has no meaning and keeps %s', (_, source, expected) => {
  expect(minifyCss(source)).toBe(expected);
});

it('[MIN-CSS-02] styles.min.css holds the rules of styles.css, beside the files that they name', () => {
  const full = read('styles.css'), short = read('styles.min.css');
  const rules = (css: string) => css.replace(/("(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*')|\/\*[\s\S]*?\*\/|\s+/gu, '$1').replace(/;\}/gu, '}');
  // tests/host/browser-file.spec.ts compares the two in a browser, where a missing space would show.
  expect(rules(short) === rules(full)).toBe(true);
  expect(short.length).toBeLessThan(full.length * 0.95);
  expect(short.match(/\/\*/gu)).toHaveLength(1);
  expect(short).toMatch(/^\/\*! Hawiyah \d+\.\d+\.\d+\S*: .*Apache License 2\.0/u);
  const addresses = [...short.matchAll(/url\(['"]?([^'")]+)/gu)].map(([, address]) => address!);
  expect(addresses.length).toBeGreaterThan(20);
  expect(addresses.filter(address => !existsSync(file(address)))).toEqual([]);
});
