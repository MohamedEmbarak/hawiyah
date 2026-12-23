import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach } from 'vitest';
import { TreeView } from './src/index.js';
import { openBranches, testUnavailableTreeItems, treeItems } from '../core/test/fixtures/unavailable-tree-items.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];
afterEach(() => { for (const root of roots.splice(0)) act(() => root.unmount()); document.body.replaceChildren(); });

testUnavailableTreeItems(async ({ disabled }) => {
  const container = document.createElement('div'), root = createRoot(container), chosen: string[] = [], opened: string[][] = []; document.body.append(container); roots.push(root);
  await act(() => root.render(<TreeView label="Files" items={treeItems} defaultExpanded={openBranches} disabled={disabled} getExpandLabel="Open {label}" getCollapseLabel="Close {label}" onValueChange={value => { chosen.push(value); }} onExpandedChange={value => { opened.push(value); }} />));
  return { container, chosen, opened, run: async step => { await act(async () => { step(); }); } };
});
