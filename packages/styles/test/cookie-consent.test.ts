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
  it('[CONSENT-21] top is a band in the flow of the page, as wide as it, with its content at the width of Container', () => {
    const style = show('<section class="hw-cookie-consent" data-variant="top"></section>'), part = '.hw-cookie-consent';
    expect([style(part, 'position'), style(part, 'border-width'), style(part, 'border-block-end-width'), style(part, 'border-radius'), style(part, 'box-shadow')]).toEqual([undefined, '0', '1px', '0', 'none']);
    expect(style(part, 'padding-inline')).toBe('max(var(--_hw-cookie-consent-gutter), (100% - var(--hw-content-max)) / 2)'); expect(style(part, '--_hw-cookie-consent-gutter')).toBe('var(--hw-content-gutter, 1.5rem)'); expect(style(part, '--_hw-cookie-consent-gutter', ['(max-width: 37.499rem)'])).toBe('var(--hw-content-gutter-mobile, 1rem)');
  });
  it('[CONSENT-21] banner is fixed above the safe area, at most half as high as the window, and in the flow of a low window', () => {
    const style = show('<section class="hw-cookie-consent" data-variant="banner"><div class="hw-button-group"></div></section>'), part = '.hw-cookie-consent', high = ['screen and (min-height: 30rem)'], phone = [...high, 'screen and (min-height: 30rem) and (max-width: 39.999rem)'];
    expect([style(part, 'position'), style(part, 'max-block-size')]).toEqual([undefined, undefined]);
    expect([style(part, 'position', high), style(part, 'inset-block-end', high), style(part, 'max-block-size', high), style(part, 'overflow', high)]).toEqual(['fixed', 'calc(var(--hw-space-4) + env(safe-area-inset-bottom, 0px))', 'min(50dvh, 24rem)', 'auto']);
    // Sticky ends at the edges of the parent, which for a part of a grid is its row.
    expect([style(part, 'display', phone), style('.hw-button-group', 'position', phone), style('.hw-button-group', 'inset-block-end', phone), style('.hw-button-group', 'background', phone)]).toEqual(['flex', 'sticky', '0', 'var(--hw-color-surface-raised)']); expect(style('.hw-button-group', 'position', high)).toBeUndefined();
  });
  it('[CONSENT-21] the page gets room for what the banner covers, on the screen only, and nothing without a banner', () => {
    const root = document.documentElement, high = ['screen and (min-height: 30rem)'], room = (media: readonly string[] = high) => cascade(css, root, 'padding-block-end', media), stop = () => cascade(css, root, 'scroll-padding-block-end', high);
    show('<section class="hw-cookie-consent" data-variant="top"></section>'); expect(room()).toBeUndefined(); const usual = stop();
    show('<section class="hw-cookie-consent" data-variant="banner"></section>'); expect(room()).toBe('var(--hw-cookie-consent-size, 14rem)'); expect(stop()).toBe('calc(max(var(--hw-floating-offset, 0px), var(--hw-cookie-consent-size, 14rem)) + var(--hw-floating-block-size, 0px))'); expect(room([])).toBeUndefined();
    show('<section class="hw-cookie-consent" data-variant="banner" hidden></section>'); expect(room()).toBeUndefined(); expect(stop()).toBe(usual);
    root.style.setProperty('--hw-cookie-consent-size', '216px'); expect(room()).toBe('var(--hw-cookie-consent-size)'); root.removeAttribute('style'); expect(room()).toBeUndefined();
  });
  it('[CONSENT-16] uses logical properties and no raw colour', () => {
    expect(own).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(own).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
