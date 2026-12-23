// rating: a choice of one to five stars. An answer with a hint and a button that takes it back; a question that waits for its
// answer; a required one in error, which asks in the words of the application; a read-only and an unavailable answer. What the
// application hears stands in data-log.
import { Component } from '@angular/core';
import { HwRatingComponent } from '@hawiyah/angular';
import { Rating } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Rating as VueRating } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';
import { ratingMarkup, ratingTemplate, type RatingShape } from '../shared/rating-markup';
import { recorder } from '../shared/requests';

function questions({ t, adapter }: FixtureContext): RatingShape[] {
  const at = (name: string) => `${adapter}-${name}`, label = t('How was the service?', 'كيف كانت الخدمة؟'), clear = { clearLabel: t('Clear the answer', 'مسح الإجابة'), clearedMessage: t('The answer is cleared', 'مسحت الإجابة') };
  return [
    { id: at('answer'), label, value: 3, hint: t('Your answer has no name on it.', 'لا تظهر هويتك مع إجابتك.'), ...clear }, { id: at('open'), label, ...clear },
    { id: at('error'), label, required: true, error: t('Choose a number of stars', 'اختر عدد النجوم'), requiredMessage: t('Choose from one to five stars', 'اختر من نجمة إلى خمس نجوم') },
    { id: at('read-only'), label, value: 4, readOnly: true, ...clear }, { id: at('disabled'), label, value: 2, disabled: true, ...clear },
  ];
}
const nameOf = ({ id }: RatingShape) => id.slice(id.indexOf('-') + 1), starOf = ({ t }: FixtureContext) => (value: number, max: number) => t(`${value} of ${max}`, `${value} من ${max}`);

const fixture: FixtureCase = {
  vanilla(root, context) {
    const log = recorder(root);
    html(root, markupRow(questions(context).map((shape) => [nameOf(shape), ratingMarkup(shape, starOf(context))] as const)));
    root.addEventListener('hw:change', (event) => log((event as CustomEvent<{ value: unknown }>).detail.value));
    return enhance(root);
  },
  react(root, context) {
    const log = recorder(root);
    return mountReact(root, reactRow(questions(context).map(({ value, ...shape }) => [nameOf(shape), h(Rating, { ...shape, defaultValue: value, getRatingLabel: starOf(context), onValueChange: log })] as const)));
  },
  vue(root, context) {
    const log = recorder(root);
    return mountVue(root, { render: () => vueRow(questions(context).map(({ value, readOnly, ...shape }) => [nameOf(shape), vh(VueRating, { ...shape, defaultValue: value, readonly: readOnly, getRatingLabel: starOf(context), 'onUpdate:modelValue': log })] as const)) });
  },
  angular(root, context) {
    @Component({ selector: 'fixture-rating', standalone: true, imports: [HwRatingComponent], template: markupRow(questions(context).map((shape) => [nameOf(shape), ratingTemplate(shape, '(valueChange)="log($event)"')] as const)) })
    class Fixture { log = recorder(root); nameOf = starOf(context); }
    return mountAngular(root, Fixture);
  },
};
export default fixture;
