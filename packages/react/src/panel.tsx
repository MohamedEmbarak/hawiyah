'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { afterMotion, keepPanelInView } from '@hawiyah/core/internal';

/** Shifts the open panel back inside the viewport, before paint and on resize. */
export function usePanelInView(open: boolean, align: 'start' | 'end') {
  const panel = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => open && panel.current ? keepPanelInView(panel.current) : undefined, [open, align]);
  return panel;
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
