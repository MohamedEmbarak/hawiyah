import { afterEach, expect, it } from 'vitest';
import { createApp, h, nextTick, shallowRef, type App } from 'vue';
import { collapsibleCases, collapsibleText, type CollapsibleProps } from '../../core/test/fixtures/collapsible.js';
import { Collapsible } from '../src/index.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
const mount = (render: () => unknown) => { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); return container; };

collapsibleCases(async props => {
  const changes: boolean[] = [], current = shallowRef<CollapsibleProps>(props);
  const container = mount(() => h(Collapsible, { label: collapsibleText.label, ...current.value, 'onUpdate:open': (open: boolean) => { changes.push(open); if (current.value.open !== undefined) current.value = { ...current.value, open }; } }, () => collapsibleText.content));
  return { root: container.querySelector('details')!, changes, act: async run => { run(); await nextTick(); await nextTick(); }, update: async next => { current.value = { ...current.value, ...next }; await nextTick(); } };
});

it('[collapsible-motion] two parts of one native name: opening one closes the other, and each reports its own change', async () => {
  const changes: string[] = [], names = shallowRef(['a', 'a']);
  const container = mount(() => names.value.map((name, index) => h(Collapsible, { key: index, name, label: `Part ${index}`, 'onUpdate:open': (open: boolean) => { changes.push(`${index} ${open}`); } }, () => 'Text')));
  const details = [...container.querySelectorAll('details')], press = async (index: number) => { details[index]!.querySelector('summary')!.click(); await nextTick(); await nextTick(); };
  await press(0); await press(1); expect(details.map(part => part.open)).toEqual([false, true]); expect(changes).toEqual(['0 true', '1 true', '0 false']);
  names.value = ['a', 'b']; await nextTick(); await press(0); expect(details.map(part => part.open)).toEqual([true, true]);
});
