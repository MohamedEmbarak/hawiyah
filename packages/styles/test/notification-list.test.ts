import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

const css = sheets.map(sheet).join('\n'), own = sheet('notification-list.css'), NARROW = ['(max-width: 39.999rem)'], TOUCH = ['(pointer: coarse)'];
const show = (html: string) => { document.body.innerHTML = html; return (selector: string, property: string, media: readonly string[] = []) => cascade(css, document.querySelector(selector)!, property, media); };
const button = (attributes: string) => `<button type="button" class="hw-button" data-variant="ghost" data-size="md" ${attributes}></button>`;
const list = `<section class="hw-notification-list"><h2>Notifications</h2><ul><li data-state="unread"><h3><a class="hw-link" href="#one">One</a></h3><span class="hw-badge" data-tone="info">Unread</span><p>Text</p><time>Today</time><img alt=""><div class="hw-notification-actions">${button('data-hw-mark-read')}${button('id="second"')}</div>${button('data-hw-dismiss')}</li></ul></section>`;
afterEach(() => document.body.replaceChildren());

describe('the look of the notifications', () => {
  it('[NOTIFICATION-07] title, badge and close button share the first row; the rest of an entry spans it, also what the application adds', () => {
    const style = show(list);
    expect(style('li', 'grid-template-columns')).toBe('[text] minmax(0, 1fr) [badge] auto [close] auto [end]');
    expect(['h3', '.hw-badge', '[data-hw-dismiss]'].map(part => [style(part, 'grid-column'), style(part, 'grid-row')])).toEqual([['text', '1'], ['badge', '1'], ['close', '1']]);
    for (const part of ['p', 'time', 'img', '.hw-notification-actions']) { expect(style(part, 'grid-column'), part).toBe('text / end'); expect(style(part, 'min-inline-size'), part).toBe('0'); }
  });
  it('[NOTIFICATION-07] on a phone the badge stands under the title, in the same column', () => {
    const style = show(list);
    expect(style('li', 'grid-template-columns', NARROW)).toBe('[text badge] minmax(0, 1fr) [close] auto [end]'); expect(style('.hw-badge', 'grid-row', NARROW)).toBe('2'); expect(style('.hw-badge', 'justify-self', NARROW)).toBe('start'); expect(style('[data-hw-dismiss]', 'grid-row', NARROW)).toBe('1');
  });
  it('[NOTIFICATION-07] the close button is the one of the library, 2.5rem square, and takes no height from the title', () => {
    const style = show(list);
    expect(style('[data-hw-dismiss]', 'min-block-size')).toBe('2.5rem'); expect(style('[data-hw-dismiss]', 'padding')).toBe('0 calc(0.625rem - 1px)'); expect(style('[data-hw-dismiss]', '--hw-icon-context-size')).toBe('1.25rem'); expect(style('[data-hw-dismiss]', '--hw-button-fg')).toBe('var(--hw-color-text-muted)');
    expect(style('[data-hw-dismiss]', 'margin-block')).toBe('calc((var(--_hw-notification-line) - 2.5rem) / 2)'); expect(style('[data-hw-dismiss]', 'margin-inline-end')).toBe('-0.625rem');
  });
  it('[NOTIFICATION-07] the label of the first action begins where the text begins, and by touch every target is 44px high', () => {
    const style = show(list);
    expect(style('[data-hw-mark-read]', 'padding-inline')).toBe('var(--hw-space-2)'); expect(style('[data-hw-mark-read]', 'font-size')).toBe('inherit'); expect(style('[data-hw-mark-read]', 'margin-inline-start')).toBe('calc(-1 * var(--hw-space-2) - 1px)'); expect(style('#second', 'margin-inline-start')).toBeUndefined(); expect(style('.hw-notification-actions', 'flex-wrap')).toBe('wrap');
    expect(style('[data-hw-mark-read]', 'min-block-size', TOUCH)).toBe('2.75rem'); expect(own).toMatch(/\[data-hw-dismiss\]::after \{ content: ''; position: absolute; inset: -3px; \}/);
  });
  it('[NOTIFICATION-07] uses logical properties and no raw colour', () => {
    expect(own).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|min-height|max-height)\s*:/); expect(own).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
