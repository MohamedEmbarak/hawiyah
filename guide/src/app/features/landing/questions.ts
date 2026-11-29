import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { pick } from '../../i18n/text';
import { landingTexts } from './i18n';
import { INSTALL } from './state';

/** A run of answer text: plain text, or a code or package name. */
export interface AnswerPart {
  readonly text: string;
  readonly code: boolean;
}

/** Splits an answer at its backticks: the runs between them are code. */
export function answerParts(answer: string): AnswerPart[] {
  return answer
    .split('`')
    .map((text, index) => ({ text, code: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}

/**
 * Section 6: questions a first-time reader asks, each a heading and its answer, all
 * prerendered and shown (no collapsed content), in the page language.
 */
@Component({
  selector: 'guide-landing-questions',
  template: `<section class="band" aria-labelledby="questions-title"><div class="band-head"><h2 id="questions-title" class="hw-type" data-scale="display-xs">{{ t().questions.heading }}</h2></div><div class="band-body">@for (item of items(); track $index) {<div class="entry"><h3 class="hw-type" data-scale="heading-sm">{{ item.q }}</h3><p class="hw-type" data-scale="body-md">@for (part of item.parts; track $index) {@if (part.code) {<code class="hw-code" dir="ltr" translate="no">{{ part.text }}</code>} @else {{{ part.text }}}}</p></div>}</div></section>`,
  styleUrls: ['./landing.css', './questions.css'],
})
export class LandingQuestions {
  private readonly lang = inject(LocaleService).lang;
  protected readonly t = computed(() => pick(landingTexts, this.lang()));
  protected readonly items = computed(() => this.t().questions.items(INSTALL.pin).map((item) => ({ q: item.q, parts: answerParts(item.a) })));
}
