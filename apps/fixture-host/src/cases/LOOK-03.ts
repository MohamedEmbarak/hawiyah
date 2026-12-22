// LOOK-03: the look of choices and groups in every state: a checkbox and a switch, off and on; a radio group with a long
// answer and a description; a checkbox group; both variants of a toggle group with one or several answers; a slider, a
// range and a rating. Each at rest, read-only, unavailable and in error.
import { Component } from '@angular/core';
import { HwCheckboxComponent, HwCheckboxGroupComponent, HwRadioGroupComponent, HwRangeSliderComponent, HwRatingComponent, HwSliderComponent, HwSwitchComponent, HwToggleGroupComponent } from '@hawiyah/angular';
import { Checkbox, CheckboxGroup, RadioGroup, RangeSlider, Rating, Slider, Switch, ToggleGroup } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Checkbox as VueCheckbox, CheckboxGroup as VueCheckboxGroup, RadioGroup as VueRadioGroup, RangeSlider as VueRangeSlider, Rating as VueRating, Slider as VueSlider, Switch as VueSwitch, ToggleGroup as VueToggleGroup } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';

const states = ['rest', 'read-only', 'disabled', 'error'] as const;
type State = (typeof states)[number];
const controls = ['checkbox-off', 'checkbox-on', 'switch-off', 'switch-on', 'radio-group', 'checkbox-group', 'segments', 'segments-outline', 'several', 'several-outline', 'slider', 'range', 'rating'] as const;
type Control = (typeof controls)[number];
const every = controls.flatMap((control) => states.map((state) => ({ name: `${control} ${state}`, control, state })));

const texts = (t: FixtureContext['t']) => ({
  error: t('Correct this answer', 'صحح هذه الإجابة'),
  confirm: t('I confirm that the information in this application is complete and correct', 'أقر بأن المعلومات الواردة في هذا الطلب كاملة وصحيحة'),
  contact: t('How do we reach you?', 'كيف نتواصل معك؟'), period: t('Period of the report', 'فترة التقرير'), several: t('Notices', 'الإشعارات'),
  ways: [{ value: 'email', label: t('By email, at the address of this account', 'بالبريد الإلكتروني على عنوان هذا الحساب'), description: t('Answers arrive within one working day', 'تصل الإجابات خلال يوم عمل واحد') }, { value: 'post', label: t('By post', 'بالبريد') }],
  periods: [{ value: 'day', label: t('Day', 'يوم') }, { value: 'week', label: t('Week', 'أسبوع') }, { value: 'month', label: t('Month', 'شهر') }],
  copies: t('Copies', 'النسخ'), price: t('Price', 'السعر'), lower: t('Lowest price', 'أدنى سعر'), upper: t('Highest price', 'أعلى سعر'),
  rate: t('Rate the service', 'قيم الخدمة'), getRatingLabel: (value: number, max: number) => t(`${value} of ${max}`, `${value} من ${max}`),
});
const narrow = 'max-inline-size: 15rem';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const control = (kind: Control, state: State) => {
      const id = `look-${kind}-${state}`, invalid = state === 'error' ? ` aria-invalid="true" aria-describedby="${id}-error"` : '', message = state === 'error' ? `<p class="hw-error" id="${id}-error">${text.error}</p>` : '';
      const disabled = state === 'disabled' ? ' disabled' : '', locked = state === 'read-only' ? ' readonly aria-disabled="true"' : '', group = `${disabled}${state === 'read-only' ? ' data-hw-readonly="true"' : ''}${invalid}`;
      const choice = (name: string, checked: boolean, role = '') => `<div class="hw-field" style="${narrow}"><label class="hw-choice" for="${id}"><input class="hw-${name}" id="${id}" type="checkbox"${role}${checked ? ' checked' : ''}${disabled}${locked}${invalid}>${text.confirm}</label>${message}</div>`;
      const options = (type: 'radio' | 'checkbox') => text.ways.map((way, index) => `<label class="hw-choice"><input class="hw-${type}" type="${type}" name="${id}" value="${way.value}"${index ? ' checked' : ''}${locked}${way.description ? ` aria-describedby="${id}-${way.value}"` : ''}>${way.label}${way.description ? `<span class="hw-choice-description" id="${id}-${way.value}">${way.description}</span>` : ''}</label>`).join('');
      const segments = (variant: string, multiple: boolean) => `<fieldset class="hw-toggle-group" data-hw="toggle-group" data-variant="${variant}"${multiple ? ' data-hw-multiple="true"' : ''}${group}><legend class="hw-label">${multiple ? text.several : text.period}</legend>${text.periods.map((period, index) => multiple ? `<button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-value="${period.value}" aria-pressed="${index < 2}"${disabled}${state === 'read-only' ? ' aria-disabled="true"' : ''}>${period.label}</button>` : `<label><input type="radio" name="${id}" value="${period.value}"${index === 1 ? ' checked' : ''}${locked}>${period.label}</label>`).join('')}${message}</fieldset>`;
      switch (kind) {
        case 'checkbox-off': case 'checkbox-on': return choice('checkbox', kind === 'checkbox-on');
        case 'switch-off': case 'switch-on': return choice('switch', kind === 'switch-on', ' role="switch"');
        case 'radio-group': return `<fieldset class="hw-field hw-radio-group" style="${narrow}" role="radiogroup"${group}><legend class="hw-label">${text.contact}</legend><div class="hw-choice-list">${options('radio')}</div>${message}</fieldset>`;
        case 'checkbox-group': return `<fieldset class="hw-field hw-checkbox-group" style="${narrow}" data-hw="checkbox-group"${group}><legend class="hw-label">${text.contact}</legend><div class="hw-choice-list">${options('checkbox')}</div>${message}</fieldset>`;
        case 'segments': case 'segments-outline': return segments(kind === 'segments' ? 'segmented' : 'outline', false);
        case 'several': case 'several-outline': return segments(kind === 'several' ? 'segmented' : 'outline', true);
        case 'slider': return `<div class="hw-field"><label class="hw-label" for="${id}">${text.copies}</label><input class="hw-slider" id="${id}" type="range" min="1" max="10" value="5"${disabled}${state === 'read-only' ? ' readonly aria-readonly="true"' : ''}${invalid}>${message}</div>`;
        case 'range': return `<fieldset class="hw-field hw-range-slider" data-hw="range-slider"${group}><legend class="hw-label">${text.price}</legend>${(['lower', 'upper'] as const).map((side) => `<label class="hw-label">${text[side]}<input class="hw-slider" type="range" min="0" max="100" value="${side === 'lower' ? 20 : 60}" data-hw-${side}${state === 'read-only' ? ' readonly aria-readonly="true"' : ''}></label>`).join('')}${message}</fieldset>`;
        default: return `<fieldset class="hw-field hw-rating" data-hw="rating"${group}><legend class="hw-label">${text.rate}</legend>${[1, 2, 3, 4, 5].map((value) => `<label><input type="radio" name="${id}" value="${value}" aria-label="${text.getRatingLabel(value, 5)}"${value === 3 ? ' checked' : ''}${locked}><span aria-hidden="true">★</span></label>`).join('')}${message}</fieldset>`;
      }
    };
    html(root, markupRow(every.map(({ name, control: kind, state }) => [name, control(kind, state)] as const)));
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const control = (kind: Control, state: State, name: string) => {
      const own = { disabled: state === 'disabled', readOnly: state === 'read-only', error: state === 'error' ? text.error : undefined }, style = { maxInlineSize: '15rem' };
      switch (kind) {
        case 'checkbox-off': case 'checkbox-on': return h('div', { style }, h(Checkbox, { label: text.confirm, defaultChecked: kind === 'checkbox-on', ...own }));
        case 'switch-off': case 'switch-on': return h('div', { style }, h(Switch, { label: text.confirm, defaultChecked: kind === 'switch-on', ...own }));
        case 'radio-group': return h('div', { style }, h(RadioGroup, { label: text.contact, options: text.ways, defaultValue: 'post', name, ...own }));
        case 'checkbox-group': return h('div', { style }, h(CheckboxGroup, { label: text.contact, options: text.ways, defaultValue: ['post'], name, ...own }));
        case 'segments': case 'segments-outline': return h(ToggleGroup, { label: text.period, options: text.periods, defaultValue: 'week', variant: kind === 'segments' ? 'segmented' : 'outline', ...own });
        case 'several': case 'several-outline': return h(ToggleGroup, { label: text.several, options: text.periods, multiple: true, defaultValue: ['day', 'week'], variant: kind === 'several' ? 'segmented' : 'outline', ...own });
        case 'slider': return h(Slider, { label: text.copies, min: 1, max: 10, defaultValue: 5, ...own });
        case 'range': return h(RangeSlider, { label: text.price, lowerLabel: text.lower, upperLabel: text.upper, defaultValue: [20, 60], ...own });
        default: return h(Rating, { label: text.rate, defaultValue: 3, getRatingLabel: text.getRatingLabel, ...own });
      }
    };
    return mountReact(root, reactRow(every.map(({ name, control: kind, state }) => [name, control(kind, state, `react-${name}`.replace(' ', '-'))] as const)));
  },
  vue(root, { t }) {
    const text = texts(t);
    const control = (kind: Control, state: State, name: string) => {
      const own = { disabled: state === 'disabled', readonly: state === 'read-only', error: state === 'error' ? text.error : undefined };
      switch (kind) {
        case 'checkbox-off': case 'checkbox-on': return vh('div', { style: narrow }, [vh(VueCheckbox, { label: text.confirm, defaultValue: kind === 'checkbox-on', ...own })]);
        case 'switch-off': case 'switch-on': return vh('div', { style: narrow }, [vh(VueSwitch, { label: text.confirm, defaultValue: kind === 'switch-on', ...own })]);
        case 'radio-group': return vh('div', { style: narrow }, [vh(VueRadioGroup, { label: text.contact, options: text.ways, defaultValue: 'post', name, ...own })]);
        case 'checkbox-group': return vh('div', { style: narrow }, [vh(VueCheckboxGroup, { label: text.contact, options: text.ways, defaultValue: ['post'], name, ...own })]);
        case 'segments': case 'segments-outline': return vh(VueToggleGroup, { label: text.period, options: text.periods, defaultValue: 'week', variant: kind === 'segments' ? 'segmented' : 'outline', ...own });
        case 'several': case 'several-outline': return vh(VueToggleGroup, { label: text.several, options: text.periods, multiple: true, defaultValue: ['day', 'week'], variant: kind === 'several' ? 'segmented' : 'outline', ...own });
        case 'slider': return vh(VueSlider, { label: text.copies, min: 1, max: 10, defaultValue: 5, ...own });
        case 'range': return vh(VueRangeSlider, { label: text.price, lowerLabel: text.lower, upperLabel: text.upper, defaultValue: [20, 60], ...own });
        default: return vh(VueRating, { label: text.rate, defaultValue: 3, getRatingLabel: text.getRatingLabel, ...own });
      }
    };
    return mountVue(root, { render: () => vueRow(every.map(({ name, control: kind, state }) => [name, control(kind, state, `vue-${name}`.replace(' ', '-'))] as const)) });
  },
  angular(root, { t }) {
    const control = (kind: Control, state: State, name: string) => {
      const own = ` [disabled]="${state === 'disabled'}" [readOnly]="${state === 'read-only'}"${state === 'error' ? ' [error]="text.error"' : ''}`, boxed = (content: string) => `<div style="${narrow}">${content}</div>`;
      switch (kind) {
        case 'checkbox-off': case 'checkbox-on': return boxed(`<hw-checkbox [label]="text.confirm" [value]="${kind === 'checkbox-on'}"${own} />`);
        case 'switch-off': case 'switch-on': return boxed(`<hw-switch [label]="text.confirm" [value]="${kind === 'switch-on'}"${own} />`);
        case 'radio-group': return boxed(`<hw-radio-group [label]="text.contact" [options]="text.ways" value="post" name="${name}"${own} />`);
        case 'checkbox-group': return boxed(`<hw-checkbox-group [label]="text.contact" [options]="text.ways" [value]="['post']" name="${name}"${own} />`);
        case 'segments': case 'segments-outline': return `<hw-toggle-group [label]="text.period" [options]="text.periods" value="week" variant="${kind === 'segments' ? 'segmented' : 'outline'}"${own} />`;
        case 'several': case 'several-outline': return `<hw-toggle-group [label]="text.several" [options]="text.periods" [multiple]="true" [value]="['day', 'week']" variant="${kind === 'several' ? 'segmented' : 'outline'}"${own} />`;
        case 'slider': return `<hw-slider [label]="text.copies" [min]="1" [max]="10" [value]="5"${own} />`;
        case 'range': return `<hw-range-slider [label]="text.price" [lowerLabel]="text.lower" [upperLabel]="text.upper" [value]="[20, 60]"${own} />`;
        default: return `<hw-rating [label]="text.rate" [value]="3" [getRatingLabel]="text.getRatingLabel"${own} />`;
      }
    };
    @Component({
      selector: 'fixture-look',
      standalone: true,
      imports: [HwCheckboxComponent, HwCheckboxGroupComponent, HwRadioGroupComponent, HwRangeSliderComponent, HwRatingComponent, HwSliderComponent, HwSwitchComponent, HwToggleGroupComponent],
      template: markupRow(every.map(({ name, control: kind, state }) => [name, control(kind, state, `angular-${name}`.replace(' ', '-'))] as const)),
    })
    class FixtureLook {
      text = texts(t);
    }
    return mountAngular(root, FixtureLook);
  },
};

export default fixture;
