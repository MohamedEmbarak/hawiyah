// field-size: IdentifierField and DateFields in the three sizes and the three variants of a field, each beside a TextField
// of the same size and variant. The vanilla DateFields states the two on its fieldset only; its controller gives them to
// the three inputs.
import { Component } from '@angular/core';
import { HwDateFieldsComponent, HwIdentifierFieldComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { DateFields, IdentifierField, TextField } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { DateFields as VueDateFields, IdentifierField as VueIdentifierField, TextField as VueTextField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const looks = (['outline', 'filled', 'filled-darker'] as const).flatMap((variant) => (['sm', 'md', 'lg'] as const).map((size) => ({ size, variant })));
const texts = (t: FixtureContext['t']) => ({
  name: t('Full name', 'الاسم الكامل'),
  identity: t('National ID number', 'رقم الهوية الوطنية'),
  birth: t('Date of birth', 'تاريخ الميلاد'),
  invalidIdentity: t('Enter the 10 digits of a national ID. The first digit is 1.', 'أدخل أرقام الهوية الوطنية العشرة، وأولها الرقم 1.'),
  parts: { dayLabel: t('Day', 'اليوم'), monthLabel: t('Month', 'الشهر'), yearLabel: t('Year', 'السنة') },
  messages: { incompleteMessage: t('Enter the day, the month and the year.', 'أدخل اليوم والشهر والسنة.'), invalidMessage: t('Enter a real date.', 'أدخل تاريخًا صحيحًا.') },
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, looks.map(({ size, variant }) => {
      const look = `data-size="${size}" data-variant="${variant}"`, id = (field: string) => `vanilla-${field}-${variant}-${size}`;
      return `<div class="fixture-row">
        <div class="hw-field"><label class="hw-label" for="${id('text')}">${text.name}</label><input class="hw-input" id="${id('text')}" ${look}></div>
        <div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="${text.invalidIdentity}"><label class="hw-label" for="${id('identifier')}">${text.identity}</label><input class="hw-input" id="${id('identifier')}" data-hw-identifier-input ${look}></div>
        <fieldset class="hw-field hw-date-fields" id="${id('date')}" ${look} data-hw="date-fields" data-hw-incomplete-message="${text.messages.incompleteMessage}" data-hw-invalid-message="${text.messages.invalidMessage}"><legend class="hw-label">${text.birth}</legend>
          <div class="hw-date-fields-inputs">${(['day', 'month', 'year'] as const).map((part) => `<label class="hw-date-fields-part" data-part="${part}"><span class="hw-label">${text.parts[`${part}Label`]}</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="${part}"></label>`).join('')}</div></fieldset>
      </div>`;
    }).join(''));
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(root, looks.map((look) => {
      const id = (field: string) => `react-${field}-${look.variant}-${look.size}`;
      return h('div', { className: 'fixture-row', key: id('row') },
        h(TextField, { ...look, id: id('text'), label: text.name }),
        h(IdentifierField, { ...look, id: id('identifier'), label: text.identity, format: 'national-id', invalidMessage: text.invalidIdentity }),
        h(DateFields, { ...look, ...text.parts, ...text.messages, id: id('date'), label: text.birth }));
    }));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(root, { render: () => looks.map((look) => {
      const id = (field: string) => `vue-${field}-${look.variant}-${look.size}`;
      return vh('div', { class: 'fixture-row', key: id('row') }, [
        vh(VueTextField, { ...look, id: id('text'), label: text.name }),
        vh(VueIdentifierField, { ...look, id: id('identifier'), label: text.identity, format: 'national-id', invalidMessage: text.invalidIdentity }),
        vh(VueDateFields, { ...look, ...text.parts, ...text.messages, id: id('date'), label: text.birth }),
      ]);
    }) });
  },
  angular(root, { t }) {
    const look = `[size]="look.size" [variant]="look.variant"`, id = (field: string) => `[controlId]="'angular-${field}-' + look.variant + '-' + look.size"`;
    @Component({
      selector: 'fixture-field-size',
      standalone: true,
      imports: [HwDateFieldsComponent, HwIdentifierFieldComponent, HwTextFieldComponent],
      template: `@for (look of looks; track $index) {<div class="fixture-row">
        <hw-text-field ${look} ${id('text')} [label]="text.name" />
        <hw-identifier-field ${look} ${id('identifier')} [label]="text.identity" format="national-id" [invalidMessage]="text.invalidIdentity" />
        <hw-date-fields ${look} ${id('date')} [label]="text.birth" [dayLabel]="text.parts.dayLabel" [monthLabel]="text.parts.monthLabel" [yearLabel]="text.parts.yearLabel" [incompleteMessage]="text.messages.incompleteMessage" [invalidMessage]="text.messages.invalidMessage" />
      </div>}`,
    })
    class FixtureFieldSize {
      looks = looks;
      text = texts(t);
    }
    return mountAngular(root, FixtureFieldSize);
  },
};

export default fixture;
