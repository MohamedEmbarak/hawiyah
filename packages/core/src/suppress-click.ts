import { createCleanup } from './cleanup.js';

/** A browser sends the click when the finger is lifted. One that comes later belongs to another press. */
export const CLICK_WAIT = 400;

/**
 * Stops the one click that the browser still sends for a press that has just ended: after a swipe or a long press the reader
 * does not mean it. It is caught before it reaches the application. The next press or key works as always, and so does a
 * click that a script makes. With `menu` the context menu stays closed too, which Windows opens when the finger is lifted.
 * The wait ends by itself; the returned function ends it earlier.
 */
export function suppressClick(view: Window, menu = false): () => void {
  const scope = createCleanup();
  scope.listen(view, 'click', event => {
    // `detail` counts the presses. The click of a script or a key has none.
    if (!(event as MouseEvent).detail) return;
    event.preventDefault(); event.stopImmediatePropagation(); scope.destroy();
  }, true);
  if (menu) scope.listen(view, 'contextmenu', event => event.preventDefault(), true);
  for (const type of ['pointerdown', 'keydown']) scope.listen(view, type, scope.destroy, true);
  const timer = view.setTimeout(scope.destroy, CLICK_WAIT); scope.add(() => view.clearTimeout(timer));
  return scope.destroy;
}
