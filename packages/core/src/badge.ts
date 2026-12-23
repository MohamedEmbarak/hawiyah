import { warnInDevelopment } from './text.js';

/** Development only: an icon says nothing to a reader who does not know it, so a badge always has words. */
export function checkBadgeText(component: string, badge: Element): void {
  if (!badge.textContent?.trim()) warnInDevelopment(`${component}\u0000text`, `Hawiyah: ${component} has an icon and no text. An icon alone says nothing to a reader who does not know it, and it is hidden from assistive technology: write the words beside it.`);
}

/** Whether a colour says something, as green, yellow, red and blue do. A word then says the same, for a reader who does not see
 * the colour or does not know it. */
export function toneHasMeaning(tone: string | undefined): boolean { return !!tone && tone !== 'neutral' && tone !== 'primary'; }
