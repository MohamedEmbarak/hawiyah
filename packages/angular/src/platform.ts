import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, DestroyRef, ElementRef, EventEmitter, inject, PLATFORM_ID } from '@angular/core';
import { setOwnValidity } from '@hawiyah/core/internal';

/** Call in an injection context. Server rendering stays declarative: measurement, motion,
 * document listeners and choice guards start only in the browser, during hydration. */
export function injectIsBrowser(): boolean { return isPlatformBrowser(inject(PLATFORM_ID)); }

/** Call in an injection context. `start` observes the host element once it is rendered in a browser; what it returns is
 * destroyed with the component. */
export function observeHost(start: (host: HTMLElement) => { destroy(): void }): void {
  if (!injectIsBrowser()) return;
  const host: HTMLElement = inject(ElementRef).nativeElement;
  let observer: { destroy(): void } | undefined;
  afterNextRender(() => { observer = start(host); });
  inject(DestroyRef).onDestroy(() => observer?.destroy());
}

/** Keeps the browser from what it does itself with an event. When hydration plays an event again, the browser has already done
 * it, and Angular reports a call of `preventDefault` there: its phase is then `EventPhase.REPLAY`. */
export function preventDefault(event: Event): void { if (event.eventPhase !== 101) event.preventDefault(); }

/** Validation never depends on text: a constraint whose message the application did not
 * supply still blocks submission, with a single space as its custom validity. */
export function setConstraintValidity(element: HTMLInputElement | undefined, violated: boolean, message: string | null | undefined): void {
  setOwnValidity(element, violated ? message?.trim() ? message : ' ' : '');
}

/** Angular output subscriptions are independent of component inputs. Notify the
 * template when their presence changes, including an imperative unsubscription. */
export class HwObservedEmitter<T> extends EventEmitter<T> {
  constructor(private readonly changed: (observed: boolean) => void) { super(); }
  override subscribe(...args: Parameters<EventEmitter<T>['subscribe']>) {
    const subscription = super.subscribe(...args);
    this.changed(this.observed);
    subscription.add(() => this.changed(this.observed));
    return subscription;
  }
}

/** Shows the files a control holds in its native file input, or empties it when there are none.
 * A file list can only be assigned from a DataTransfer; false means the input could not take the files. */
export function writeFiles(input: HTMLInputElement | undefined, files: readonly File[]): boolean {
  if (!input) return true;
  if (!files.length) { input.value = ''; return true; }
  if (typeof DataTransfer === 'undefined') return false;
  try { const transfer = new DataTransfer(); for (const file of files) transfer.items.add(file); input.files = transfer.files; return true; }
  catch { return false; }
}
