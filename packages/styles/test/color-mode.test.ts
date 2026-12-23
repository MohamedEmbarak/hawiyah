import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { themes } from '@hawiyah/tokens';
import { describe, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

describe('the mode of a page', () => {
  const dark = '@media screen and (prefers-color-scheme: dark)';
  it('one sheet asks for the mode, so that no rule can forget the mode of the device', () => {
    // print.css names every boundary of a theme or a mode, whichever it is. A new rule for dark reads the switch of foundations.css.
    expect(sheets.filter(name => /data-hw-mode/u.test(sheet(name)))).toEqual(['foundations.css', 'print.css']);
    expect(sheets.filter(name => /prefers-color-scheme/u.test(sheet(name)))).toEqual(['foundations.css']);
    expect(sheet('print.css')).not.toMatch(/data-hw-mode=/u);
  });
  it('a picture has one file for each mode, because a browser may not tell it which mode the page has', () => {
    const assets = resolve(import.meta.dirname, '../src/assets'), read = (file: string) => readFileSync(resolve(assets, file), 'utf8');
    const pictures = readdirSync(assets, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.svg'));
    expect(pictures.length).toBeGreaterThan(60);
    expect(pictures.filter(file => /@media|<style/u.test(read(file)))).toEqual([]);
    const colour = (file: string) => /stroke="(#[\da-f]{6})"/iu.exec(read(file))?.[1]?.toLowerCase();
    for (const name of ['select-down', 'select-up']) expect([colour(`${name}.svg`), colour(`${name}-dark.svg`)], name).toEqual([themes.dga.light.color.text, themes.dga.dark.color['text-subtle']].map(value => value.toLowerCase()));
    // The rule reads both, as every rule that has a value of its own for dark.
    for (const name of ['down', 'up']) expect(sheet('select.css')).toContain(`var(--_hw-dark-on, var(--hw-profile-select-${name},)) var(--_hw-dark-off, var(--hw-profile-select-${name}-dark,))`);
  });
  it('the switch is light on paper and without the attribute, and that of the device for "system"', () => {
    const css = sheet('foundations.css');
    const dressed = (mode: string | null, media: string[]) => {
      const page = document.createElement('div'); if (mode) page.dataset.hwMode = mode;
      const values = ['--_hw-dark-on', '--_hw-dark-off'].map(name => cascade(css, page, name, media.map(query => query.replace('@media ', ''))));
      // An empty value lets its fallback out, "initial" lets it in.
      return JSON.stringify(values) === JSON.stringify(['initial', '']) ? 'light' : JSON.stringify(values) === JSON.stringify(['', 'initial']) ? 'dark' : values;
    };
    const seen = (mode: string | null) => [[], ['screen'], ['screen', dark]].map(media => dressed(mode, media));
    expect(seen('light')).toEqual(['light', 'light', 'light']);
    expect(seen('dark')).toEqual(['light', 'dark', 'dark']);
    expect(seen('system')).toEqual(['light', 'light', 'dark']);
  });
});
