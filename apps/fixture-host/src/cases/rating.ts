// rating: five Ratings in a form and two scores of others. One has a word for the star under the pointer, one is answered in
// halves with large stars, one has small stars of the brand type and an error, one is read-only and one is unavailable. Each
// writes down what it reports.
import { Component } from '@angular/core';
import { HwRatingComponent, HwRatingDisplayComponent } from '@hawiyah/angular';
import { Rating, RatingDisplay } from '@hawiyah/react';
import { createRating } from '@hawiyah/vanilla';
import { Rating as VueRating, RatingDisplay as VueRatingDisplay } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { noteOn } from '../shared/note';

interface Example { id: string; label: string; value: number; step?: 1 | 0.5; size?: 'sm' | 'md' | 'lg'; variant?: 'default' | 'brand'; hint?: string; error?: string; required?: boolean; readOnly?: boolean; disabled?: boolean; words?: boolean }
interface Score { id: string; value: number; size: 'sm' | 'lg'; variant?: 'brand'; label: string }
const texts = (t: FixtureContext['t']) => {
  const words = [t('Very poor', 'سيئة جدًا'), t('Poor', 'سيئة'), t('Acceptable, with a few remarks', 'مقبولة مع بعض الملاحظات'), t('Good', 'جيدة'), t('Excellent', 'ممتازة')];
  return {
    words, getValueMessage: (value: number) => words[value - 1]!, getRatingLabel: (value: number, max: number) => t(`${value} of ${max}`, `${value} من ${max}`),
    formatValue: (value: number, max: number) => t(`${value} out of ${max}`, `${value} من أصل ${max}`), getValueLabel: (label: string) => (value: number, max: number) => t(`${label}: ${value} of ${max}`, `${label}: ${value} من ${max}`),
    examples: [
      { id: 'service', label: t('How was the service?', 'كيف كانت الخدمة؟'), value: 3, required: true, words: true, hint: t('Your answer is published without your name.', 'تنشر إجابتك دون اسمك.') },
      { id: 'visit', label: t('How was the visit?', 'كيف كانت الزيارة؟'), value: 3.5, step: 0.5, size: 'lg' },
      { id: 'page', label: t('How was this page?', 'كيف كانت هذه الصفحة؟'), value: 2, size: 'sm', variant: 'brand', error: t('Rate the page before you leave.', 'قيم الصفحة قبل المغادرة.') },
      { id: 'sent', label: t('Your answer of last year', 'إجابتك في العام الماضي'), value: 4, readOnly: true, words: true },
      { id: 'closed', label: t('The former service', 'الخدمة السابقة'), value: 2, disabled: true },
    ] as Example[],
    scores: [
      { id: 'average', value: 3.5, size: 'sm', label: t('Average of the visitors', 'متوسط تقييم الزوار') },
      { id: 'branch', value: 4.25, size: 'lg', variant: 'brand', label: t('Average of the branch', 'متوسط تقييم الفرع') },
    ] as Score[],
  };
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const note = noteOn(root), text = texts(t);
    const star = (item: Example, value: number, half = '') => `<label${half}><input type="radio" name="${item.id}" value="${value}" aria-label="${text.getRatingLabel(value, 5)}"${value === item.value ? ' checked' : ''}${item.required ? ' required' : ''}><span aria-hidden="true"></span></label>`;
    html(root, `<form>${text.examples.map((item) => {
      const own = `vanilla-${item.id}`, look = `${item.size ? ` data-size="${item.size}"` : ''}${item.variant ? ` data-variant="${item.variant}"` : ''}`;
      const state = `${item.readOnly ? ' data-hw-readonly="true"' : ''}${item.disabled ? ' disabled' : ''}${item.error ? ` aria-invalid="true" aria-describedby="${own}-error"` : item.hint ? ` aria-describedby="${own}-hint"` : ''}`;
      return `<fieldset class="hw-field hw-rating" data-example="${item.id}"${look}${state}><legend class="hw-label">${item.label}${item.required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</legend>${
        [1, 2, 3, 4, 5].map((value) => item.step === 0.5 ? `<span class="hw-rating-item">${star(item, value - 0.5, ' data-half="start"')}${star(item, value, ' data-half="end"')}</span>` : star(item, value)).join('')}${
        item.words ? '<span class="hw-rating-text" aria-hidden="true"></span>' : ''}${item.hint ? `<p class="hw-hint" id="${own}-hint">${item.hint}</p>` : ''}${item.error ? `<p class="hw-error" id="${own}-error">${item.error}</p>` : ''}</fieldset>`;
    }).join('')}</form>${text.scores.map(({ value, size, variant, label }) => `<div class="hw-rating-display" data-size="${size}"${variant ? ` data-variant="${variant}"` : ''} role="img" aria-label="${text.getValueLabel(label)(value, 5)}"><span class="hw-rating-stars" aria-hidden="true">${
      [0, 1, 2, 3, 4].map((index) => `<span class="hw-rating-star"><span class="hw-rating-fill" style="--hw-rating-fill: ${Math.min(1, Math.max(0, value - index)) * 100}%"></span></span>`).join('')}</span><span class="hw-rating-score" aria-hidden="true">${text.formatValue(value, 5)}</span></div>`).join('')}`);
    // The first one has its words in the markup, the read-only one from the script.
    const first = root.querySelector<HTMLElement>('[data-example="service"]')!; first.dataset.hwValueMessages = JSON.stringify(text.words);
    const controllers = text.examples.map(({ id, words }) => createRating(root.querySelector<HTMLElement>(`[data-example="${id}"]`)!, { getValueMessage: words && id !== 'service' ? text.getValueMessage : undefined, onValueChange: (value) => note(id, 'value', value) }));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, { t }) {
    const note = noteOn(root), text = texts(t);
    return mountReact(root, h('div', null, h('form', null, text.examples.map(({ id, value, words, ...props }) => h(Rating, { ...props, key: id, name: id, defaultValue: value, getRatingLabel: text.getRatingLabel, getValueMessage: words ? text.getValueMessage : undefined, onValueChange: (next) => note(id, 'value', next) }))),
      text.scores.map(({ id, label, ...props }) => h(RatingDisplay, { ...props, key: id, getValueLabel: text.getValueLabel(label), formatValue: text.formatValue }))));
  },
  vue(root, { t }) {
    const note = noteOn(root), text = texts(t);
    return mountVue(root, { render: () => [vh('form', text.examples.map(({ id, value, words, readOnly, ...props }) => vh(VueRating, { ...props, key: id, name: id, defaultValue: value, readonly: readOnly, getRatingLabel: text.getRatingLabel, getValueMessage: words ? text.getValueMessage : undefined, 'onUpdate:modelValue': (next: number) => note(id, 'value', next) }))),
      ...text.scores.map(({ id, label, ...props }) => vh(VueRatingDisplay, { ...props, key: id, getValueLabel: text.getValueLabel(label), formatValue: text.formatValue }))] });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-rating',
      standalone: true,
      imports: [HwRatingComponent, HwRatingDisplayComponent],
      template: `<form>@for (item of text.examples; track item.id) {<hw-rating [name]="item.id" [label]="item.label" [value]="item.value" [step]="item.step ?? 1" [size]="item.size" [variant]="item.variant" [hint]="item.hint ?? ''" [error]="item.error ?? ''" [required]="!!item.required" [readOnly]="!!item.readOnly" [disabled]="!!item.disabled" [getRatingLabel]="text.getRatingLabel" [getValueMessage]="item.words ? text.getValueMessage : undefined" (valueChange)="note(item.id, 'value', $event)" />}</form>@for (score of scores; track score.id) {<hw-rating-display [value]="score.value" [size]="score.size" [variant]="score.variant" [getValueLabel]="score.name" [formatValue]="text.formatValue" />}`,
    })
    class FixtureRating {
      text = texts(t); note = noteOn(root);
      scores = this.text.scores.map((score) => ({ ...score, name: this.text.getValueLabel(score.label) }));
    }
    return mountAngular(root, FixtureRating);
  },
};

export default fixture;
