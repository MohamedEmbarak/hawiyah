/** Space kept between an open panel and the viewport edge, in pixels. */
const GUTTER = 8;

/** Keeps an open panel inside the viewport. The horizontal shift is measured now and again when the window
 * is resized, and written to `--hw-panel-shift`, which the stylesheet applies as `translate`. Call it once the
 * panel is visible, never while rendering; the returned function stops it and removes the shift. */
export function keepPanelInView(panel: HTMLElement): () => void {
  const view = panel.ownerDocument.defaultView;
  const clear = () => {
    panel.style.removeProperty('--hw-panel-shift');
    if (!panel.getAttribute('style')) panel.removeAttribute('style');
  };
  const place = () => {
    clear();
    const width = panel.ownerDocument.documentElement.clientWidth;
    const { left, right } = panel.getBoundingClientRect();
    if (!width || right <= left) return;
    const fromLeft = GUTTER - left; const fromRight = width - GUTTER - right;
    // A panel wider than the viewport keeps its inline-start edge visible.
    const shift = view?.getComputedStyle(panel).direction === 'rtl' ? Math.min(Math.max(0, fromLeft), fromRight) : Math.max(Math.min(0, fromRight), fromLeft);
    if (shift) panel.style.setProperty('--hw-panel-shift', `${shift}px`);
  };
  place();
  view?.addEventListener('resize', place);
  return () => { view?.removeEventListener('resize', place); clear(); };
}
