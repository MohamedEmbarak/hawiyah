// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HawiyahSettings, HawiyahTexts } from '../src/index.js';
import { findText, inheritSettings, needText } from '../src/shared-texts.js';
import type { TextReader } from '../src/shared-texts.js';
import { resetTextWarnings } from '../src/text.js';

let warnings: string[];
beforeEach(() => { warnings = []; vi.spyOn(console, 'warn').mockImplementation(message => { warnings.push(String(message)); }); });
afterEach(() => { vi.restoreAllMocks(); resetTextWarnings(); });

const reader = (settings?: HawiyahSettings, more: Partial<TextReader> = {}): TextReader => ({ provider: 'HawiyahProvider', settings, ...more });
const texts: HawiyahTexts = { closeLabel: 'Close', nextLabel: 'Next', components: { Dialog: { closeLabel: 'Close window' } } };

describe('where a text comes from', () => {
  it('[text-order] takes the text at the component, then the one for the component, then the common one', () => {
    expect(needText(reader({ texts }), 'Dialog', 'closeLabel', 'Back to the form')).toBe('Back to the form');
    expect(needText(reader({ texts }), 'Dialog', 'closeLabel', undefined)).toBe('Close window');
    expect(needText(reader({ texts }), 'Drawer', 'closeLabel', undefined)).toBe('Close');
    expect(warnings).toEqual([]);
  });

  it('[text-empty] takes an empty text for a missing one, wherever it is given', () => {
    expect(findText(reader({ texts }), 'Drawer', 'closeLabel', '')).toBe('Close');
    expect(findText(reader({ texts: { closeLabel: 'Close', components: { Drawer: { closeLabel: ' ' } } } }), 'Drawer', 'closeLabel', null)).toBe('Close');
  });

  it('[text-key] looks a component up by its key and reports it under its own name', () => {
    expect(needText(reader({ texts }, { key: 'Dialog' }), 'hw-dialog', 'closeLabel', undefined)).toBe('Close window');
    needText(reader({}, { key: 'Dialog', provider: 'provideHawiyah' }), 'hw-dialog', 'closeLabel', undefined);
    expect(warnings).toEqual(['Hawiyah: hw-dialog requires "closeLabel". Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in provideHawiyah; nothing is rendered in its place.']);
  });

  it('[text-own-names] never takes a text from the provider that means something else in each component', () => {
    const file = { label: 'x', title: 'x', emptyMessage: 'x', navigationLabel: 'x', constructor: 'x' } as unknown as HawiyahTexts;
    for (const settings of [{ texts: file }, { texts: { components: { MultiSelect: file } } }]) for (const name of ['label', 'title', 'emptyMessage', 'navigationLabel', 'constructor']) expect(findText(reader(settings), 'MultiSelect', name, undefined), name).toBeUndefined();
    needText(reader({ texts: file }), 'MultiSelect', 'emptyMessage', undefined);
    expect(warnings).toEqual(['Hawiyah: MultiSelect requires "emptyMessage". Hawiyah ships no built-in strings, so the application supplies this text; nothing is rendered in its place.']);
  });

  it('[text-missing] reports a text that is missing everywhere once, with the provider, and returns nothing', () => {
    expect(needText(reader({ texts }), 'Tabs', 'overflowLabel', undefined, "overflow is 'menu'")).toBeUndefined();
    expect(needText(reader(), 'Tabs', 'overflowLabel', '')).toBeUndefined();
    expect(findText(reader(), 'Tabs', 'overflowLabel', '')).toBeUndefined();
    expect(warnings).toEqual(['Hawiyah: Tabs requires "overflowLabel" when overflow is \'menu\'. Hawiyah ships no built-in strings, so the application supplies this text, at the component or once in HawiyahProvider; nothing is rendered in its place.']);
  });

  it('[text-locale] gives the language and the calendar to the inputs of the same name', () => {
    const settings: HawiyahSettings = { locale: 'ar-SA', calendar: 'islamic-umalqura' };
    expect(needText(reader(settings), 'Calendar', 'locale', undefined)).toBe('ar-SA');
    expect(needText(reader(settings), 'Calendar', 'locale', 'en')).toBe('en');
    expect(findText(reader(settings), 'Calendar', 'calendar', undefined)).toBe('islamic-umalqura');
    needText(reader(), 'Calendar', 'locale', undefined);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Calendar requires "locale".');
    expect(warnings[0]).toContain('once in HawiyahProvider');
  });
});

describe('texts with a value', () => {
  it('[text-template] reads a string with names in braces wherever a function can stand', () => {
    expect(needText(reader(), 'Pagination', 'getPageLabel', 'Page {page}' as string | ((page: number) => string))!(3)).toBe('Page 3');
    expect(needText(reader({ texts: { getPageLabel: 'Page {page}' } }), 'Pagination', 'getPageLabel', undefined as ((page: number) => string) | undefined)!(4)).toBe('Page 4');
    expect(needText(reader({ texts: { components: { Pagination: { getGapLabel: '{start} to {end}' } } } }), 'Pagination', 'getGapLabel', undefined as ((start: number, end: number) => string) | undefined)!(2, 7)).toBe('2 to 7');
    const own = (page: number) => `No. ${page}`;
    expect(needText(reader({ texts: { getPageLabel: 'Page {page}' } }), 'Pagination', 'getPageLabel', own)).toBe(own);
  });

  it('[text-function] calls a function of the provider with the same values, whatever the component hands to its own', () => {
    const settings: HawiyahSettings = { texts: { getRemoveLabel: label => `Remove ${label}`, getRejectedMessage: count => count === 1 ? 'One file' : `${count} files`, getActionLabel: (label, term, value) => `${label} ${term} (${value})` } };
    const call = (component: string, name: string, ...args: unknown[]) => (findText(reader(settings), component, name, undefined) as unknown as (...args: unknown[]) => string)(...args);
    expect(call('TagInput', 'getRemoveLabel', 'Riyadh')).toBe('Remove Riyadh');
    expect(call('AppliedFilters', 'getRemoveLabel', { id: 'city', label: 'Riyadh' })).toBe('Remove Riyadh');
    expect(call('FileUploadList', 'getRemoveLabel', 'plan.pdf')).toBe('Remove plan.pdf');
    expect(call('FileDropzone', 'getRejectedMessage', [{}])).toBe('One file');
    expect(call('FileDropzone', 'getRejectedMessage', [{}, {}])).toBe('2 files');
    expect(call('SummaryList', 'getActionLabel', { value: 'change', label: 'Change' }, { id: 'name', term: 'full name' })).toBe('Change full name ()');
  });

  it('[text-own-value-names] knows the name of a value at the component beside the common one', () => {
    const fill = (component: string, template: string) => (findText(reader(), component, 'getRemoveLabel', template) as unknown as (entry: string) => string)('Riyadh');
    expect(fill('TagInput', 'Remove {tag}, {label}')).toBe('Remove Riyadh, Riyadh');
    expect(fill('FileUploadList', 'Remove {name}')).toBe('Remove Riyadh');
    expect(warnings).toEqual([]);
    expect(fill('AppliedFilters', 'Remove {tag}')).toBe('Remove {tag}');
    expect(warnings).toHaveLength(1);
  });

  it('[text-words] fills rendered content as its words, and content without words as nothing', () => {
    const words = (content: unknown) => typeof content === 'object' ? (content as { words: string }).words : String(content);
    const dismiss = (item: unknown) => (findText(reader({ texts: { getDismissLabel: 'Dismiss {title}' } }, { words }), 'ToastRegion', 'getDismissLabel', undefined) as unknown as (item: unknown) => string)(item);
    expect(dismiss({ title: { words: 'Saved' }, message: 'The request was saved.' })).toBe('Dismiss Saved');
    expect(dismiss({ message: 'The request was saved.' })).toBe('Dismiss The request was saved.');
    expect(dismiss({ title: null, message: undefined })).toBe('Dismiss ');
  });

  it('[text-unknown-name] leaves a name it has no value for as written and reports it once', () => {
    const label = findText(reader({ texts: { getPageLabel: 'Page {page} of {pages}' } }), 'Pagination', 'getPageLabel', undefined as ((page: number) => string) | undefined)!;
    expect(label(1)).toBe('Page 1 of {pages}');
    expect(label(2)).toBe('Page 2 of {pages}');
    expect(warnings).toEqual(['Hawiyah: Pagination has no value for {pages} in "getPageLabel", so it stays as written. The names of this text are {page}.']);
  });

  it('[text-value-names] knows the values of every text function a component reads', () => {
    const directory = new URL('../../react/src/', import.meta.url);
    const named = new Set(readdirSync(directory).filter(file => file.endsWith('.tsx')).flatMap(file => [...readFileSync(new URL(file, directory), 'utf8').matchAll(/\b(get[A-Z][A-Za-z]*(?:Label|Message))\?: string \| \(/g)].map(match => match[1]!)));
    expect(named.size).toBeGreaterThan(20);
    // An argument that stands for a number, a string, a list and an item at once: only the presence of the line is asked here.
    const any = Object.assign([], { label: 'x', title: 'x', id: 'x', term: 'x', value: 'x' });
    for (const name of named) expect(() => (findText(reader(), 'Component', name, 'text') as unknown as (...args: unknown[]) => string)(any, any), name).not.toThrow();
  });
});

describe('a provider inside another', () => {
  it('[text-nested] replaces each value it was given as a whole and keeps the others', () => {
    const outer: HawiyahSettings = { texts: { closeLabel: 'إغلاق', nextLabel: 'التالي' }, locale: 'ar-SA', calendar: 'islamic-umalqura' };
    const inner = inheritSettings(outer, { texts: { closeLabel: 'Close' }, locale: 'en' });
    expect(inner).toEqual({ texts: { closeLabel: 'Close' }, locale: 'en', calendar: 'islamic-umalqura' });
    expect(findText(reader(inner), 'Pagination', 'nextLabel', undefined)).toBeUndefined();
    expect(inheritSettings(undefined, {})).toEqual({ texts: undefined, locale: undefined, calendar: undefined });
  });

  it('[text-nested] takes an empty language or calendar for one that is not given, as everywhere', () => {
    const outer: HawiyahSettings = { locale: 'ar-SA', calendar: 'islamic-umalqura' };
    expect(inheritSettings(outer, { locale: '', calendar: '' as 'gregory' })).toEqual({ texts: undefined, ...outer });
  });
});
