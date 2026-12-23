import { createHoverTimer } from './hover-timer.js';
import { openInTopLayer, placePanel, watchCloseRequest, type PanelPlacement } from './panel.js';

/** Marks a bubble that this function shows. Without the mark the stylesheet shows it by itself. */
const BOUND = 'data-hw-bound';

/**
 * Shows the name of a control that is an icon alone, in a bubble that belongs to the control: `bubble` is a hidden child of
 * the control, or of the label around a radio button. Where the control has the same words as its name, the bubble also has
 * `aria-hidden="true"`. When it opens and closes is the rule of `createHoverTimer`, and Escape closes the bubble alone.
 * `getPlacement` is asked each time it opens. The text of the bubble may change while it shows.
 */
export function bindTooltipBubble(bubble: HTMLElement, getPlacement: () => PanelPlacement | undefined = () => undefined): { destroy(): void } {
  const control = bubble.parentElement;
  if (!control) return { destroy() {} };
  let hide: (() => void) | undefined;
  const show = (): void => {
    bubble.hidden = false;
    const leaveTopLayer = openInTopLayer(bubble);
    const stopPlacing = placePanel(bubble, control, { placement: getPlacement() ?? 'top', align: 'center' });
    const stopWatching = watchCloseRequest(bubble, () => timer.close(), { gesture: false });
    hide = () => { hide = undefined; stopWatching(); stopPlacing(); leaveTopLayer(); bubble.hidden = true; };
  };
  const timer = createHoverTimer(bubble.ownerDocument, { openDelay: 300, closeDelay: 120, longPress: control.localName === 'label', onChange: open => { if (open) show(); else hide?.(); } });
  timer.bind(control);
  bubble.setAttribute(BOUND, '');
  return { destroy() { timer.destroy(); hide?.(); bubble.removeAttribute(BOUND); } };
}
