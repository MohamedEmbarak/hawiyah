import type { InjectionKey, Ref } from 'vue';
import { bindTooltipBubble } from '@hawiyah/core/internal';
import type { PanelPlacement } from '@hawiyah/core/internal';
import { followElement } from './shared.js';

/** Provided by a Tooltip of the application to its trigger. A component that shows its name in a bubble of its own injects
 * it and then draws none, so that one tooltip shows. */
export const tooltipTriggerKey: InjectionKey<boolean> = Symbol('hawiyah-tooltip-trigger');

/** Runs the bubble inside a control that is an icon alone while it is in the page (core bindTooltipBubble). Called in setup. */
export function useTooltipBubble(bubble: Ref<HTMLElement | undefined>, placement: () => PanelPlacement | undefined): void {
  followElement(bubble, current => { const binding = bindTooltipBubble(current, placement); return () => binding.destroy(); });
}
