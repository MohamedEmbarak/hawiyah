// @vitest-environment node
import { expect, it } from 'vitest';
import * as core from '@hawiyah/core';
import * as internal from '@hawiyah/core/internal';

// Both built entries are evaluated and used while a page renders on a server, where no document exists.
it('[SERVER-ENTRY-01] both entries load in Node without a document, and what a server renders with needs none', () => {
  expect([typeof document, typeof window, typeof navigator === 'undefined' || !('userActivation' in navigator)]).toEqual(['undefined', 'undefined', true]);
  const options: core.Option[] = [{ value: 'a', label: '\u0645\u0643\u062a\u0628\u0629', group: 'Places' }, { value: 'none', label: 'None', exclusive: true }];
  expect(core.groupOptions(options).map(group => group.label)).toEqual(['Places', undefined]);
  expect(core.getOptionSegments(options[0]!.label, '\u0645\u0643\u062a\u0628\u0647')).toEqual([{ text: options[0]!.label, match: true }]);
  expect(core.getMatchSegments('Open data', 'data')).toEqual([{ text: 'Open ', match: false }, { text: 'data', match: true }]);
  expect(core.toneIcons.danger).toBe('cancel-circle'); expect(internal.groupClasses).toContain('hw-rating');
  expect(internal.toggleOption(options, ['a'], 'none', true)).toEqual(['none']); expect(internal.getSelectAllState(options, ['a'])).toBe('all'); expect(internal.toggleAllOptions(options, [])).toEqual(['a']);
  expect(internal.getValidateOn(null, 'submit')).toBe('submit'); expect(internal.getValidateOn(undefined)).toBe('blur'); expect(internal.getValidationIssue(undefined)).toBeUndefined(); expect(internal.getFirstInvalidControl(null)).toBeNull();
  expect(internal.isRemoveKey({ key: 'Delete' })).toBe(true);
});
