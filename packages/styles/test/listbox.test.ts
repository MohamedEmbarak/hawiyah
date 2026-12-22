// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
const components = readFileSync(fileURLToPath(new URL('../src/components.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** The declarations of the first rule whose selector is exactly `selector`. */
const declarations = (selector: string) => {
  const start = components.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`no rule for ${selector}`);
  return components.slice(start + selector.length + 3, components.indexOf('}', start)).trim();
};

describe('listbox geometry', () => {
  it('sizes an option row by its border box, so padding stays inside the control height', () => {
    expect(declarations('.hw-option')).toMatch(/(?:^|;\s*)box-sizing: border-box;/);
    expect(declarations('.hw-option')).toContain('min-block-size: var(--hw-control-height);');
  });
  it('takes the height of the open list from --hw-listbox-max-block-size, 18rem by default', () => {
    const list = declarations('.hw-listbox');
    expect(list).toContain('max-block-size: var(--hw-listbox-max-block-size, 18rem);');
    expect(list).not.toMatch(/max-block-size: 18rem/);
  });
});
