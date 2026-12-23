import { onMounted, watch } from 'vue';
import { announce } from '@hawiyah/core';
import { prepareAnnouncer } from '@hawiyah/core/internal';
import { needText, sharedText, useSettings } from './shared.js';

/** The rule of a press for every button of the package. A button that is loading, or unavailable and still in the tab order,
 * is not disabled for the browser, so its presses are stopped here, as a listener of the capture phase: before a handler, a
 * form or a router hears of them. Enter in a field submits through a click on the submit button and is stopped with it. */
export const guardPress = (blocked: () => boolean) => (event: Event): void => { if (blocked()) { event.preventDefault(); event.stopImmediatePropagation(); } };

/** Says `loadingMessage` once when `component` starts to load. The message is heard only: the content of a button is its
 * name. Called in setup. */
export function useLoadingMessage(component: string, loading: () => boolean, loadingMessage: () => string | undefined): void {
  const settings = useSettings();
  const message = () => loading() ? needText(component, 'loadingMessage', loadingMessage(), 'loading is true', settings) : undefined;
  const first = message();
  onMounted(() => { if (first) announce(first); else if (sharedText(component, 'loadingMessage', loadingMessage(), settings)) prepareAnnouncer(); });
  watch(loading, () => { const next = message(); if (next) announce(next); });
}
