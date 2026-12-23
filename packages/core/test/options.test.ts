import { afterEach, describe, expect, it, vi } from 'vitest';
import { filterOptions, groupOptions, resetTextWarnings } from '../src/index.js';
import { checkOptionValues, checkSegmentOptions, getSelectAllState, toggleAllOptions, toggleOption } from '../src/internal.js';
import type { Option } from '../src/index.js';

const list = (...values: (string | Partial<Option> & { value: string })[]): Option[] => values.map(entry => typeof entry === 'string' ? { value: entry, label: entry } : { label: entry.value, ...entry });
const values = (options: readonly { value: string }[]) => options.map(option => option.value);

describe('groupOptions', () => {
  it('[OPTION-GROUP-01] gathers each group where its first option stands, and keeps the objects', () => {
    const options = list({ value: 'riyadh', group: 'Centre' }, { value: 'jeddah', group: 'West' }, { value: 'buraydah', group: 'Centre' }, { value: 'makkah', group: 'West' });
    const groups = groupOptions(options);
    expect(groups.map(group => [group.label, values(group.options)])).toEqual([['Centre', ['riyadh', 'buraydah']], ['West', ['jeddah', 'makkah']]]);
    expect(groups[0]!.options[1]).toBe(options[2]);
  });

  it('[OPTION-GROUP-02] leaves options without a group in their place, each run as an entry without a label', () => {
    const options = list('all', { value: 'riyadh', group: 'Centre' }, 'alone', { value: 'buraydah', group: 'Centre' }, 'beside', { value: 'jeddah', group: 'West' }, { value: 'other', group: '' });
    expect(groupOptions(options)).toEqual([
      { options: [options[0]] }, { label: 'Centre', options: [options[1], options[3]] }, { options: [options[2], options[4]] }, { label: 'West', options: [options[5]] }, { options: [options[6]] },
    ]);
    expect(groupOptions(list('a', 'b'))).toEqual([{ options: list('a', 'b') }]); expect(groupOptions([])).toEqual([]);
  });

  it('[OPTION-GROUP-03] gathers other things with a group, such as applied filters and suggestions', () => {
    const filters = [{ id: '1', group: 'Region' }, { id: '2', group: 'State' }, { id: '3', group: 'Region' }];
    expect(groupOptions(filters).map(group => group.options.map(filter => filter.id))).toEqual([['1', '3'], ['2']]);
    // A group whose options are all filtered out is not there.
    const options = list({ value: 'riyadh', group: 'Centre' }, { value: 'jeddah', group: 'West' });
    expect(groupOptions(filterOptions(options, 'jed')).map(group => group.label)).toEqual(['West']);
  });
});

describe('toggleOption', () => {
  it('[TOGGLE-01] returns one new array in the order of the list', () => {
    const options = list('a', 'b', 'c'), chosen = ['c'];
    expect(toggleOption(options, chosen, 'a', true)).toEqual(['a', 'c']); expect(chosen).toEqual(['c']);
    expect(toggleOption(options, ['c', 'a'], 'b', true)).toEqual(['a', 'b', 'c']); expect(toggleOption(options, ['c', 'a'], 'c', false)).toEqual(['a']);
    expect(toggleOption(options, undefined, 'b', true)).toEqual(['b']); expect(toggleOption(options, ['a'], 'a', true)).toEqual(['a']); expect(toggleOption(options, ['a'], 'b', false)).toEqual(['a']);
  });

  it('[TOGGLE-02] follows the groups when the options have them', () => {
    const options = list({ value: 'riyadh', group: 'Centre' }, { value: 'jeddah', group: 'West' }, { value: 'buraydah', group: 'Centre' });
    expect(toggleOption(options, ['jeddah', 'buraydah'], 'riyadh', true)).toEqual(['riyadh', 'buraydah', 'jeddah']);
  });

  it('[TOGGLE-03] keeps the values whose option is not loaded, in their order at the end', () => {
    const options = list('a', 'b');
    expect(toggleOption(options, ['z', 'b', 'x'], 'a', true)).toEqual(['a', 'b', 'z', 'x']); expect(toggleOption(options, ['z', 'b', 'x'], 'b', false)).toEqual(['z', 'x']);
    expect(toggleOption(options, ['z', 'x', 'z'], 'z', false)).toEqual(['x']); expect(toggleOption(options, ['a', 'z', 'a', 'z'], 'b', true)).toEqual(['a', 'b', 'z']);
    // The list has changed since: the next page of a search holds other options.
    expect(toggleOption(list('x', 'y'), toggleOption(options, ['z'], 'a', true), 'x', true)).toEqual(['x', 'a', 'z']);
  });

  it('[TOGGLE-04] an exclusive answer clears every other one, and any other answer clears the exclusive ones', () => {
    const options = list('diabetes', 'asthma', { value: 'none', exclusive: true }, { value: 'unknown', exclusive: true });
    expect(toggleOption(options, ['diabetes', 'asthma', 'elsewhere'], 'none', true)).toEqual(['none']);
    expect(toggleOption(options, ['none'], 'unknown', true)).toEqual(['unknown']);
    expect(toggleOption(options, ['none'], 'asthma', true)).toEqual(['asthma']); expect(toggleOption(options, ['none', 'elsewhere'], 'asthma', true)).toEqual(['asthma', 'elsewhere']);
    expect(toggleOption(options, ['none'], 'none', false)).toEqual([]);
    // Taking an answer back clears nothing else, also when the application had set a contradiction.
    expect(toggleOption(options, ['diabetes', 'none'], 'diabetes', false)).toEqual(['none']);
  });
});

describe('the box that checks all options', () => {
  const options = list('a', { value: 'fixed', disabled: true }, 'b', { value: 'none', exclusive: true }, 'c');
  it('[SELECT-ALL-01] shows all, some or none of the options that it can check', () => {
    expect(getSelectAllState(options, undefined)).toBe('none'); expect(getSelectAllState(options, ['fixed', 'none', 'elsewhere'])).toBe('none');
    expect(getSelectAllState(options, ['a'])).toBe('some'); expect(getSelectAllState(options, ['a', 'b', 'elsewhere'])).toBe('some'); expect(getSelectAllState(options, ['c', 'b', 'a'])).toBe('all');
    expect(getSelectAllState([], [])).toBe('none'); expect(getSelectAllState(list({ value: 'x', disabled: true }), ['x'])).toBe('none');
  });

  it('[SELECT-ALL-02] checks all of them in list order, or clears them when all were checked', () => {
    expect(toggleAllOptions(options, [])).toEqual(['a', 'b', 'c']); expect(toggleAllOptions(options, ['c'])).toEqual(['a', 'b', 'c']); expect(toggleAllOptions(options, ['c', 'b', 'a'])).toEqual([]);
    expect(toggleAllOptions(options, undefined)).toEqual(['a', 'b', 'c']);
  });

  it('[SELECT-ALL-03] leaves the values of disabled options and of options that are not loaded, and clears an exclusive answer', () => {
    expect(toggleAllOptions(options, ['elsewhere', 'fixed'])).toEqual(['a', 'fixed', 'b', 'c', 'elsewhere']);
    expect(toggleAllOptions(options, ['elsewhere', 'a', 'fixed', 'b', 'c'])).toEqual(['fixed', 'elsewhere']);
    expect(toggleAllOptions(options, ['none'])).toEqual(['a', 'b', 'c']);
    // Nothing can be checked, so nothing changes.
    expect(toggleAllOptions(list({ value: 'x', disabled: true }, { value: 'none', exclusive: true }), ['none'])).toEqual(['none']);
  });

  it('[SELECT-ALL-04] keeps list order and all other values in a filtered list whose hidden options are passed as disabled', () => {
    const cities = list('riyadh', 'jeddah', 'rijal', { value: 'none', exclusive: true }), matches = filterOptions(cities, 'ri');
    const shown = cities.map(option => matches.includes(option) ? option : { ...option, disabled: true });
    expect(getSelectAllState(shown, ['jeddah'])).toBe('none'); expect(toggleAllOptions(shown, ['jeddah'])).toEqual(['riyadh', 'jeddah', 'rijal']);
    expect(getSelectAllState(shown, ['riyadh', 'rijal'])).toBe('all'); expect(toggleAllOptions(shown, ['riyadh', 'jeddah', 'rijal'])).toEqual(['jeddah']); expect(toggleAllOptions(shown, ['none'])).toEqual(['riyadh', 'rijal']);
  });
});

describe('what a component says about its options in development', () => {
  afterEach(() => { vi.restoreAllMocks(); resetTextWarnings(); });
  const heard = () => { resetTextWarnings(); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); return () => warn.mock.calls.map(call => String(call[0])); };

  it('[OPTION-CHECK-01] names a value that stands more than once, one time for each', () => {
    const said = heard(); for (let turn = 0; turn < 2; turn++) checkOptionValues('RadioGroup', list('a', 'b', 'a', 'a', 'b')); checkOptionValues('RadioGroup', list('a', 'c'));
    expect(said()).toEqual(['a', 'b'].map(value => `Hawiyah: RadioGroup has more than one option with the value "${value}". A value stands once in "options".`));
  });
  it('[OPTION-CHECK-02] tells what a segment cannot show, and that an icon alone needs an icon', () => {
    const said = heard(); checkSegmentOptions('ToggleGroup', list({ value: 'a', icon: 'grid-view' }, 'b'), false); expect(said()).toEqual([]);
    checkSegmentOptions('ToggleGroup', list({ value: 'a', icon: 'grid-view', description: 'Cards' }, { value: 'b', description: '' }), true);
    expect(said()).toEqual([expect.stringContaining('ToggleGroup ignores "description" of an option'), expect.stringContaining('every option needs an "icon"')]);
  });
});
