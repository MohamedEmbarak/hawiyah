import { announce } from '@hawiyah/core';
import { bindTooltipBubble, createCleanup, observeFormSubmit, prepareAnnouncer } from '@hawiyah/core/internal';
import type { PanelPlacement } from '@hawiyah/core/internal';
import { emit, remember, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';

export interface ButtonOptions {
  /** What a screen reader hears once when the button starts to load, such as "Sending your request"
   * (data-hw-loading-message). Required for a button that loads. */
  loadingMessage?: string;
  /** The button starts to load when it submits its form and nothing prevents that (data-hw-load-on-submit="true"), so that a
   * form which leads to a new page is sent once. It is not for a form whose answer is a file: the page then stays. */
  loadOnSubmit?: boolean;
  onLoadingChange?: (loading: boolean) => void;
  /** Of a button that is authored with `aria-pressed`: each press turns the state. */
  onPressedChange?: (pressed: boolean) => void;
}
export interface ButtonController {
  readonly loading: boolean;
  /** Starts or ends the loading state. Say how the operation ended with a Toast, an Alert or a new heading. */
  setLoading(loading: boolean): void;
  /** Whether a button that is authored with `aria-pressed` is pressed. */
  readonly pressed: boolean;
  setPressed(pressed: boolean): void;
  destroy(): void;
}

/** Whether the answer to the form replaces this page. A dialog form closes its dialog, another target leaves the page as it is. */
function leavesPage(form: HTMLFormElement, button: HTMLElement): boolean {
  const method = button.getAttribute('formmethod') ?? form.getAttribute('method') ?? '', target = button.getAttribute('formtarget') ?? form.getAttribute('target') ?? '';
  return method.toLowerCase() !== 'dialog' && ['', '_self', '_top', '_parent'].includes(target.toLowerCase());
}

/** Enhances an authored `.hw-button`. A press on it while it has aria-disabled="true", because it loads or is unavailable and
 * stays in the tab order, is stopped before a listener, the form or a link acts on it. Enter in a field submits through a
 * click on the submit button and is stopped with it. A `.hw-icon-button-tooltip` in it opens for the pointer, the keyboard
 * and a long press. */
export function createButton(root: HTMLElement, options: ButtonOptions = {}): ButtonController {
  const scope = createCleanup();
  const view = root.ownerDocument.defaultView;
  bindSettings(scope, root, 'Button');
  remember(scope, root, ['aria-busy', 'aria-disabled', 'aria-pressed']);
  const message = () => text(root, 'loadingMessage', options.loadingMessage);
  // A page can come from the server with a button that is loading.
  let loading = root.getAttribute('aria-busy') === 'true';
  let unavailable = loading ? null : root.getAttribute('aria-disabled');
  let submission: SubmitEvent | undefined; let submitted = false;
  const say = () => { const value = message(); if (requireText('Button', 'loadingMessage', value, 'loading is true')) announce(value!); };
  const setLoading = (next: boolean) => {
    if (scope.destroyed || next === loading) return;
    loading = next; submitted = false;
    if (next) {
      root.setAttribute('aria-busy', 'true');
      // A button that is unavailable natively stays so. Else it keeps the focus and its place in the tab order.
      if (!root.hasAttribute('disabled')) { unavailable = root.getAttribute('aria-disabled'); root.setAttribute('aria-disabled', 'true'); }
      say();
    } else {
      root.removeAttribute('aria-busy');
      if (unavailable === null) root.removeAttribute('aria-disabled'); else root.setAttribute('aria-disabled', unavailable);
    }
    emit<'Button'>(root, { loading }); options.onLoadingChange?.(loading);
  };
  // Whether a listener of the application prevented the submission is known once all of them have run.
  const settle = () => { const event = submission; submission = undefined; if (event && !event.defaultPrevented) { setLoading(true); submitted = true; } };
  scope.listen(root, 'click', event => {
    settle();
    if (loading || root.getAttribute('aria-disabled') === 'true') { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  const pressed = () => root.getAttribute('aria-pressed') === 'true';
  const setPressed = (next: boolean) => {
    if (scope.destroyed || !root.hasAttribute('aria-pressed') || next === pressed()) return;
    root.setAttribute('aria-pressed', String(next));
    emit<'Button'>(root, { pressed: next }); options.onPressedChange?.(next);
  };
  scope.listen(root, 'click', event => { if (!event.defaultPrevented) setPressed(!pressed()); });
  const bubble = root.querySelector<HTMLElement>(':scope > .hw-icon-button-tooltip');
  if (bubble) { const binding = bindTooltipBubble(bubble, () => bubble.dataset.placement as PanelPlacement | undefined); scope.add(() => binding.destroy()); }
  const loadsOnSubmit = () => options.loadOnSubmit ?? root.dataset.hwLoadOnSubmit === 'true';
  const submissions = observeFormSubmit(root, event => {
    if (!loadsOnSubmit() || event.submitter && event.submitter !== root || !leavesPage(event.target as HTMLFormElement, root)) return;
    submission = event; view?.setTimeout(settle, 0);
  });
  scope.add(() => submissions.destroy());
  // The browser can bring the page back from the history as it was left.
  if (view) scope.listen(view, 'pageshow', event => { if ((event as PageTransitionEvent).persisted && submitted) setLoading(false); });
  if (loading) say(); else if (loadsOnSubmit()) requireText('Button', 'loadingMessage', message(), 'loadOnSubmit is set');
  if (message()) prepareAnnouncer();
  return { get loading() { return loading; }, setLoading, get pressed() { return pressed(); }, setPressed, destroy: () => scope.destroy() };
}
