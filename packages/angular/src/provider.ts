import { computed, inject, isSignal } from '@angular/core';
import type { Provider, Signal } from '@angular/core';
import type { CalendarSystem, HawiyahSettings, HawiyahTexts } from '@hawiyah/core';
import { inheritSettings } from '@hawiyah/core/internal';
import { HW_SETTINGS } from './text';

/** Each is a value, or a signal whose change updates every component that is shown. */
export interface HawiyahOptions {
  /** The texts that mean the same in every component, with exceptions by component. */
  texts?: HawiyahTexts | Signal<HawiyahTexts | undefined>;
  /** BCP 47 tag for the `locale` of every component that formats a number or a date. */
  locale?: string | Signal<string | undefined>;
  /** For the `calendar` of every component that has one. */
  calendar?: CalendarSystem | Signal<CalendarSystem | undefined>;
}

const read = <T>(value: T | Signal<T>): T => isSignal(value) ? value() : value;

/** Gives every component below it the texts, the language of numbers and dates, and the calendar, so that each is written
 * once: in the `providers` of the application, of a route, or of a component or directive for a part of the page. An
 * input of a component comes first. A provider below another replaces the values it is given, each as a whole. It leaves
 * `lang` and `dir` to the application.
 * A function runs in the injection context of the provider and may `inject`, as for the language of a request: the
 * configuration of an application is one object for all requests of a server. */
export function provideHawiyah(options: HawiyahOptions | (() => HawiyahOptions)): Provider {
  return {
    provide: HW_SETTINGS,
    useFactory: (): Signal<HawiyahSettings> => {
      const outer = inject(HW_SETTINGS, { skipSelf: true, optional: true });
      const given: HawiyahOptions | Signal<HawiyahOptions> = typeof options === 'function' && !isSignal(options) ? options() : options;
      return computed(() => {
        const { texts, locale, calendar } = read(given);
        return inheritSettings(outer?.(), { texts: read(texts), locale: read(locale), calendar: read(calendar) });
      });
    },
  };
}
