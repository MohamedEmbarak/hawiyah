import { afterEach } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import type { App } from 'vue';
import { TreeView } from '../src/index.js';
import { openBranches, testUnavailableTreeItems, treeItems } from '../../core/test/fixtures/unavailable-tree-items.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });

testUnavailableTreeItems(async ({ disabled = false }) => {
  const container = document.createElement('div'), chosen: string[] = [], opened: string[][] = []; document.body.append(container);
  const app = createApp({ render: () => h(TreeView, { label: 'Files', items: treeItems, defaultExpanded: openBranches, disabled, getExpandLabel: 'Open {label}', getCollapseLabel: 'Close {label}', 'onUpdate:modelValue': (value: string) => { chosen.push(value); }, 'onUpdate:expanded': (value: string[]) => { opened.push(value); } }) }); apps.push(app); app.mount(container);
  return { container, chosen, opened, run: async step => { step(); await nextTick(); await nextTick(); } };
});
