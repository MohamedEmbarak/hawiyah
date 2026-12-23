// Rows of news that a finger, the arrows and the dots turn: one slide at a time, several side by side, with the start of the
// next one at the end, and a row in which all of them have room. Each slide has a heading, a text and a link of the
// application; in the second row that is a card.
import { Component } from '@angular/core';
import { HwCardComponent, HwCarouselComponent } from '@hawiyah/angular';
import { Card, Carousel, type CarouselProps } from '@hawiyah/react';
import { createCarousel } from '@hawiyah/vanilla';
import { Card as VueCard, Carousel as VueCarousel } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Row { id: string; label: string; count: number; slidesPerView?: 1 | 2 | 3 | 4; peek?: boolean; cards?: boolean }
const content = (t: FixtureContext['t']) => ({
  texts: {
    previousLabel: t('Previous slide', 'الشريحة السابقة'), nextLabel: t('Next slide', 'الشريحة التالية'), indicatorsLabel: t('Choose a slide', 'اختيار شريحة'),
    getSlideLabel: t('Slide {position} of {total}', 'الشريحة {position} من {total}'), getPageLabel: t('Page {page} of {pages}', 'الصفحة {page} من {pages}'), emptyLabel: t('There is no news', 'لا توجد أخبار'),
  },
  rows: [
    { id: 'one', label: t('News', 'الأخبار'), count: 4 },
    { id: 'many', label: t('Services', 'الخدمات'), count: 7, slidesPerView: 3, cards: true },
    { id: 'peek', label: t('Branches', 'الفروع'), count: 6, slidesPerView: 2, peek: true },
    { id: 'fits', label: t('Offices', 'المكاتب'), count: 2, slidesPerView: 4 },
  ] as Row[],
  // The third story is longer than the others.
  stories: (count: number) => Array.from({ length: count }, (_, index) => ({ id: `story-${index + 1}`, title: t(`Story ${index + 1}`, `الخبر ${index + 1}`), text: index === 2 ? t('The service has a new branch, which opens every day from eight in the morning until ten in the evening.', 'افتتحت الخدمة فرعًا جديدًا يستقبل المراجعين كل يوم من الثامنة صباحًا حتى العاشرة مساءً.') : t('The service has a new branch.', 'افتتحت الخدمة فرعًا جديدًا.'), link: t('Read the story', 'قراءة الخبر') })),
});

export default {
  vanilla(root, { t }) {
    const { rows, texts, stories } = content(t);
    html(root, rows.map(({ id, label, count, slidesPerView, peek, cards }) => {
      const slide = (story: ReturnType<typeof stories>[number]) => { const parts = `<h3>${story.title}</h3><p>${story.text}</p><a class="hw-link" href="#${story.id}">${story.link}</a>`; return cards ? `<article class="hw-card"><div class="hw-card-body">${parts}</div></article>` : parts; };
      const arrow = (side: 'previous' | 'next', name: string) => `<button class="hw-button hw-carousel-arrow" data-variant="secondary" data-size="md" type="button" data-hw-${side} aria-label="${name}"></button>`;
      return `<div data-row="${id}"><section class="hw-carousel" data-hw="carousel" aria-label="${label}"${slidesPerView ? ` data-hw-slides-per-view="${slidesPerView}"` : ''}${peek ? ' data-hw-peek' : ''}>
        <div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track" data-hw-carousel-track>${stories(count).map((story) => `<div class="hw-carousel-slide" data-hw-slide>${slide(story)}</div>`).join('')}</div></div>
        <div class="hw-carousel-controls hw-inline">
          <div class="hw-carousel-pagination" role="group" aria-label="${texts.indicatorsLabel}">${stories(count).map((_, index) => `<button class="hw-carousel-dot" type="button" data-hw-carousel-dot="${index}"></button>`).join('')}</div>
          <div class="hw-carousel-arrows">${arrow('previous', texts.previousLabel)}${arrow('next', texts.nextLabel)}</div>
          <span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span>
        </div></section></div>`;
    }).join(''));
    const controllers = rows.map(({ id }) => createCarousel(root.querySelector<HTMLElement>(`[data-row="${id}"] .hw-carousel`)!, { getSlideLabel: texts.getSlideLabel, getPageLabel: texts.getPageLabel, emptyLabel: texts.emptyLabel }));
    return () => { controllers.forEach((controller) => controller.destroy()); };
  },
  react(root, { t }) {
    const { rows, texts, stories } = content(t);
    return mountReact(root, h('div', null, rows.map(({ id, label, count, cards, ...row }) => h('div', { key: id, 'data-row': id }, h(Carousel, {
      ...texts, ...row, label, slides: stories(count).map((story) => { const parts = [h('h3', { key: 'title' }, story.title), h('p', { key: 'text' }, story.text), h('a', { key: 'link', className: 'hw-link', href: `#${story.id}` }, story.link)]; return cards ? h(Card, null, parts) : parts; }),
    } as CarouselProps)))));
  },
  vue(root, { t }) {
    const { rows, texts, stories } = content(t);
    return mountVue(root, { render: () => rows.map(({ id, label, count, cards, ...row }) => vh('div', { key: id, 'data-row': id }, [vh(VueCarousel, {
      ...texts, ...row, label, slides: stories(count).map((story) => { const parts = [vh('h3', story.title), vh('p', story.text), vh('a', { class: 'hw-link', href: `#${story.id}` }, story.link)]; return { id: story.id, content: cards ? vh(VueCard, null, { default: () => parts }) : parts }; }),
    })])) });
  },
  angular(root, { t }) {
    const { rows, texts, stories } = content(t);
    @Component({
      selector: 'fixture-carousel',
      standalone: true,
      imports: [HwCardComponent, HwCarouselComponent],
      template: `<ng-template #slide let-story><h3>{{ story.title }}</h3><p>{{ story.text }}</p><a class="hw-link" [attr.href]="'#' + story.id">{{ story.link }}</a></ng-template>
        <ng-template #card let-story><hw-card><h3>{{ story.title }}</h3><p>{{ story.text }}</p><a class="hw-link" [attr.href]="'#' + story.id">{{ story.link }}</a></hw-card></ng-template>
        @for (row of rows; track row.id) {<div [attr.data-row]="row.id"><hw-carousel [label]="row.label" [slides]="row.slides" [slideTemplate]="row.cards ? card : slide" [slidesPerView]="row.slidesPerView ?? 1" [peek]="!!row.peek" [previousLabel]="texts.previousLabel" [nextLabel]="texts.nextLabel" [indicatorsLabel]="texts.indicatorsLabel" [getSlideLabel]="texts.getSlideLabel" [getPageLabel]="texts.getPageLabel" [emptyLabel]="texts.emptyLabel" /></div>}`,
    })
    class FixtureCarousel {
      rows = rows.map((row) => ({ ...row, slides: stories(row.count) })); texts = texts;
    }
    return mountAngular(root, FixtureCarousel);
  },
} satisfies FixtureCase;
