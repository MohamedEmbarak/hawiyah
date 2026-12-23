import { describe, expect, it } from 'vitest';
import { filterOptions, formatDate, getMatchSegments, getOptionSegments, normalizeSearch } from '../src/index.js';

/** The text with every marked piece in brackets, so that a test shows what the reader sees. */
const read = (segments: readonly { text: string; match: boolean }[]) => segments.map(segment => segment.match ? `[${segment.text}]` : segment.text).join('');
const option = (label: string, query: string) => read(getOptionSegments(label, query));
const match = (text: string, query: string) => read(getMatchSegments(text, query));

describe('getOptionSegments', () => {
  it.each([
    ['مكتبه', 'مكتبة'], ['مكتبة', 'مكتبه'], ['على', 'علي'], ['علي', 'على'], ['مسوول', 'مسؤول'], ['مسؤول', 'مسوول'],
    ['احمد', 'أَحْمَد'], ['الرياض', 'الريـــاض'], ['الريـاض', 'الرياض'], ['ک', 'ك'], ['1447', '١٤٤٧'], ['١٤٤٧', '1447'], ['1447', '۱۴۴۷'],
    ['cafe', 'Café'], ['cafe', 'Cafe\u0301'], ['CAFÉ', 'cafe'], ['مدرسه', 'ﻣﺪﺭﺳﺔ'],
  ])('[SEGMENT-01] a query %s marks %s with its own letters, and filterOptions finds it', (query, word) => {
    const label = `قبل ${word} after`;
    expect(getOptionSegments(label, query)).toEqual([{ text: 'قبل ', match: false }, { text: word, match: true }, { text: ' after', match: false }]);
    expect(filterOptions([{ value: 'a', label }, { value: 'b', label: 'x' }], query)).toHaveLength(1);
  });

  it('[SEGMENT-02] a letter is marked with its vowel marks, and a tatweel belongs to the letter before it', () => {
    expect(option('أُمّ', 'ا')).toBe('[أُ]مّ');
    expect(option('مُدُن', 'د')).toBe('مُ[دُ]ن');
    expect(option('الريـــاض', 'ري')).toBe('ال[ريـــ]اض');
    expect(option('الريـــاض', 'اض')).toBe('الريـــ[اض]');
    expect(option('كتـَاب', 'ت')).toBe('ك[تـَ]اب');
    // So do a joiner after the vowel mark, and the one sign that stands for a tatweel with its mark.
    expect(option('هُ\u200Dم', 'ه')).toBe('[هُ\u200D]م');
    expect(option('س\uFE77لم', 'س')).toBe('[س\uFE77]لم');
    // A mark and a tatweel without a letter before them are part of no match.
    expect(option('ـَكتاب', 'ك')).toBe('ـَ[ك]تاب');
    expect(option('ـ', 'ك')).toBe('ـ');
  });

  it('[SEGMENT-03] marks the first place of the query as one text, and nothing without a query or for a match by keywords', () => {
    expect(option('Search and search', 'search')).toBe('[Search] and search');
    expect(option('وزارة الصحة', 'الصحه وزارة')).toBe('وزارة الصحة');
    expect(option('وزارة الصحة', ' وزاره   الصحه ')).toBe('[وزارة الصحة]');
    const dialog = { value: 'dialog', label: 'Dialog', keywords: ['modal'] };
    expect(filterOptions([dialog], 'modal')).toEqual([dialog]);
    for (const query of ['modal', '', '   ', 'ـ', '\u064E']) expect(getOptionSegments(dialog.label, query)).toEqual([{ text: 'Dialog', match: false }]);
    expect(getOptionSegments('', 'a')).toEqual([]);
  });

  it('[SEGMENT-04] cuts between whole letters', () => {
    // One sign of the font for two letters, a letter that becomes two, and Korean letters that join to one.
    expect(option('ﻻ', 'ا')).toBe('[ﻻ]');
    expect(option('ﬁle', 'i')).toBe('[ﬁ]le');
    expect(option('İstanbul', 'i')).toBe('[İ]stanbul');
    expect(option('한글', '하')).toBe('[한]글');
    expect(option('한글'.normalize('NFD'), '하')).toBe(`[${'한'.normalize('NFD')}]${'글'.normalize('NFD')}`);
    // Emoji: a family, a skin tone, a flag, a keycap and a colour variation.
    expect(option('a👨‍👩‍👧b', '👩')).toBe('a[👨‍👩‍👧]b');
    expect(option('👍🏽 yes', '👍')).toBe('[👍🏽] yes');
    expect(option('🇦🇸🇦🇪', '🇸')).toBe('[🇦🇸]🇦🇪');
    expect(option('1️⃣ first', '1')).toBe('[1️⃣] first');
    expect(option('❤️‍🔥', '🔥')).toBe('[❤️‍🔥]');
  });

  it('[SEGMENT-05] a run of white space counts as one space, and space at the ends is not marked', () => {
    expect(option('  King   Fahd\u00A0\u00A0Road ', 'king fahd road')).toBe('  [King   Fahd\u00A0\u00A0Road] ');
    expect(option('a\r\n\tb', 'a b')).toBe('[a\r\n\tb]');
    expect(option('a b', 'a ')).toBe('[a] b');
  });

  it('[SEGMENT-11] reads past signs that nobody sees, such as the direction marks of an Arabic date', () => {
    const date = formatDate('2026-12-23', { locale: 'ar-SA-u-ca-gregory' }), label = `موعد ${date} \u2068(Absher)\u2069`; expect(date).toContain('\u200F');
    for (const query of ['23/12/2026', '٢٣/١٢/٢٠٢٦', date]) { expect(filterOptions([{ value: 'a', label }], query), query).toHaveLength(1); expect(option(label, query)).toBe(`موعد [${date}] \u2068(Absher)\u2069`); }
    expect(option(label, '2026 (absher)')).toBe(`موعد ${date.slice(0, -4)}[${date.slice(-4)} \u2068(Absher)\u2069]`);
    expect(option('e\u00ADgovern\u00ADment', 'egov')).toBe('[e\u00ADgov]ern\u00ADment'); expect(option('\u200Fأبشر', 'ابشر')).toBe('\u200F[أبشر]');
    for (const query of ['\u200F', '\u2068\u2069']) expect(getOptionSegments(label, query)).toEqual([{ text: label, match: false }]);
  });

  it('[SEGMENT-06] finds and marks every character that a search reads, where it stands', () => {
    const wrong: string[] = [];
    for (let code = 0; code <= 0xffff; code++) {
      if (code >= 0xd800 && code <= 0xdfff) continue;
      const character = String.fromCharCode(code);
      const label = `x${character}y`;
      const whole = getOptionSegments(label, label);
      if (whole.length !== 1 || !whole[0]!.match) wrong.push(`${code.toString(16)} whole`);
      if (!normalizeSearch(character)) continue;
      const segments = getOptionSegments(label, character);
      if (segments.map(segment => segment.text).join('') !== label || !segments.find(segment => segment.match)?.text.includes(character)) {
        // x and y themselves are found at the letters of the label.
        if (normalizeSearch(character) !== 'x') wrong.push(code.toString(16));
      }
    }
    expect(wrong).toEqual([]);
  });

  it('[SEGMENT-06] agrees with filterOptions for mixed texts, and loses no character', () => {
    // A fixed row of pseudo-random numbers, so that a failure can be repeated.
    let seed = 20260101;
    const random = (limit: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % limit; };
    const signs = [' ', '\t', '\u00A0', '\u200F', '\u0640', '\u064B', '\u0301', '\u200D', '\u200C', '\uFE0F', 'ا', 'أ', 'ة', 'ى', 'ﻻ', 'ﷺ', 'ﱠ', '١', '۴', 'Σ', 'σ', 'ς', 'I', 'İ', 'ß', 'ﬁ', '👨', '👧', '🇸', '🇦', '한', 'a', 'B', '1'];
    const text = (length: number) => Array.from({ length }, () => signs[random(signs.length)]).join('');
    for (let round = 0; round < 4000; round++) {
      const label = text(1 + random(10)), query = text(1 + random(3));
      const found = filterOptions([{ value: 'a', label }], query).length > 0 && normalizeSearch(query) !== '';
      const segments = getOptionSegments(label, query), words = getMatchSegments(label, query);
      expect(segments.some(segment => segment.match), JSON.stringify([label, query])).toBe(found);
      for (const pieces of [segments, words]) {
        expect(pieces.map(segment => segment.text).join('')).toBe(label);
        expect(pieces.every(segment => segment.text)).toBe(true);
        // Marked and unmarked pieces take turns.
        expect(pieces.every((segment, index) => segment.match !== pieces[index + 1]?.match)).toBe(true);
      }
    }
  });
});

describe('getMatchSegments', () => {
  it('[SEGMENT-07] marks every place of every word, in any order', () => {
    expect(match('How to renew a licence: renew it here', 'licence renew')).toBe('How to [renew] a [licence]: [renew] it here');
    expect(match('تجديد رخصة القيادة، ورخصة السير', 'رخصه تجديد')).toBe('[تجديد] [رخصة] القيادة، و[رخصة] السير');
    expect(match('عام ١٤٤٧ و 1447', '1447')).toBe('عام [١٤٤٧] و [1447]');
  });

  it('[SEGMENT-08] joins places that touch or overlap to one mark, so that no joined letter is cut', () => {
    expect(match('مستشفيات', 'مستشفى يات')).toBe('[مستشفيات]');
    expect(match('foobar', 'foo bar')).toBe('[foobar]');
    expect(match('banana', 'ana')).toBe('b[anana]');
    expect(match('renewal', 'new renewal new')).toBe('[renewal]');
    expect(match('ﻻﻻ', 'ل ا')).toBe('[ﻻﻻ]');
    expect(match('foo bar', 'foo bar')).toBe('[foo] [bar]');
  });

  it('[SEGMENT-09] splits the query at any white space and leaves a text without a match in one piece', () => {
    expect(match('one two three', ' three\u00A0\n one ')).toBe('[one] two [three]');
    for (const query of ['', '  ', 'ـ', 'four']) expect(getMatchSegments('one two', query)).toEqual([{ text: 'one two', match: false }]);
    expect(getMatchSegments('one two', 'four two')).toEqual([{ text: 'one ', match: false }, { text: 'two', match: true }]);
    expect(getMatchSegments('', 'one')).toEqual([]);
  });

  it('[SEGMENT-10] returns text, never markup', () => {
    const text = '<img src=x onerror=alert(1)>';
    expect(getMatchSegments(text, 'img').map(segment => segment.text).join('')).toBe(text);
  });
});
