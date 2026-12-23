// size-names: every component that has a size, once with size="md", which has to look like the component without a size.
// Progress and Spinner have no md in their types yet, so they stand as markup in the vanilla section, with the classes
// that only markup uses. The chips stand in the three densities as well, because their heights follow the density.
import { Component } from '@angular/core';
import { HwAvatarComponent, HwButtonDirective, HwChipComponent, HwComboboxComponent, HwCopyButtonComponent, HwDataTableComponent, HwDateFieldsComponent, HwDatePickerComponent, HwFeaturedIconComponent, HwIconButtonComponent, HwIdentifierFieldComponent, HwNumberFieldComponent, HwPasswordFieldComponent, HwSearchFieldComponent, HwSelectComponent, HwTableComponent, HwTextareaComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { Avatar, Button, Chip, Combobox, CopyButton, DataTable, DateFields, DatePicker, FeaturedIcon, IconButton, IdentifierField, NumberField, PasswordField, SearchField, Select, Table, TextField, Textarea } from '@hawiyah/react';
import * as vue from '@hawiyah/vue';
import type { ReactNode } from 'react';
import { h as vh, type VNodeChild } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow, type Shown } from '../shared/look';

const size = 'md';
const densities = ['comfortable', 'compact', 'mobile'] as const;
const steps = [undefined, 'sm', 'md', 'lg'] as const;
const chips = densities.flatMap((density) => steps.map((step) => ({ density, step, name: `chip-${density}-${step ?? 'none'}` })));
const texts = (t: FixtureContext['t']) => {
  const riyadh = t('Riyadh', 'الرياض');
  return {
    save: t('Save', 'حفظ'), search: t('Search', 'بحث'), copy: t('Copy', 'نسخ'), copied: t('Copied', 'تم النسخ'), failed: t('Not copied', 'تعذر النسخ'), label: t('Label', 'التسمية'), riyadh,
    empty: t('No results', 'لا توجد نتائج'), sort: () => t('Sort by city', 'الترتيب حسب المدينة'), name: t('Sara Ali', 'سارة علي'), remove: t('Remove Riyadh', 'إزالة الرياض'),
    options: [{ value: 'riyadh', label: riyadh }], columns: [{ key: 'city' as const, label: t('City', 'المدينة'), sortable: true }], rows: [{ id: '1', city: riyadh }],
    results: (count: number) => t(`${count} results`, `عدد النتائج: ${count}`),
    password: { showLabel: t('Show password', 'إظهار كلمة المرور'), hideLabel: t('Hide password', 'إخفاء كلمة المرور') },
    steps: { incrementLabel: t('One more', 'زيادة'), decrementLabel: t('One fewer', 'إنقاص') },
    date: { dayLabel: t('Day', 'اليوم'), monthLabel: t('Month', 'الشهر'), yearLabel: t('Year', 'السنة'), incompleteMessage: t('Enter the day, the month and the year.', 'أدخل اليوم والشهر والسنة.'), invalidMessage: t('Enter a real date.', 'أدخل تاريخًا صحيحًا.') },
    picker: { calendarLabel: t('Choose a date', 'اختر تاريخًا'), openLabel: t('Open calendar', 'فتح التقويم'), closeLabel: t('Close', 'إغلاق'), previousLabel: t('Previous month', 'الشهر السابق'), nextLabel: t('Next month', 'الشهر التالي'), calendarSystemLabel: t('Calendar', 'التقويم'), gregorianLabel: t('Gregorian', 'ميلادي'), hijriLabel: t('Hijri', 'هجري'), supportedRangeLabel: t('Supported dates', 'التواريخ المتاحة'), invalidMessage: t('Enter a real date.', 'أدخل تاريخًا صحيحًا.'), unsupportedMessage: t('Outside the supported dates', 'خارج التواريخ المتاحة') },
    identifier: t('Enter the 10 digits of a national ID.', 'أدخل أرقام الهوية الوطنية العشرة.'),
  };
};
const attributes = (values: Record<string, string>) => Object.entries(values).map(([name, value]) => ` ${name}="${value}"`).join('');

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, markupRow([
      ['progress', `<progress class="hw-progress" data-size="md" aria-label="${text.label}" value="40" max="100"></progress>`],
      ['spinner', `<span class="hw-spinner" role="status" data-size="md"><span class="hw-sr-only">${text.label}</span></span>`],
      ['input', `<input class="hw-input" data-size="md" aria-label="${text.label}">`],
      ['icon-button', `<button type="button" class="hw-button" data-icon-only data-size="md" aria-label="${text.search}"><span class="hw-icon" data-icon="search-01" aria-hidden="true"></span></button>`],
    ]));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t), locale = t('en-GB', 'ar-SA');
    const shown: Shown<ReactNode> = [
      ['button', h(Button, { size }, text.save)], ['icon-button', h(IconButton, { size, label: text.search }, '+')], ['copy-button', h(CopyButton, { size, text: 'A', label: text.copy, copiedMessage: text.copied, failedMessage: text.failed })],
      ['text-field', h(TextField, { size, label: text.label })], ['textarea', h(Textarea, { size, label: text.label })], ['select', h(Select, { size, label: text.label, options: text.options })],
      ['combobox', h(Combobox, { size, label: text.label, options: text.options, emptyMessage: text.empty, getResultsMessage: text.results })], ['date-picker', h(DatePicker, { size, label: text.label, locale, ...text.picker })],
      ['number-field', h(NumberField, { size, label: text.label, ...text.steps })], ['password-field', h(PasswordField, { size, label: text.label, ...text.password })], ['search-field', h(SearchField, { size, label: text.label, searchLabel: text.search })],
      ['date-fields', h(DateFields, { size, label: text.label, ...text.date })], ['identifier-field', h(IdentifierField, { size, label: text.label, format: 'national-id', invalidMessage: text.identifier })],
      ['table', h(Table, { size, caption: text.label, columns: text.columns, rows: text.rows, emptyMessage: text.empty })], ['data-table', h(DataTable<{ id: string; city: string }>, { size, locale, caption: text.label, columns: text.columns, rows: text.rows, emptyMessage: text.empty, getSortLabel: text.sort })],
      ['avatar', h(Avatar, { size, name: text.name })], ['chip', h(Chip, { size, removeLabel: text.remove, onRemove: () => {} }, text.riyadh)], ['featured-icon', h(FeaturedIcon, { size, icon: 'home-01' })],
    ];
    return mountReact(root, h('div', null, reactRow(shown), reactRow(chips.map(({ density, step, name }) => [name, h('div', { 'data-hw-density': density }, h(Chip, { size: step }, text.riyadh))]))));
  },
  vue(root, { t }) {
    const text = texts(t), locale = t('en-GB', 'ar-SA');
    const shown = (): Shown<VNodeChild> => [
      ['button', vh(vue.Button, { size }, () => text.save)], ['icon-button', vh(vue.IconButton, { size, label: text.search }, () => '+')], ['copy-button', vh(vue.CopyButton, { size, text: 'A', label: text.copy, copiedMessage: text.copied, failedMessage: text.failed })],
      ['text-field', vh(vue.TextField, { size, label: text.label })], ['textarea', vh(vue.Textarea, { size, label: text.label })], ['select', vh(vue.Select, { size, label: text.label, options: text.options })],
      ['combobox', vh(vue.Combobox, { size, label: text.label, options: text.options, emptyMessage: text.empty, getResultsMessage: text.results })], ['date-picker', vh(vue.DatePicker, { size, label: text.label, locale, ...text.picker })],
      ['number-field', vh(vue.NumberField, { size, label: text.label, ...text.steps })], ['password-field', vh(vue.PasswordField, { size, label: text.label, ...text.password })], ['search-field', vh(vue.SearchField, { size, label: text.label, searchLabel: text.search })],
      ['date-fields', vh(vue.DateFields, { size, label: text.label, ...text.date })], ['identifier-field', vh(vue.IdentifierField, { size, label: text.label, format: 'national-id', invalidMessage: text.identifier })],
      ['table', vh(vue.Table, { size, caption: text.label, columns: text.columns, rows: text.rows, emptyMessage: text.empty })], ['data-table', vh(vue.DataTable, { size, locale, caption: text.label, columns: text.columns, rows: text.rows, emptyMessage: text.empty, getSortLabel: text.sort })],
      ['avatar', vh(vue.Avatar, { size, name: text.name })], ['chip', vh(vue.Chip, { size, removeLabel: text.remove, onRemove: () => {} }, () => text.riyadh)], ['featured-icon', vh(vue.FeaturedIcon, { size, icon: 'home-01' })],
    ];
    return mountVue(root, { render: () => vh('div', [vueRow(shown()), vueRow(chips.map(({ density, step, name }) => [name, vh('div', { 'data-hw-density': density }, [vh(vue.Chip, { size: step }, () => text.riyadh)])]))]) });
  },
  angular(root, { t }) {
    const words = texts(t), look = `size="md" label="${words.label}"`, table = `size="md" caption="${words.label}" [columns]="text.columns" [rows]="text.rows" emptyMessage="${words.empty}"`, locale = `locale="${t('en-GB', 'ar-SA')}"`;
    @Component({
      selector: 'fixture-size-names',
      standalone: true,
      imports: [HwAvatarComponent, HwButtonDirective, HwChipComponent, HwComboboxComponent, HwCopyButtonComponent, HwDataTableComponent, HwDateFieldsComponent, HwDatePickerComponent, HwFeaturedIconComponent, HwIconButtonComponent, HwIdentifierFieldComponent, HwNumberFieldComponent, HwPasswordFieldComponent, HwSearchFieldComponent, HwSelectComponent, HwTableComponent, HwTextareaComponent, HwTextFieldComponent],
      template: `${markupRow([
        ['button', `<button hwButton size="md">${words.save}</button>`], ['icon-button', `<hw-icon-button size="md" label="${words.search}">+</hw-icon-button>`], ['copy-button', `<hw-copy-button size="md" text="A" label="${words.copy}" copiedMessage="${words.copied}" failedMessage="${words.failed}" />`],
        ['text-field', `<hw-text-field ${look} />`], ['textarea', `<hw-textarea ${look} />`], ['select', `<hw-select ${look} [options]="text.options" />`],
        ['combobox', `<hw-combobox ${look} [options]="text.options" emptyMessage="${words.empty}" [getResultsMessage]="text.results" />`], ['date-picker', `<hw-date-picker ${look} ${locale}${attributes(words.picker)} />`],
        ['number-field', `<hw-number-field ${look}${attributes(words.steps)} />`], ['password-field', `<hw-password-field ${look}${attributes(words.password)} />`], ['search-field', `<hw-search-field ${look} searchLabel="${words.search}" />`],
        ['date-fields', `<hw-date-fields ${look}${attributes(words.date)} />`], ['identifier-field', `<hw-identifier-field ${look} format="national-id" invalidMessage="${words.identifier}" />`],
        ['table', `<hw-table ${table} />`], ['data-table', `<hw-data-table ${table} ${locale} [getSortLabel]="text.sort" />`],
        ['avatar', `<hw-avatar size="md" name="${words.name}" />`], ['chip', `<hw-chip size="md" removeLabel="${words.remove}" (removed)="(0)">${words.riyadh}</hw-chip>`], ['featured-icon', '<hw-featured-icon size="md" icon="home-01" />'],
      ])}${markupRow(chips.map(({ density, step, name }) => [name, `<div data-hw-density="${density}"><hw-chip${step ? ` size="${step}"` : ''}>${words.riyadh}</hw-chip></div>`]))}`,
    })
    class Fixture { text = words; }
    return mountAngular(root, Fixture);
  },
};

export default fixture;
