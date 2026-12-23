import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it } from 'vitest';
import { collapsibleCases, collapsibleText, type CollapsibleProps } from '../core/test/fixtures/collapsible.js';
import { Collapsible } from './src/index.js';

const roots: Root[] = [];
afterEach(async () => { await act(async () => roots.splice(0).forEach(root => root.unmount())); document.body.replaceChildren(); });
const render = async () => { const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); roots.push(root); return { container, draw: (element: React.ReactNode) => act(async () => root.render(element)) }; };

collapsibleCases(async props => {
  const { container, draw } = await render(), changes: boolean[] = []; let current: CollapsibleProps = props;
  const show = () => draw(<Collapsible label={collapsibleText.label} {...current} onOpenChange={open => { changes.push(open); if (current.open !== undefined) { current = { ...current, open }; void show(); } }}>{collapsibleText.content}</Collapsible>);
  await show();
  return { root: container.querySelector('details')!, changes, act: run => act(async () => run()), update: next => { current = { ...current, ...next }; return show(); } };
});

it('[collapsible-motion] two parts of one native name: opening one closes the other, and each reports its own change', async () => {
  const { container, draw } = await render(), changes: string[] = []; const parts = (names: string[]) => names.map((name, index) => <Collapsible key={index} name={name} label={`Part ${index}`} onOpenChange={open => changes.push(`${index} ${open}`)}>Text</Collapsible>);
  await draw(parts(['a', 'a'])); const details = [...container.querySelectorAll('details')], press = (index: number) => act(async () => details[index]!.querySelector('summary')!.click());
  await press(0); await press(1); expect(details.map(part => part.open)).toEqual([false, true]); expect(changes).toEqual(['0 true', '1 true', '0 false']);
  await draw(parts(['a', 'b'])); await press(0); expect(details.map(part => part.open)).toEqual([true, true]);
});
