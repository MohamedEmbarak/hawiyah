// rating-feedback: a question about a service, once with the numbers of others, reasons and a status that the application
// keeps, and once alone in a form with a reset. The spec lets the first answer arrive or fail with `answer` of the section.
import { Component, signal } from '@angular/core';
import type { FeedbackStatus, RatingFeedbackValue } from '@hawiyah/core';
import { HwRatingDisplayComponent, HwRatingFeedbackComponent } from '@hawiyah/angular';
import { RatingDisplay, RatingFeedback } from '@hawiyah/react';
import { createRatingFeedback } from '@hawiyah/vanilla';
import { RatingDisplay as VueRatingDisplay, RatingFeedback as VueRatingFeedback } from '@hawiyah/vue';
import { Fragment, useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';

const texts = (t: FixtureContext['t']) => {
  const getRatingLabel = (value: number, max: number) => t(`${value} of ${max} stars`, `${value} من ${max} نجوم`);
  const low = [{ value: 'slow', label: t('It took too long', 'استغرقت وقتًا طويلًا') }, { value: 'unclear', label: t('A step was not clear', 'إحدى الخطوات غير واضحة') }, { value: 'help', label: t('I did not find help', 'لم أجد المساعدة') }];
  const high = [{ value: 'quick', label: t('It was quick', 'كانت سريعة') }, { value: 'clear', label: t('Every step was clear', 'كانت كل الخطوات واضحة') }];
  const shared = { getRatingLabel, commentLabel: t('Tell us more (optional)', 'أخبرنا بالمزيد (اختياري)'), submitLabel: t('Send', 'إرسال'), successMessage: t('Thank you. Your answer helps us improve this service.', 'شكرًا لك. تساعدنا إجابتك على تحسين هذه الخدمة.') };
  return {
    first: {
      ...shared, label: t('How would you rate this service?', 'كيف تقيّم هذه الخدمة؟'), description: t('Your answer is not published.', 'لا تُنشر إجابتك.'), getReasons: (rating: number) => rating <= 3 ? low : high,
      reasonsLabel: t('What was the reason?', 'ما السبب؟'), loadingMessage: t('Sending your answer', 'جارٍ إرسال إجابتك'), errorMessage: t('Your answer did not arrive. Send it again.', 'لم تصل إجابتك. أرسلها مرة أخرى.'),
    },
    low, high, average: t('Average rating: 4.2 of 5', 'متوسط التقييم: 4.2 من 5'), votes: t('1,284 votes', '1284 تقييمًا'),
    second: { ...shared, label: t('How easy was it to apply?', 'ما مدى سهولة التقديم؟') },
    reset: t('Clear the form', 'مسح النموذج'),
  };
};
/** Lets the spec say where the first answer is, without a control that would take the focus. */
const answerWith = (root: HTMLElement, answer: (status: FeedbackStatus) => void) => { Object.assign(root.closest('section')!, { answer }); };
const reset = (label: string) => `<button type="reset" class="hw-button" data-variant="ghost" data-size="md" data-testid="reset">${label}</button>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { first, low, high, average, votes, second, reset: label } = texts(t), log = recorder(root), stars = [1, 2, 3, 4, 5];
    const display = `<div class="hw-rating-display" role="img" aria-label="${average}"><span class="hw-rating-stars" aria-hidden="true">${stars.map((star) => `<span class="hw-rating-star">★<span class="hw-rating-fill" style="--hw-rating-fill: ${star < 5 ? 100 : 20}%"></span></span>`).join('')}</span><span class="hw-rating-score" aria-hidden="true">4.2/5</span></div>`;
    const reasons = (ratings: string, options: typeof low) => `<fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="${ratings}"><legend class="hw-label">${first.reasonsLabel}</legend>${options.map(({ value, label: text }) => `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="${value}">${text}</label>`).join('')}</fieldset>`;
    const markup = (id: string, attributes: string, copy: typeof second, { before = '', describedBy = '', sets = '' } = {}) => `<section class="hw-rating-feedback" data-hw="rating-feedback" aria-labelledby="${id}-title" ${attributes} data-hw-success-message="${copy.successMessage}"><div role="status" data-hw-feedback-status></div><h2 id="${id}-title">${copy.label}</h2>${before}<fieldset class="hw-field hw-rating"${describedBy}><legend class="hw-label">${copy.label}</legend>${stars.map((star) => `<label><input type="radio" name="${id}" value="${star}" aria-label="${copy.getRatingLabel(star, 5)}"><span aria-hidden="true">★</span></label>`).join('')}</fieldset><div class="hw-rating-feedback-comment" data-hw-feedback-comment hidden>${sets}<div class="hw-field"><label class="hw-label" for="${id}-comment">${copy.commentLabel}</label><textarea class="hw-textarea" id="${id}-comment" data-size="md" data-variant="outline"></textarea></div><button type="button" class="hw-button" data-variant="primary" data-size="md" data-hw-feedback-submit>${copy.submitLabel}</button></div></section>`;
    html(root, `<div class="hw-stack">${markup('vanilla-service', `data-status="idle" data-hw-loading-message="${first.loadingMessage}" data-hw-error-message="${first.errorMessage}"`, first, { before: `<p class="hw-rating-feedback-description" id="vanilla-service-description">${first.description}</p><div class="hw-rating-feedback-summary">${display}<span>${votes}</span></div>`, describedBy: ' aria-describedby="vanilla-service-description"', sets: reasons('1 2 3', low) + reasons('4 5', high) })}<form class="hw-stack">${markup('vanilla-ease', '', second)}${reset(label)}</form></div>`);
    const [one, two] = root.querySelectorAll<HTMLElement>('.hw-rating-feedback');
    const controller = createRatingFeedback(one!, { onFeedback: (value) => { log(value); controller.setStatus('loading'); } }), other = createRatingFeedback(two!, { onValueChange: (value) => log({ form: value }) });
    answerWith(root, (status) => controller.setStatus(status));
    return () => { controller.destroy(); other.destroy(); };
  },
  react(root, { t }) {
    const { first, average, votes, second, reset: label } = texts(t), log = recorder(root);
    function Page() {
      const [status, setStatus] = useState<FeedbackStatus>('idle'); answerWith(root, setStatus);
      return h('div', { className: 'hw-stack' },
        h(RatingFeedback, { ...first, summary: h(Fragment, null, h(RatingDisplay, { value: 4.2, getValueLabel: average }), h('span', null, votes)), status, onFeedback: (value: RatingFeedbackValue) => { log(value); setStatus('loading'); } }),
        h('form', { className: 'hw-stack' }, h(RatingFeedback, { ...second, name: 'ease', onValueChange: (value: RatingFeedbackValue) => log({ form: value }) }), h('div', { style: { display: 'contents' }, dangerouslySetInnerHTML: { __html: reset(label) } })));
    }
    return mountReact(root, h(Page));
  },
  vue(root, { t }) {
    const { first, average, votes, second, reset: label } = texts(t), log = recorder(root), status = ref<FeedbackStatus>('idle'); answerWith(root, (next) => { status.value = next; });
    return mountVue(root, () => vh('div', { class: 'hw-stack' }, [
      vh(VueRatingFeedback, { ...first, status: status.value, onFeedback: (value: RatingFeedbackValue) => { log(value); status.value = 'loading'; } }, { summary: () => [vh(VueRatingDisplay, { value: 4.2, getValueLabel: average }), vh('span', votes)] }),
      vh('form', { class: 'hw-stack' }, [vh(VueRatingFeedback, { ...second, name: 'ease', 'onUpdate:modelValue': (value: RatingFeedbackValue) => log({ form: value }) }), vh('div', { style: 'display: contents', innerHTML: reset(label) })]),
    ]));
  },
  angular(root, { t }) {
    const text = texts(t), log = recorder(root);
    @Component({
      selector: 'fixture-rating-feedback', standalone: true, imports: [HwRatingFeedbackComponent, HwRatingDisplayComponent],
      template: `<div class="hw-stack"><hw-rating-feedback [label]="text.first.label" [description]="text.first.description" [getRatingLabel]="text.first.getRatingLabel" [getReasons]="text.first.getReasons" [reasonsLabel]="text.first.reasonsLabel" [commentLabel]="text.first.commentLabel" [submitLabel]="text.first.submitLabel" [loadingMessage]="text.first.loadingMessage" [successMessage]="text.first.successMessage" [errorMessage]="text.first.errorMessage" [status]="status()" (feedback)="report($event)"><hw-rating-display hwRatingFeedbackSummary [value]="4.2" [getValueLabel]="text.average" /><span hwRatingFeedbackSummary>{{ text.votes }}</span></hw-rating-feedback>
        <form class="hw-stack"><hw-rating-feedback [label]="text.second.label" name="ease" [getRatingLabel]="text.second.getRatingLabel" [commentLabel]="text.second.commentLabel" [submitLabel]="text.second.submitLabel" [successMessage]="text.second.successMessage" (valueChange)="changed($event)" />
        <button type="reset" class="hw-button" data-variant="ghost" data-size="md" data-testid="reset">{{ text.reset }}</button></form></div>`,
    })
    class Page {
      readonly text = text; readonly status = signal<FeedbackStatus>('idle');
      constructor() { answerWith(root, (status) => this.status.set(status)); }
      report(value: RatingFeedbackValue) { log(value); this.status.set('loading'); }
      changed(value: RatingFeedbackValue) { log({ form: value }); }
    }
    return mountAngular(root, Page);
  },
};

export default fixture;
