import { DestroyRef, ElementRef, inject } from '@angular/core';
import { injectIsBrowser } from './platform';

/** Call in an injection context. The rule of a press for every button of the package. A button that is loading, or
 * unavailable and still in the tab order, is not disabled for the browser, so its presses are stopped here, in the capture
 * phase: before a listener of the template, a form or a router hears of them. Enter in a field submits through a click on
 * the submit button and is stopped with it. */
export function injectPressGuard(blocked: () => boolean): void {
  if (!injectIsBrowser()) return;
  const host: HTMLElement = inject(ElementRef).nativeElement;
  const guard = (event: Event): void => { if (blocked()) { event.preventDefault(); event.stopImmediatePropagation(); } };
  host.addEventListener('click', guard, true); host.addEventListener('auxclick', guard, true);
  inject(DestroyRef).onDestroy(() => { host.removeEventListener('click', guard, true); host.removeEventListener('auxclick', guard, true); });
}
