// slider: the parts of a Slider. One without a value has its value beside the label, a text at both ends and a hint; one has
// its value over the thumb; one fills its track from zero; one stops at marks, of which three have a text; one is read-only.
// Each writes down what it reports.
import { Component } from '@angular/core';
import { HwSliderComponent } from '@hawiyah/angular';
import { Slider } from '@hawiyah/react';
import { createSlider } from '@hawiyah/vanilla';
import { Slider as VueSlider } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { noteOn } from '../shared/note';

interface Example {
  id: string; label: string; min?: number; max?: number; step?: number; value?: number; origin?: number;
  minLabel?: string; maxLabel?: string; marks?: { value: number; label?: string }[]; snapToMarks?: boolean;
  showValue?: boolean; valuePlacement?: 'label' | 'thumb'; formatValue?: (value: number) => string; hint?: string; readOnly?: boolean;
}
const examples = (t: FixtureContext['t']): Example[] => [
  { id: 'volume', label: t('Volume of the notices', 'مستوى صوت الإشعارات'), step: 5, minLabel: t('Quiet', 'منخفض'), maxLabel: t('Loud', 'مرتفع'), showValue: true, hint: t('It applies to this device only.', 'يسري على هذا الجهاز فقط.') },
  { id: 'rent', label: t('Highest rent', 'أعلى إيجار'), min: 1000, max: 9000, step: 500, value: 3000, showValue: true, valuePlacement: 'thumb', formatValue: (value) => t(`${value} riyals a month`, `${value} ريال في الشهر`) },
  { id: 'change', label: t('Change of the budget', 'التغير في الميزانية'), min: -10, max: 10, value: 4, origin: 0, showValue: true },
  { id: 'place', label: t('Size of the town', 'حجم المدينة'), marks: [{ value: 0, label: t('Village', 'قرية') }, { value: 25 }, { value: 50, label: t('Town', 'بلدة') }, { value: 100, label: t('Large city', 'مدينة كبيرة') }], snapToMarks: true, value: 50 },
  { id: 'fixed', label: t('Share of the owner', 'حصة المالك'), value: 30, readOnly: true },
];

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const note = noteOn(root), all = examples(t);
    html(root, all.map(({ id, label, min = 0, max = 100, step, value, origin, minLabel, maxLabel, marks, snapToMarks, showValue, valuePlacement = 'label', hint, readOnly }) => {
      const own = `vanilla-${id}`, ids = [hint && `${own}-hint`, minLabel && `${own}-min`, maxLabel && `${own}-max`].filter(Boolean).join(' ');
      return `<div class="hw-field"${showValue ? ` data-value-placement="${valuePlacement}"` : ''}><label class="hw-label" for="${own}">${label}</label><input class="hw-slider" type="range" id="${own}" name="${id}" min="${min}" max="${max}"${step ? ` step="${step}"` : ''}${value === undefined ? '' : ` value="${value}"`}${origin === undefined ? '' : ` data-hw-origin="${origin}"`}${snapToMarks ? ' data-hw-snap-to-marks="true"' : ''}${readOnly ? ' data-hw-readonly="true"' : ''}${ids ? ` aria-describedby="${ids}"` : ''}>${
        marks ? `<div class="hw-slider-marks" aria-hidden="true">${marks.map((mark) => `<span class="hw-slider-mark" data-hw-value="${mark.value}">${mark.label ? `<span class="hw-slider-mark-label">${mark.label}</span>` : ''}</span>`).join('')}</div>` : ''}${
        minLabel ? `<div class="hw-slider-limits"><span class="hw-slider-min" id="${own}-min">${minLabel}</span><span class="hw-slider-max" id="${own}-max">${maxLabel}</span></div>` : ''}${
        showValue ? `<output class="hw-slider-value" for="${own}"></output>` : ''}${hint ? `<p class="hw-hint" id="${own}-hint">${hint}</p>` : ''}</div>`;
    }).join(''));
    const controllers = all.map(({ id, formatValue }) => createSlider(root.querySelector(`#vanilla-${id}`)!, { formatValue, onValueChange: (value) => note(id, 'value', value), onCommit: (value) => note(id, 'commit', value) }));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, { t }) {
    const note = noteOn(root);
    return mountReact(root, h('div', null, examples(t).map(({ id, value, ...props }) => h(Slider, { ...props, key: id, id: `react-${id}`, name: id, defaultValue: value, onValueChange: (next) => note(id, 'value', next), onCommit: (next) => note(id, 'commit', next) }))));
  },
  vue(root, { t }) {
    const note = noteOn(root);
    return mountVue(root, { render: () => examples(t).map(({ id, value, readOnly, ...props }) => vh(VueSlider, { ...props, key: id, id: `vue-${id}`, name: id, defaultValue: value, readonly: readOnly, 'onUpdate:modelValue': (next: number) => note(id, 'value', next), onCommit: (next: number) => note(id, 'commit', next) })) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-slider',
      standalone: true,
      imports: [HwSliderComponent],
      template: `@for (item of examples; track item.id) {<hw-slider [controlId]="'angular-' + item.id" [name]="item.id" [label]="item.label" [hint]="item.hint ?? ''" [min]="item.min" [max]="item.max" [step]="item.step" [value]="item.value" [origin]="item.origin" [minLabel]="item.minLabel ?? ''" [maxLabel]="item.maxLabel ?? ''" [marks]="item.marks" [snapToMarks]="!!item.snapToMarks" [showValue]="!!item.showValue" [valuePlacement]="item.valuePlacement ?? 'label'" [formatValue]="item.formatValue" [readOnly]="!!item.readOnly" (valueChange)="note(item.id, 'value', $event)" (committed)="note(item.id, 'commit', $event)" />}`,
    })
    class FixtureSlider {
      examples = examples(t); note = noteOn(root);
    }
    return mountAngular(root, FixtureSlider);
  },
};

export default fixture;
