import { afterEach, describe, expect, it, vi } from 'vitest';
import { filterOptions, normalizeSearch } from '../src/index.js';
import { DEFAULT_LISTBOX_PAGE_SIZE, createComboboxState, getComboboxCommitOption, getListboxPageSize, getNextEnabledIndex, getPageEnabledIndex, transitionCombobox } from '../src/internal.js';
import type { Option } from '../src/index.js';
import type { ComboboxState } from '../src/internal.js';

/** normalizeSearch before the Arabic letter variants, the digits and the invisible signs were added: the oracle for every other script. */
const previousNormalizeSearch = (value: string) => value.normalize('NFKD')
  .replace(/[ً-ٰٟۖ-ۭـ]/gu, '')
  .replace(/[آأإٱ]/gu, 'ا')
  .replace(/\p{M}/gu, '')
  .toLowerCase()
  .trim()
  .replace(/\s+/gu, ' ');

describe('search folding', () => {
  it('folds the hamza forms, alef wasla, teh marbuta, alef maksura, tatweel and diacritics', () => {
    expect(normalizeSearch('أحمد إبراهيم آمنة ٱلرحمن')).toBe('احمد ابراهيم امنه الرحمن');
    expect(normalizeSearch('مسؤول رئيس')).toBe('مسوول رييس');
    expect(normalizeSearch('مَدْرَسَةُ الـــمُسْتَشْفَى')).toBe('مدرسه المستشفي');
    expect(normalizeSearch('ی ک')).toBe('ي ك');
    // Presentation forms decompose before folding: «ﻣﺪﺭﺳﺔ» is «مدرسة».
    expect(normalizeSearch('ﻣﺪﺭﺳﺔ')).toBe('مدرسه');
    expect(normalizeSearch('إستمارة')).toBe(normalizeSearch('استماره'));
    expect(normalizeSearch('مستشفى')).toBe(normalizeSearch('مستشفي'));
  });
  it('lets a query typed without the variants find the label that has them', () => {
    const options: Option[] = [
      { value: 'school', label: 'مدرسة' }, { value: 'hospital', label: 'المستشفى' },
      { value: 'officer', label: 'مسؤول الطلبات' }, { value: 'mosque', label: 'المسجد الأقصى' },
    ];
    expect(filterOptions(options, 'مدرسه').map(option => option.value)).toEqual(['school']);
    expect(filterOptions(options, 'المستشفي').map(option => option.value)).toEqual(['hospital']);
    expect(filterOptions(options, 'مسوول').map(option => option.value)).toEqual(['officer']);
    expect(filterOptions(options, 'الاقصي').map(option => option.value)).toEqual(['mosque']);
    expect(options[0]!.label).toBe('مدرسة');
  });
  it('writes Arabic-Indic and Persian digits as Latin digits', () => {
    expect(normalizeSearch('عام ١٤٤٧')).toBe('عام 1447');
    expect(normalizeSearch('۰۱۲۳۴۵۶۷۸۹ ٠١٢٣٤٥٦٧٨٩')).toBe('0123456789 0123456789');
    const years: Option[] = [{ value: 'latin', label: 'Year 1447' }, { value: 'arabic', label: 'عام ١٤٤٧' }, { value: 'other', label: '1448' }];
    for (const query of ['1447', '١٤٤٧', '۱۴۴۷']) expect(filterOptions(years, query).map(option => option.value)).toEqual(['latin', 'arabic']);
    expect(years[1]!.label).toBe('عام ١٤٤٧');
  });
  it('folds every code point outside the newly folded Arabic letters, digits and invisible signs exactly as before', () => {
    const folded = /[ؤئةىکی٠-٩۰-۹\p{Cf}]/u;
    const differences: string[] = [];
    for (let code = 0; code <= 0xffff; code++) {
      if (code >= 0xd800 && code <= 0xdfff) continue;
      const character = String.fromCharCode(code);
      const before = previousNormalizeSearch(character);
      if (!folded.test(before) && normalizeSearch(character) !== before) differences.push(code.toString(16));
    }
    expect(differences).toEqual([]);
  });
  it('keeps Latin text equivalent', () => {
    for (const text of ['  Résumé   Café ', 'ÇA VA', 'ﬁle Ｆｕｌｌ', 'İstanbul', 'Straße', 'Ångström — Ørsted', 'Señor\tNiño\n']) {
      expect(normalizeSearch(text), text).toBe(previousNormalizeSearch(text));
    }
    expect(normalizeSearch('  Résumé   Café ')).toBe('resume cafe');
  });
});

describe('keywords', () => {
  const options: Option[] = [
    { value: 'dialog', label: 'Dialog', keywords: ['modal', 'popup window', 'نافذة'] },
    { value: 'drawer', label: 'Drawer', keywords: [] },
    { value: 'alert', label: 'Alert' },
  ];
  it('matches extra terms, folded like the label, without changing the label', () => {
    expect(filterOptions(options, 'Modal').map(option => option.value)).toEqual(['dialog']);
    expect(filterOptions(options, 'popup win').map(option => option.value)).toEqual(['dialog']);
    expect(filterOptions(options, 'نافذه').map(option => option.value)).toEqual(['dialog']);
    expect(filterOptions(options, 'dra').map(option => option.value)).toEqual(['drawer']);
    expect(filterOptions(options, '')).toHaveLength(3);
    expect(options[0]!.label).toBe('Dialog');
  });
  it('reads the keywords of an option in order as one run of words, apart from its label', () => {
    expect(filterOptions(options, 'modal popup').map(option => option.value)).toEqual(['dialog']);
    expect(filterOptions(options, 'dialog modal')).toEqual([]);
  });
});

describe('paging', () => {
  const items = Array.from({ length: 12 }, (_, index) => ({ disabled: index === 4 || index === 5 }));
  it('moves one page towards either end without wrapping', () => {
    expect(getPageEnabledIndex(0, 'PageDown', items, 3)).toBe(3);
    expect(getPageEnabledIndex(9, 'PageDown', items, 3)).toBe(11);
    expect(getPageEnabledIndex(11, 'PageDown', items, 3)).toBe(11);
    expect(getPageEnabledIndex(9, 'PageUp', items, 3)).toBe(6);
    expect(getPageEnabledIndex(1, 'PageUp', items, 3)).toBe(0);
    expect(getPageEnabledIndex(0, 'PageUp', items, 3)).toBe(0);
  });
  it('stops on the nearest enabled option before a disabled boundary, else past it', () => {
    expect(getPageEnabledIndex(2, 'PageDown', items, 3)).toBe(3);
    expect(getPageEnabledIndex(3, 'PageDown', items, 2)).toBe(6);
    expect(getPageEnabledIndex(7, 'PageUp', items, 2)).toBe(6);
    expect(getPageEnabledIndex(6, 'PageUp', items, 1)).toBe(3);
    const tail = [{}, {}, { disabled: true }];
    expect(getPageEnabledIndex(1, 'PageDown', tail, 5)).toBe(1);
  });
  it('counts from outside the list without an active option, like the arrows', () => {
    expect(getPageEnabledIndex(-1, 'PageDown', items, 3)).toBe(2);
    expect(getPageEnabledIndex(-1, 'PageUp', items, 3)).toBe(9);
    expect(getPageEnabledIndex(-1, 'PageDown', [], 3)).toBe(-1);
    expect(getPageEnabledIndex(-1, 'PageDown', [{ disabled: true }], 3)).toBe(-1);
    expect(getPageEnabledIndex(0, 'PageDown', items, 0)).toBe(1);
    expect(getPageEnabledIndex(0, 'PageDown', items, Number.NaN)).toBe(1);
  });
});

describe('items that are unavailable and can be reached', () => {
  const items = [{ disabled: true, reason: 'Closed on Friday' }, { disabled: true }, {}, { disabled: true, reason: 'No appointment left' }] as readonly { disabled?: boolean; reason?: string }[];
  const explained = (item: { disabled?: boolean; reason?: string }) => !item.disabled || Boolean(item.reason);
  const next = (current: number, key: string, isReachable?: (item: { disabled?: boolean; reason?: string }) => boolean) => getNextEnabledIndex(current, key, items, 'ltr', 'vertical', true, isReachable);
  it('are passed over without a test of the list', () => {
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) expect(next(2, key), key).toBe(2);
    expect(getPageEnabledIndex(2, 'PageDown', items, 1)).toBe(2);
    expect(getNextEnabledIndex(0, 'ArrowDown', [{ disabled: true }], 'ltr', 'vertical')).toBe(-1);
  });
  it('are stops of the arrow keys, Home, End and the page keys where the test says so', () => {
    expect(['ArrowDown', 'ArrowUp', 'Home', 'End'].map(key => next(2, key, explained))).toEqual([3, 0, 0, 3]);
    expect(next(0, 'ArrowDown', explained)).toBe(2);
    expect(getPageEnabledIndex(2, 'PageDown', items, 1, explained)).toBe(3); expect(getPageEnabledIndex(3, 'PageUp', items, 2, explained)).toBe(2);
  });
  it('are all stops with a test that is always true, as in a menu, also when nothing is enabled', () => {
    const all = [{ disabled: true }, { disabled: true }];
    expect(getNextEnabledIndex(-1, 'ArrowDown', all, 'ltr', 'vertical', true, () => true)).toBe(0); expect(getNextEnabledIndex(0, 'ArrowDown', all, 'ltr', 'vertical', false, () => true)).toBe(1);
    expect(getPageEnabledIndex(-1, 'PageDown', all, 5, () => true)).toBe(1);
    expect(getNextEnabledIndex(0, 'ArrowDown', [], 'ltr', 'vertical', true, () => true)).toBe(-1); expect(getNextEnabledIndex(1, 'ArrowDown', all, 'ltr', 'vertical', true, () => false)).toBe(-1);
  });
});

describe('page size', () => {
  afterEach(() => vi.restoreAllMocks());
  const list = () => {
    document.body.innerHTML = '<ul role="listbox"><li role="option" hidden>A</li><li role="option">B</li><li role="option">C</li></ul>';
    return document.querySelector('ul')!;
  };
  it('falls back without layout', () => {
    expect(getListboxPageSize(list())).toBe(DEFAULT_LISTBOX_PAGE_SIZE);
    expect(getListboxPageSize(null, 4)).toBe(4);
  });
  it('divides the visible block size of the list by the height of the first rendered option', () => {
    const element = list();
    let height = 286;
    Object.defineProperty(element, 'clientHeight', { configurable: true, get: () => height });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { height: (this as HTMLElement).hidden ? 0 : 40 } as DOMRect;
    });
    expect(getListboxPageSize(element)).toBe(7);
    height = 20;
    expect(getListboxPageSize(element)).toBe(1);
  });
});

describe('combobox keys', () => {
  const options: Option[] = Array.from({ length: 15 }, (_, index) => ({ value: `o${index}`, label: `Option ${index}`, disabled: index === 7 }));
  it('pages the active option by the page size the adapter measured, or by the default', () => {
    let state = transitionCombobox(createComboboxState(options), { type: 'navigate', key: 'PageDown', pageSize: 5 }, options);
    expect(state).toMatchObject({ open: true, activeIndex: 4 });
    state = transitionCombobox(state, { type: 'navigate', key: 'PageDown', pageSize: 3 }, options);
    expect(state.activeIndex).toBe(6);
    state = transitionCombobox(state, { type: 'navigate', key: 'PageDown' }, options);
    expect(state.activeIndex).toBe(14);
    state = transitionCombobox(state, { type: 'navigate', key: 'PageUp', pageSize: 7 }, options);
    expect(state.activeIndex).toBe(8);
  });
  it('returns visual focus to the input without closing or committing', () => {
    const active = transitionCombobox(createComboboxState(options, 'o2'), { type: 'navigate', key: 'ArrowDown' }, options);
    const released = transitionCombobox(active, { type: 'deactivate' }, options);
    expect(released).toEqual({ ...active, activeIndex: -1 });
    expect(transitionCombobox(released, { type: 'deactivate' }, options)).toBe(released);
  });
});

describe('the option Enter commits', () => {
  const options: Option[] = [
    { value: 'rebirth', label: 'Rebirth certificate', disabled: true },
    { value: 'birth-copy', label: 'Copy of birth certificate' },
    { value: 'birth', label: 'Birth' },
    { value: 'dialog', label: 'Dialog', keywords: ['modal'] },
  ];
  const typed = (query: string): ComboboxState => transitionCombobox(createComboboxState(options), { type: 'input', query }, options);
  it('is the active option while there is one', () => {
    const state = transitionCombobox(typed('birth'), { type: 'navigate', key: 'ArrowUp' }, options);
    expect(getComboboxCommitOption(state, options)?.value).toBe('birth');
    expect(getComboboxCommitOption({ ...state, activeIndex: 0 }, options)).toBeUndefined();
  });
  it('is the top enabled match of a typed query without an active option', () => {
    expect(getComboboxCommitOption(typed('cert'), options)?.value).toBe('birth-copy');
    expect(getComboboxCommitOption(typed('MODAL'), options)?.value).toBe('dialog');
  });
  it('prefers the match whose label is the whole query', () => {
    expect(getComboboxCommitOption(typed('birth'), options)?.value).toBe('birth');
    expect(getComboboxCommitOption(typed(' BIRTH '), options)?.value).toBe('birth');
  });
  it('leaves Enter to the form without a query, a match, an open list, or with a committed value', () => {
    expect(getComboboxCommitOption(typed('   '), options)).toBeUndefined();
    expect(getComboboxCommitOption(typed('missing'), options)).toBeUndefined();
    expect(getComboboxCommitOption(typed('rebirth'), options)).toBeUndefined();
    expect(getComboboxCommitOption({ ...typed('cert'), open: false }, options)).toBeUndefined();
    const committed = transitionCombobox(createComboboxState(options, 'birth'), { type: 'open' }, options);
    expect(getComboboxCommitOption(committed, options)).toBeUndefined();
  });
});
