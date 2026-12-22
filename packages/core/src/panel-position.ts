/** Space kept between an open panel and the viewport edge, in pixels. */
const GUTTER = 8;

/** Keeps an open panel inside the viewport. The panel is a child of the positioned root that carries `data-align`.
 * The horizontal shift is measured now and again when the window is resized, and written to `--hw-panel-shift`,
 * which the stylesheet applies as `translate`. Call it once the panel is visible, never while rendering; the
 * returned function stops it and removes the shift.
 *
 * `placePanel` in panel.ts takes its place: it also chooses the side and works in the top layer. No new caller. */
export function keepPanelInView(panel: HTMLElement): () => void {
  const page = panel.ownerDocument.documentElement;
  const view = panel.ownerDocument.defaultView;
  const tidy = () => { if (!panel.getAttribute('style')) panel.removeAttribute('style'); };
  const clear = () => { panel.style.removeProperty('--hw-panel-shift'); tidy(); };
  /** Where the stylesheet puts the panel without a shift. Browsers keep the space that a panel once took in a line of
   * text as scrollable, also after it has moved, so it is never laid out there: its width is measured outside the line. */
  const natural = (root: HTMLElement, rtl: boolean) => {
    const { position } = panel.style;
    panel.style.position = 'fixed';
    const { width } = panel.getBoundingClientRect(); const box = root.getBoundingClientRect();
    panel.style.position = position; tidy();
    const left = (root.dataset.align === 'end') === rtl ? box.left : box.right - width;
    return { left, right: left + width };
  };
  const place = () => {
    clear();
    const root = panel.parentElement;
    const rtl = view?.getComputedStyle(panel).direction === 'rtl';
    // A panel that makes the page scroll brings a scroll bar, which moves everything: then once more.
    for (let pass = 0; root && pass < 2; pass += 1) {
      const width = page.clientWidth; const { left, right } = natural(root, rtl);
      if (!width || right <= left) return;
      const fromLeft = GUTTER - left; const fromRight = width - GUTTER - right;
      // A panel wider than the viewport keeps its inline-start edge visible.
      const shift = rtl ? Math.min(Math.max(0, fromLeft), fromRight) : Math.max(Math.min(0, fromRight), fromLeft);
      if (shift) panel.style.setProperty('--hw-panel-shift', `${shift}px`); else clear();
      if (page.clientWidth === width) return;
    }
  };
  place();
  view?.addEventListener('resize', place);
  return () => { view?.removeEventListener('resize', place); clear(); };
}
