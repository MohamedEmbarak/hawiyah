import { afterEach, beforeEach, expect, it } from 'vitest';
import { createConsentFocus, getConsentView, getCookieSelection } from '../src/internal.js';

beforeEach(() => {
  document.body.innerHTML = '<a href="#services">Services</a><section><h2>Cookies</h2><p class="hw-cookie-consent-message" tabindex="-1">Saved.</p><button>Manage</button></section><dialog open><button>Save</button></dialog>';
});
afterEach(() => document.body.replaceChildren());
const part = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
/** The dialog closes and finds the button that opened it hidden. Until the browser draws the page again the focus is still inside. */
const close = (dialog: HTMLElement, drawn = false) => { dialog.removeAttribute('open'); if (drawn) (document.activeElement as HTMLElement).blur(); dialog.dispatchEvent(new Event('close')); };

it('[CONSENT-01] the reader finds the question, then the message if there is one, then nothing; settings stay', () => {
  expect([getConsentView(false, 'idle', true), getConsentView(true, 'idle', true), getConsentView(true, 'loading', true), getConsentView(true, 'error', true), getConsentView(true, 'success', true), getConsentView(true, 'success', false), getConsentView(true, 'success', false, true)])
    .toEqual(['closed', 'question', 'question', 'question', 'message', 'closed', 'question']);
});

it('[CONSENT-17] the region closes while the focus is in a dialog: once the dialog has closed too, a focus that is lost goes to finalFocus', () => {
  const region = part('section'), dialog = part('dialog'), link = part('a'), focus = createConsentFocus(region, 'question');
  part('dialog button').focus(); focus.follow('closed', link); expect(document.activeElement).toBe(part('dialog button'));
  close(dialog); expect(document.activeElement).toBe(link);
  // Once only: a dialog that opens and closes later has nothing to do with it.
  link.blur(); dialog.dispatchEvent(new Event('close')); expect(document.activeElement).toBe(document.body);
  focus.follow('question'); dialog.setAttribute('open', ''); part('dialog button').focus(); focus.follow('closed', link); close(dialog, true); expect(document.activeElement).toBe(link);
});

it('[CONSENT-17] a region that is taken off the page meanwhile does the same; one that is open again, or a focus that has a place, changes nothing', () => {
  const link = part('a'); let focus = createConsentFocus(part('section'), 'question');
  part('dialog button').focus(); focus.follow('closed', () => link); focus.follow('question'); close(part('dialog')); expect(document.activeElement).toBe(part('dialog button'));
  part('dialog').setAttribute('open', ''); part('dialog button').focus(); focus.follow('closed', link); part('dialog').removeAttribute('open'); part('section button').focus(); part('dialog').dispatchEvent(new Event('close')); expect(document.activeElement).toBe(part('section button'));
  part('dialog').setAttribute('open', ''); focus = createConsentFocus(part('section'), 'question'); part('dialog button').focus(); part('section').remove(); focus.leave(link); close(part('dialog')); expect(document.activeElement).toBe(link);
});

it('[CONSENT-17] a button of the region was pressed and the focus is lost when the region closes: it goes to finalFocus', () => {
  const link = part('a'), focus = createConsentFocus(part('section'), 'question');
  focus.follow('closed', link); expect(document.activeElement).toBe(document.body);
  focus.follow('question'); focus.pressed(); focus.follow('closed', link); expect(document.activeElement).toBe(link);
});

it('[PREFERENCES-02] the kinds that are on stand in the order of the list, the required ones always; an unknown id is left out', () => {
  const categories = [{ id: 'necessary', label: 'Necessary', required: true }, { id: 'statistics', label: 'Statistics' }, { id: 'comfort', label: 'Comfort' }];
  expect(getCookieSelection(categories, [])).toEqual(['necessary']); expect(getCookieSelection(categories, ['comfort', 'other', 'statistics'])).toEqual(['necessary', 'statistics', 'comfort']);
});
