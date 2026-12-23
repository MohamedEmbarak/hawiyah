// @vitest-environment jsdom
// What only React has: its types, its refs and the events of the application. The cases that the four adapters share are in
// tests/button-parity.test.ts.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, createRef, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Button, ButtonGroup, IconButton } from './src/index.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); });
const render = (node: React.ReactNode) => act(async () => root.render(node));
const click = (element: Element, init: MouseEventInit = {}) => act(async () => { element.dispatchEvent(new MouseEvent(init.button ? 'auxclick' : 'click', { bubbles: true, cancelable: true, ...init })); });

it('[BUTTON-50] a ref is the native element of the form that is shown', async () => {
  const button = createRef<HTMLButtonElement>(), anchor = createRef<HTMLAnchorElement>(), icon = createRef<HTMLButtonElement>();
  await render(<><Button ref={button}>Save</Button><Button ref={anchor} href="/requests">Requests</Button><IconButton ref={icon} label="Search" icon="search-01" /></>);
  expect([button.current!.localName, anchor.current!.localName, icon.current!.localName]).toEqual(['button', 'a', 'button']); expect(anchor.current!.getAttribute('href')).toBe('/requests');
});

it('[BUTTON-51] a press that is stopped reaches no handler of the application, in the capture phase neither, and the middle button of a mouse opens no unavailable link', async () => {
  const heard: string[] = [], hear = (name: string) => () => { heard.push(name); };
  await render(<div onClickCapture={hear('around, capture')} onClick={hear('around')}><Button disabled focusableWhenDisabled onClickCapture={hear('capture')} onClick={hear('click')}>Send</Button><Button disabled href="/requests" onAuxClick={hear('aux')}>Requests</Button></div>);
  await click(host.querySelector('button')!); await click(host.querySelector('a')!, { button: 1 });
  // What stands around the button is asked before it, as with a native event.
  expect(heard).toEqual(['around, capture']);
});

it('[BUTTON-52] a click handler of the application can keep a toggle as it is', async () => {
  const changes = vi.fn(); await render(<Button variant="outline" defaultPressed={false} onPressedChange={changes} onClick={event => event.preventDefault()}>Bold</Button>);
  await click(host.querySelector('button')!); expect(changes).not.toHaveBeenCalled(); expect(host.querySelector('button')!.getAttribute('aria-pressed')).toBe('false');
});

it('[BUTTON-53] a button that turns into a link and back keeps no attribute of the other', async () => {
  await render(<Button type="submit" name="step">Next</Button>); await render(<Button href="/next" external externalLabel="opens in a new tab">Next</Button>);
  expect(host.innerHTML).toBe('<a href="/next" target="_blank" rel="noopener noreferrer" class="hw-button" data-variant="primary" data-size="md">Next<span class="hw-sr-only"> opens in a new tab</span></a>');
  await render(<Button>Next</Button>); expect(host.innerHTML).toBe('<button type="button" class="hw-button" data-variant="primary" data-size="md">Next</button>');
});

it('[BUTTON-GROUP-03] a change of the group reaches its buttons, and only a changed group renders them again', async () => {
  let renders = 0; const Count = () => { const count = useRef(0); count.current += 1; renders = count.current; return <Button>Count</Button>; }, count = <Count />;
  const group = (props: Partial<React.ComponentProps<typeof ButtonGroup>>) => <ButtonGroup label="Actions" {...props}>{count}<Button size="lg">Own</Button></ButtonGroup>;
  await render(group({})); await render(group({ size: 'sm', disabled: true })); const [first, own] = host.querySelectorAll('button');
  expect([first!.dataset.size, own!.dataset.size, first!.disabled, own!.disabled]).toEqual(['sm', 'lg', true, true]); await render(group({ size: 'sm', disabled: true, className: 'wide' })); expect(renders).toBe(1);
});

it('[BUTTON-54] the types tell a button from a link', () => {
  const fixture = resolve('packages/react/fixtures/button-types.tsx');
  const program = ts.createProgram([fixture], { strict: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], skipLibCheck: true, types: ['react'] });
  expect(ts.getPreEmitDiagnostics(program).map(({ file, start, messageText }) => `${file && start !== undefined ? file.getLineAndCharacterOfPosition(start).line + 1 : 0} ${ts.flattenDiagnosticMessageText(messageText, ' ').slice(0, 300)}`)).toEqual([]);
  expect(readFileSync(fixture, 'utf8').match(/{\/\* @ts-expect-error/g)).toHaveLength(9);
}, 240_000);
