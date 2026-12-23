import { getView, isRecent } from './browser-view.js';
import { createCleanup, type CleanupScope } from './cleanup.js';
import { CLICK_WAIT, suppressClick } from './suppress-click.js';

/** Within this time after one has closed, the next one opens without its delay: the reader looks through a row of buttons. */
const WARM = 400;
/** How long a finger rests on a button, and how far it may slip, in milliseconds and pixels. */
const LONG_PRESS = 500;
const LONG_PRESS_SLIP = 10;
/** On a link and on text the browser answers a long press itself, with a new tab or a selection. */
const BUTTON = 'button, input:is([type="button"], [type="submit"], [type="reset"]), [role="button"]:not(a[href])';

export interface HoverTimerOptions {
  /** Milliseconds that a mouse or a pen rests on the trigger before it opens. Read each time, so a getter may answer. */
  openDelay: number;
  /** Milliseconds after which it closes when the pointer has left both the trigger and what it opened. */
  closeDelay: number;
  onChange(open: boolean): void;
  /** `tooltip` also opens with the keyboard focus and with a long press, and closes when the trigger is pressed. `panel`
   * opens for a resting pointer only, and stays while the focus is in it. Of each kind one is open in a document. Default
   * `tooltip`. */
  kind?: 'tooltip' | 'panel';
  /** A finger that rests on the trigger opens a tooltip although it is no button, such as a label that holds only an icon. */
  longPress?: boolean;
}
export interface HoverTimer {
  /** Whether it is open through this timer. */
  readonly open: boolean;
  /** Listens to a trigger and to what it opens, in place of those of an earlier call. Returns what ends it. */
  bind(trigger: HTMLElement, panel?: HTMLElement | null): () => void;
  /** Opens or closes at once and reports it when that is a change. */
  show(): void;
  close(): void;
  /** Hands the open one over to the component without a report: from now on the timer does not close it. Returns whether
   * there was one, so the first press on the trigger of a panel that opened by hovering can keep it open. */
  release(): boolean;
  /** Ends it without a report. */
  destroy(): void;
}

interface HoverRecord { open?: { close(): void } | undefined; closedAt: number }
const records = { tooltip: new WeakMap<Document, HoverRecord>(), panel: new WeakMap<Document, HoverRecord>() };

function recordOf(document: Document, kind: 'tooltip' | 'panel'): HoverRecord {
  let record = records[kind].get(document);
  if (!record) records[kind].set(document, record = { closedAt: -Infinity });
  return record;
}

/** Without the selector every focus counts, so that a keyboard user misses nothing. */
function isFocusVisible(element: Element): boolean {
  try { return element.matches(':focus-visible'); } catch { return true; }
}

/**
 * Decides when a tooltip, or a panel that opens by hovering, opens and closes. The component shows it.
 *
 * - A mouse or a pen opens it after `openDelay`, or at once while another one is open or has just closed; opening one closes
 *   the other. It closes `closeDelay` after the pointer has left the trigger and the panel.
 * - The keyboard opens a tooltip as soon as the trigger has the visible focus, and closes it when the focus leaves.
 * - A press on the trigger closes a tooltip. It stays closed until the pointer has left or the focus has moved. The click
 *   that the browser makes on the radio button which an arrow key has reached is no press.
 * - A finger opens a tooltip by resting on a button, or on a trigger with `longPress`, for half a second. It then stays until
 *   the next touch, a scroll, or the end of the dialog around it, and the click that follows this one press is held back.
 * - While the trigger has `aria-expanded="true"` nothing opens over its menu or panel.
 *
 * Escape and a press elsewhere come from `watchCloseRequest` and `observeOutsidePress`, which call `close()`.
 */
export function createHoverTimer(document: Document, options: HoverTimerOptions): HoverTimer {
  const view = getView(document); const kind = options.kind ?? 'tooltip';
  if (!view) return { open: false, bind: () => () => {}, show() {}, close() {}, release: () => false, destroy() {} };
  const record = recordOf(document, kind);
  let open = false; let timer: number | undefined; let bound: CleanupScope | undefined;
  let trigger: HTMLElement | undefined; let panel: HTMLElement | null | undefined;
  /** Where the pointer is, whether the keyboard focus holds a tooltip open, and until when a focus belongs to a press. */
  let overTrigger = false; let overPanel = false; let focused = false; let pressedUntil = -Infinity;
  let whileOpen: CleanupScope | undefined; let finger: CleanupScope | undefined; let endClickWait: (() => void) | undefined;

  const isExpanded = () => trigger?.getAttribute('aria-expanded') === 'true';
  const stopWaiting = () => { view.clearTimeout(timer); timer = undefined; };
  const wait = (delay: number, task: () => void) => { stopWaiting(); timer = view.setTimeout(() => { timer = undefined; task(); }, delay); };
  const forget = () => { open = false; whileOpen?.destroy(); whileOpen = undefined; if (record.open === self) record.open = undefined; };
  const change = (next: boolean, byTouch = false) => {
    stopWaiting();
    if (open === next) return;
    if (next) {
      const other = record.open; record.open = self; open = true; other?.close();
      const around = (event: Event) => { if ((event.target as Node).contains(trigger ?? null)) change(false); };
      whileOpen = createCleanup();
      whileOpen.listen(document, 'close', event => { if (!(event.target as HTMLDialogElement).open) around(event); }, true);
      if (byTouch) {
        whileOpen.listen(document, 'pointerdown', self.close, true);
        whileOpen.listen(document, 'scroll', around, { capture: true, passive: true });
      }
    } else { forget(); focused = false; record.closedAt = view.performance.now(); }
    options.onChange(next);
  };
  const self = { close: () => change(false) };

  /** The pointer or the focus has gone. What still has one of them stays open. */
  const left = () => {
    stopWaiting();
    const holdsFocus = kind === 'tooltip' ? focused : Boolean(panel?.contains(document.activeElement));
    if (open && !overTrigger && !overPanel && !holdsFocus) wait(options.closeDelay, self.close);
  };

  const longPress = (down: PointerEvent, button: HTMLElement) => {
    finger?.destroy(); finger = createCleanup();
    const press = finger; let shown = false;
    const listen = (type: string, handler: (event: PointerEvent, own: boolean) => void) => press.listen(document, type, event => handler(event as PointerEvent, (event as PointerEvent).pointerId === down.pointerId), true);
    const delay = view.setTimeout(() => { if (!isExpanded()) { shown = true; change(true, true); } }, LONG_PRESS);
    press.add(() => view.clearTimeout(delay));
    // A menu for the area around the button stays closed: this long press asks for the name of the button.
    press.listen(button, 'contextmenu', event => event.preventDefault());
    listen('pointermove', (event, own) => { if (own && !shown && Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) >= LONG_PRESS_SLIP) press.destroy(); });
    listen('pointerup', (_, own) => { if (own) { press.destroy(); if (shown) endClickWait = suppressClick(view, true); } });
    listen('pointercancel', (_, own) => { if (own) press.destroy(); });
    listen('pointerdown', (_, own) => { if (!own) press.destroy(); });
  };

  const bind = (nextTrigger: HTMLElement, nextPanel?: HTMLElement | null) => {
    bound?.destroy(); const scope = bound = createCleanup();
    const button = trigger = nextTrigger; panel = nextPanel;
    const listen = (target: HTMLElement, type: string, handler: (event: PointerEvent) => void) => scope.listen(target, type, event => handler(event as PointerEvent));
    const hover = (target: HTMLElement, type: string, handler: () => void) => listen(target, type, event => { if (event.pointerType !== 'touch') handler(); });
    hover(button, 'pointerenter', () => {
      overTrigger = true; stopWaiting();
      if (open || isExpanded()) return;
      if (record.open || isRecent(view, record.closedAt, WARM)) change(true); else wait(options.openDelay, () => { if (!isExpanded()) change(true); });
    });
    hover(button, 'pointerleave', () => { overTrigger = false; pressedUntil = -Infinity; left(); });
    if (kind === 'panel') scope.listen(button, 'pointerdown', () => { if (!open) stopWaiting(); });
    else {
      // A press can bring the focus, which then opens nothing. Without a new focus or a new pointer it stays closed.
      listen(button, 'pointerdown', event => {
        pressedUntil = Infinity;
        if (event.pointerType !== 'touch') change(false); else if (options.longPress || button.matches(BUTTON)) longPress(event, button);
      });
      // The focus and the click of a tap come after the finger. One that has slipped off the trigger brings neither.
      scope.listen(button, 'pointerup', () => { pressedUntil = view.performance.now() + CLICK_WAIT; });
      scope.listen(button, 'pointercancel', () => { pressedUntil = -Infinity; });
      scope.listen(button, 'click', event => { pressedUntil = -Infinity; if ((event as MouseEvent).detail || !(event.target as Element).matches('input[type="radio"]')) change(false); });
      scope.listen(button, 'focusin', event => { if (view.performance.now() >= pressedUntil && !isExpanded() && isFocusVisible(event.target as Element)) { change(true); focused = true; } });
      scope.listen(button, 'focusout', event => {
        if (button.contains((event as FocusEvent).relatedTarget as Node | null)) return;
        focused = false; pressedUntil = -Infinity; if (!overTrigger && !overPanel) change(false);
      });
    }
    if (nextPanel) {
      hover(nextPanel, 'pointerenter', () => { overPanel = true; stopWaiting(); });
      hover(nextPanel, 'pointerleave', () => { overPanel = false; left(); });
      if (kind === 'panel') scope.listen(nextPanel, 'focusout', event => { if (!nextPanel.contains((event as FocusEvent).relatedTarget as Node | null)) left(); });
    }
    scope.add(() => { stopWaiting(); finger?.destroy(); overTrigger = false; overPanel = false; focused = false; pressedUntil = -Infinity; });
    return scope.destroy;
  };

  return {
    get open() { return open; },
    bind,
    show() { change(true); },
    close() { change(false); },
    release() { stopWaiting(); const wasOpen = open; forget(); return wasOpen; },
    destroy() { bound?.destroy(); stopWaiting(); endClickWait?.(); forget(); },
  };
}
