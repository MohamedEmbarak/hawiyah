import { onMounted, watch } from 'vue';
import type { Directive } from 'vue';
import { announce } from '@hawiyah/core';
import { prepareAnnouncer } from '@hawiyah/core/internal';
import { needText, sharedText, useSettings } from './shared.js';

/** The rule of a press for every button of the package. A button that is loading, or unavailable and still in the tab order,
 * is not disabled for the browser, so its presses are stopped here, in the capture phase: before a handler, a form or a
 * router hears of them. Enter in a field submits through a click on the submit button and is stopped with it.
 * The listener is a native one, set before those of the application. Vue gives an event to a second listener only when that
 * listener is older than the event: in a test whose clock stands still, a press would reach a guard of Vue and no handler. */
export const vGuardPress: Directive<HTMLElement, () => boolean> = {
  created(element, binding) {
    const guard = (event: Event) => { if (binding.value()) { event.preventDefault(); event.stopImmediatePropagation(); } };
    for (const type of ['click', 'auxclick']) element.addEventListener(type, guard, true);
  },
};

/** Says `loadingMessage` once when `component` starts to load. The message is heard only: the content of a button is its
 * name. Called in setup. */
export function useLoadingMessage(component: string, loading: () => boolean, loadingMessage: () => string | undefined): void {
  const settings = useSettings();
  const message = () => loading() ? needText(component, 'loadingMessage', loadingMessage(), 'loading is true', settings) : undefined;
  const first = message();
  onMounted(() => { if (first) announce(first); else if (sharedText(component, 'loadingMessage', loadingMessage(), settings)) prepareAnnouncer(); });
  watch(loading, () => { const next = message(); if (next) announce(next); });
}
