// @vitest-environment node
// CONTRACT.md, "Content policy": a page needs no style and no script element, no code from text and no address with data in
// it, and a style attribute holds custom properties only. tests/host/content-policy.spec.ts serves a page of each adapter
// with the header; this reads the sources, so that it holds for every component.
import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

const packages = new URL('../packages/', import.meta.url);
const sources = ['tokens', 'styles', 'core', 'vanilla', 'react', 'vue', 'angular'].flatMap(name => readdirSync(new URL(`${name}/src/`, packages), { recursive: true, encoding: 'utf8' })
  .filter(file => /\.(?:tsx?|css)$/u.test(file)).map(file => `${name}/src/${file.replaceAll('\\', '/')}`))
  // A comment may name what the code must not do; the lines keep their numbers.
  .map(file => ({ file, text: readFileSync(new URL(file, packages), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gmu, comment => comment.replace(/[^\n]/gu, ' ')) }));

it.each([
  ['a style or a script element', /createElement(?:NS)?\((?:[^()]*,\s*)?['"`](?:style|script)\b|\bh\(\s*['"`](?:style|script)\b|<\/?(?:style|script)\b|\bstyle(?:s|Url|Urls)\s*:\s*[[`'"]/u, ["document.createElement('style')", "h('script', { src })", '<style>{css}</style>', "styles: ['.a{}']"]],
  ['a style sheet from a script', /adoptedStyleSheets|insertRule|new CSSStyleSheet/u, ['document.adoptedStyleSheets = [sheet]']],
  ['code from text', /\beval\(|\bnew Function\b|\bset(?:Timeout|Interval)\(\s*['"`]|javascript:/u, ['eval(text)', "setTimeout('go()', 5)"]],
  ['an address with data in it, or one of another site', /url\(\s*['"]?(?:data|blob|https?):|['"`](?:data|blob):|createObjectURL|@import\s+(?:url\()?['"]?https?:/u, ['mask: url("data:image/svg+xml,…")', "image.src = 'data:image/png;base64,…'", 'URL.createObjectURL(file)', "@import 'https://example.org/a.css'"]],
  ['a style attribute from text', /setAttribute\(\s*['"`]style['"`]|\[attr\.style\]|[\s`'"]style="/u, ["bar.setAttribute('style', value)", '<div [attr.style]="value">', '`<div style="width: 4px">`']],
  ['a bound style of Angular that is not a custom property', /\[style\.(?!--hw-)|\[style\](?!': 'styles')/u, ['<i [style.width.%]="value">', '<i [style]="{ width }">']],
])('[CONTENT-POLICY-05] no package has %s', (_, pattern, refused) => {
  for (const example of refused) expect(example).toMatch(pattern);
  const found = sources.flatMap(({ file, text }) => text.split('\n').flatMap((line, index) => pattern.test(line) ? [`${file}:${index + 1}: ${line.trim().slice(0, 120)}`] : []));
  expect(found).toEqual([]);
});

it('[CONTENT-POLICY-06] React and Vue set custom properties only, beside the style of the application', () => {
  /** What a value of `style` sets under another name than --hw-…: `style` is what the application passes, `layoutStyles`,
   * `layoutItemStyles` and `cssValue` return custom properties, and `[name]` is the parameter of `cssValue`, which is typed as one. */
  const others = (value: ts.Expression): string[] => {
    if (ts.isAsExpression(value) || ts.isParenthesizedExpression(value)) return others(value.expression);
    if (ts.isObjectLiteralExpression(value)) return value.properties.flatMap(property => ts.isSpreadAssignment(property) ? others(property.expression) : [property.name!.getText()].filter(name => !/^(?:['"]--hw-|\[name\]$)/u.test(name)));
    return /^(?:style$|layout(?:Item)?Styles\(|cssValue\()/u.test(value.getText()) ? [] : [value.getText()];
  };
  let seen = 0;
  const found: string[] = [];
  for (const { file, text } of sources.filter(({ file }) => /^(?:react|vue)\//u.test(file))) {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node: ts.Node): void => {
      const value = ts.isJsxAttribute(node) && node.name.getText() === 'style' && node.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression
        : ts.isPropertyAssignment(node) && node.name.getText() === 'style' ? node.initializer : undefined;
      if (value) { seen++; found.push(...others(value).map(name => `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${name}`)); }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(found).toEqual([]);
  expect(seen).toBeGreaterThan(6);
});
