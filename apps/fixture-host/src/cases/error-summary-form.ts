// error-summary-form: a request that the application checks itself (novalidate), under the sticky header of a portal. A
// submission lists every field that is empty: a text field, a radio group, a checkbox group, a radio group that a Field
// names, and a text field inside a closed section of an Accordion. The summary is empty before that, after a reset and
// after a complete submission, and a repeated submission brings the reader back to it (focus()). The page goes on below
// the form, so every field can be scrolled to the top. The parameter `missing` adds an error whose field is not there.
import { Component, ViewChild } from '@angular/core';
import { HwAccordionComponent, HwCheckboxGroupComponent, HwErrorSummaryComponent, HwFieldComponent, HwRadioGroupComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { Accordion, CheckboxGroup, ErrorSummary, Field, RadioGroup, TextField, type RadioGroupProps } from '@hawiyah/react';
import { createErrorSummary, enhance } from '@hawiyah/vanilla';
import { Accordion as VueAccordion, CheckboxGroup as VueCheckboxGroup, ErrorSummary as VueErrorSummary, Field as VueField, RadioGroup as VueRadioGroup, TextField as VueTextField } from '@hawiyah/vue';
import { useRef, useState, type FormEvent } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const NAMES = ['name', 'delivery', 'documents', 'reason', 'phone'] as const;
type Name = (typeof NAMES)[number];

const texts = (t: FixtureContext['t']) => ({
  brand: t('Services portal', 'بوابة الخدمات'),
  title: t('The request was not sent', 'لم يُرسل الطلب'),
  intro: t('Correct these entries, then send the request again.', 'صحّح هذه البيانات، ثم أرسل الطلب مرة أخرى.'),
  name: { label: t('Full name', 'الاسم الكامل'), error: t('Enter your full name.', 'أدخل اسمك الكامل.') },
  delivery: {
    label: t('How would you like to receive the document?', 'كيف تود استلام الوثيقة؟'), error: t('Choose how to receive the document.', 'اختر طريقة استلام الوثيقة.'),
    options: [{ value: 'wallet', label: t('In the digital wallet', 'في المحفظة الرقمية') }, { value: 'post', label: t('By post', 'بالبريد'), description: t('Three to five working days.', 'من ثلاثة إلى خمسة أيام عمل.') }, { value: 'branch', label: t('At a branch', 'من أحد الفروع') }],
  },
  documents: {
    label: t('Which documents do you need?', 'ما الوثائق التي تحتاج إليها؟'), error: t('Choose at least one document.', 'اختر وثيقة واحدة على الأقل.'),
    options: [{ value: 'certificate', label: t('Certificate', 'الشهادة') }, { value: 'record', label: t('Service record', 'سجل الخدمة') }],
  },
  reason: { label: t('Reason for the request', 'سبب الطلب'), error: t('Choose a reason.', 'اختر سببًا.'), options: [{ value: 'expired', label: t('It has expired', 'انتهت صلاحيتها') }, { value: 'lost', label: t('It is lost', 'مفقودة') }] },
  section: t('Contact at the branch', 'جهة التواصل في الفرع'),
  phone: { label: t('Extension number', 'الرقم الداخلي'), error: t('Enter the extension number.', 'أدخل الرقم الداخلي.') },
  absent: t('The attachment could not be read.', 'تعذرت قراءة المرفق.'),
  submit: t('Send the request', 'إرسال الطلب'),
  reset: t('Clear the form', 'مسح النموذج'),
});
type Texts = ReturnType<typeof texts>;

/** The check of the application: the fields that the form holds no value for. */
function findEmpty(form: HTMLFormElement): Name[] {
  const data = new FormData(form);
  return NAMES.filter((name) => !data.get(name));
}
const items = (adapter: string, text: Texts, empty: readonly Name[], params: URLSearchParams) => [
  ...empty.map((name) => ({ fieldId: `${adapter}-${name}`, message: text[name].error })),
  ...(params.has('missing') && empty.length ? [{ fieldId: `${adapter}-attachment`, message: text.absent }] : []),
];
const below = { minBlockSize: '100vh' };
const apart = { marginBlockStart: '24px' };

const fixture: FixtureCase = {
  vanilla(root, { t, params }) {
    const text = texts(t);
    const field = (name: 'name' | 'phone') => `<div class="hw-field"><label class="hw-label" for="vanilla-${name}">${text[name].label}</label><input class="hw-input" data-size="md" data-variant="outline" id="vanilla-${name}" name="${name}"></div>`;
    const group = (name: 'delivery' | 'documents' | 'reason', type: 'radio' | 'checkbox', naming = '') => `<fieldset class="hw-field hw-${type}-group" id="vanilla-${name}" data-hw="${type}-group" data-orientation="vertical"${naming}>${naming ? '' : `<legend class="hw-label">${text[name].label}</legend>`}<div class="hw-choice-list">${text[name].options.map(({ value, label, ...option }, index) => { const id = `vanilla-${name}-${index}`; return `<label class="hw-choice" for="${id}"><input class="hw-${type}" type="${type}" id="${id}" name="${name}" value="${value}"${'description' in option ? ` aria-labelledby="${id}-label" aria-describedby="${id}-description"><span id="${id}-label">${label}</span><span class="hw-choice-description" id="${id}-description">${option.description}</span>` : `>${label}`}</label>`; }).join('')}</div></fieldset>`;
    html(root, `<header class="hw-portal-masthead" data-variant="sticky"><div class="hw-portal-header"><span class="hw-portal-brand">${text.brand}</span></div></header>
      <form class="hw-stack" novalidate style="margin-block-start: ${apart.marginBlockStart}">
        <div class="hw-error-summary" id="vanilla-errors" hidden><h2 class="hw-error-summary-title">${text.title}</h2><p>${text.intro}</p><ul class="hw-error-summary-list"></ul></div>
        ${field('name')}${group('delivery', 'radio')}${group('documents', 'checkbox')}
        <div class="hw-field"><label class="hw-label" id="vanilla-reason-label" for="vanilla-reason">${text.reason.label}</label>${group('reason', 'radio', ' aria-labelledby="vanilla-reason-label"')}</div>
        <div class="hw-accordion" data-hw="accordion"><details class="hw-accordion-item"><summary class="hw-accordion-trigger"><h3 class="hw-accordion-heading">${text.section}</h3></summary><div class="hw-accordion-content">${field('phone')}</div></details></div>
        <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">${text.submit}</button><button class="hw-button" data-variant="secondary" type="reset">${text.reset}</button></div>
      </form><div style="min-block-size: ${below.minBlockSize}"></div>`);
    const stop = enhance(root), form = root.querySelector('form')!, summary = createErrorSummary(root.querySelector<HTMLElement>('.hw-error-summary')!);
    const show = (empty: readonly Name[]) => {
      summary.update(items('vanilla', text, empty, params));
      for (const name of NAMES) {
        const control = root.querySelector(`#vanilla-${name}`)!, message = root.querySelector(`#vanilla-${name}-error`) ?? document.createElement('p');
        if (!empty.includes(name)) { message.remove(); control.removeAttribute('aria-invalid'); control.removeAttribute('aria-describedby'); continue; }
        Object.assign(message, { id: `vanilla-${name}-error`, className: 'hw-error', textContent: text[name].error });
        if (control.localName === 'fieldset') control.append(message); else control.after(message);
        control.setAttribute('aria-invalid', 'true'); control.setAttribute('aria-describedby', message.id);
      }
    };
    form.addEventListener('submit', (event) => { event.preventDefault(); const empty = findEmpty(form); show(empty); if (empty.length) summary.focus(); });
    form.addEventListener('reset', () => show([]));
    return () => { summary.destroy(); stop(); };
  },
  react(root, { t, params }) {
    const text = texts(t);
    function Request() {
      const [empty, setEmpty] = useState<Name[]>([]), summary = useRef<HTMLDivElement>(null);
      const field = <T extends { error: string }>({ error, ...props }: T, name: Name) => ({ ...props, id: `react-${name}`, name, error: empty.includes(name) ? error : undefined });
      const { label, ...reason } = text.reason;
      return h('form', {
        className: 'hw-stack', style: apart, noValidate: true, onReset: () => setEmpty([]),
        onSubmit: (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const next = findEmpty(event.currentTarget); setEmpty(next); if (next.length) summary.current?.focus(); },
      },
        h(ErrorSummary, { ref: summary, id: 'react-errors', title: text.title, items: items('react', text, empty, params) }, h('p', null, text.intro)),
        h(TextField, field(text.name, 'name')),
        h(RadioGroup, field(text.delivery, 'delivery')),
        h(CheckboxGroup, field(text.documents, 'documents')),
        h(Field, { label, controlId: 'react-reason' }, h(RadioGroup, field(reason, 'reason') as Omit<RadioGroupProps, 'label'> as RadioGroupProps)),
        h(Accordion, { items: [{ value: 'contact', title: text.section, content: h(TextField, field(text.phone, 'phone')) }] }),
        h('div', { className: 'hw-cluster' }, h('button', { className: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), h('button', { className: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset)));
    }
    return mountReact(root, [
      h('header', { key: 'header', className: 'hw-portal-masthead', 'data-variant': 'sticky' }, h('div', { className: 'hw-portal-header' }, h('span', { className: 'hw-portal-brand' }, text.brand))),
      h(Request, { key: 'form' }), h('div', { key: 'below', style: below }),
    ]);
  },
  vue(root, { t, params }) {
    const text = texts(t), empty = ref<Name[]>([]), summary = ref<InstanceType<typeof VueErrorSummary> & { focus(): void }>();
    const field = <T extends { error: string }>({ error, ...props }: T, name: Name) => ({ ...props, id: `vue-${name}`, name, error: empty.value.includes(name) ? error : undefined });
    const { label, ...reason } = text.reason;
    return mountVue(root, { render: () => [
      vh('header', { class: 'hw-portal-masthead', 'data-variant': 'sticky' }, vh('div', { class: 'hw-portal-header' }, vh('span', { class: 'hw-portal-brand' }, text.brand))),
      vh('form', {
        class: 'hw-stack', style: apart, novalidate: true, onReset: () => { empty.value = []; },
        onSubmit: (event: Event) => { event.preventDefault(); empty.value = findEmpty(event.currentTarget as HTMLFormElement); if (empty.value.length) summary.value?.focus(); },
      }, [
        vh(VueErrorSummary, { ref: summary, id: 'vue-errors', title: text.title, items: items('vue', text, empty.value, params) }, () => vh('p', text.intro)),
        vh(VueTextField, field(text.name, 'name')),
        vh(VueRadioGroup, field(text.delivery, 'delivery')),
        vh(VueCheckboxGroup, field(text.documents, 'documents')),
        vh(VueField, { label, controlId: 'vue-reason' }, () => vh(VueRadioGroup, field(reason, 'reason'))),
        vh(VueAccordion, { items: [{ value: 'contact', title: text.section, content: vh(VueTextField, field(text.phone, 'phone')) }] }),
        vh('div', { class: 'hw-cluster' }, [vh('button', { class: 'hw-button', 'data-variant': 'primary', type: 'submit' }, text.submit), vh('button', { class: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, text.reset)]),
      ]),
      vh('div', { style: below }),
    ] });
  },
  angular(root, { t, params }) {
    @Component({
      selector: 'fixture-error-summary-form',
      standalone: true,
      imports: [HwErrorSummaryComponent, HwTextFieldComponent, HwRadioGroupComponent, HwCheckboxGroupComponent, HwFieldComponent, HwAccordionComponent],
      template: `<header class="hw-portal-masthead" data-variant="sticky"><div class="hw-portal-header"><span class="hw-portal-brand">{{ text.brand }}</span></div></header>
        <form class="hw-stack" novalidate style="margin-block-start: ${apart.marginBlockStart}" (submit)="send($event)" (reset)="empty = []">
          <hw-error-summary id="angular-errors" [title]="text.title" [items]="items"><p>{{ text.intro }}</p></hw-error-summary>
          <hw-text-field controlId="angular-name" name="name" [label]="text.name.label" [error]="error('name')" />
          <hw-radio-group controlId="angular-delivery" name="delivery" [label]="text.delivery.label" [options]="text.delivery.options" [error]="error('delivery')" />
          <hw-checkbox-group controlId="angular-documents" name="documents" [label]="text.documents.label" [options]="text.documents.options" [error]="error('documents')" />
          <hw-field controlId="angular-reason" [label]="text.reason.label"><hw-radio-group name="reason" [options]="text.reason.options" [error]="error('reason')" /></hw-field>
          <hw-accordion [items]="sections" [contentTemplate]="contact" />
          <ng-template #contact><hw-text-field controlId="angular-phone" name="phone" [label]="text.phone.label" [error]="error('phone')" /></ng-template>
          <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">{{ text.submit }}</button><button class="hw-button" data-variant="secondary" type="reset">{{ text.reset }}</button></div>
        </form><div style="min-block-size: ${below.minBlockSize}"></div>`,
    })
    class FixtureErrorSummaryForm {
      text = texts(t);
      sections = [{ value: 'contact', title: this.text.section }];
      empty: Name[] = [];
      @ViewChild(HwErrorSummaryComponent) summary!: HwErrorSummaryComponent;
      get items() { return items('angular', this.text, this.empty, params); }
      error(name: Name): string { return this.empty.includes(name) ? this.text[name].error : ''; }
      send(event: Event): void { event.preventDefault(); this.empty = findEmpty(event.currentTarget as HTMLFormElement); if (this.empty.length) this.summary.focus(); }
    }
    return mountAngular(root, FixtureErrorSummaryForm);
  },
};

export default fixture;
