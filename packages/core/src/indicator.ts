import { requireText, hasText } from './text.js';

export interface IndicatorContent { count?: number | null; max?: number; showZero?: boolean; content?: string | null; dot?: boolean }
/** What an Indicator shows: a text, the empty text for a dot, or nothing (`undefined`). A text of the application stands in
 * place of the number, a number above the maximum is the maximum with a plus sign, and zero is nothing to tell unless the
 * application asks for it, also for a text and a dot that come with a count. */
export function getIndicatorText({ count, max = 99, showZero = false, content, dot = false }: IndicatorContent): string | undefined {
  if (count != null && !(count > 0 || (count === 0 && showZero))) return undefined;
  if (dot) return '';
  if (hasText(content)) return content!;
  return count == null ? undefined : count > max ? `${max}+` : String(count);
}

const controls = 'a, button, summary, [role="button"], [role="link"], [role="tab"], [role="option"], [role="treeitem"], [role^="menuitem"]';
/** Development only: a dot has no words, so it needs a label. On a control, and inside one, the name of the control says what
 * the dot means, because the words of the label would stand outside that name. */
export function checkIndicatorLabel(component: string, root: Element): void {
  if (!root.closest(controls) && !root.querySelector(controls)) requireText(component, 'label', undefined, 'dot is true and stands on no button or link');
}
