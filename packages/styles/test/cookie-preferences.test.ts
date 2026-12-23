import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

const css = sheets.map(sheet).join('\n'), own = sheet('cookie-preferences.css'), NARROW = ['(max-width: 39.999rem)'];
const show = (html: string) => { document.body.innerHTML = html; return (selector: string, property: string, media: readonly string[] = []) => cascade(css, document.querySelector(selector)!, property, media); };
const settings = '<section class="hw-cookie-preferences"><h2>Cookie settings</h2><p id="text">Choose your cookies.</p><ul class="hw-cookie-preferences-list" role="list"><li><div class="hw-field"></div><span class="hw-cookie-preferences-required">Always on</span><details class="hw-collapsible"><summary>Details</summary></details></li></ul><p class="hw-error" role="alert">Not saved.</p><div class="hw-button-group"></div><p class="hw-cookie-consent-message" tabindex="-1">Saved.</p></section>';
afterEach(() => document.body.replaceChildren());

describe('the look of the cookie settings', () => {
  it('[PREFERENCES-15] the buttons after the first one share the width equally, and on a phone every button has a row', () => {
    const style = show(settings);
    expect(style('.hw-button-group', 'display')).toBe('grid'); expect(style('.hw-button-group', 'grid-auto-flow')).toBe('column'); expect(style('.hw-button-group', 'grid-auto-columns')).toBe('minmax(0, 1fr)');
    expect(style('.hw-button-group', 'grid-auto-flow', NARROW)).toBe('row'); expect(style('.hw-button-group', 'grid-template-columns', NARROW)).toBe('minmax(0, 1fr)'); expect(style('.hw-button-group', 'inline-size', NARROW)).toBe('100%');
  });
  it('[PREFERENCES-15] the text is quiet, the message after the choice is not, and an error keeps the colour of errors', () => {
    const style = show(settings);
    expect(style('#text', 'color')).toBe('var(--hw-color-text-muted)'); expect(style('.hw-error', 'color')).toBe('var(--hw-color-danger)'); expect(style('.hw-cookie-consent-message', 'color')).toBe('var(--hw-color-text)');
    for (const part of ['h2', '#text', '.hw-error', '.hw-cookie-consent-message']) expect(style(part, 'margin'), part).toBe('0');
  });
  it('[PREFERENCES-15] a list without bullets; the word stands beside the switch, and on a phone below it; the details have the whole width', () => {
    const style = show(settings);
    expect(style('ul', 'list-style')).toBe('none'); expect(style('ul', 'padding')).toBe('0'); expect(style('li', 'grid-template-columns')).toBe('minmax(0, 1fr) auto'); expect(style('li', 'grid-template-columns', NARROW)).toBe('minmax(0, 1fr)');
    expect(style('.hw-field', 'grid-column')).toBe('1'); expect(style('.hw-field', 'min-inline-size')).toBe('0'); expect(style('.hw-collapsible', 'grid-column')).toBe('1 / -1'); expect(style('summary', 'box-sizing')).toBe('border-box');
  });
  it('[PREFERENCES-15] the focus that the component sets on the title or on the message has the frame of the library, in this region too', () => {
    const rules = sheet('cookie-consent.css');
    expect(rules).toMatch(/:is\(\.hw-cookie-consent, \.hw-cookie-preferences\) > :is\(\.hw-cookie-consent-message, h1, h2, h3, h4, h5, h6\):focus \{ outline: none; \}/);
    expect(rules).toMatch(/:is\(\.hw-cookie-consent, \.hw-cookie-preferences\) > :is\(\.hw-cookie-consent-message, h1, h2, h3, h4, h5, h6\):focus-visible \{[^}]*outline: var\(--hw-focus-width\) solid var\(--hw-color-focus-contrast\); outline-offset: var\(--hw-focus-offset\); \}/);
  });
  it('[PREFERENCES-15] the link to the policy stands alone, so it is a target of 24px', () => {
    const style = show('<section class="hw-cookie-preferences"><a class="hw-link" href="#policy">Cookie policy</a></section>');
    expect(style('a', 'justify-self')).toBe('start'); expect(style('a', 'padding-block')).toBe('calc((1.5rem - 1lh) / 2)'); expect(style('a', 'font-size')).toBe('var(--hw-text-sm)');
  });
  it('[PREFERENCES-15] uses logical properties and no raw colour', () => {
    expect(own).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|min-height|max-height)\s*:/); expect(own).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
