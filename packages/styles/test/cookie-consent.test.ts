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
  it('[CONSENT-16] uses logical properties and no raw colour', () => {
    expect(own).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(own).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
