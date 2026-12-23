'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { afterMotion, keepPanelInView, restoreFocus } from '@hawiyah/core/internal';

/** Shifts the open panel back inside the viewport, before paint and on resize. */
export function usePanelInView(open: boolean, align: 'start' | 'end') {
  const panel = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => open && panel.current ? keepPanelInView(panel.current) : undefined, [open, align]);
  return panel;
}
/** Focus that is inside the panel when it closes returns to the trigger, whoever closed it: a key, or a control of the content through
 * the state of the application. The function it returns precedes a close with which the reader goes elsewhere: a press outside, Tab. */
export function useFocusReturn(open: boolean, panel: RefObject<HTMLElement | null>, trigger: () => HTMLElement | null | undefined) {
  const shown = useRef(open); const leaving = useRef(false);
  useLayoutEffect(() => {
    if (shown.current && !open && !leaving.current && panel.current?.contains(panel.current.ownerDocument.activeElement)) restoreFocus(trigger());
    shown.current = open; leaving.current = false;
  });
  return () => { leaving.current = true; };
}
/** Calls `done` with the state that was reached when the movement of opening or closing the panel has ended. */
export function usePanelMotion(panel: RefObject<HTMLElement | null>, open: boolean, done: (open: boolean) => void) {
  const latest = useRef(done); useLayoutEffect(() => { latest.current = done; });
  // A panel that has never been open has not closed.
  const followed = useRef(false);
  useEffect(() => {
    if (!open && !followed.current) return;
    followed.current = open; return afterMotion(panel.current!, () => latest.current(open));
  }, [open]);
}
