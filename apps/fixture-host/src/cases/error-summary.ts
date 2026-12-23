// error-summary: the page that a server returns for a form with errors, with every region of ErrorSummary: the title, a
// sentence of the application between the title and the list, and a link to a text field, to a radio group, to a
// checkbox group under a message of several lines, and to a field inside a closed section. The page opens with the
// errors in it, so the summary leaves the focus alone (autoFocus).
import { Component } from '@angular/core';
import { HwCheckboxGroupComponent, HwErrorSummaryComponent, HwRadioGroupComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { CheckboxGroup, ErrorSummary, RadioGroup, TextField } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { CheckboxGroup as VueCheckboxGroup, ErrorSummary as VueErrorSummary, RadioGroup as VueRadioGroup, TextField as VueTextField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  title: t('The request was not sent', 'لم يُرسل الطلب'),
  intro: t('Correct these entries, then send the request again.', 'صحّح هذه البيانات، ثم أرسل الطلب مرة أخرى.'),
  name: { label: t('Full name', 'الاسم الكامل'), error: t('Enter your full name.', 'أدخل اسمك الكامل.') },
  delivery: {
    label: t('How would you like to receive the document?', 'كيف تود استلام الوثيقة؟'), error: t('Choose how to receive the document.', 'اختر طريقة استلام الوثيقة.'),
    options: [{ value: 'wallet', label: t('In the digital wallet', 'في المحفظة الرقمية') }, { value: 'post', label: t('By post', 'بالبريد') }],
  },
  documents: {
    label: t('Which documents do you need?', 'ما الوثائق التي تحتاج إليها؟'),
    error: t('Choose at least one document. The office can only issue the documents that belong to a finished request, and each of them carries its own verification code.', 'اختر وثيقة واحدة على الأقل. لا يصدر المكتب إلا الوثائق المرتبطة بطلب مكتمل، وتحمل كل وثيقة رمز تحقق خاصًا بها.'),
    options: [{ value: 'certificate', label: t('Certificate', 'الشهادة') }, { value: 'record', label: t('Service record', 'سجل الخدمة') }],
  },
  section: t('Contact at the branch', 'جهة التواصل في الفرع'),
  phone: { label: t('Extension number', 'الرقم الداخلي'), error: t('Enter an extension of four digits.', 'أدخل رقمًا داخليًا من أربعة أرقام.') },
});
const FIELDS = ['name', 'delivery', 'documents', 'phone'] as const;
const items = (adapter: string, text: ReturnType<typeof texts>) => FIELDS.map((field) => ({ fieldId: `${adapter}-${field}`, message: text[field].error }));

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const field = (id: 'name' | 'phone') => `<div class="hw-field"><label class="hw-label" for="vanilla-${id}" id="vanilla-${id}-label">${text[id].label}</label><input class="hw-input" data-size="md" data-variant="outline" id="vanilla-${id}" name="${id}" aria-describedby="vanilla-${id}-error" aria-invalid="true"><p class="hw-error" id="vanilla-${id}-error">${text[id].error}</p></div>`;
    const group = (id: 'delivery' | 'documents', type: 'radio' | 'checkbox') => `<fieldset class="hw-field hw-${type}-group" id="vanilla-${id}" data-hw="${type}-group" data-orientation="vertical" aria-describedby="vanilla-${id}-error" aria-invalid="true"><legend class="hw-label">${text[id].label}</legend><div class="hw-choice-list">${text[id].options.map(({ value, label }, index) => `<label class="hw-choice" for="vanilla-${id}-${index}"><input class="hw-${type}" type="${type}" id="vanilla-${id}-${index}" name="${id}" value="${value}">${label}</label>`).join('')}</div><p class="hw-error" id="vanilla-${id}-error">${text[id].error}</p></fieldset>`;
    html(root, `<form class="hw-stack" novalidate>
      <div class="hw-error-summary" id="vanilla-errors" data-hw="error-summary" data-hw-auto-focus="false"><h2 class="hw-error-summary-title">${text.title}</h2><p>${text.intro}</p>
        <ul class="hw-error-summary-list">${items('vanilla', text).map(({ fieldId, message }) => `<li><a class="hw-link" href="#${fieldId}">${message}</a></li>`).join('')}</ul></div>
      ${field('name')}${group('delivery', 'radio')}${group('documents', 'checkbox')}
      <details><summary>${text.section}</summary>${field('phone')}</details>
    </form>`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(root, h('form', { className: 'hw-stack', noValidate: true },
      h(ErrorSummary, { id: 'react-errors', title: text.title, items: items('react', text), autoFocus: false }, h('p', null, text.intro)),
      h(TextField, { ...text.name, id: 'react-name', name: 'name' }),
      h(RadioGroup, { ...text.delivery, id: 'react-delivery', name: 'delivery' }),
      h(CheckboxGroup, { ...text.documents, id: 'react-documents', name: 'documents' }),
      h('details', null, h('summary', null, text.section), h(TextField, { ...text.phone, id: 'react-phone', name: 'phone' }))));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(root, { render: () => vh('form', { class: 'hw-stack', novalidate: true }, [
      vh(VueErrorSummary, { id: 'vue-errors', title: text.title, items: items('vue', text), autoFocus: false }, () => vh('p', text.intro)),
      vh(VueTextField, { ...text.name, id: 'vue-name', name: 'name' }),
      vh(VueRadioGroup, { ...text.delivery, id: 'vue-delivery', name: 'delivery' }),
      vh(VueCheckboxGroup, { ...text.documents, id: 'vue-documents', name: 'documents' }),
      vh('details', [vh('summary', text.section), vh(VueTextField, { ...text.phone, id: 'vue-phone', name: 'phone' })]),
    ]) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-error-summary',
      standalone: true,
      imports: [HwErrorSummaryComponent, HwTextFieldComponent, HwRadioGroupComponent, HwCheckboxGroupComponent],
      template: `<form class="hw-stack" novalidate>
        <hw-error-summary id="angular-errors" [title]="text.title" [items]="items" [autoFocus]="false"><p>{{ text.intro }}</p></hw-error-summary>
        <hw-text-field controlId="angular-name" name="name" [label]="text.name.label" [error]="text.name.error" />
        <hw-radio-group controlId="angular-delivery" name="delivery" [label]="text.delivery.label" [options]="text.delivery.options" [error]="text.delivery.error" />
        <hw-checkbox-group controlId="angular-documents" name="documents" [label]="text.documents.label" [options]="text.documents.options" [error]="text.documents.error" />
        <details><summary>{{ text.section }}</summary><hw-text-field controlId="angular-phone" name="phone" [label]="text.phone.label" [error]="text.phone.error" /></details>
      </form>`,
    })
    class FixtureErrorSummary {
      text = texts(t);
      items = items('angular', this.text);
    }
    return mountAngular(root, FixtureErrorSummary);
  },
};

export default fixture;
