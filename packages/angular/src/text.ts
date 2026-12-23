import { effect, inject, InjectionToken, untracked } from '@angular/core';
import type { Signal } from '@angular/core';
import type { HawiyahSettings } from '@hawiyah/core';
import { findText, hasText, needText, requireText } from '@hawiyah/core/internal';
import type { FoundText, TextReader } from '@hawiyah/core/internal';

declare const ngDevMode: unknown;

/** Development only, after the first render in a browser: a brand that is artwork alone needs
 * `brandLabel` unless the artwork already carries text, an accessible name or an image alt. */
export function reportUnnamedBrand(component: string, brand: Element | null | undefined): void {
  if (!brand || (typeof ngDevMode !== 'undefined' && ngDevMode === false)) return;
  if (brand.textContent?.trim() || brand.matches('[aria-label], [aria-labelledby]') || brand.querySelector('[aria-label], [aria-labelledby], img[alt]:not([alt=""])')) return;
  requireText(component, 'brandLabel', '', 'the brand has no text');
}

/** What the nearest provideHawiyah holds. */
export const HW_SETTINGS = new InjectionToken<Signal<HawiyahSettings>>('HW_SETTINGS');

/** The component that reads and reports the texts of a component it is made of, such as hw-date-picker for its dialog and
 * its calendar, so that the application reads one report under the name it uses. A view provider: what the application
 * projects into the component does not see it. */
export const HW_TEXT_OWNER = new InjectionToken<string>('HW_TEXT_OWNER');

/** Hawiyah ships no user-visible or accessible-name strings: the application supplies them, at the component or once in
 * provideHawiyah. A template asks here for the text it is about to render and receives null where a required
 * one is missing, so Angular writes no text and removes the attribute. The missing input is
 * reported once per component and input, in development only.
 * It is made in an injection context. A template that asks follows a change of what the provider holds; for a text that
 * is written outside the template there is `watch`. */
export class HwTexts {
  private readonly settings = inject(HW_SETTINGS, { optional: true });
  /** The name of the component in React and Vue, which is its key in `components`. */
  private readonly key: string;
  constructor(private readonly component: string) { this.key = component.replace(/^hw|-([a-z])/g, (_, letter = '') => String(letter).toUpperCase()); }
  private get reader(): TextReader { return { settings: this.settings?.(), provider: 'provideHawiyah', key: this.key }; }
  // Angular production builds define ngDevMode as false, which removes the report entirely.
  private read<T>(name: string, value: T, when?: string): FoundText<T> | undefined { return typeof ngDevMode === 'undefined' || ngDevMode !== false ? needText(this.reader, this.component, name, value, when) : findText(this.reader, this.component, name, value); }
  /** A required string: the usable text of the component or the provider, otherwise null. */
  need(name: string, value: string | null | undefined, when?: string): string | null { return this.read(name, value, when) ?? null; }
  /** `need` for a text whose name means something else in the provider, such as the `hideLabel` of a password: it is read from the component alone. */
  needOwn(name: string, value: string | null | undefined, when?: string): string | null { return (typeof ngDevMode === 'undefined' || ngDevMode !== false ? requireText(this.component, name, value, when) : hasText(value)) ? value! : null; }
  /** Whether a required text or text function was supplied, without rendering it. A missing one is reported like the others. */
  has(name: string, value: unknown, when?: string): boolean { return this.read(name, value, when) !== undefined; }
  /** A required text with a value: the string filled, or what the application's function returns for `args`, otherwise null. */
  call<A extends unknown[]>(name: string, get: string | ((...args: A) => string) | null | undefined, args: A, when?: string): string | null { return (this.read(name, get, when) as ((...args: A) => string) | undefined)?.(...args) || null; }
  /** `need` for an optional text, `locale` or `calendar`: no report. */
  shared<T extends string>(name: string, value: T | null | undefined): T | null { return (findText(this.reader, this.component, name, value) as T | undefined) ?? null; }
  /** `call` for a text that adds a part to the component. It is read from the component alone, so that a provider never adds one. */
  own<A extends unknown[]>(name: string, get: string | ((...args: A) => string) | null | undefined, args: A): string | null { return (findText({ provider: '', key: this.key }, this.component, name, get) as ((...args: A) => string) | undefined)?.(...args) || null; }
  /** Calls `update` after each change of what the provider holds, for a text that is written outside the template, such
   * as a custom validity: the change of a signal runs no lifecycle hook. It is given whether the calendar changed, which
   * is a rule for a date and not only a way to write it. */
  watch(update: (calendar: boolean) => void): void {
    const { settings } = this; if (!settings) return;
    let known: HawiyahSettings | undefined;
    effect(() => { const before = known, next = known = settings(); if (before) untracked(() => update(next.calendar !== before.calendar)); });
  }
}
