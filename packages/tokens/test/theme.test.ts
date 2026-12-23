import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createThemeVariables, cssVariableNames, tokens } from '../src/index';

describe('DGA default and explicit legacy theme contracts', () => {
  it('keeps switch geometry density-owned and accepts scoped overrides', () => {
    for (const theme of ['dga', 'hawiyah', 'custom'] as const) {
      for (const density of ['comfortable', 'compact', 'mobile'] as const) {
        const values = createThemeVariables({}, {theme, density});
        const mobile = density === 'mobile';
        expect(values['--hw-switch-width']).toBe(mobile ? '3.25rem' : '2.75rem');
        expect(values['--hw-switch-height']).toBe(mobile ? '2rem' : '1.625rem');
        expect(values['--hw-switch-thumb-size']).toBe(mobile ? '1.75rem' : '1.125rem');
        expect(values['--hw-switch-thumb-offset']).toBe(mobile ? 'calc(0.125rem - 1px)' : '0.1875rem');
        expect(values['--hw-switch-thumb-offset-checked']).toBe(mobile ? 'calc(1.375rem - 1px)' : '1.3125rem');
      }
    }
    expect(createThemeVariables({'--hw-switch-width': '4rem'}, {density:'mobile'})['--hw-switch-width']).toBe('4rem');
  });
  it('isolates source-informed component motion from legacy and generic timing', () => {
    const dga = createThemeVariables();
    expect(dga['--hw-duration-switch']).toBe('200ms');
    expect(dga['--hw-duration-spinner']).toBe('1000ms');
    expect(dga['--hw-ease-switch']).toBe('cubic-bezier(0.42, 0, 0.58, 1)');
    expect(dga['--hw-duration-normal']).toBe('180ms');
    expect(dga['--hw-duration-tab-bar']).toBe('300ms');
    expect(dga['--hw-duration-accordion']).toBe('300ms');
    expect(dga['--hw-duration-accordion-indicator']).toBe('200ms');
    const legacy = createThemeVariables({}, {theme:'hawiyah'});
    expect(legacy['--hw-duration-switch']).toBe('180ms');
    expect(legacy['--hw-duration-spinner']).toBe('700ms');
    expect(legacy['--hw-ease-switch-track']).toBe('ease');
    expect(legacy['--hw-duration-tab-bar']).toBe('0ms');
    expect(legacy['--hw-duration-accordion']).toBe('0ms');
    expect(legacy['--hw-duration-accordion-indicator']).toBe('0ms');
    expect(createThemeVariables({'--hw-duration-switch':'350ms'}, {theme:'custom'})['--hw-duration-switch']).toBe('350ms');
  });
  it('keeps mobile field minimums separate from button sizes and caller overrides', () => {
    for (const theme of ['dga', 'hawiyah', 'custom'] as const) {
      const mobile = createThemeVariables({}, {theme, density:'mobile'});
      expect(mobile['--hw-control-field-min-height']).toBe('2.75rem');
      expect(mobile['--hw-control-height']).toBe('2.5rem');
      expect(mobile['--hw-control-height-sm']).toBe('2rem');
      expect(mobile['--hw-control-height-lg']).toBe('2.75rem');
    }
    expect(createThemeVariables({}, {density:'compact'})['--hw-control-field-min-height']).toBe('0px');
    expect(createThemeVariables({'--hw-control-height':'3rem'}, {density:'mobile'})['--hw-control-height']).toBe('3rem');
  });
  it('refuses the automatic density, which one object cannot hold, and names the attribute', () => {
    expect(() => createThemeVariables({}, {density:'auto'})).toThrow(/createThemeVariables.*data-hw-density="auto"/u);
  });
  it('writes the automatic density from the tables of comfortable and mobile, with no more weight than any other', () => {
    const css = readFileSync(resolve(__dirname, '../src/tokens.css'), 'utf8');
    const table = (selector: string) => Object.fromEntries([...css.split(`${selector} {\n`)[1]!.split('}')[0]!.matchAll(/(--hw-[\w-]+): ([^;]+);/gu)].map(([, name, value]) => [name, value]));
    const names = Object.keys(table(':where([data-hw-density="compact"])'));
    const values = (density: 'comfortable' | 'mobile') => { const all = createThemeVariables({}, {density}) as Record<string, string>; return Object.fromEntries(names.map(name => [name, all[name]])); };
    expect(names).toContain('--hw-control-field-min-font-size');
    expect(table(':where([data-hw-density="comfortable"], [data-hw-density="auto"])')).toEqual(values('comfortable'));
    // A field with a text below 16px makes Safari on iOS enlarge the page. The fixed densities keep the text they had.
    const phone = '@media (pointer: coarse), (max-width: 39.999rem) {\n  :where([data-hw-density="auto"])';
    expect(table(phone)).toEqual({...values('mobile'), '--hw-control-field-min-font-size': '16px'});
    // A part with a density of its own keeps it, because no rule of "auto" weighs more than its rule.
    expect(css.match(/^.*data-hw-density.*$/gmu)!.filter(line => !/^\s*:where\([^()]*\) \{$/u.test(line))).toEqual([]);
  });
  it('gives both colours for the mode of the device, and leaves everything that is no colour as it is', () => {
    for (const theme of ['dga', 'hawiyah', 'custom'] as const) {
      const [light, dark, system] = (['light', 'dark', 'system'] as const).map(mode => createThemeVariables({}, {theme, mode}) as Record<string, string>);
      // The two colours are those whose contrast contrast.test.mjs measures. An alias, such as the colours of code, follows its target.
      expect(system, theme).toEqual(Object.fromEntries(Object.entries(light!).map(([name, value]) => [name, name.startsWith('--hw-color-') && !value.startsWith('var(') ? `light-dark(${value}, ${dark![name]})` : value])));
    }
    expect(createThemeVariables({}, {mode:'system'})['--hw-color-canvas']).toBe('light-dark(#F9FAFB, #111927)');
    expect(createThemeVariables({'--hw-color-primary':'#123456'}, {mode:'system'})['--hw-color-primary']).toBe('#123456');
  });
  it('writes the dark values for the screen alone, and asks the device only for "system"', () => {
    const css = readFileSync(resolve(__dirname, '../src/tokens.css'), 'utf8'), blocks = css.replace(/\/\*[\s\S]*?\*\//gu, '').trim().split(/\n\n(?=\S)/u);
    // With light-dark() a boundary follows its color-scheme; the values without it stand in the two rules for dark.
    const dark = blocks.filter(block => /color-scheme: [a-z ]*dark|: var\(--hw-palette-dark/u.test(block)).map(block => [block.split(' {\n')[0], [...block.matchAll(/^  (:where\(.*\)) \{$/gmu)].map(match => match[1])]);
    expect(dark).toEqual([['@media screen', [':where([data-hw-mode="dark"])', ':where([data-hw-mode="system"])']], ['@media screen and (prefers-color-scheme: dark)', [':where([data-hw-mode="system"])']]]);
    // On paper, and before the two, every boundary is light: also "system", and a page without the attribute.
    expect(blocks.filter(block => block.includes('color-scheme: light;')).map(block => block.split(' {\n')[0])).toEqual([':where(:root)', ':where([data-hw-mode="light"], [data-hw-mode="dark"], [data-hw-mode="system"])']);
  });
  it('makes the large size larger than the default one and draws one focus ring in every theme', () => {
    for (const theme of ['dga', 'hawiyah', 'custom'] as const) for (const mode of ['light', 'dark'] as const) {
      const heights = (density: 'comfortable' | 'compact' | 'mobile') => {
        const values = createThemeVariables({}, {theme, mode, density});
        return [values['--hw-control-height-sm'], values['--hw-control-height'], values['--hw-control-height-lg']];
      };
      expect(heights('comfortable')).toEqual(['2rem', '2.5rem', '2.75rem']);
      expect(heights('compact')).toEqual(['1.5rem', '2rem', '2.5rem']);
      expect(heights('mobile')).toEqual(['2rem', '2.5rem', '2.75rem']);
      const values = createThemeVariables({}, {theme, mode});
      expect([values['--hw-focus-width'], values['--hw-focus-offset']]).toEqual(['2px', '2px']);
      expect(values['--hw-color-surface-hover']).toMatch(/^#[\da-f]{6}$/i);
      expect(values['--hw-color-primary-subtle-hover']).toMatch(/^#[\da-f]{6}$/i);
    }
  });
  it('uses the mapped reference in plain exports, custom defaults and SSR variables', () => {
    expect(tokens.color.primary).toBe('#1B8354');
    const defaults = createThemeVariables();
    expect(defaults['--hw-color-primary']).toBe('#1B8354');
    expect(defaults['--hw-content-max']).toBe('80rem');
    expect(defaults['--hw-radius-md']).toBe('0.5rem');
    expect(createThemeVariables({}, {theme:'custom'})).toEqual(defaults);
    expect(Object.keys(defaults).sort()).toEqual([...cssVariableNames].sort());
  });
  it('retains explicit Hawiyah palette and foundation dimensions across modes', () => {
    const legacy = createThemeVariables({}, {theme:'hawiyah'});
    expect(legacy['--hw-color-primary']).toBe('#006a64');
    expect(legacy['--hw-radius-md']).toBe('0.625rem');
    expect(legacy['--hw-content-max']).toBe('78rem');
    expect(createThemeVariables({}, {theme:'hawiyah',mode:'dark'})['--hw-radius-md']).toBe(legacy['--hw-radius-md']);
  });
  it('uses source dark semantics while retaining caller overrides and density', () => {
    const values = createThemeVariables({'--hw-color-primary':'#123456'}, {mode:'dark',density:'compact'});
    expect(values['--hw-color-primary']).toBe('#123456');
    expect(values['--hw-color-canvas']).toBe('#111927');
    expect(values['--hw-control-height']).toBe('2rem');
    expect(values['--hw-duration-input']).toBe('500ms');
    expect(values['--hw-ease-input']).toBe('ease');
  });
  it('exports code colours as aliases that follow their targets through themes, modes and overrides', () => {
    const roles = ['surface', 'text', 'border', 'comment', 'punctuation', 'keyword', 'property', 'string', 'constant', 'attribute', 'tag', 'type', 'function'];
    for (const theme of ['dga', 'hawiyah', 'custom'] as const) for (const mode of ['light', 'dark'] as const) {
      const values = createThemeVariables({}, {theme, mode}) as Record<string, string>;
      for (const role of roles) {
        const target = /^var\((--hw-color-[a-z-]+)\)$/.exec(values[`--hw-color-code-${role}`])?.[1];
        expect(target, `${theme} ${mode} ${role}`).toBeDefined();
        expect(values[target!], `${theme} ${mode} ${role}`).toMatch(/^#[\da-f]{6}$/i);
      }
    }
    expect(roles.every(role => (cssVariableNames as readonly string[]).includes(`--hw-color-code-${role}`))).toBe(true);
    expect((tokens.color as Record<string, string>)['code-keyword']).toBe('var(--hw-color-info)');
    expect(tokens.font.mono.split(',').slice(0, 3).map(family => family.trim())).toEqual(['"HawiyahRiyal"', '"IBM Plex Mono"', '"Hawiyah Code Arabic"']);
  });
});
