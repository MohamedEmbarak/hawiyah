// provider: the common texts, the language and the calendar given once. The page starts in the language of the case, and a
// part beside it is in the other one. A dialog of the page holds a pagination and a calendar, whose texts all come from
// the provider, and a button that gives the page the other language while the dialog is open. The words of the
// application itself, such as the title and the labels, are at the components and follow its own state. In vanilla the
// buttons that the markup already holds are among them.
import { Component, computed, signal } from '@angular/core';
import { HwCalendarComponent, HwDialogComponent, HwPaginationComponent, provideHawiyah } from '@hawiyah/angular';
import type { HawiyahSettings } from '@hawiyah/core';
import { Calendar, Dialog, HawiyahProvider, Pagination } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Calendar as VueCalendar, createHawiyah, Dialog as VueDialog, HawiyahProvider as VueHawiyahProvider, Pagination as VuePagination } from '@hawiyah/vue';
import { useState } from 'react';
import { createApp, h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, type FixtureCase, type FixtureContext } from '../host';

type Language = FixtureContext['lang'];
const other = (lang: Language): Language => (lang === 'ar' ? 'en' : 'ar');
const direction = (lang: Language) => (lang === 'ar' ? 'rtl' : 'ltr');
const content = (lang: Language) => {
  const t = (en: string, ar: string) => (lang === 'ar' ? ar : en);
  const settings: HawiyahSettings = {
    texts: {
      closeLabel: t('Close', 'إغلاق'),
      previousLabel: t('Previous', 'السابق'),
      nextLabel: t('Next', 'التالي'),
      jumpLabel: t('Go to page', 'الانتقال إلى صفحة'),
      goLabel: t('Go', 'انتقال'),
      supportedRangeLabel: t('Dates that the Hijri calendar covers', 'التواريخ التي يشملها التقويم الهجري'),
      unsupportedMessage: t('This date is outside the Hijri calendar.', 'هذا التاريخ خارج نطاق التقويم الهجري.'),
      getPageLabel: t('Page {page}', 'الصفحة {page}'),
      getGapLabel: (start, end) => t(`Pages ${start} to ${end}`, `الصفحات من ${start} إلى ${end}`),
      components: {
        Dialog: { closeLabel: t('Close the window', 'إغلاق النافذة') },
        Calendar: { previousLabel: t('Previous month', 'الشهر السابق'), nextLabel: t('Next month', 'الشهر التالي') },
      },
    },
    locale: t('en-GB', 'ar-SA'),
    calendar: lang === 'ar' ? 'islamic-umalqura' : 'gregory',
  };
  return {
    open: t('Choose a date', 'اختيار التاريخ'),
    title: t('Date of the appointment', 'تاريخ الموعد'),
    change: t('العربية', 'English'),
    pages: t('Pages of the results', 'صفحات النتائج'),
    calendar: t('Appointment', 'الموعد'),
    close: t('Close the window', 'إغلاق النافذة'),
    settings,
  };
};
const words = { en: content('en'), ar: content('ar') };
// Six of 400 pages: one gap lists its pages, the other asks for a number.
const TOTAL = 400, PAGE = 6, DATE = '2026-10-28';

const fixture: FixtureCase = {
  vanilla(root, { lang }) {
    const text = words[lang], beside = other(lang);
    const pagination = ({ pages, settings: { texts } }: typeof text) => `<nav class="hw-pagination" data-hw="pagination" data-hw-total="${TOTAL}" data-hw-current="${PAGE}" aria-label="${pages}"><button class="hw-button hw-pagination-arrow" data-variant="ghost" type="button" data-hw-page="previous" data-hw-previous aria-label="${texts!.previousLabel}"></button><span class="hw-pagination-items" data-hw-pagination-items></span><button class="hw-button hw-pagination-arrow" data-variant="ghost" type="button" data-hw-page="next" data-hw-next aria-label="${texts!.nextLabel}"></button></nav>`;
    html(
      root,
      `<div data-part="page" lang="${lang}" dir="${direction(lang)}"><button class="hw-button" type="button" data-variant="primary" data-size="md" data-open data-hw-dialog-open="vanilla-provider">${text.open}</button>
<dialog class="hw-dialog" id="vanilla-provider" data-hw="dialog" aria-labelledby="vanilla-provider-title"><header class="hw-dialog-header"><h2 id="vanilla-provider-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
<div class="hw-dialog-body"><button class="hw-button" type="button" data-variant="secondary" data-size="md" data-change>${text.change}</button>${pagination(text)}<div class="hw-calendar" data-hw="calendar" data-hw-value="${DATE}" aria-label="${text.calendar}"></div></div></dialog></div>
<div data-part="other" lang="${beside}" dir="${direction(beside)}">${pagination(words[beside])}</div>`.replaceAll('\n', ''),
    );
    const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!, page = part('page');
    let current = lang, stop = enhance(page, text.settings);
    const stopOther = enhance(part('other'), words[beside].settings);
    // The application writes its own words and gives the controllers the new ones in the same root.
    page.querySelector('[data-change]')!.addEventListener('click', () => {
      current = other(current);
      const next = words[current];
      page.lang = current; page.dir = direction(current);
      page.querySelector('[data-open]')!.textContent = next.open; page.querySelector('h2')!.textContent = next.title; page.querySelector('[data-change]')!.textContent = next.change;
      for (const [selector, name] of [['[data-hw-dialog-close]', next.close], ['nav', next.pages], ['.hw-calendar', next.calendar], ['[data-hw-previous]', next.settings.texts!.previousLabel!], ['[data-hw-next]', next.settings.texts!.nextLabel!]] as const) page.querySelector(selector)!.setAttribute('aria-label', name);
      const release = enhance(page, next.settings);
      stop(); stop = release;
    });
    return () => { stopOther(); stop(); };
  },
  react(root, { lang }) {
    function Page() {
      const [current, setCurrent] = useState(lang), text = words[current], beside = other(lang);
      return h('div', null,
        h('div', { 'data-part': 'page', lang: current, dir: direction(current) },
          h(HawiyahProvider, text.settings,
            h(Dialog, { title: text.title, trigger: h('button', { type: 'button' as const, className: 'hw-button', 'data-variant': 'primary', 'data-size': 'md', 'data-open': '' }, text.open) },
              h('button', { type: 'button', className: 'hw-button', 'data-variant': 'secondary', 'data-size': 'md', 'data-change': '', onClick: () => setCurrent(other(current)) }, text.change),
              h(Pagination, { label: text.pages, totalPages: TOTAL, defaultPage: PAGE }),
              h(Calendar, { label: text.calendar, defaultValue: DATE })))),
        h('div', { 'data-part': 'other', lang: beside, dir: direction(beside) },
          h(HawiyahProvider, words[beside].settings, h(Pagination, { label: words[beside].pages, totalPages: TOTAL, defaultPage: PAGE }))));
    }
    return mountReact(root, h(Page));
  },
  vue(root, { lang }) {
    const current = ref<Language>(lang), beside = other(lang);
    const app = createApp({
      render: () => {
        const text = words[current.value];
        return [
          vh('div', { 'data-part': 'page', lang: current.value, dir: direction(current.value) }, vh(VueDialog, { title: text.title }, {
            trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh('button', { type: 'button', class: 'hw-button', 'data-variant': 'primary', 'data-size': 'md', 'data-open': '', ...attrs }, text.open),
            default: () => [
              vh('button', { type: 'button', class: 'hw-button', 'data-variant': 'secondary', 'data-size': 'md', 'data-change': '', onClick: () => { current.value = other(current.value); } }, text.change),
              vh(VuePagination, { label: text.pages, totalPages: TOTAL, defaultPage: PAGE }),
              vh(VueCalendar, { label: text.calendar, defaultValue: DATE }),
            ],
          })),
          vh('div', { 'data-part': 'other', lang: beside, dir: direction(beside) }, vh(VueHawiyahProvider, words[beside].settings, () => vh(VuePagination, { label: words[beside].pages, totalPages: TOTAL, defaultPage: PAGE }))),
        ];
      },
    });
    app.use(createHawiyah({ texts: () => words[current.value].settings.texts, locale: () => words[current.value].settings.locale, calendar: () => words[current.value].settings.calendar }));
    app.mount(root);
    return () => app.unmount();
  },
  angular(root, { lang }) {
    const current = signal<Language>(lang), beside = other(lang);
    @Component({
      selector: 'fixture-provider-other',
      standalone: true,
      imports: [HwPaginationComponent],
      providers: [provideHawiyah(words[beside].settings)],
      template: `<hw-pagination [label]="label" [totalPages]="${TOTAL}" [page]="${PAGE}" />`,
    })
    class FixtureProviderOther {
      label = words[beside].pages;
    }
    @Component({
      selector: 'fixture-provider',
      standalone: true,
      imports: [FixtureProviderOther, HwCalendarComponent, HwDialogComponent, HwPaginationComponent],
      providers: [provideHawiyah({ texts: computed(() => words[current()].settings.texts), locale: computed(() => words[current()].settings.locale), calendar: computed(() => words[current()].settings.calendar) })],
      template: `<div data-part="page" [lang]="current()" [dir]="direction()"><button #trigger type="button" class="hw-button" data-variant="primary" data-size="md" data-open (click)="dialog.show(trigger)">{{ text().open }}</button>
<hw-dialog #dialog [title]="text().title"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-change (click)="change()">{{ text().change }}</button><hw-pagination [label]="text().pages" [totalPages]="${TOTAL}" [page]="${PAGE}" /><hw-calendar [label]="text().calendar" value="${DATE}" /></hw-dialog></div>
<div data-part="other" lang="${beside}" dir="${direction(beside)}"><fixture-provider-other /></div>`,
    })
    class FixtureProvider {
      current = current;
      text = computed(() => words[current()]);
      direction = computed(() => direction(current()));
      change() { current.update(other); }
    }
    return mountAngular(root, FixtureProvider);
  },
};

export default fixture;
