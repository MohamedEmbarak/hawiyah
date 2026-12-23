import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createRef, StrictMode, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { resetTextWarnings } from '@hawiyah/core';
import { Alert, Button, Link } from './src/index.js';
import { alertMarkup, alertShape } from '../core/test/fixtures/alert-markup.js';
import type { AlertCase } from '../core/test/fixtures/alert-markup.js';

// The ids are those of the other adapters. ALERT-01 to ALERT-03 stand in react.feedback-content.test.tsx.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root, warn: ReturnType<typeof vi.spyOn>;
const $ = <T extends Element = HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const render = (node: ReactNode) => act(async () => root.render(node));
const click = (element: Element) => act(async () => { (element as HTMLElement).focus(); (element as HTMLElement).click(); });
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); document.body.replaceChildren(); warn.mockRestore(); });

const details = <Link href="/status">Details</Link>, close = { onDismiss: () => undefined, closeLabel: 'Close' };
const cases: Record<AlertCase, ReactNode> = {
  plain: <Alert id="m"><p>Saved</p></Alert>,
  titled: <Alert id="m" tone="danger" title="Not sent"><p>Try again later.</p></Alert>,
  heading: <Alert id="m" tone="success" headingLevel={3} title={<>Request <bdi>HW-1024</bdi> was returned</>}><p>Add the missing page.</p></Alert>,
  word: <Alert id="m" tone="warning" toneLabel="Warning:" title="The service stops at 22:00" actions={false} />,
  'other icon': <Alert id="m" tone="neutral" variant="outline" icon="calendar-03"><p>Closed on Friday</p></Alert>,
  'no icon': <Alert id="m" tone="neutral" icon={false}><p>Closed on Friday</p></Alert>,
  actions: <Alert id="m" tone="danger" size="sm" actions={<><Button variant="secondary" size="sm">Try again</Button>{details}</>} {...close}><p>The list could not be loaded.</p></Alert>,
  page: <Alert id="m" tone="warning" placement="page" title="The service stops at 22:00" actions={details} {...close}><p>It opens again on Sunday.</p></Alert>,
  'page without a title': <Alert id="m" tone="neutral" placement="page" size="sm" icon={false} headingLevel={2} title=""><p>This service is new.</p></Alert>,
  'page with a name': <Alert id="m" placement="page" headingLevel={1} title="New opening hours" aria-label="Notice" />,
};
it.each(Object.keys(alertMarkup) as AlertCase[])('[ALERT-04] prints the markup of every adapter: %s', async name => {
  await render(cases[name]); expect(alertShape($('.hw-alert'))).toBe(alertShape(alertMarkup[name])); expect(warn).not.toHaveBeenCalled();
});

it('[ALERT-05] the title names a page notice by a generated id, on the server as in the browser, and the attributes of the application win', async () => {
  const node = <><Alert placement="page" title="First" /><Alert title="Second" /><Alert placement="page" title="Third" aria-labelledby="own" role="note" /><Alert placement="page" aria-labelledby="own" /></>;
  const html = renderToString(node), errors = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await act(async () => root.unmount()); container.innerHTML = html;
  await act(async () => { root = hydrateRoot(container, node, { onRecoverableError: errors }); });
  expect(errors).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
  const [first, second, third, last] = [...container.children], ids = [...container.querySelectorAll('.hw-alert-title')].map(title => title.id);
  expect(new Set(ids).size).toBe(3); expect(ids.every(id => id.endsWith('-title') && id.length > 6)).toBe(true);
  expect([first, second, third, last].map(alert => [alert!.getAttribute('role'), alert!.getAttribute('aria-labelledby')])).toEqual([['region', ids[0]], ['status', null], ['note', 'own'], ['region', 'own']]);
});

const Page = ({ focus = true, later = false, seen }: { focus?: boolean; later?: boolean; seen?: () => void }) => {
  const [shown, setShown] = useState(true), heading = useRef<HTMLHeadingElement>(null);
  const remove = () => { seen?.(); if (later) setTimeout(() => setShown(false), 30); else setShown(false); };
  return <section><h2 ref={heading}>Requests</h2>{shown && <Alert title="Saved" onDismiss={remove} closeLabel="Close" finalFocus={focus ? heading : undefined} actions={<Button size="sm" onClick={remove}>Undo</Button>} />}<input /></section>;
};
const settled = () => act(async () => { await new Promise(done => setTimeout(done, 60)); });
it.each([['at once', false], ['later', true]])('[ALERT-06] when the alert has gone after a press in it, %s, the focus goes to finalFocus', async (_, later) => {
  for (const name of ['.hw-alert-dismiss', '.hw-alert-actions button']) {
    const seen = vi.fn(); await render(<StrictMode key={name}><Page later={later} seen={seen} /></StrictMode>);
    await click($(name)); if (later) { expect($('.hw-alert')).not.toBeNull(); expect(document.activeElement).toBe($(name)); }
    await settled(); expect(seen).toHaveBeenCalledTimes(1); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('h2'));
    // The heading is no stop for Tab, and no longer focusable when the focus has moved on.
    expect($('h2').getAttribute('tabindex')).toBe('-1'); $('input').focus(); expect($('h2').hasAttribute('tabindex')).toBe(false);
  }
});
it('[ALERT-07] without finalFocus the application places the focus, and a focus that has moved on stays where it is', async () => {
  await render(<Page focus={false} />); await click($('.hw-alert-dismiss')); await settled(); expect(document.activeElement).toBe(document.body);
  await render(<Page key="later" later />); await click($('.hw-alert-dismiss')); $('input').focus(); await settled(); expect($('.hw-alert')).toBeNull(); expect(document.activeElement).toBe($('input'));
});
it('[ALERT-08] finalFocus takes an element, a ref or a function that is asked when the alert has gone, and the handler and the ref of the application stay', async () => {
  const outside = document.createElement('button'), ref = createRef<HTMLDivElement>(), capture = vi.fn(), asked = vi.fn(() => ref.current?.isConnected ? null : outside); document.body.append(outside);
  const Closing = ({ target }: { target: HTMLElement | (() => HTMLElement | null) }) => { const [shown, setShown] = useState(true); return shown ? <Alert ref={ref} onClickCapture={capture} onDismiss={() => { expect(asked).not.toHaveBeenCalled(); setShown(false); }} closeLabel="Close" finalFocus={target}>Saved</Alert> : null; };
  for (const target of [outside, asked]) { asked.mockClear(); await render(<Closing key={typeof target} target={target} />); expect(ref.current).toBe($('.hw-alert')); await click($('.hw-alert-dismiss')); await settled(); expect(document.activeElement).toBe(outside); outside.blur(); }
  expect(asked).toHaveBeenCalledTimes(1); expect(capture).toHaveBeenCalledTimes(2);
});
