import { createCleanup } from '@hawiyah/core/internal';
import { foldDetails } from './details.js';
import { emit, ensureId, focusOn, remember } from './dom.js';

export interface CollapsibleOptions {
  onOpenChange?: (open: boolean) => void;
}
export interface CollapsibleController {
  readonly open: boolean;
  setOpen(open: boolean): void;
  /** Moves the focus to the summary. */
  focus(options?: FocusOptions): void;
  destroy(): void;
}

/** Enhances an authored details.hw-collapsible, whose summary is followed by one content wrapper. `aria-disabled="true"` on
 * the summary keeps the reader from opening or closing it. */
export function createCollapsible(details: HTMLDetailsElement, options: CollapsibleOptions = {}): CollapsibleController {
  const scope = createCleanup();
  const { motion, summary, content } = foldDetails(scope, details, 'a collapsible part requires', open => setOpen(open));
  const setOpen = (open: boolean) => {
    if (scope.destroyed || open === motion.open) return;
    motion.setOpen(open); emit<'Collapsible'>(details, { open }); options.onOpenChange?.(open);
  };
  if (!summary.hasAttribute('aria-controls')) { remember(scope, summary, ['aria-controls']); summary.setAttribute('aria-controls', ensureId(scope, content, 'collapsible')); }
  return { get open() { return motion.open; }, setOpen, focus: focusOn(scope, () => summary), destroy: () => scope.destroy() };
}
