// field-frame: one form of controls whose label, hint and error come from the frame of their adapter: text fields that are
// required, wrong, disabled and read-only, a text area, a select, a slider, an upload, a checkbox, a switch, a text field
// that a Field names, and a toggle group. The message under the first field comes and goes while the reader types, in the
// three frameworks: in the vanilla markup it would be the application that writes it.
import { Component } from '@angular/core';
import { HwCheckboxComponent, HwFieldComponent, HwFileUploadComponent, HwSelectComponent, HwSliderComponent, HwSwitchComponent, HwTextareaComponent, HwTextFieldComponent, HwToggleGroupComponent } from '@hawiyah/angular';
import type { Option } from '@hawiyah/core';
import { Checkbox, Field, FileUpload, Select, Slider, Switch, Textarea, TextField, ToggleGroup } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Checkbox as VueCheckbox, Field as VueField, FileUpload as VueFileUpload, Select as VueSelect, Slider as VueSlider, Switch as VueSwitch, Textarea as VueTextarea, TextField as VueTextField, ToggleGroup as VueToggleGroup } from '@hawiyah/vue';
import { useState, type FunctionComponent } from 'react';
import { defineComponent, h as vh, ref, type Component as VueComponent } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const kinds = {
  text: { react: TextField, vue: VueTextField, angular: 'hw-text-field' },
  textarea: { react: Textarea, vue: VueTextarea, angular: 'hw-textarea' },
  select: { react: Select, vue: VueSelect, angular: 'hw-select' },
  slider: { react: Slider, vue: VueSlider, angular: 'hw-slider' },
  upload: { react: FileUpload, vue: VueFileUpload, angular: 'hw-file-upload' },
  checkbox: { react: Checkbox, vue: VueCheckbox, angular: 'hw-checkbox' },
  switch: { react: Switch, vue: VueSwitch, angular: 'hw-switch' },
  toggle: { react: ToggleGroup, vue: VueToggleGroup, angular: 'hw-toggle-group' },
};
interface Control { kind: keyof typeof kinds; id: string; label?: string; hint?: string; error?: string; required?: boolean; disabled?: boolean; readOnly?: boolean; options?: Option[] }

const controls = (t: FixtureContext['t']): Control[] => [
  { kind: 'text', id: 'name', label: t('Full name', 'الاسم الكامل'), hint: t('As it is written in your passport.', 'كما هو مكتوب في جواز السفر.'), required: true },
  { kind: 'text', id: 'email', label: t('Email', 'البريد الإلكتروني'), error: t('Enter an email address with an @ sign.', 'أدخل عنوان بريد يحتوي على علامة @.') },
  { kind: 'text', id: 'number', label: t('Request number', 'رقم الطلب'), hint: t('Given after the request is sent.', 'يظهر بعد إرسال الطلب.'), disabled: true },
  { kind: 'text', id: 'office', label: t('Office', 'المكتب'), readOnly: true },
  { kind: 'textarea', id: 'notes', label: t('Notes', 'ملاحظات'), hint: t('Up to 500 letters.', 'حتى 500 حرف.') },
  { kind: 'select', id: 'branch', label: t('Branch', 'الفرع'), hint: t('Where you collect the document.', 'حيث تستلم الوثيقة.'), required: true, options: [{ value: 'riyadh', label: t('Riyadh', 'الرياض') }, { value: 'jeddah', label: t('Jeddah', 'جدة') }] },
  { kind: 'slider', id: 'distance', label: t('Distance in kilometres', 'المسافة بالكيلومتر'), hint: t('Up to 100.', 'حتى 100.') },
  { kind: 'upload', id: 'files', label: t('Documents', 'المستندات'), hint: t('PDF only.', 'ملفات PDF فقط.'), error: t('Add at least one document.', 'أضف مستندًا واحدًا على الأقل.'), required: true },
  { kind: 'checkbox', id: 'terms', label: t('I accept the terms of use', 'أوافق على شروط الاستخدام'), error: t('Accept the terms to continue.', 'وافق على الشروط للمتابعة.'), required: true },
  { kind: 'switch', id: 'news', label: t('Send me news', 'أرسلوا إلي الأخبار'), hint: t('Once a month.', 'مرة في الشهر.') },
];
const around = (t: FixtureContext['t']) => ({ label: t('Postal code', 'الرمز البريدي'), hint: t('Five digits.', 'خمسة أرقام.') });
const group = (t: FixtureContext['t']): Control => ({ kind: 'toggle', id: 'view', label: t('Show the requests', 'عرض الطلبات'), hint: t('You can change this at any time.', 'يمكنك تغيير ذلك في أي وقت.'), options: [{ value: 'list', label: t('As a list', 'كقائمة') }, { value: 'map', label: t('On a map', 'على خريطة') }] });
/** The message under the first field: nothing until the reader types, then until three letters are there. */
const live = (t: FixtureContext['t'], value: string) => value && value.length < 3 ? t('Enter at least three letters.', 'أدخل ثلاثة أحرف على الأقل.') : undefined;

/** The documented markup of one control. */
function markup({ kind, id: name, label, hint, error, required, disabled, readOnly, options = [] }: Control, naming = ''): string {
  const id = `vanilla-${name}`, look = 'data-size="md" data-variant="outline"', described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  const state = `${described ? ` aria-describedby="${described}"` : ''}${error ? ' aria-invalid="true"' : ''}${disabled ? ' disabled' : ''}${readOnly ? ' readonly' : ''}${naming}`;
  const mark = required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : '', native = `id="${id}"${required ? ' required' : ''}${state}`;
  const messages = `${hint ? `<p class="hw-hint" id="${id}-hint">${hint}</p>` : ''}${error ? `<p class="hw-error" id="${id}-error">${error}</p>` : ''}`;
  if (kind === 'toggle') return `<fieldset class="hw-toggle-group" data-hw="toggle-group" data-variant="segmented" id="${id}"${state}><legend class="hw-label">${label}</legend>${options.map(option => `<label><input type="radio" name="${id}" value="${option.value}">${option.label}</label>`).join('')}${messages}</fieldset>`;
  if (kind === 'checkbox' || kind === 'switch') return `<div class="hw-field"><label class="hw-choice" for="${id}"><input class="hw-${kind}" type="checkbox"${kind === 'switch' ? ' role="switch"' : ''} ${native}>${label}</label>${messages}</div>`;
  const input = kind === 'textarea' ? `<textarea class="hw-textarea" ${look} ${native}></textarea>` : kind === 'select' ? `<select class="hw-select" ${look} ${native}>${options.map(option => `<option value="${option.value}">${option.label}</option>`).join('')}</select>`
    : kind === 'slider' ? `<input class="hw-slider" type="range" min="0" max="100" step="1" value="50" ${native}>` : kind === 'upload' ? `<input class="hw-input" type="file" ${native}>` : `<input class="hw-input" ${look} ${native}>`;
  return `<div class="hw-field${kind === 'upload' ? ' hw-upload' : ''}">${label ? `<label class="hw-label" for="${id}">${label}${mark}</label>` : ''}${input}${messages}</div>`;
}

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { label, hint } = around(t);
    html(root, `<div class="hw-stack">${controls(t).map(control => markup(control)).join('')}
      <div class="hw-field"><label class="hw-label" id="vanilla-code-label" for="vanilla-code">${label}</label><input class="hw-input" data-size="md" data-variant="outline" id="vanilla-code" aria-labelledby="vanilla-code-label" aria-describedby="vanilla-code-hint"><p class="hw-hint" id="vanilla-code-hint">${hint}</p></div>
      ${markup(group(t))}</div>`);
    return enhance(root);
  },
  react(root, { t }) {
    const Form = () => {
      const [name, setName] = useState('');
      const render = ({ kind, id, ...control }: Control) => h(kinds[kind].react as unknown as FunctionComponent<Record<string, unknown>>, { ...control, key: id, id: `react-${id}`, ...(id === 'name' ? { error: live(t, name), onChange: (event: { target: HTMLInputElement }) => setName(event.target.value) } : {}) });
      return h('div', { className: 'hw-stack' }, controls(t).map(render), h(Field, { ...around(t), controlId: 'react-code' }, h(TextField, { label: undefined })), render(group(t)));
    };
    return mountReact(root, h(Form));
  },
  vue(root, { t }) {
    return mountVue(root, defineComponent({
      setup() {
        const name = ref('');
        const render = ({ kind, id, readOnly, ...control }: Control) => vh(kinds[kind].vue as VueComponent, { ...control, key: id, id: `vue-${id}`, ...(readOnly ? { readonly: true } : {}), ...(id === 'name' ? { error: live(t, name.value), 'onUpdate:modelValue': (value: string) => { name.value = value; } } : {}) });
        return () => vh('div', { class: 'hw-stack' }, [...controls(t).map(render), vh(VueField, { ...around(t), controlId: 'vue-code' }, { default: () => vh(VueTextField) }), render(group(t))]);
      },
    }));
  },
  angular(root, { t }) {
    const all = [...controls(t), group(t)];
    const render = ({ kind, id, ...control }: Control, index: number) => `<${kinds[kind].angular} controlId="angular-${id}" ${Object.keys(control).map(name => `[${name}]="controls[${index}].${name}"`).join(' ')}${id === 'name' ? ' [error]="message" (valueChange)="name = $event"' : ''} />`;
    @Component({
      selector: 'fixture-field-frame',
      standalone: true,
      imports: [HwCheckboxComponent, HwFieldComponent, HwFileUploadComponent, HwSelectComponent, HwSliderComponent, HwSwitchComponent, HwTextareaComponent, HwTextFieldComponent, HwToggleGroupComponent],
      template: `<div class="hw-stack">${all.slice(0, -1).map(render).join('')}<hw-field controlId="angular-code" [label]="around.label" [hint]="around.hint"><hw-text-field /></hw-field>${render(all.at(-1)!, all.length - 1)}</div>`,
    })
    class FixtureFieldFrame {
      controls = all;
      around = around(t);
      name = '';
      get message() { return live(t, this.name) ?? ''; }
    }
    return mountAngular(root, FixtureFieldFrame);
  },
};

export default fixture;
