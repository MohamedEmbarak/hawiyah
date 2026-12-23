import { computed, defineComponent, inject, provide, toValue } from 'vue';
import type { App, MaybeRefOrGetter, PropType, SlotsType } from 'vue';
import type { CalendarSystem, HawiyahSettings, HawiyahTexts } from '@hawiyah/core';
import { inheritSettings } from '@hawiyah/core/internal';
import { settingsKey } from './shared.js';
import type { PlainSlot } from './shared.js';

/** Each is a value, or a ref or getter whose change updates every component that is shown. */
export interface HawiyahOptions {
  /** The texts that mean the same in every component, with exceptions by component. */
  texts?: MaybeRefOrGetter<HawiyahTexts | undefined>;
  /** BCP 47 tag for the `locale` of every component that formats a number or a date. */
  locale?: MaybeRefOrGetter<string | undefined>;
  /** For the `calendar` of every component that has one. */
  calendar?: MaybeRefOrGetter<CalendarSystem | undefined>;
}
/** Gives every component of an application the texts, the language of numbers and dates, and the calendar, so that each
 * is written once: `app.use(createHawiyah({ texts, locale, calendar }))`. A value at a component comes first. It leaves
 * `lang` and `dir` to the application. On a server it is made with the application of each request. */
export function createHawiyah({ texts, locale, calendar }: HawiyahOptions): { install: (app: App) => void } {
  return { install: app => { app.provide(settingsKey, computed((): HawiyahSettings => ({ texts: toValue(texts), locale: toValue(locale), calendar: toValue(calendar) }))); } };
}
/** createHawiyah for a part of the page, such as one in another language. It replaces the values it is given, each as a
 * whole, and renders no element. */
export const HawiyahProvider = defineComponent({
  name: 'HawiyahProvider',
  props: { texts: Object as PropType<HawiyahTexts>, locale: String, calendar: String as PropType<CalendarSystem> },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { slots }) {
    const outer = inject(settingsKey, undefined);
    provide(settingsKey, computed(() => inheritSettings(outer?.value, props)));
    return () => slots.default?.();
  },
});
