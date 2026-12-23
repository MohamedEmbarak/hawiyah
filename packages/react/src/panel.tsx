'use client';
import { useLayoutEffect, useRef } from 'react';
import { keepPanelInView } from '@hawiyah/core/internal';

/** Shifts the open panel back inside the viewport, before paint and on resize. */
export function usePanelInView(open: boolean, align: 'start' | 'end') {
  const panel = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => open && panel.current ? keepPanelInView(panel.current) : undefined, [open, align]);
  return panel;
}
