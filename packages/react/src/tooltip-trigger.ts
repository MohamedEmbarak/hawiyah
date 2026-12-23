'use client';
import { createContext, useCallback, useRef } from 'react';
import type { RefCallback } from 'react';
import { bindTooltipBubble } from '@hawiyah/core/internal';
import type { PanelPlacement } from '@hawiyah/core/internal';

/** True inside the trigger of a Tooltip of the application. A component that shows its name in a bubble of its own reads it
 * and then draws none, so that one tooltip shows. */
export const TooltipTriggerContext = createContext(false);

/** The ref of the bubble inside a control that is an icon alone: it runs the bubble while it is in the page (core
 * bindTooltipBubble). */
export function useTooltipBubble(placement: PanelPlacement | undefined): RefCallback<HTMLElement> {
  const asked = useRef(placement); asked.current = placement;
  return useCallback((bubble: HTMLElement | null) => {
    if (!bubble) return;
    const binding = bindTooltipBubble(bubble, () => asked.current);
    return () => binding.destroy();
  }, []);
}
