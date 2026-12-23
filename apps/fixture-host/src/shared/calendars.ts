// Calendars of the cases calendar and range-calendar in the four adapters. A case gives the options once, by the names that
// the adapters share, and each adapter gets them the way an application writes them.
import { Component, type Type } from '@angular/core';
import * as angular from '@hawiyah/angular';
import type { CalendarDayState } from '@hawiyah/core';
import * as react from '@hawiyah/react';
import * as vanilla from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import type { ComponentType } from 'react';
import { h as vh, type Component as VueComponent } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

export interface CalendarSetup {
  id: string;
  label: string;
  value?: string | [string, string];
  /** The number of the day in the other calendar below each day, and a legend for it. */
  content?: boolean;
  [option: string]: unknown;
}

const texts = (t: FixtureContext['t']) => ({
  locale: t('en-GB', 'ar-SA'),
  previousLabel: t('Previous month', 'الشهر السابق'),
  nextLabel: t('Next month', 'الشهر التالي'),
});
/** Texts that a calendar needs with one of its options. */
export const optionalTexts = (t: FixtureContext['t']) => ({
  hijri: { calendar: 'islamic-umalqura', supportedRangeLabel: t('Dates that the Hijri calendar covers', 'التواريخ التي يشملها التقويم الهجري'), unsupportedMessage: t('The Hijri calendar cannot show this date.', 'لا يستطيع التقويم الهجري عرض هذا التاريخ.') },
  selects: { monthLabel: t('Month', 'الشهر'), yearLabel: t('Year', 'السنة') },
  unavailable: { unavailableMessage: t('{date} is not available. Choose another day.', 'يوم {date} غير متاح. اختر يومًا آخر.') },
  loading: { loading: true, loadingMessage: t('Looking for free days.', 'جارٍ البحث عن الأيام المتاحة.') },
});

/** Reports of the calendars, in order, for the test to read from the section of the adapter. */
const recorder = (root: HTMLElement) => {
  const section = root.closest<HTMLElement>('section')!, log: unknown[] = [];
  section.dataset.log = '[]';
  return (id: string, kind: string, detail: unknown) => { log.push([id, kind, detail]); section.dataset.log = JSON.stringify(log); };
};
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** One calendar below the other in a form, each with the texts of the case. `tag` is the id of the component. */
export function calendarCase(tag: 'calendar' | 'range-calendar', setups: (t: FixtureContext['t']) => CalendarSetup[]): FixtureCase {
  const component = tag === 'calendar' ? 'Calendar' : 'RangeCalendar';
  /** The day of the month in the calendar that is not shown, in the digits of the page. */
  const otherDay = ({ calendar }: CalendarSetup, { t }: FixtureContext) => {
    const format = new Intl.DateTimeFormat(t('en-GB', 'ar-SA'), { day: 'numeric', timeZone: 'UTC', calendar: calendar ? 'gregory' : 'islamic-umalqura' });
    return (day: CalendarDayState) => format.formatToParts(new Date(`${day.value}T00:00:00Z`)).find(({ type }) => type === 'day')!.value;
  };
  const legend = ({ calendar }: CalendarSetup, { t }: FixtureContext) => (calendar ? t('Below each day: the Gregorian day.', 'أسفل كل يوم: اليوم الميلادي.') : t('Below each day: the Hijri day.', 'أسفل كل يوم: اليوم الهجري.'));
  const options = (setup: CalendarSetup, context: FixtureContext) => ({ ...texts(context.t), ...Object.fromEntries(Object.entries(setup).filter(([name]) => !['id', 'content'].includes(name))) }) as Record<string, unknown>;

  return {
    vanilla(root, context) {
      const record = recorder(root), list = setups(context.t);
      const attributes = (setup: CalendarSetup) => Object.entries(options(setup, context)).flatMap(([name, value]): [string, unknown][] => (name !== 'value' ? [[name === 'readOnly' ? 'readonly' : name, value]] : Array.isArray(value) ? [['start', value[0]], ['end', value[1]]] : [['value', value]]))
        .map(([name, value]) => ` data-hw-${kebab(name)}="${Array.isArray(value) ? value.join(' ') : String(value).replaceAll('"', '&quot;')}"`).join('');
      html(root, `<form class="hw-stack">${list.map((setup) => `<section id="vanilla-${setup.id}" class="hw-calendar"${setup.content ? '' : ` data-hw="${tag}"`}${attributes(setup)}>${setup.content ? `<div data-hw-calendar-footer>${legend(setup, context)}</div>` : ''}</section>`).join('')}</form>`);
      root.addEventListener('hw:change', (event) => { const { detail, target } = event as CustomEvent<Record<string, unknown>>; for (const kind of ['value', 'month']) if (kind in detail) record((target as HTMLElement).id.slice(8), kind, detail[kind]); });
      const own = list.filter((setup) => setup.content).map((setup) => vanilla[`create${component}`](root.querySelector<HTMLElement>(`#vanilla-${setup.id}`)!, { renderDay: otherDay(setup, context) }));
      const release = vanilla.enhance(root);
      return () => { release(); own.forEach((controller) => controller.destroy()); };
    },
    react(root, context) {
      const record = recorder(root);
      return mountReact(root, h('form', { className: 'hw-stack' }, setups(context.t).map((setup) => {
        const { value, ...props } = options(setup, context);
        return h(react[component] as unknown as ComponentType<Record<string, unknown>>, {
          ...props, key: setup.id, id: `react-${setup.id}`, defaultValue: value, onValueChange: (next: unknown) => record(setup.id, 'value', next), onMonthChange: (next: unknown) => record(setup.id, 'month', next),
          ...(setup.content && { renderDay: otherDay(setup, context), footer: legend(setup, context) }),
        });
      })));
    },
    vue(root, context) {
      const record = recorder(root);
      return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, setups(context.t).map((setup) => {
        const { value, readOnly, ...props } = options(setup, context), day = otherDay(setup, context);
        return vh(vue[component] as VueComponent, {
          ...props, key: setup.id, id: `vue-${setup.id}`, defaultValue: value, readonly: readOnly, 'onUpdate:modelValue': (next: unknown) => record(setup.id, 'value', next), 'onUpdate:month': (next: unknown) => record(setup.id, 'month', next),
        }, setup.content ? { day: (scope: { day: CalendarDayState }) => day(scope.day), footer: () => legend(setup, context) } : {});
      })) });
    },
    angular(root, context) {
      const record = recorder(root), list = setups(context.t).map((setup) => ({ setup, options: options(setup, context), day: otherDay(setup, context), legend: legend(setup, context) }));
      const inputs = (entry: (typeof list)[number], index: number) => Object.keys(entry.options).map((name) => ` [${name}]="list[${index}].options.${name}"`).join('');
      @Component({
        selector: 'fixture-calendars',
        standalone: true,
        imports: [angular[`Hw${component}Component`] as Type<unknown>],
        template: `<form class="hw-stack">${list.map((entry, index) => `<hw-${tag} controlId="angular-${entry.setup.id}"${inputs(entry, index)} (valueChange)="record('${entry.setup.id}', 'value', $event)" (monthChange)="record('${entry.setup.id}', 'month', $event)"${entry.setup.content ? ` [dayTemplate]="day${index}"><ng-container hwCalendarFooter>{{ list[${index}].legend }}</ng-container><ng-template #day${index} let-day>{{ list[${index}].day(day) }}</ng-template>` : '>'}</hw-${tag}>`).join('')}</form>`,
      })
      class FixtureCalendars {
        list = list;
        record = record;
      }
      return mountAngular(root, FixtureCalendars);
    },
  };
}
