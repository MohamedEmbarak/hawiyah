// range-slider: two thumbs on one track. One range keeps a distance between its values and shows each of them, with a text at
// both ends and a hint; the two thumbs of one stand at the same value; one stops at marks and shows both values in a sentence;
// one is read-only. Each writes down what it reports.
import { Component } from '@angular/core';
import { HwRangeSliderComponent } from '@hawiyah/angular';
import { RangeSlider } from '@hawiyah/react';
import { createRangeSlider } from '@hawiyah/vanilla';
import { RangeSlider as VueRangeSlider } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { noteOn } from '../shared/note';

interface Example {
  id: string; label: string; lowerLabel: string; upperLabel: string; min?: number; max?: number; step?: number; value: [number, number]; minDistance?: number;
  minLabel?: string; maxLabel?: string; marks?: { value: number; label?: string }[]; snapToMarks?: boolean; showValue?: boolean; getRangeLabel?: string; hint?: string; readOnly?: boolean;
}
const examples = (t: FixtureContext['t']): Example[] => {
  const ends = { lowerLabel: t('From', 'من'), upperLabel: t('To', 'إلى') };
  return [
    { id: 'price', label: t('Price in riyals', 'السعر بالريال'), ...ends, min: 0, max: 1000, step: 10, value: [200, 600], minDistance: 100, showValue: true, minLabel: '0', maxLabel: t('1000 or more', '1000 أو أكثر'), hint: t('Without the tax', 'دون الضريبة') },
    { id: 'days', label: t('Days until the answer', 'الأيام حتى الرد'), ...ends, value: [50, 50] },
    { id: 'staff', label: t('Size of the company', 'حجم المنشأة'), ...ends, marks: [{ value: 0, label: t('Micro', 'متناهية الصغر') }, { value: 30, label: t('Small', 'صغيرة') }, { value: 70, label: t('Medium', 'متوسطة') }, { value: 100, label: t('Large', 'كبيرة') }], snapToMarks: true, value: [30, 70], getRangeLabel: t('Group {lower} to {upper}', 'الفئة {lower} إلى {upper}') },
    { id: 'fixed', label: t('Working hours', 'ساعات العمل'), ...ends, min: 0, max: 24, value: [8, 16], readOnly: true },
  ];
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const note = noteOn(root), all = examples(t), sides = ['lower', 'upper'] as const;
    html(root, all.map((item) => {
      const { id, label, min = 0, max = 100, step, value, minDistance, minLabel, maxLabel, marks, snapToMarks, showValue, getRangeLabel, hint, readOnly } = item, own = `vanilla-${id}`, ids = minLabel ? ` aria-describedby="${own}-min ${own}-max"` : '';
      return `<fieldset class="hw-field hw-range-slider" id="${own}"${minDistance ? ` data-hw-min-distance="${minDistance}"` : ''}${snapToMarks ? ' data-hw-snap-to-marks="true"' : ''}${getRangeLabel ? ` data-hw-range-label="${getRangeLabel}"` : ''}${readOnly ? ' data-hw-readonly="true"' : ''}${hint ? ` aria-describedby="${own}-hint"` : ''}><legend class="hw-label">${label}</legend><div class="hw-range-slider-labels">${
        sides.map((side) => `<span><label class="hw-label" for="${own}-${side}">${item[`${side}Label`]}</label>${showValue ? `<output class="hw-slider-value" for="${own}-${side}"></output>` : ''}</span>`).join('')}</div><div class="hw-range-slider-track">${
        sides.map((side, index) => `<input class="hw-slider" type="range" id="${own}-${side}" name="${id}" min="${min}" max="${max}"${step ? ` step="${step}"` : ''} value="${value[index]}" data-hw-${side}${ids}>`).join('')}</div>${
        marks ? `<div class="hw-slider-marks" aria-hidden="true">${marks.map((mark) => `<span class="hw-slider-mark" data-hw-value="${mark.value}"><span class="hw-slider-mark-label">${mark.label}</span></span>`).join('')}</div>` : ''}${
        minLabel ? `<div class="hw-slider-limits"><span class="hw-slider-min" id="${own}-min">${minLabel}</span><span class="hw-slider-max" id="${own}-max">${maxLabel}</span></div>` : ''}${
        getRangeLabel ? `<output class="hw-range-slider-value" for="${own}-lower ${own}-upper" data-hw-range-output></output>` : ''}${hint ? `<p class="hw-hint" id="${own}-hint">${hint}</p>` : ''}</fieldset>`;
    }).join(''));
    const controllers = all.map(({ id }) => createRangeSlider(root.querySelector(`#vanilla-${id}`)!, { onValueChange: (value) => note(id, 'value', value), onCommit: (value) => note(id, 'commit', value) }));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, { t }) {
    const note = noteOn(root);
    return mountReact(root, h('div', null, examples(t).map(({ id, value, ...props }) => h(RangeSlider, { ...props, key: id, id: `react-${id}`, name: id, defaultValue: value, onValueChange: (next) => note(id, 'value', next), onCommit: (next) => note(id, 'commit', next) }))));
  },
  vue(root, { t }) {
    const note = noteOn(root);
    return mountVue(root, { render: () => examples(t).map(({ id, value, readOnly, ...props }) => vh(VueRangeSlider, { ...props, key: id, id: `vue-${id}`, name: id, defaultValue: value, readonly: readOnly, 'onUpdate:modelValue': (next: [number, number]) => note(id, 'value', next), onCommit: (next: [number, number]) => note(id, 'commit', next) })) });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-range-slider',
      standalone: true,
      imports: [HwRangeSliderComponent],
      template: `@for (item of examples; track item.id) {<hw-range-slider [id]="'angular-' + item.id" [name]="item.id" [label]="item.label" [lowerLabel]="item.lowerLabel" [upperLabel]="item.upperLabel" [hint]="item.hint ?? ''" [min]="item.min" [max]="item.max" [step]="item.step" [value]="item.value" [minDistance]="item.minDistance ?? 0" [minLabel]="item.minLabel ?? ''" [maxLabel]="item.maxLabel ?? ''" [marks]="item.marks" [snapToMarks]="!!item.snapToMarks" [showValue]="!!item.showValue" [getRangeLabel]="item.getRangeLabel" [readOnly]="!!item.readOnly" (valueChange)="note(item.id, 'value', $event)" (committed)="note(item.id, 'commit', $event)" />}`,
    })
    class FixtureRangeSlider {
      examples = examples(t); note = noteOn(root);
    }
    return mountAngular(root, FixtureRangeSlider);
  },
};

export default fixture;
