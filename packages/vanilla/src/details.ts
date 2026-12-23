import { createAccordionMotion, isDisabled } from '@hawiyah/core/internal';
import type { AccordionMotion, CleanupScope } from '@hawiyah/core/internal';
import { watchDisabled } from './dom.js';

/** The authored `details` element of Accordion and Collapsible: the motion of core and the listeners that ask for a change.
 * `aria-disabled="true"` on its summary keeps the reader from opening or closing it. */
export function foldDetails(scope: CleanupScope, details: HTMLDetailsElement, subject: string, request: (open: boolean) => void): { motion: AccordionMotion; summary: HTMLElement; content: HTMLElement } {
  const summary = details.querySelector<HTMLElement>(':scope > summary');
  const contents = details.querySelectorAll<HTMLElement>(':scope > :not(summary)'), content = contents[0];
  if (!summary || !content || contents.length !== 1) throw new Error(`Hawiyah: ${subject} a summary and exactly one content wrapper.`);
  const motion = createAccordionMotion(details, content, request, { disabled: () => isDisabled(summary) });
  scope.add(() => motion.destroy());
  watchDisabled(scope, summary, () => motion.refresh());
  scope.listen(summary, 'click', event => {
    if ((event.target as Element).closest('a,button,input,select,textarea')) return;
    event.preventDefault(); if (!isDisabled(summary)) motion.request(!motion.open);
  });
  scope.listen(details, 'toggle', () => motion.nativeToggle());
  return { motion, summary, content };
}
