import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

const css = sheets.map(sheet).join('\n'), own = sheet('cookie-consent.css');
const show = (html: string) => { document.body.innerHTML = html; return (selector: string, property: string, media: readonly string[] = []) => cascade(css, document.querySelector(selector)!, property, media); };
afterEach(() => document.body.replaceChildren());

describe('the look of the question about cookies', () => {
  it('[CONSENT-16] the text is quiet, the message after the choice is not, and an error keeps the colour of errors', () => {
    const style = show('<section class="hw-cookie-consent"><h2>Cookies</h2><p id="text">Optional cookies.</p><p class="hw-error" role="alert">Not saved.</p><p class="hw-cookie-consent-message" tabindex="-1">Saved.</p></section>');
    expect(style('#text', 'color')).toBe('var(--hw-color-text-muted)'); expect(style('.hw-error', 'color')).toBe('var(--hw-color-danger)'); expect(style('.hw-cookie-consent-message', 'color')).toBe('var(--hw-color-text)');
    for (const part of ['#text', '.hw-error', '.hw-cookie-consent-message']) expect(style(part, 'margin'), part).toBe('0');
  });
  it('[CONSENT-19] accept and reject share one row and one width, the way to the preferences is as wide as its text; on a phone they stand below each other', () => {
    const style = show('<section class="hw-cookie-consent"><div class="hw-button-group"><button></button><button></button><button></button></div></section>'), group = (property: string, media: readonly string[] = []) => style('.hw-button-group', property, media);
    expect([group('display'), group('grid-auto-flow'), group('grid-template-columns'), group('grid-auto-columns'), group('inline-size'), group('max-inline-size')]).toEqual(['grid', 'column', 'repeat(2, minmax(0, 1fr))', undefined, 'fit-content', '100%']);
    const phone = ['(max-width: 39.999rem)']; expect([group('display', phone), group('grid-auto-flow', phone), group('grid-template-columns', phone), group('inline-size', phone)]).toEqual(['grid', 'row', 'minmax(0, 1fr)', '100%']);
  });
  it('[CONSENT-16] uses logical properties and no raw colour', () => {
    expect(own).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(own).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
