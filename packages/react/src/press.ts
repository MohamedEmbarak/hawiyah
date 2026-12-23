'use client';
import { useEffect } from 'react';
import type { MouseEventHandler } from 'react';
import { announce } from '@hawiyah/core';
import { prepareAnnouncer } from '@hawiyah/core/internal';
import { sharedText, text } from './shared.js';

/** The rule of a press for every button of the package. A button that is loading, or unavailable and still in the tab order,
 * is not disabled for the browser, so its presses are stopped here: on the way down, before a handler, a form or a router
 * hears of them. Enter in a field submits through a click on the submit button and is stopped with it. */
export function guardPress<T extends Element>(blocked: boolean, handler: MouseEventHandler<T> | undefined): MouseEventHandler<T> | undefined {
  return blocked ? event => { event.preventDefault(); event.stopPropagation(); } : handler;
}

/** Says `loadingMessage` once when `component` starts to load. The message is heard only: the content of a button is its name. */
export function useLoadingMessage(component: string, loading: boolean, loadingMessage: string | undefined): void {
  const ready = Boolean(sharedText(component, 'loadingMessage', loadingMessage));
  const message = loading ? text(component, 'loadingMessage', loadingMessage, 'loading is true') : undefined;
  useEffect(() => { if (ready) prepareAnnouncer(); }, [ready]);
  useEffect(() => { if (loading && message) announce(message); }, [loading]);
}
