import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* Dialog and Drawer, as far as the sheets alone say it. tests/host/dialog-look.spec.ts measures them in a browser. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const close = (more = '') => `<button class="hw-button" id="close" type="button" data-variant="ghost" data-size="md" aria-label="Close" ${more}><span class="hw-icon"></span></button>`;
const drawer = (attributes: string, more = '') => `<dialog class="hw-dialog hw-drawer" data-side="end" open ${attributes}><header class="hw-dialog-header"><h2>Filters</h2>${close(more)}</header><div class="hw-dialog-body"><p id="note" style="">Text</p><a class="hw-link" id="link" href="#">Guide</a><button class="hw-button" id="outline" data-variant="outline">Clear</button></div><footer class="hw-dialog-footer"><button class="hw-button" id="cancel" data-variant="secondary">Cancel</button></footer></dialog>`;
const show = (html: string) => { document.body.innerHTML = html; return (selector: string) => { const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; }; };
/** The smallest distance of two fills that is seen, see look.ts. */
const seen = 3.9;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(themes.map(([theme, mode]) => { const look = palette(theme, mode); return [look.name, look, mode] as const; }))('%s', (_, look, mode) => {
  const color = (name: string) => look.token(`color-${name}`);

  it('[DIALOG-MUTED-01] everything in a drawer on the grey ground can be read, and its footer stands apart from it', () => {
    const at = show(drawer('data-surface="muted"')), ground = look.style(at('dialog'), 'background-color');
    expect(ground).toBe(color('surface-muted')); expect(look.distance(ground), 'the ground beside a white page').toBeGreaterThanOrEqual(mode === 'light' ? seen : 0);
    for (const [name, text] of [['text', color('text')], ['text-muted', color('text-muted')], ['link', look.style(at('#link'), 'color')], ['outline', look.style(at('#outline'), 'color')], ['primary-text', look.style(at('#note'), '--hw-color-primary-text')], ['danger', color('danger')]] as const) expect(look.ratio(text, ground), name).toBeGreaterThanOrEqual(4.5);
    const footer = look.style(at('footer'), 'background-color'); expect(footer).toBe(color('surface')); expect(look.distance(footer, ground)).toBeGreaterThanOrEqual(mode === 'light' ? seen : 0);
    // The white drawer keeps the green of the page, and so does a dialog that opens from the grey one.
    expect(look.style(show(drawer(''))('#note'), '--hw-color-primary-text')).toBe(color('primary-text'));
  });
  it('[DIALOG-CLOSE-01] the close button is a square of 40px without a box at rest, and its icon is read on every ground', () => {
    for (const surface of ['', 'data-surface="muted"']) {
      const at = show(drawer(surface)), ground = look.style(at('dialog'), 'background-color'), button = at('#close');
      expect(['inline-size', 'block-size', 'padding'].map(property => look.style(button, property)), surface).toEqual(['2.5rem', '2.5rem', '0']); expect(look.style(button, 'background-color'), surface).toBe('transparent'); expect(look.style(button, 'color'), surface).toBe(color('text-muted')); expect(look.ratio(look.style(button, 'color'), ground), surface).toBeGreaterThanOrEqual(4.5);
      const pointed = show(drawer(surface, 'data-is="hover"'))('#close'), fill = look.style(pointed, 'background-color'); expect(look.distance(fill, ground, ground), surface).toBeGreaterThanOrEqual(seen); expect(look.ratio(look.style(pointed, 'color'), fill), surface).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('the swipe', () => {
  const panel = (attributes: string, className = 'hw-dialog hw-drawer') => `<dialog class="${className}" open ${attributes}><header class="hw-dialog-header"><h2>Title</h2></header><div class="hw-dialog-body"><p>Text</p></div></dialog>`;
  /** The edge that the script reads, and what the browser keeps of a touch on the panel, on the body and on the header. */
  const swipe = (html: string, media: string[] = []) => {
    const look = palette('dga', 'light', media); document.body.innerHTML = html; const dialog = document.querySelector('dialog:not(:has(dialog))')!;
    return [look.style(dialog, '--_hw-swipe-edge'), ...[dialog, dialog.querySelector('.hw-dialog-body')!, dialog.querySelector('header')!].map(part => look.style(part, 'touch-action') || 'auto')];
  };
  const sideways = 'pan-y pinch-zoom', none = ['none', 'auto', 'auto', 'auto'], down = ['bottom', 'auto', 'auto', 'pinch-zoom'];
  it('[DRAWER-SWIPE-01] a drawer names its own edge, and the body that scrolls keeps the directions of the browser', () => {
    for (const side of ['start', 'end']) expect(swipe(panel(`data-side="${side}"`)), side).toEqual([side, sideways, sideways, 'auto']);
    expect(swipe(panel('data-side="bottom"'))).toEqual(down); expect(swipe(panel('data-side="end" data-hw-body-wide')), 'a wide table').toEqual(['end', 'auto', 'auto', 'auto']);
    expect(swipe(panel('', 'hw-dialog'))).toEqual(none); expect(swipe(panel('data-side="end"').replace('<p>Text</p>', panel('', 'hw-dialog'))), 'a dialog in a drawer').toEqual(none);
  });
  it('[DRAWER-SWIPE-01] in a narrow window a sheet leaves at the lower edge, and what fills the window has no swipe', () => {
    const narrow = ['(max-width: 39.999rem)'];
    for (const [attributes, className] of [['', 'hw-dialog'], ['data-side="end"', undefined], ['data-side="start"', undefined], ['data-side="bottom"', undefined]] as const) {
      expect(swipe(panel(`${attributes} data-narrow-layout="sheet"`, className), narrow), attributes).toEqual(down);
      expect(swipe(panel(`${attributes} data-narrow-layout="full"`, className), narrow).slice(0, 3), attributes).toEqual(none.slice(0, 3));
    }
    expect(swipe(panel('data-side="end" data-narrow-layout="sheet"')), 'a wide window').toEqual(['end', sideways, sideways, 'auto']);
    expect(swipe(panel('data-variant="notification" data-narrow-layout="sheet"', 'hw-dialog'), narrow)[0], 'the look of a short message').toBe('none');
  });
  it('[TOAST-SWIPE-04] a message leaves at the side of its region, and one in the text of the page does not leave', () => {
    const look = palette('dga', 'light'), toast = (attributes: string) => { document.body.innerHTML = `<section class="hw-toast-region" ${attributes}><div><article class="hw-toast"></article></div></section>`; const message = document.querySelector('.hw-toast')!; return [look.style(message, '--_hw-swipe-edge'), look.style(message, 'touch-action') || 'auto']; };
    for (const variant of ['', 'data-variant="banner"']) { for (const place of ['', 'data-position="top-end"', 'data-position="bottom-end"']) expect(toast(`${variant} ${place}`), place).toEqual(['end', sideways]); for (const place of ['top-start', 'bottom-start']) expect(toast(`${variant} data-position="${place}"`), place).toEqual(['start', sideways]); }
    for (const inline of ['data-variant="inline"', 'data-position="inline"', 'data-variant="banner" data-position="inline"']) expect(toast(inline), inline).toEqual(['none', 'auto']);
  });
});

describe('the backdrop and the movement', () => {
  const still = '(prefers-reduced-motion: reduce)', moving = '(prefers-reduced-motion: no-preference)', forced = '(forced-colors: active)';
  const dialog = (more = '', className = 'hw-dialog') => { document.body.innerHTML = `<dialog class="${className}" ${more}></dialog>`; return document.querySelector('dialog')!; };
  it('[DIALOG-BACKDROP-01] one backdrop is seen: that of the dialog in front', () => {
    const look = palette('dga', 'light'); expect(look.style(dialog('open'), 'opacity', '::backdrop')).toBe(''); expect(look.style(dialog('open data-hw-covered'), 'opacity', '::backdrop')).toBe('0'); expect(look.style(dialog('open data-hw-covered', 'hw-dialog hw-drawer'), 'opacity', '::backdrop')).toBe('0');
  });
  it('[DIALOG-BACKDROP-02] in forced colours the page behind it is hidden by a system colour, with and without motion', () => {
    for (const media of [[forced], [forced, still], [forced, moving]]) { const look = palette('dga', 'light', media); expect([look.style(dialog('open'), 'background-color', '::backdrop'), look.style(dialog('open'), 'opacity', '::backdrop'), look.style(dialog('open data-hw-covered'), 'opacity', '::backdrop')], media.join()).toEqual(['Canvas', '0.7', '0']); }
  });
  it('[DIALOG-MOTION-01] nothing moves for a reader who asked for less motion', () => {
    for (const className of ['hw-dialog', 'hw-dialog hw-drawer']) {
      expect(['animation', 'transition'].map(property => palette('dga', 'light', [still]).style(dialog('open', className), property)), className).toEqual(['', '']);
      const look = palette('dga', 'light', [moving]); expect(look.style(dialog('open', className), 'animation'), className).toMatch(/^hw-dialog-in \d+ms /); expect(look.style(dialog('', className), 'transition'), className).toContain('overlay');
    }
  });
});
