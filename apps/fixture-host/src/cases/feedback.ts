// feedback: the question at the end of a page, once with reasons for "No" and once with long answers. The application keeps
// the status of the first: a reported answer is on its way until the spec lets it arrive or fail with `answer` of the section.
import { Component, signal } from '@angular/core';
import type { FeedbackStatus, FeedbackValue } from '@hawiyah/core';
import { HwFeedbackComponent } from '@hawiyah/angular';
import { Feedback } from '@hawiyah/react';
import { createFeedback } from '@hawiyah/vanilla';
import { Feedback as VueFeedback } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';

const texts = (t: FixtureContext['t']) => ({
  first: {
    label: t('Was this page helpful?', 'هل كانت هذه الصفحة مفيدة؟'), yesLabel: t('Yes', 'نعم'), noLabel: t('No', 'لا'), reasonsLabel: t('What was missing?', 'ما الذي كان ينقصها؟'),
    commentLabel: t('Tell us more (optional)', 'أخبرنا بالمزيد (اختياري)'), submitLabel: t('Send', 'إرسال'), loadingMessage: t('Sending your answer', 'جارٍ إرسال إجابتك'),
    successMessage: t('Thank you. Your answer helps us improve this page.', 'شكرًا لك. تساعدنا إجابتك على تحسين هذه الصفحة.'), errorMessage: t('Your answer did not arrive. Send it again.', 'لم تصل إجابتك. أرسلها مرة أخرى.'),
  },
  reasons: [{ value: 'unclear', label: t('The text was not clear', 'النص غير واضح') }, { value: 'missing', label: t('My question was not answered', 'لم أجد إجابة سؤالي') }, { value: 'old', label: t('The information is out of date', 'المعلومات قديمة') }],
  second: {
    label: t('Did you finish what you came for?', 'هل أنجزت ما جئت من أجله؟'), yesLabel: t('Yes, I finished everything I wanted', 'نعم، أنجزت كل ما أردت'), noLabel: t('No, I need more help with it', 'لا، أحتاج إلى مزيد من المساعدة'),
    commentLabel: t('Comment', 'تعليق'), submitLabel: t('Send', 'إرسال'), successMessage: t('Thank you.', 'شكرًا لك.'),
  },
  after: t('After the question', 'بعد السؤال'),
});
/** Lets the spec say where the answer is, without a control that would take the focus. */
const answerWith = (root: HTMLElement, answer: (status: FeedbackStatus) => void) => { Object.assign(root.closest('section')!, { answer }); };
const after = (label: string) => `<button type="button" class="hw-button" data-variant="ghost" data-size="md" data-testid="after">${label}</button>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { first, reasons, second, after: label } = texts(t), log = recorder(root);
    const choice = (value: string, icon: string, text: string) => `<button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-value="${value}" aria-pressed="false"><span class="hw-icon hw-feedback-icon" data-icon="${icon}" aria-hidden="true"></span><span class="hw-feedback-label">${text}</span></button>`;
    const markup = (id: string, attributes: string, copy: typeof second, options = '') => `<div class="hw-feedback" data-hw="feedback" role="group" aria-labelledby="${id}-label" ${attributes} data-hw-success-message="${copy.successMessage}"><p id="${id}-label">${copy.label}</p><div class="hw-feedback-actions">${choice('yes', 'thumbs-up', copy.yesLabel)}${choice('no', 'thumbs-down', copy.noLabel)}</div><div class="hw-feedback-comment" data-hw-feedback-comment hidden>${options}<div class="hw-field"><label class="hw-label" for="${id}-comment">${copy.commentLabel}</label><textarea class="hw-textarea" id="${id}-comment" data-size="md" data-variant="outline"></textarea></div><button type="button" class="hw-button" data-variant="primary" data-size="md" data-hw-feedback-submit>${copy.submitLabel}</button></div><div role="status" data-hw-feedback-status></div></div>`;
    html(root, `<div class="hw-stack">${markup('vanilla-first', `data-choice-variant="icon-text" data-status="idle" data-hw-loading-message="${first.loadingMessage}" data-hw-error-message="${first.errorMessage}"`, first, `<fieldset class="hw-field hw-feedback-reasons" data-hw-feedback-reasons="no"><legend class="hw-label">${first.reasonsLabel}</legend>${reasons.map(({ value, label: text }) => `<label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="${value}">${text}</label>`).join('')}</fieldset>`)}${markup('vanilla-second', '', second)}${after(label)}</div>`);
    const [one, two] = root.querySelectorAll<HTMLElement>('.hw-feedback');
    const controller = createFeedback(one!, { onFeedback: (value) => { log(value); controller.setStatus('loading'); } }), other = createFeedback(two!);
    answerWith(root, (status) => controller.setStatus(status));
    return () => { controller.destroy(); other.destroy(); };
  },
  react(root, { t }) {
    const { first, reasons, second, after: label } = texts(t), log = recorder(root);
    function Page() {
      const [status, setStatus] = useState<FeedbackStatus>('idle'); answerWith(root, setStatus);
      return h('div', { className: 'hw-stack' }, h(Feedback, { ...first, noReasons: reasons, choiceVariant: 'icon-text', status, onFeedback: (value: FeedbackValue) => { log(value); setStatus('loading'); } }), h(Feedback, second), h('div', { style: { display: 'contents' }, dangerouslySetInnerHTML: { __html: after(label) } }));
    }
    return mountReact(root, h(Page));
  },
  vue(root, { t }) {
    const { first, reasons, second, after: label } = texts(t), log = recorder(root), status = ref<FeedbackStatus>('idle'); answerWith(root, (next) => { status.value = next; });
    return mountVue(root, () => vh('div', { class: 'hw-stack' }, [vh(VueFeedback, { ...first, noReasons: reasons, choiceVariant: 'icon-text', status: status.value, onFeedback: (value: FeedbackValue) => { log(value); status.value = 'loading'; } }), vh(VueFeedback, second), vh('div', { style: 'display: contents', innerHTML: after(label) })]));
  },
  angular(root, { t }) {
    const text = texts(t), log = recorder(root);
    @Component({
      selector: 'fixture-feedback', standalone: true, imports: [HwFeedbackComponent],
      template: `<div class="hw-stack"><hw-feedback [label]="text.first.label" [yesLabel]="text.first.yesLabel" [noLabel]="text.first.noLabel" [noReasons]="text.reasons" [reasonsLabel]="text.first.reasonsLabel" [commentLabel]="text.first.commentLabel" [submitLabel]="text.first.submitLabel" [loadingMessage]="text.first.loadingMessage" [successMessage]="text.first.successMessage" [errorMessage]="text.first.errorMessage" choiceVariant="icon-text" [status]="status()" (feedback)="report($event)" />
        <hw-feedback [label]="text.second.label" [yesLabel]="text.second.yesLabel" [noLabel]="text.second.noLabel" [commentLabel]="text.second.commentLabel" [submitLabel]="text.second.submitLabel" [successMessage]="text.second.successMessage" />
        <button type="button" class="hw-button" data-variant="ghost" data-size="md" data-testid="after">{{ text.after }}</button></div>`,
    })
    class Page {
      readonly text = text; readonly status = signal<FeedbackStatus>('idle');
      constructor() { answerWith(root, (status) => this.status.set(status)); }
      report(value: FeedbackValue) { log(value); this.status.set('loading'); }
    }
    return mountAngular(root, Page);
  },
};

export default fixture;
