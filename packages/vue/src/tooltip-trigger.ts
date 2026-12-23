import type { Directive, InjectionKey } from 'vue';
import { bindTooltipBubble } from '@hawiyah/core/internal';
import type { PanelPlacement } from '@hawiyah/core/internal';

/** Provided by a Tooltip of the application to its trigger. A component that shows its name in a bubble of its own injects
 * it and then draws none, so that one tooltip shows. */
export const tooltipTriggerKey: InjectionKey<boolean> = Symbol('hawiyah-tooltip-trigger');

const running = new WeakMap<HTMLElement, { destroy(): void }>();
/** Runs the bubble in a control that is an icon alone while it is in the page (core bindTooltipBubble). The value returns
 * the side on which it is tried first. */
export const vTooltipBubble: Directive<HTMLElement, (() => PanelPlacement | undefined) | undefined> = {
  mounted(bubble, { value }) { running.set(bubble, bindTooltipBubble(bubble, value)); },
  beforeUnmount(bubble) { running.get(bubble)?.destroy(); running.delete(bubble); },
};
