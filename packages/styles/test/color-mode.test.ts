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
