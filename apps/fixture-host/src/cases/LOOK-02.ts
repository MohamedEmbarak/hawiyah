// LOOK-02: the look of fields in every state: a text field, its filled variant, a multi-line field, a select, an amount
// with its unit, a date picker, a password field, a search field alone and joined with its button, a tag field, a code, a
// file area and a multi-select, at rest, read-only, unavailable and in error where the control has that state. A field in
// error has a hint too. The amount is written with the classes of the package, because the adapters name the parts of an
// input group differently.
import { Component } from '@angular/core';
import { HwDatePickerComponent, HwFileDropzoneComponent, HwMultiSelectComponent, HwPasswordFieldComponent, HwPinInputComponent, HwSearchFieldComponent, HwSelectComponent, HwTagInputComponent, HwTextareaComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { DatePicker, FileDropzone, MultiSelect, PasswordField, PinInput, SearchField, Select, TagInput, Textarea, TextField } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { DatePicker as VueDatePicker, FileDropzone as VueFileDropzone, MultiSelect as VueMultiSelect, PasswordField as VuePasswordField, PinInput as VuePinInput, SearchField as VueSearchField, Select as VueSelect, TagInput as VueTagInput, Textarea as VueTextarea, TextField as VueTextField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';

type State = 'rest' | 'read-only' | 'disabled' | 'error';
/** The states that each control has. */
const shown: readonly (readonly [control: string, states: readonly State[]])[] = [
  ['text', ['rest', 'read-only', 'disabled', 'error']], ['filled', ['rest', 'read-only', 'disabled', 'error']], ['textarea', ['rest', 'read-only', 'disabled', 'error']],
  ['select', ['rest', 'disabled', 'error']], ['amount', ['rest', 'read-only', 'disabled', 'error']], ['date', ['rest', 'read-only', 'disabled', 'error']],
  ['password', ['rest', 'read-only', 'disabled', 'error']], ['search', ['rest', 'read-only', 'disabled', 'error']], ['search-joined', ['rest', 'read-only', 'disabled', 'error']],
  ['tags', ['rest', 'read-only', 'disabled', 'error']], ['code', ['rest', 'read-only', 'disabled', 'error']], ['file', ['rest', 'read-only', 'disabled', 'error']],
  ['multi', ['rest', 'read-only', 'disabled', 'error']],
];
const every = shown.flatMap(([control, states]) => states.map((state) => ({ name: `${control} ${state}`, control, state })));

const texts = (t: FixtureContext['t']) => ({
  error: t('Correct this answer', 'صحح هذه الإجابة'), hint: t('As in your record', 'كما في سجلك'),
  city: t('City', 'المدينة'), riyadh: t('Riyadh', 'الرياض'), unit: t('SAR', 'ر.س'), note: t('Note', 'ملاحظة'), amount: t('Amount', 'المبلغ'),
  cities: [{ value: 'riyadh', label: t('Riyadh', 'الرياض') }, { value: 'jeddah', label: t('Jeddah', 'جدة') }],
  password: t('Password', 'كلمة المرور'), showLabel: t('Show the password', 'إظهار كلمة المرور'), hideLabel: t('Hide the password', 'إخفاء كلمة المرور'),
  search: t('Search the services', 'البحث في الخدمات'), licence: t('licence', 'رخصة'), clearLabel: t('Clear the search', 'مسح البحث'), submit: t('Search', 'بحث'),
  file: t('Documents', 'المستندات'), dropLabel: t('Choose or drop documents', 'اختر المستندات أو أفلتها هنا'), getRejectedMessage: (files: readonly File[]) => t(`${files.length} files were not accepted`, `لم يُقبل ${files.length} من الملفات`),
  tags: t('Keywords', 'الكلمات المفتاحية'), health: t('Health', 'الصحة'), getRemoveLabel: (tag: string) => t(`Remove ${tag}`, `إزالة ${tag}`),
  code: t('Code', 'الرمز'), sectors: t('Sectors', 'القطاعات'), searchLabel: t('Filter the sectors', 'تصفية القطاعات'), emptyMessage: t('No sector matches', 'لا يوجد قطاع مطابق'),
  getResultsMessage: (count: number) => t(`${count} sectors`, `${count} قطاعات`), options: [{ value: 'health', label: t('Health', 'الصحة') }, { value: 'transport', label: t('Transport', 'النقل') }],
  date: {
    locale: t('en', 'ar'), label: t('Appointment date', 'تاريخ الموعد'), placeholder: 'YYYY-MM-DD', calendarLabel: t('Choose the date', 'اختيار التاريخ'), openLabel: t('Open the calendar', 'فتح التقويم'),
    closeLabel: t('Close', 'إغلاق'), previousLabel: t('Previous month', 'الشهر السابق'), nextLabel: t('Next month', 'الشهر التالي'), calendarSystemLabel: t('Calendar', 'التقويم'),
    gregorianLabel: t('Gregorian', 'ميلادي'), hijriLabel: t('Hijri', 'هجري'), supportedRangeLabel: t('Supported range', 'النطاق المدعوم'),
    invalidMessage: t('Enter a date as YYYY-MM-DD', 'أدخل التاريخ بصيغة YYYY-MM-DD'), unsupportedMessage: t('The date is out of range', 'التاريخ خارج النطاق'),
  },
});
const day = '2026-03-12';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const field = (control: string, state: State) => {
      const id = `look-${control}-${state}`, message = state === 'error' ? `<p class="hw-hint" id="${id}-hint">${text.hint}</p><p class="hw-error" id="${id}-error">${text.error}</p>` : '', invalid = state === 'error' ? ` aria-invalid="true" aria-describedby="${id}-hint ${id}-error"` : '';
      const own = `${state === 'disabled' ? ' disabled' : ''}${state === 'read-only' ? ' readonly' : ''}${invalid}`;
      const closed = state === 'disabled' || state === 'read-only' ? ' disabled' : '', label = (value: string) => `<label class="hw-label" for="${id}">${value}</label>`;
      const box = (content: string, more = '', attributes = '') => `<div class="hw-field${more}"${attributes}>${content}${message}</div>`;
      switch (control) {
        case 'text': return box(`${label(text.city)}<input class="hw-input" id="${id}" value="${text.riyadh}"${own}>`);
        case 'filled': return box(`${label(text.city)}<input class="hw-input" id="${id}" data-variant="filled" value="${text.riyadh}"${own}>`);
        case 'textarea': return box(`${label(text.note)}<textarea class="hw-textarea" id="${id}"${own}>${text.riyadh}</textarea>`);
        case 'select': return box(`${label(text.city)}<select class="hw-select" id="${id}"${own}>${text.cities.map((city) => `<option value="${city.value}">${city.label}</option>`).join('')}</select>`);
        case 'amount': return box(`${label(text.amount)}<div class="hw-input-group"><input class="hw-input" id="${id}" value="1250"${own}><span class="hw-input-addon">${text.unit}</span></div>`);
        case 'date': return `<div class="hw-date-picker" data-hw="date-picker" data-hw-locale="${text.date.locale}" data-hw-previous-label="${text.date.previousLabel}" data-hw-next-label="${text.date.nextLabel}" data-hw-calendar-system-label="${text.date.calendarSystemLabel}" data-hw-gregorian-label="${text.date.gregorianLabel}" data-hw-hijri-label="${text.date.hijriLabel}" data-hw-supported-range-label="${text.date.supportedRangeLabel}" data-hw-invalid-message="${text.date.invalidMessage}" data-hw-unsupported-message="${text.date.unsupportedMessage}">${label(text.date.label)}<div class="hw-date-picker-control"><input class="hw-input" id="${id}" type="text" data-hw-date-input value="${day}"${own}><button type="button" data-hw-date-trigger aria-label="${text.date.openLabel}"${closed}></button></div>${message}<dialog class="hw-dialog" data-hw-date-dialog aria-label="${text.date.calendarLabel}"><header class="hw-dialog-header"><h2>${text.date.calendarLabel}</h2><button class="hw-button" data-variant="ghost" type="button" data-hw-date-close>${text.date.closeLabel}</button></header><div class="hw-dialog-body"><div class="hw-calendar" data-hw-date-calendar></div></div></dialog></div>`;
        case 'password': return box(`${label(text.password)}<div class="hw-password-control"><input class="hw-input" id="${id}" type="password" value="Riyadh2026" autocomplete="off" data-hw-password-input${own}><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.showLabel}" data-hw-password-toggle data-hw-hide-label="${text.hideLabel}"${state === 'disabled' ? ' disabled' : ''}></button></div>`, ' hw-password-field', ' data-hw="password-field"');
        case 'search': case 'search-joined': return box(`${label(text.search)}<div class="hw-input-group"><div class="hw-search-control"><input class="hw-input" id="${id}" type="search" value="${text.licence}" data-hw-search-input${own}><button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="${text.clearLabel}" data-hw-search-clear></button></div>${control === 'search' ? '' : `<button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="${text.submit}" data-hw-search-submit${state === 'disabled' ? ' disabled' : ''}><span class="hw-search-submit-icon" aria-hidden="true"></span></button>`}</div>`, ' hw-search-field', ' data-hw="search-field"');
        case 'file': return `<div class="hw-field hw-file-dropzone" data-hw="file-dropzone" data-hw-rejected-message="${t('{count} files were not accepted', 'لم يُقبل {count} من الملفات')}"${state === 'read-only' ? ' data-hw-readonly="true"' : ''}${state === 'error' ? ' data-state="error"' : ''}>${label(text.file)}<p class="hw-file-dropzone-instruction" id="${id}-instruction">${text.dropLabel}</p><input class="hw-input" id="${id}" type="file" data-hw-file-input${state === 'read-only' ? ' aria-disabled="true"' : own}>${message}</div>`;
        case 'tags': return box(`${label(text.tags)}<div class="hw-tag-input" data-hw="tag-input" data-hw-value='["${text.health}"]' data-hw-remove-label="${t('Remove {tag}', 'إزالة {tag}')}"><ul data-hw-tags></ul><input class="hw-input" id="${id}" data-hw-tag-input${own}></div>`);
        case 'code': return box(`${label(text.code)}<input class="hw-input" id="${id}" inputmode="numeric" autocomplete="off" value="123456" data-hw-pin-input${own}>`, ' hw-pin-input', ' data-hw="pin-input"');
        default: return `<fieldset class="hw-field hw-multi-select" data-hw="multi-select" data-hw-results-message="${t('{count} sectors', '{count} قطاعات')}" data-hw-empty-message="${text.emptyMessage}"${state === 'disabled' ? ' disabled' : ''}${state === 'read-only' ? ' data-hw-readonly="true"' : ''}${invalid}><legend class="hw-label">${text.sectors}</legend><label class="hw-label" for="${id}">${text.searchLabel}</label><input class="hw-input" id="${id}" type="search" data-hw-multiselect-search><div class="hw-multi-select-options">${text.options.map((option, index) => `<label class="hw-choice" data-hw-option><input class="hw-checkbox" type="checkbox" name="${id}" value="${option.value}"${index ? '' : ' checked'}>${option.label}</label>`).join('')}</div><span class="hw-sr-only" data-hw-status></span>${message}</fieldset>`;
      }
    };
    html(root, markupRow(every.map(({ name, control, state }) => [name, field(control, state)] as const)));
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const field = (control: string, state: State, name: string) => {
      const own = { disabled: state === 'disabled', readOnly: state === 'read-only', error: state === 'error' ? text.error : undefined, hint: state === 'error' ? text.hint : undefined };
      switch (control) {
        case 'text': return h(TextField, { label: text.city, defaultValue: text.riyadh, ...own });
        // The name of the variant is an attribute today and a property in the next version of the fields.
        case 'filled': return h(TextField, { label: text.city, defaultValue: text.riyadh, ...{ variant: 'filled', 'data-variant': 'filled' }, ...own });
        case 'textarea': return h(Textarea, { label: text.note, defaultValue: text.riyadh, ...own });
        case 'select': return h(Select, { label: text.city, options: text.cities, disabled: own.disabled, error: own.error, hint: own.hint });
        case 'amount': return h('div', { className: 'hw-field' }, h('label', { className: 'hw-label', htmlFor: `react-${name}` }, text.amount), h('div', { className: 'hw-input-group' }, h('input', { className: 'hw-input', id: `react-${name}`, defaultValue: '1250', disabled: own.disabled, readOnly: own.readOnly, 'aria-invalid': own.error ? true : undefined }), h('span', { className: 'hw-input-addon' }, text.unit)), own.hint ? h('p', { className: 'hw-hint' }, own.hint) : null, own.error ? h('p', { className: 'hw-error' }, own.error) : null);
        case 'date': return h(DatePicker, { ...text.date, defaultValue: day, ...own });
        case 'password': return h(PasswordField, { label: text.password, showLabel: text.showLabel, hideLabel: text.hideLabel, defaultValue: 'Riyadh2026', autoComplete: 'off', ...own });
        case 'search': return h(SearchField, { label: text.search, clearLabel: text.clearLabel, defaultValue: text.licence, ...own });
        case 'search-joined': return h(SearchField, { label: text.search, clearLabel: text.clearLabel, showSearchButton: true, searchLabel: text.submit, defaultValue: text.licence, ...own });
        case 'file': return h(FileDropzone, { label: text.file, dropLabel: text.dropLabel, getRejectedMessage: text.getRejectedMessage, ...own });
        case 'tags': return h(TagInput, { label: text.tags, defaultValue: [text.health], getRemoveLabel: text.getRemoveLabel, ...own });
        case 'code': return h(PinInput, { label: text.code, defaultValue: '123456', autoComplete: 'off', ...own });
        default: return h(MultiSelect, { label: text.sectors, searchLabel: text.searchLabel, emptyMessage: text.emptyMessage, getResultsMessage: text.getResultsMessage, options: text.options, defaultValue: ['health'], ...own });
      }
    };
    return mountReact(root, reactRow(every.map(({ name, control, state }) => [name, field(control, state, name.replace(' ', '-'))] as const)));
  },
  vue(root, { t }) {
    const text = texts(t);
    const field = (control: string, state: State, name: string) => {
      const own = { disabled: state === 'disabled', readonly: state === 'read-only', error: state === 'error' ? text.error : undefined, hint: state === 'error' ? text.hint : undefined };
      switch (control) {
        case 'text': return vh(VueTextField, { label: text.city, defaultValue: text.riyadh, ...own });
        case 'filled': return vh(VueTextField, { label: text.city, defaultValue: text.riyadh, ...{ variant: 'filled', 'data-variant': 'filled' }, ...own });
        case 'textarea': return vh(VueTextarea, { label: text.note, defaultValue: text.riyadh, ...own });
        case 'select': return vh(VueSelect, { label: text.city, options: text.cities, defaultValue: 'riyadh', disabled: own.disabled, error: own.error, hint: own.hint });
        case 'amount': return vh('div', { class: 'hw-field' }, [vh('label', { class: 'hw-label', for: `vue-${name}` }, text.amount), vh('div', { class: 'hw-input-group' }, [vh('input', { class: 'hw-input', id: `vue-${name}`, value: '1250', disabled: own.disabled, readonly: own.readonly, 'aria-invalid': own.error ? 'true' : undefined }), vh('span', { class: 'hw-input-addon' }, text.unit)]), own.hint ? vh('p', { class: 'hw-hint' }, own.hint) : null, own.error ? vh('p', { class: 'hw-error' }, own.error) : null]);
        case 'date': return vh(VueDatePicker, { ...text.date, defaultValue: day, ...own });
        case 'password': return vh(VuePasswordField, { label: text.password, showLabel: text.showLabel, hideLabel: text.hideLabel, defaultValue: 'Riyadh2026', autocomplete: 'off', ...own });
        case 'search': return vh(VueSearchField, { label: text.search, clearLabel: text.clearLabel, defaultValue: text.licence, ...own });
        case 'search-joined': return vh(VueSearchField, { label: text.search, clearLabel: text.clearLabel, showSearchButton: true, searchLabel: text.submit, defaultValue: text.licence, ...own });
        case 'file': return vh(VueFileDropzone, { label: text.file, dropLabel: text.dropLabel, getRejectedMessage: text.getRejectedMessage, ...own });
        case 'tags': return vh(VueTagInput, { label: text.tags, defaultValue: [text.health], getRemoveLabel: text.getRemoveLabel, ...own });
        case 'code': return vh(VuePinInput, { label: text.code, defaultValue: '123456', autocomplete: 'off', ...own });
        default: return vh(VueMultiSelect, { label: text.sectors, searchLabel: text.searchLabel, emptyMessage: text.emptyMessage, getResultsMessage: text.getResultsMessage, options: text.options, defaultValue: ['health'], ...own });
      }
    };
    return mountVue(root, { render: () => vueRow(every.map(({ name, control, state }) => [name, field(control, state, name.replace(' ', '-'))] as const)) });
  },
  angular(root, { t }) {
    const field = (control: string, state: State, name: string) => {
      const disabled = ` [disabled]="${state === 'disabled'}"`, readOnly = ` [readOnly]="${state === 'read-only'}"`, error = state === 'error' ? ' [error]="text.error" [hint]="text.hint"' : '';
      switch (control) {
        case 'text': return `<hw-text-field [label]="text.city" [value]="text.riyadh"${disabled}${readOnly}${error} />`;
        case 'filled': return `<hw-text-field [label]="text.city" [value]="text.riyadh" variant="filled" visualVariant="filled"${disabled}${readOnly}${error} />`;
        case 'textarea': return `<hw-textarea [label]="text.note" [value]="text.riyadh"${disabled}${readOnly}${error} />`;
        case 'select': return `<hw-select [label]="text.city" [options]="text.cities" value="riyadh"${disabled}${error} />`;
        case 'amount': return `<div class="hw-field"><label class="hw-label" for="angular-${name}">{{ text.amount }}</label><div class="hw-input-group"><input class="hw-input" id="angular-${name}" value="1250"${state === 'disabled' ? ' disabled' : ''}${state === 'read-only' ? ' readonly' : ''}${error ? ' aria-invalid="true"' : ''}><span class="hw-input-addon">{{ text.unit }}</span></div>${error ? '<p class="hw-hint">{{ text.hint }}</p><p class="hw-error">{{ text.error }}</p>' : ''}</div>`;
        case 'date': return `<hw-date-picker ${Object.keys(texts(t).date).map((key) => `[${key}]="text.date.${key}"`).join(' ')} value="${day}"${disabled}${readOnly}${error} />`;
        case 'password': return `<hw-password-field [label]="text.password" [showLabel]="text.showLabel" [hideLabel]="text.hideLabel" value="Riyadh2026" autocomplete="off"${disabled}${readOnly}${error} />`;
        case 'search': case 'search-joined': return `<hw-search-field [label]="text.search" [clearLabel]="text.clearLabel" [value]="text.licence"${control === 'search' ? '' : ' [showSearchButton]="true" [searchLabel]="text.submit"'}${disabled}${readOnly}${error} />`;
        case 'file': return `<hw-file-dropzone [label]="text.file" [dropLabel]="text.dropLabel" [getRejectedMessage]="text.getRejectedMessage"${disabled}${readOnly}${error} />`;
        case 'tags': return `<hw-tag-input [label]="text.tags" [value]="[text.health]" [getRemoveLabel]="text.getRemoveLabel"${disabled}${readOnly}${error} />`;
        case 'code': return `<hw-pin-input [label]="text.code" value="123456"${disabled}${readOnly}${error} />`;
        default: return `<hw-multi-select [label]="text.sectors" [searchLabel]="text.searchLabel" [emptyMessage]="text.emptyMessage" [getResultsMessage]="text.getResultsMessage" [options]="text.options" [value]="chosen"${disabled}${readOnly}${error} />`;
      }
    };
    @Component({
      selector: 'fixture-look',
      standalone: true,
      imports: [HwDatePickerComponent, HwFileDropzoneComponent, HwMultiSelectComponent, HwPasswordFieldComponent, HwPinInputComponent, HwSearchFieldComponent, HwSelectComponent, HwTagInputComponent, HwTextareaComponent, HwTextFieldComponent],
      template: markupRow(every.map(({ name, control, state }) => [name, field(control, state, name.replace(' ', '-'))] as const)),
    })
    class FixtureLook {
      text = texts(t);
      chosen = ['health'];
    }
    return mountAngular(root, FixtureLook);
  },
};

export default fixture;
