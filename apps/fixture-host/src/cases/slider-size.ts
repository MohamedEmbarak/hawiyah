// slider-size: a Slider and a RangeSlider in both sizes, with a label, the current value and a hint.
import { Component } from '@angular/core';
import { HwRangeSliderComponent, HwSliderComponent } from '@hawiyah/angular';
import { RangeSlider, Slider } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { RangeSlider as VueRangeSlider, Slider as VueSlider } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';

const sizes = ['sm', 'md'] as const;
const words = ({ t }: FixtureContext) => ({ distance: t('Distance', 'المسافة'), price: t('Price', 'السعر'), lower: t('From', 'من'), upper: t('To', 'إلى'), hint: t('From where you are now.', 'من موقعك الحالي.'), range: t('{lower} to {upper} riyals', 'من {lower} إلى {upper} ريالًا') });

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = words(context);
    html(root, markupRow(sizes.flatMap((size) => {
      const id = `vanilla-${size}`;
      return [
        [`one ${size}`, `<div class="hw-field"><label class="hw-label" for="${id}">${text.distance}</label><input class="hw-slider" data-size="${size}" type="range" id="${id}" min="0" max="100" step="1" value="40" aria-describedby="${id}-hint"><output class="hw-slider-value" for="${id}">40</output><p class="hw-hint" id="${id}-hint">${text.hint}</p></div>`],
        [`two ${size}`, `<fieldset class="hw-field hw-range-slider" data-size="${size}" data-hw="range-slider"><legend class="hw-label">${text.price}</legend><label class="hw-label">${text.lower}<input class="hw-slider" type="range" id="${id}-lower" min="0" max="100" step="1" value="20" data-hw-lower></label><label class="hw-label">${text.upper}<input class="hw-slider" type="range" id="${id}-upper" min="0" max="100" step="1" value="80" data-hw-upper></label><output class="hw-range-slider-value" for="${id}-lower ${id}-upper">${text.range.replace('{lower}', '20').replace('{upper}', '80')}</output></fieldset>`],
      ] as const;
    })));
    return enhance(root);
  },
  react(root, context) {
    const text = words(context);
    return mountReact(root, reactRow(sizes.flatMap((size) => [
      [`one ${size}`, h(Slider, { size, step: 1, label: text.distance, hint: text.hint, defaultValue: 40, showValue: true })] as const,
      [`two ${size}`, h(RangeSlider, { size, step: 1, label: text.price, lowerLabel: text.lower, upperLabel: text.upper, defaultValue: [20, 80], getRangeLabel: text.range })] as const,
    ])));
  },
  vue(root, context) {
    const text = words(context);
    return mountVue(root, { render: () => vueRow(sizes.flatMap((size) => [
      [`one ${size}`, vh(VueSlider, { size, label: text.distance, hint: text.hint, defaultValue: 40, showValue: true })] as const,
      [`two ${size}`, vh(VueRangeSlider, { size, label: text.price, lowerLabel: text.lower, upperLabel: text.upper, defaultValue: [20, 80], getRangeLabel: text.range })] as const,
    ])) });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-slider-size', standalone: true, imports: [HwSliderComponent, HwRangeSliderComponent],
      template: markupRow(sizes.flatMap((size) => [
        [`one ${size}`, `<hw-slider size="${size}" [label]="text.distance" [hint]="text.hint" [value]="40" showValue />`] as const,
        [`two ${size}`, `<hw-range-slider size="${size}" [label]="text.price" [lowerLabel]="text.lower" [upperLabel]="text.upper" [value]="[20, 80]" [getRangeLabel]="text.range" />`] as const,
      ])),
    })
    class Fixture { text = words(context); }
    return mountAngular(root, Fixture);
  },
};
export default fixture;
