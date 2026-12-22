'use client';
import { useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { HawiyahSettings } from '@hawiyah/core';
import { inheritSettings } from '@hawiyah/core/internal';
import { HawiyahContext } from './shared.js';

export type { HawiyahCommonTexts, HawiyahSettings, HawiyahTexts } from '@hawiyah/core';
/** `texts` holds the texts that mean the same in every component, `locale` and `calendar` fill the inputs of the same name. */
export interface HawiyahProviderProps extends HawiyahSettings { children?: ReactNode }
/** Gives every component below it the texts, the language of numbers and dates, and the calendar, so that each is written
 * once. A value at a component comes first. A provider inside another replaces the values it is given, each as a whole.
 * It renders no element and leaves `lang` and `dir` to the application. From a server component `texts` holds strings
 * only; a text with a value is then a string with names in braces, such as "Page {page}". */
export function HawiyahProvider({ texts, locale, calendar, children }: HawiyahProviderProps) {
  const outer = useContext(HawiyahContext);
  const settings = useMemo(() => inheritSettings(outer, { texts, locale, calendar }), [outer, texts, locale, calendar]);
  return <HawiyahContext value={settings}>{children}</HawiyahContext>;
}
