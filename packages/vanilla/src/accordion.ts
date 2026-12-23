import { sameValue } from '@hawiyah/core';
import { createCleanup } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';
import { foldDetails } from './details.js';
import { emit } from './dom.js';

export interface AccordionOptions {
  onExpandedChange?: (expanded: string[]) => void;
}
export interface AccordionController {
  /** The values of the open items, in the order in which they were opened. */
  readonly expanded: string[];
  setExpanded(values: readonly string[]): void;
  destroy(): void;
}

/** Enhance existing details; the first content wrapper is animated without moving DOM. `aria-disabled="true"` on a summary
 * keeps the reader from opening or closing its item. */
export function createAccordion(root: HTMLElement, options: AccordionOptions = {}): AccordionController {
  const scope = createCleanup();
  const items = [...root.querySelectorAll<HTMLDetailsElement>(':scope > .hw-accordion-item')];
  const controllers = new Map<string, AccordionMotion>();
  // Items that share a native name form an exclusive group; the motion takes the attribute off, so it is read first.
  const groups = new Map<string, string | null>();
  let expanded: string[] = [];
  const setExpanded = (values: readonly string[]) => {
    const next: string[] = [];
    for (const value of values) if (controllers.has(value) && !next.includes(value) && !next.some(other => sameGroup(other, value))) next.push(value);
    if (scope.destroyed || sameValue(expanded, next)) return;
    expanded = next;
    for (const [value, motion] of controllers) motion.setOpen(next.includes(value));
    emit<'Accordion'>(root, { expanded: [...next] }); options.onExpandedChange?.([...next]);
  };
  const sameGroup = (a: string, b: string) => !!groups.get(a) && groups.get(a) === groups.get(b);
  try {
    items.forEach((details, index) => {
      const value = details.dataset.hwValue ?? String(index);
      if (controllers.has(value)) throw new Error('Hawiyah: accordion values must be unique.');
      groups.set(value, details.getAttribute('name'));
      if (details.open) expanded.push(value);
      // A peer that closes because this item opened is already out of `expanded`: one change, one report.
      controllers.set(value, foldDetails(scope, details, 'accordion items require', open => setExpanded(open
        ? [...expanded.filter(other => other !== value && !sameGroup(other, value)), value] : expanded.filter(other => other !== value))).motion);
    });
  } catch (error) { scope.destroy(); throw error; }
  return { get expanded() { return [...expanded]; }, setExpanded, destroy() { scope.destroy(); } };
}
