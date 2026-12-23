import { afterEach, describe, expect, it, vi } from 'vitest';
import { createConfirmQuestion, getConfirmFocus, holdFields } from '../src/internal.js';

const part = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
afterEach(() => { vi.unstubAllGlobals(); document.body.replaceChildren(); });

describe('createConfirmQuestion', () => {
  it('[CONFIRM-CORE-01] gives each question one answer, and a new question answers the open one with false', async () => {
    const question = createConfirmQuestion(), answers: string[] = [], show = vi.fn(); const ask = (name: string) => { void question.ask(show).then(answer => answers.push(`${name}:${answer}`)); };
    question.answer(true); expect(question.open).toBe(false);
    ask('first'); expect(question.open).toBe(true); expect(show).toHaveBeenCalledTimes(1); question.answer(true); expect(question.open).toBe(false); question.answer(false); await Promise.resolve(); expect(answers).toEqual(['first:true']);
    ask('second'); ask('third'); await Promise.resolve(); expect(answers).toEqual(['first:true', 'second:false']); expect(show).toHaveBeenCalledTimes(3); question.answer(false); await Promise.resolve(); expect(answers.at(-1)).toBe('third:false');
  });
  it('[CONFIRM-CORE-02] on a server nothing is shown, and the answer is false', async () => {
    vi.stubGlobal('document', undefined); const question = createConfirmQuestion(), show = vi.fn(); await expect(question.ask(show)).resolves.toBe(false); expect(show).not.toHaveBeenCalled(); expect(question.open).toBe(false);
  });
});

it('[CONFIRM-CORE-03] the first focus goes to the last button of the footer, before a dangerous action to the first, and never into a dialog inside', () => {
  document.body.innerHTML = `<dialog id="outer"><div class="hw-dialog-body"><button class="hw-button">Help</button><dialog><footer class="hw-dialog-footer"><button class="hw-button">Inner</button></footer></dialog></div>
    <footer class="hw-dialog-footer"><button class="hw-button" id="cancel">No</button><button class="hw-button" id="confirm">Yes</button></footer></dialog><dialog id="empty"></dialog>`;
  for (const tone of [undefined, 'info', 'warning']) expect(getConfirmFocus(part('outer'), tone), tone).toBe(part('confirm'));
  expect(getConfirmFocus(part('outer'), 'danger')).toBe(part('cancel')); expect(getConfirmFocus(part('empty'), 'danger')).toBeNull();
});

it('[CONFIRM-CORE-04] fields that are held keep their value, their place in the tab order and the focus, and get back what they had', async () => {
  document.body.innerHTML = '<form><input id="reason" value="moved"><textarea id="note" readonly></textarea><input id="sure" type="checkbox" checked><select id="city"><option>Riyadh</option><option>Jeddah</option></select></form>';
  const before = document.body.innerHTML; part('reason').focus(); const release = holdFields(document.querySelector('form')!);
  expect(part<HTMLInputElement>('reason').readOnly).toBe(true); expect(document.activeElement).toBe(part('reason')); expect(part('city').dataset.hwReadonly).toBe('true'); expect([...document.querySelectorAll<HTMLInputElement>('input, textarea, select')].some(field => field.disabled)).toBe(false);
  part('sure').click(); await Promise.resolve(); expect(part<HTMLInputElement>('sure').checked).toBe(true); const key = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); part('city').dispatchEvent(key); expect(key.defaultPrevented).toBe(true);
  release(); release(); expect(document.body.innerHTML).toBe(before); part('sure').click(); await Promise.resolve(); expect(part<HTMLInputElement>('sure').checked).toBe(false);
});
