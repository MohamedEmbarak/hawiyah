// identifier-field: the numbers of a request, with every region and option of IdentifierField that can show together:
// the three packaged numbers of ten digits, a rule of the application for a field that takes a national ID or a
// residency number under a long label, an error of the application, a placeholder, an account number in groups, a
// disabled and a read-only field, and a field that a Field names inside a narrow card. Every number is made up.
import { Component } from '@angular/core';
import { HwFieldComponent, HwIdentifierFieldComponent, type IdentifierFormat } from '@hawiyah/angular';
import { Field, IdentifierField, type IdentifierFieldProps } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Field as VueField, IdentifierField as VueIdentifierField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Identifier {
  id: string;
  format: IdentifierFormat;
  invalidMessage: string;
  label?: string;
  hint?: string;
  error?: string;
  value?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}

const account = 'SA5300000000001234567890';
const texts = (t: FixtureContext['t']) => ({
  field: { label: t('National ID of the companion', 'رقم هوية المرافق'), hint: t('As on the card.', 'كما في البطاقة.') },
  submit: t('Send the request', 'إرسال الطلب'),
  reset: t('Clear the form', 'مسح النموذج'),
});
const invalidIdentity = (t: FixtureContext['t']) => t('Enter the 10 digits of a national ID. The first digit is 1.', 'أدخل أرقام الهوية الوطنية العشرة، وأولها الرقم 1.');
const invalidAccount = (t: FixtureContext['t']) => t('Enter an IBAN of 24 characters that starts with SA.', 'أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA.');
const identifiers = (t: FixtureContext['t']): Identifier[] => [
  { id: 'national', format: 'national-id', required: true, label: t('National ID number', 'رقم الهوية الوطنية'), hint: t('10 digits, the first one is 1.', '10 أرقام، أولها الرقم 1.'), invalidMessage: invalidIdentity(t) },
  {
    id: 'residency', format: 'residency', placeholder: '2000000000',
    label: t('Residency number', 'رقم الإقامة'), hint: t('10 digits, the first one is 2.', '10 أرقام، أولها الرقم 2.'),
    invalidMessage: t('Enter the 10 digits of a residency number. The first digit is 2.', 'أدخل أرقام الإقامة العشرة، وأولها الرقم 2.'),
  },
  {
    id: 'commercial', format: 'commercial-registration', value: '7000000000',
    label: t('Commercial registration number', 'رقم السجل التجاري'), error: t('No establishment is registered under this number.', 'لا توجد منشأة مسجلة بهذا الرقم.'),
    invalidMessage: t('Enter the 10 digits of a commercial registration. The first digit is 7.', 'أدخل أرقام السجل التجاري العشرة، وأولها الرقم 7.'),
  },
  {
    id: 'holder', format: { length: 10, prefix: ['1', '2'], characters: 'digits' },
    label: t('National ID number of the citizen or residency number of the resident, as printed on the valid document', 'رقم الهوية الوطنية للمواطن أو رقم الإقامة للمقيم كما هو مطبوع على الوجه الأمامي للوثيقة السارية المفعول'),
    hint: t('10 digits. The first one is 1 for a citizen and 2 for a resident. You can paste the number with its spaces.', '10 أرقام، أولها 1 للمواطن و2 للمقيم. يمكنك لصق الرقم بما فيه من مسافات.'),
    invalidMessage: t('Enter 10 digits that start with 1 or 2.', 'أدخل 10 أرقام تبدأ بالرقم 1 أو 2.'),
  },
  { id: 'account', format: 'iban', value: account, label: t('Account for the refund', 'الحساب الذي يعاد إليه المبلغ'), hint: t('The IBAN, 24 characters that start with SA.', 'رقم الآيبان من 24 خانة يبدأ بالحرفين SA.'), invalidMessage: invalidAccount(t) },
  { id: 'paid', format: 'iban', value: account, disabled: true, label: t('Account that paid the fee', 'الحساب الذي سُدد منه الرسم'), invalidMessage: invalidAccount(t) },
  { id: 'guardian', format: 'national-id', value: '1000000000', readOnly: true, label: t('National ID of the guardian', 'رقم هوية ولي الأمر'), hint: t('Taken from the family record.', 'مأخوذ من سجل الأسرة.'), invalidMessage: invalidIdentity(t) },
];
/** Named by a Field; its own label is left out. */
const companion = (t: FixtureContext['t']): Identifier => ({ id: 'companion', format: 'national-id', invalidMessage: invalidIdentity(t) });
const narrow = { maxInlineSize: '16rem' };

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const markup = (item: Identifier, field = '') => {
      const id = `vanilla-${item.id}`, format = typeof item.format === 'string' ? item.format : JSON.stringify(item.format);
      const ids = [field && `${field}-hint`, item.hint && `${id}-hint`, item.error && `${id}-error`].filter(Boolean).join(' ');
      return `<div class="hw-field" data-hw="identifier-field" data-hw-format='${format}' data-hw-invalid-message="${item.invalidMessage}">
        ${item.label ? `<label class="hw-label" for="${id}">${item.label}${item.required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</label>` : ''}
        <input class="hw-input" id="${id}" data-size="md" data-variant="outline" data-hw-identifier-input name="${item.id}"${item.value ? ` value="${item.value}"` : ''}${item.placeholder ? ` placeholder="${item.placeholder}"` : ''}${field ? ` aria-labelledby="${field}-label"` : ''}${ids ? ` aria-describedby="${ids}"` : ''}${item.error ? ' aria-invalid="true"' : ''}${item.required ? ' required' : ''}${item.disabled ? ' disabled' : ''}${item.readOnly ? ' readonly' : ''}>
        ${item.hint ? `<p class="hw-hint" id="${id}-hint">${item.hint}</p>` : ''}${item.error ? `<p class="hw-error" id="${id}-error">${item.error}</p>` : ''}
      </div>`;
    };
    html(root, `<form class="hw-stack">
      ${identifiers(t).map((item) => markup(item)).join('')}
      <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-body"><div class="hw-field"><label class="hw-label" id="vanilla-companion-field-label" for="vanilla-companion">${text.field.label}</label>${markup(companion(t), 'vanilla-companion-field')}<p class="hw-hint" id="vanilla-companion-field-hint">${text.field.hint}</p></div></div></div>
      <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">${text.submit}</button><button class="hw-button" data-variant="secondary" type="reset">${text.reset}</button></div>
    </form>`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const render = ({ id, value, ...item }: Identifier) => h(IdentifierField, { ...item, key: id, id: `react-${id}`, name: id, defaultValue: value } as IdentifierFieldProps & { key: string });
    return mountReact(root, h('form', { className: 'hw-stack' },
      identifiers(t).map(render),
      h('div', { className: 'hw-card', style: narrow }, h('div', { className: 'hw-card-body' }, h(Field, { ...text.field, controlId: 'react-companion' }, render(companion(t))))),
      h('div', { className: 'hw-cluster' }, h('button', { className: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), h('button', { className: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset))));
  },
  vue(root, { t }) {
    const text = texts(t);
    const render = ({ id, value, readOnly, ...item }: Identifier) => vh(VueIdentifierField, { ...item, key: id, id: `vue-${id}`, name: id, defaultValue: value, readonly: readOnly });
    return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, [
      identifiers(t).map(render),
      vh('div', { class: 'hw-card', style: narrow }, vh('div', { class: 'hw-card-body' }, [vh(VueField, { ...text.field, controlId: 'vue-companion' }, () => render(companion(t)))])),
      vh('div', { class: 'hw-cluster' }, [vh('button', { class: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), vh('button', { class: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset)]),
    ]) });
  },
  angular(root, { t }) {
    const field = (item: string) => `<hw-identifier-field [controlId]="'angular-' + ${item}.id" [name]="${item}.id" [format]="${item}.format" [invalidMessage]="${item}.invalidMessage" [label]="${item}.label ?? ''" [hint]="${item}.hint ?? ''" [error]="${item}.error ?? ''"
      [value]="${item}.value ?? ''" [placeholder]="${item}.placeholder ?? ''" [required]="${item}.required ?? false" [disabled]="${item}.disabled ?? false" [readOnly]="${item}.readOnly ?? false" />`;
    @Component({
      selector: 'fixture-identifier-field',
      standalone: true,
      imports: [HwFieldComponent, HwIdentifierFieldComponent],
      template: `<form class="hw-stack">
        @for (item of identifiers; track item.id) {${field('item')}}
        <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-body"><hw-field controlId="angular-companion" [label]="text.field.label" [hint]="text.field.hint">${field('companion')}</hw-field></div></div>
        <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">{{ text.submit }}</button><button class="hw-button" data-variant="secondary" type="reset">{{ text.reset }}</button></div>
      </form>`,
    })
    class FixtureIdentifierField {
      text = texts(t);
      identifiers = identifiers(t);
      companion = companion(t);
    }
    return mountAngular(root, FixtureIdentifierField);
  },
};

export default fixture;
