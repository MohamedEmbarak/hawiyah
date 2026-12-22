// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { checkDistinctName, checkLabelInName, getSummaryListActions } from '@hawiyah/core/internal';

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

it('[sl-actions] a link is always an action, a button only while the application handles actions', () => {
  const change = { value: 'change', label: 'Change', href: '/name' }, remove = { value: 'remove', label: 'Remove' };
  expect(getSummaryListActions([change, remove], true)).toEqual([change, remove]);
  expect(getSummaryListActions([change, remove], false)).toEqual([change]);
  expect(getSummaryListActions(undefined, true)).toEqual([]);
});

it('[sl-label-in-name] a name that omits the visible label is reported once; case and spacing do not matter', () => {
  expect(checkLabelInName('SummaryList', 'getActionLabel', 'Change', 'change  full name')).toBe(true);
  expect(checkLabelInName('SummaryList', 'getActionLabel', 'تغيير', 'تغيير الاسم الكامل')).toBe(true);
  expect(warn).not.toHaveBeenCalled();
  expect(checkLabelInName('SummaryList', 'getActionLabel', 'Change', 'Edit full name')).toBe(false);
  expect(checkLabelInName('SummaryList', 'getActionLabel', 'Change', 'Edit phone')).toBe(false);
  expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toContain('does not contain the visible label "Change"');
});

it('[sl-distinct-name] one name for two rows is reported once; case and spacing do not tell rows apart, and the actions of one row may share a name', () => {
  const names = new Map<string, unknown>(), check = (row: string, name: string) => checkDistinctName('SummaryList', 'getActionLabel', names, row, name);
  expect([check('name', 'Change full name'), check('name', 'Change full name'), check('phone', 'تغيير الجوال')]).toEqual([true, true, true]); expect(warn).not.toHaveBeenCalled();
  expect([check('other', 'change  Full name'), check('fax', 'تغيير الجوال')]).toEqual([false, false]);
  expect(warn).toHaveBeenCalledTimes(1); expect(warn.mock.calls[0]![0]).toContain('"getActionLabel" gives the name "change  Full name" to actions of more than one row');
});
