// date-fields: the dates of a form that renews a document, with every region and option of DateFields that can show
// together: a required birth date with limits and browser autofill, a date of the Umm al-Qura calendar under a long
// label, an error of the application, a disabled and a read-only group, a group that a Field names, and a group with a
// hidden legend inside a narrow card. Every date is made up.
import { Component } from '@angular/core';
import { HwDateFieldsComponent, HwFieldComponent } from '@hawiyah/angular';
import { DateFields, Field, type DateFieldsProps } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { DateFields as VueDateFields, Field as VueField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface DateGroup {
  id: string;
  label?: string;
  labelHidden?: boolean;
  hint?: string;
  error?: string;
  value?: string;
  calendar?: 'gregory' | 'islamic-umalqura';
  min?: string;
  max?: string;
  autocomplete?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}

const texts = (t: FixtureContext['t']) => ({
  parts: { dayLabel: t('Day', 'اليوم'), monthLabel: t('Month', 'الشهر'), yearLabel: t('Year', 'السنة') },
  messages: {
    requiredMessage: t('Enter your date of birth.', 'أدخل تاريخ ميلادك.'),
    incompleteMessage: t('Enter the day, the month and the four digits of the year.', 'أدخل اليوم والشهر والسنة من أربعة أرقام.'),
    invalidMessage: t('Enter a real date from 1900-01-01 to 2026-12-31.', 'أدخل تاريخًا صحيحًا من 1900-01-01 إلى 2026-12-31.'),
    unsupportedMessage: t('Enter a Hijri date that falls between 1924-08-01 and 2077-11-16.', 'أدخل تاريخًا هجريًا يقابل ما بين 1924-08-01 و2077-11-16.'),
  },
  field: { label: t('Date of travel', 'تاريخ السفر'), hint: t('The day you leave, as on the ticket.', 'يوم المغادرة كما في التذكرة.') },
  submit: t('Send the request', 'إرسال الطلب'),
  reset: t('Clear the form', 'مسح النموذج'),
});
const groups = (t: FixtureContext['t']): DateGroup[] => [
  { id: 'birth', label: t('Date of birth', 'تاريخ الميلاد'), hint: t('As written in your passport, for example 5 3 1990.', 'كما هو مدوّن في جواز السفر، مثل 5 3 1990.'), min: '1900-01-01', max: '2026-12-31', autocomplete: 'bday', required: true },
  {
    id: 'issued', calendar: 'islamic-umalqura', value: '2025-06-26',
    label: t('Hijri date on which the original document was issued, as recorded in the civil register', 'التاريخ الهجري لإصدار الوثيقة الأصلية كما هو مدوّن في السجل المدني لدى الجهة التي أصدرتها أول مرة'),
    hint: t('Copy it from the front of the document. The renewed document keeps the same date.', 'انقله من الوجه الأمامي للوثيقة، فالوثيقة المجددة تحتفظ بالتاريخ نفسه.'),
  },
  { id: 'expiry', label: t('Expiry date', 'تاريخ الانتهاء'), value: '2024-02-29', error: t('This date is before the date of issue.', 'هذا التاريخ أسبق من تاريخ الإصدار.') },
  { id: 'entry', label: t('Date of entry', 'تاريخ الدخول'), value: '2019-11-07', disabled: true },
  { id: 'approved', label: t('Date of approval', 'تاريخ الموافقة'), hint: t('Set by the reviewer.', 'يحدده المراجع.'), value: '2026-01-15', readOnly: true },
];
/** Named by a Field; its own label is left out. */
const travel: DateGroup = { id: 'travel' };
/** Its legend is hidden, because the heading of the card shows the same text. */
const back = (t: FixtureContext['t']): DateGroup => ({ id: 'return', label: t('Date of return', 'تاريخ العودة'), labelHidden: true, value: '2026-03-09' });
const narrow = { maxInlineSize: '16rem' };

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const messages = Object.entries(text.messages).map(([name, value]) => ` data-hw-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${value}"`).join('');
    const markup = (group: DateGroup, naming = '') => {
      const id = `vanilla-${group.id}`;
      const configuration = { name: group.id, value: group.value, calendar: group.calendar, min: group.min, max: group.max, autocomplete: group.autocomplete, required: group.required || undefined };
      const described = [group.hint && `${id}-hint`, group.error && `${id}-error`].filter(Boolean).join(' ');
      return `<fieldset class="hw-field hw-date-fields" id="${id}" data-size="md" data-variant="outline" data-hw="date-fields"${Object.entries(configuration).map(([name, value]) => (value === undefined ? '' : ` data-hw-${name}="${value}"`)).join('')}${messages}${naming}${described ? ` aria-describedby="${described}"` : ''}${group.error ? ' aria-invalid="true"' : ''}${group.disabled ? ' disabled' : ''}>${group.label ? `<legend class="hw-label${group.labelHidden ? ' hw-sr-only' : ''}">${group.label}${group.required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</legend>` : ''}
        <div class="hw-date-fields-inputs">${(['day', 'month', 'year'] as const).map((part) => `<label class="hw-date-fields-part" data-part="${part}"><span class="hw-label">${text.parts[`${part}Label`]}</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="${part}"${group.readOnly ? ' readonly' : ''}></label>`).join('')}</div>${group.hint ? `<p class="hw-hint" id="${id}-hint">${group.hint}</p>` : ''}${group.error ? `<p class="hw-error" id="${id}-error">${group.error}</p>` : ''}</fieldset>`;
    };
    html(root, `<form class="hw-stack">
      ${groups(t).map((group) => markup(group)).join('')}
      <div class="hw-field"><label class="hw-label" id="vanilla-travel-label" for="vanilla-travel">${text.field.label}</label>${markup(travel, ' aria-labelledby="vanilla-travel-label" aria-describedby="vanilla-travel-field-hint"')}<p class="hw-hint" id="vanilla-travel-field-hint">${text.field.hint}</p></div>
      <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-header"><h3>${back(t).label}</h3></div><div class="hw-card-body">${markup(back(t))}</div></div>
      <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">${text.submit}</button><button class="hw-button" data-variant="secondary" type="reset">${text.reset}</button></div>
    </form>`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const render = ({ id, value, autocomplete, ...group }: DateGroup) => h(DateFields, { ...text.parts, ...text.messages, ...group, key: id, id: `react-${id}`, name: id, defaultValue: value, autoComplete: autocomplete } as DateFieldsProps & { key: string });
    return mountReact(root, h('form', { className: 'hw-stack' },
      groups(t).map(render),
      h(Field, { ...text.field, controlId: 'react-travel' }, render(travel)),
      h('div', { className: 'hw-card', style: narrow }, h('div', { className: 'hw-card-header' }, h('h3', null, back(t).label)), h('div', { className: 'hw-card-body' }, render(back(t)))),
      h('div', { className: 'hw-cluster' }, h('button', { className: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), h('button', { className: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset))));
  },
  vue(root, { t }) {
    const text = texts(t);
    const render = ({ id, value, readOnly, ...group }: DateGroup) => vh(VueDateFields, { ...text.parts, ...text.messages, ...group, key: id, id: `vue-${id}`, name: id, defaultValue: value, readonly: readOnly });
    return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, [
      groups(t).map(render),
      vh(VueField, { ...text.field, controlId: 'vue-travel' }, () => render(travel)),
      vh('div', { class: 'hw-card', style: narrow }, [vh('div', { class: 'hw-card-header' }, vh('h3', back(t).label)), vh('div', { class: 'hw-card-body' }, [render(back(t))])]),
      vh('div', { class: 'hw-cluster' }, [vh('button', { class: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), vh('button', { class: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset)]),
    ]) });
  },
  angular(root, { t }) {
    const fields = (group: string) => `<hw-date-fields [controlId]="'angular-' + ${group}.id" [name]="${group}.id" [label]="${group}.label ?? ''" [labelHidden]="${group}.labelHidden ?? false" [hint]="${group}.hint ?? ''" [error]="${group}.error ?? ''" [value]="${group}.value ?? ''"
      [calendar]="${group}.calendar ?? 'gregory'" [min]="${group}.min ?? ''" [max]="${group}.max ?? ''" [autocomplete]="${group}.autocomplete ?? ''" [required]="${group}.required ?? false" [disabled]="${group}.disabled ?? false" [readOnly]="${group}.readOnly ?? false"
      [dayLabel]="text.parts.dayLabel" [monthLabel]="text.parts.monthLabel" [yearLabel]="text.parts.yearLabel" [requiredMessage]="text.messages.requiredMessage" [incompleteMessage]="text.messages.incompleteMessage" [invalidMessage]="text.messages.invalidMessage" [unsupportedMessage]="text.messages.unsupportedMessage" />`;
    @Component({
      selector: 'fixture-date-fields',
      standalone: true,
      imports: [HwDateFieldsComponent, HwFieldComponent],
      template: `<form class="hw-stack">
        @for (group of groups; track group.id) {${fields('group')}}
        <hw-field controlId="angular-travel" [label]="text.field.label" [hint]="text.field.hint">${fields('travel')}</hw-field>
        <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-header"><h3>{{ back.label }}</h3></div><div class="hw-card-body">${fields('back')}</div></div>
        <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">{{ text.submit }}</button><button class="hw-button" data-variant="secondary" type="reset">{{ text.reset }}</button></div>
      </form>`,
    })
    class FixtureDateFields {
      text = texts(t);
      groups = groups(t);
      travel = travel;
      back = back(t);
    }
    return mountAngular(root, FixtureDateFields);
  },
};

export default fixture;
