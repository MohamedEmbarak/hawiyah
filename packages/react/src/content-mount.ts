'use client';
import { useState } from 'react';
import type { ContentMount } from '@hawiyah/core';
import { holdsContent, type ContentHistory } from '@hawiyah/core/internal';

/** Whether the content of an overlay is rendered, in the same commit that opens it, and what to call when a movement has ended:
 * content that is there only while the overlay is open stays until then. Content that is always there renders nothing again. */
export function useContentMount(mount: ContentMount = 'all', open: boolean): [present: boolean, ended: (open: boolean) => void] {
  const [history, setHistory] = useState<ContentHistory>(open ? 'shown' : 'new'); const later = mount !== 'all';
  if (later && open && history !== 'shown') setHistory('shown');
  return [holdsContent(mount, open, history), reached => { if (later && !reached) setHistory('left'); }];
}
