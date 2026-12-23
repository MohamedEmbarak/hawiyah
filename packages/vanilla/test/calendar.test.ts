import { formatCalendarDate } from '@hawiyah/core';
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCalendar, createDatePicker, enhance } from '../src/index.js';

afterEach(() => { document.body.innerHTML = ''; });
function mount(markup: string): HTMLElement { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; }
function key(node: HTMLElement, key: string, extra: KeyboardEventInit = {}) { node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })); }

describe('calendar', () => {
  it('navigates RTL weeks, reaches unavailable days, submits ISO and resets to the original value', async () => {
    const form = mount('<form><div data-hw="calendar" dir="rtl" data-hw-name="appointment" data-hw-value="2026-10-28"></div></form>') as HTMLFormElement;
    const root = form.firstElementChild as HTMLElement; const before = root.outerHTML;
    const controller = createCalendar(root, { locale: 'en-GB', min: '2026-10-26', max: '2026-11-03', isDateDisabled: date => date === '2026-10-29', unavailableMessage: 'Not {date}.' });
    const current = root.querySelector<HTMLElement>('[data-date="2026-10-28"]')!; current.focus(); key(current, 'ArrowLeft');
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-10-29');
    key(document.activeElement as HTMLElement, 'Home');
    expect((document.activeElement as HTMLElement).dataset.date).toBe('2026-10-26');
    root.querySelector<HTMLButtonElement>('[data-date="2026-10-30"]')!.click();
    expect(controller.value).toBe('2026-10-30'); expect(new FormData(form).get('appointment')).toBe('2026-10-30');
    controller.select('2026-10-29'); expect(controller.value).toBe('2026-10-30');
    form.reset(); await Promise.resolve(); expect(controller.value).toBe('2026-10-28');
    controller.destroy(); controller.destroy(); expect(root.outerHTML).toBe(before);
  });
  it('switches display calendars without changing selected ISO and has accurate reference day labels', () => {
    const root = mount('<div data-hw="calendar" data-hw-value="2029-08-11" data-hw-name="day"></div>');
    const changed = vi.fn(); const controller = createCalendar(root, { locale: 'en-GB', onValueChange: changed });
    controller.setCalendar('islamic-umalqura');
    expect(controller.value).toBe('2029-08-11');
    expect(root.querySelector('.hw-calendar-info [role=tooltip]')!.textContent).toBe('\u20661924-08-01 – 2077-11-16\u2069');
    expect(root.querySelector('[data-date="2029-08-11"]')!.textContent).toBe('1');
    expect(root.querySelector('[data-date="2029-08-11"]')!.getAttribute('aria-label')).toContain('1451');
    expect(root.querySelectorAll('[aria-selected=true]')).toHaveLength(1);
    controller.setCalendar('gregory');
    expect(root.querySelector('[data-date="2029-08-11"]')!.textContent).toBe('11');
    expect(changed).not.toHaveBeenCalled(); controller.destroy();
  });
  it('keeps unsupported boundary cells blank, blocks crossing bounds, and respects readonly', () => {
    const root = mount('<div data-hw="calendar" data-hw-calendar="islamic-umalqura" data-hw-value="1924-08-01" data-hw-readonly="true"></div>');
    const controller = createCalendar(root, { locale: 'en' });
    expect(root.querySelector('.hw-calendar-prev')!.getAttribute('aria-disabled')).toBe('true');
    const first = root.querySelector<HTMLElement>('[data-date="1924-08-01"]')!; first.focus(); key(first, 'PageUp');
    expect(document.activeElement).toBe(first);
    controller.select('1924-08-02'); expect(controller.value).toBe('1924-08-01');
    expect(root.querySelector('[data-date="1924-07-31"]')).toBeNull(); controller.destroy();
  });
});

describe('date picker', () => {
  const texts = 'data-hw-locale="en" data-hw-previous-label="Previous month" data-hw-next-label="Next month" data-hw-calendar-system-label="Calendar" data-hw-gregorian-label="Gregorian" data-hw-hijri-label="Hijri" data-hw-supported-range-label="Supported range" data-hw-invalid-message="Enter a valid date." data-hw-unsupported-message="Choose a date between 1924-08-01 and 2077-11-16." data-hw-unavailable-message="This date is unavailable."';
  function picker(value = '2029-08-11') {
    const root = mount(`<div data-hw="date-picker" ${texts}><label>Appointment<input type="date" data-hw-date-input name="date" value="${value}"></label><button type="button" data-hw-date-trigger>Choose date</button><dialog data-hw-date-dialog aria-label="Choose date"><button type="button" data-hw-date-close>Close</button><div data-hw-date-calendar></div></dialog></div>`);
    const dialog = root.querySelector('dialog')!;
    dialog.showModal = vi.fn(() => { dialog.open = true; dialog.querySelector<HTMLButtonElement>('button')!.focus(); });
    dialog.close = vi.fn(() => { dialog.open = false; dialog.dispatchEvent(new Event('close')); });
    return { root, dialog, input: root.querySelector<HTMLInputElement>('[data-hw-date-input]')!, trigger: root.querySelector<HTMLButtonElement>('[data-hw-date-trigger]')! };
  }
  it('switches inside the open native modal, commits ISO, restores focus and cleans up', () => {
    const { root, dialog, input, trigger } = picker(); const before = root.outerHTML;
    const controller = createDatePicker(root, { locale: 'en-GB' }); trigger.focus(); trigger.click();
    (root.querySelector('.hw-calendar-switch input[value="islamic-umalqura"]') as HTMLInputElement).click();
    expect(dialog.open).toBe(true); expect(input.value).toBe(formatCalendarDate('2029-08-11', { calendar: 'islamic-umalqura', locale: 'en-GB', dateStyle: 'medium' })); expect(dialog.showModal).toHaveBeenCalledTimes(1);
    const display = root.querySelector<HTMLOutputElement>('[data-hw-date-display]')!; expect(display.textContent).toContain('1451'); expect(input.getAttribute('aria-describedby')).toContain(display.id);
    root.querySelector<HTMLButtonElement>('[data-date="2029-08-12"]')!.click();
    expect(input.value).toBe(formatCalendarDate('2029-08-12', { calendar: 'islamic-umalqura', locale: 'en-GB', dateStyle: 'medium' })); expect(dialog.open).toBe(false); expect(document.activeElement).toBe(trigger);
    controller.destroy(); expect(root.outerHTML).toBe(before);
  });
  it('does not silently convert or clear an unsupported selection on switching to Hijri', () => {
    const { root, input, dialog, trigger } = picker('1800-01-01'); const controller = createDatePicker(root, { locale: 'en' });
    controller.setCalendar('islamic-umalqura'); expect(input.value).toBe('1800-01-01'); expect(input.checkValidity()).toBe(false);
    expect(root.querySelector('[data-hw-date-display]')!.textContent).toBe(''); expect(root.querySelector('.hw-error[role=alert]')!.textContent).toContain('1924-08-01');
    expect(input.validationMessage).toContain('1924-08-01'); controller.setCalendar('gregory'); expect(input.checkValidity()).toBe(true);
    input.readOnly = true; trigger.click(); expect(dialog.open).toBe(false); controller.destroy();
  });
  it('enhances nested picker calendar only once and preserves native typed input on reopening', () => {
    const { root, input, trigger } = picker(); const cleanup = enhance(root);
    input.value = '2029-08-13'; input.dispatchEvent(new Event('change', { bubbles: true })); trigger.click();
    expect(root.querySelectorAll('.hw-calendar-grid')).toHaveLength(1);
    expect(root.querySelector('[aria-selected=true] > button')?.getAttribute('data-date')).toBe('2029-08-13'); cleanup();
  });
  it('reports native edits once and closes when confirming the already selected date', () => {
    const { root, input, trigger, dialog } = picker(); const changed = vi.fn(); const bubbled = vi.fn(); root.addEventListener('hw:change', bubbled); const controller = createDatePicker(root, { onValueChange: changed });
    input.value = '2029-08-13'; input.dispatchEvent(new Event('change', { bubbles: true })); expect(changed).toHaveBeenCalledExactlyOnceWith('2029-08-13');
    trigger.click(); root.querySelector<HTMLButtonElement>('[data-date="2029-08-13"]')!.click(); expect(dialog.open).toBe(false); expect(changed).toHaveBeenCalledTimes(1);
    const values = bubbled.mock.calls.filter(call => (call[0] as CustomEvent).detail.value); expect(values).toHaveLength(1); controller.destroy();
  });
  it('updates the associated date display on typing, blank values and native form reset', async () => {
    const { root, input } = picker(); const form = document.createElement('form'); document.body.replaceChildren(form); form.append(root);
    const controller = createDatePicker(root, { locale: 'en', calendar: 'islamic-umalqura' }); const display = root.querySelector<HTMLOutputElement>('[data-hw-date-display]')!;
    expect(display.textContent).toContain('1451'); controller.setValue(''); expect(display.hidden).toBe(true);
    input.value = '2026-10-28'; input.dispatchEvent(new Event('input', { bubbles: true })); expect(display.textContent).toContain('1448'); expect(display.hidden).toBe(false);
    form.reset(); await Promise.resolve(); expect(input.value).toBe(formatCalendarDate('2029-08-11', { calendar: 'islamic-umalqura', locale: 'en', dateStyle: 'medium' })); expect(display.textContent).toContain('1451'); controller.destroy();
  });
  it('enhances legacy native dates to editable text drafts without leaking malformed values into submission', async () => {
    const { root, input, dialog } = picker('2026-10-15'); const form = document.createElement('form'); document.body.replaceChildren(form); form.append(root);
    input.required = true; input.min = '2026-10-01'; input.max = '2026-10-31'; const changed = vi.fn();
    const controller = createDatePicker(root, { onValueChange: changed, isDateDisabled: date => date === '2026-10-20' });
    const edit = (value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
    expect(input.type).toBe('text'); expect(input.name).toBe(''); expect(input.willValidate).toBe(true);
    input.focus(); edit('2026-02-30'); expect(input.value).toBe('2026-02-30'); expect(input.checkValidity()).toBe(false); expect(changed).not.toHaveBeenCalled(); expect(controller.value).toBe('2026-10-15'); expect(new FormData(form).get('date')).toBe('2026-10-15');
    edit('2026-11-01'); expect(changed).toHaveBeenLastCalledWith('2026-11-01'); expect(input.checkValidity()).toBe(false);
    edit('2026-10-20'); expect(input.checkValidity()).toBe(false);
    edit('2026-10-21'); expect(input.checkValidity()).toBe(true); expect(new FormData(form).getAll('date')).toEqual(['2026-10-21']);
    edit(''); expect(changed).toHaveBeenLastCalledWith(''); expect(input.validity.valueMissing).toBe(true);
    form.reset(); await Promise.resolve(); expect(input.value).toBe('2026-10-15'); expect(controller.value).toBe('2026-10-15');
    input.click(); expect(dialog.open).toBe(false);
    const enter = new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}); input.dispatchEvent(enter); expect(enter.defaultPrevented).toBe(false);
    input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true})); expect(dialog.open).toBe(true); expect(input.hasAttribute('aria-expanded')).toBe(false); expect(root.querySelector('[data-hw-date-trigger]')!.getAttribute('aria-expanded')).toBe('true');
    controller.close(); expect(document.activeElement).toBe(input); expect(root.querySelector('[data-hw-date-trigger]')!.getAttribute('aria-expanded')).toBe('false');
    controller.destroy(); expect(input.type).toBe('date'); expect(input.name).toBe('date'); expect(input.value).toBe('2026-10-15');
  });

  it('refreshes calendar availability when native min/max attributes change', async () => {
    const { root, input } = picker('2026-10-15'); const controller = createDatePicker(root);
    const day = (value: string) => root.querySelector<HTMLButtonElement>(`[data-date="${value}"]`)!;
    expect(day('2026-10-14').disabled).toBe(false);
    input.min = '2026-10-15'; input.max = '2026-10-16'; await Promise.resolve();
    expect(day('2026-10-14').disabled).toBe(true); expect(day('2026-10-17').disabled).toBe(true); expect(day('2026-10-16').disabled).toBe(false);
    input.removeAttribute('min'); input.removeAttribute('max'); await Promise.resolve();
    expect(day('2026-10-14').disabled).toBe(false); expect(day('2026-10-17').disabled).toBe(false); expect(controller.value).toBe('2026-10-15'); controller.destroy();
  });
  it('moves dynamic field names to the canonical submission input without submitting malformed drafts', async () => {
    const { root, input } = picker('2026-10-15'); const form = document.createElement('form'); document.body.replaceChildren(form); form.append(root); const controller = createDatePicker(root);
    input.value = 'invalid'; input.dispatchEvent(new Event('input', {bubbles: true})); input.name = 'replacement'; await Promise.resolve(); await Promise.resolve();
    expect(input.name).toBe(''); expect(new FormData(form).get('date')).toBeNull(); expect(new FormData(form).getAll('replacement')).toEqual(['2026-10-15']);
    input.name = ''; await Promise.resolve(); await Promise.resolve(); expect([...new FormData(form)]).toEqual([]); controller.destroy();
  });

});
