import { afterEach, expect, it } from 'vitest';
import { createTreeView } from '../src/index.js';
import { openBranches, testUnavailableTreeItems, treeItems } from '../../core/test/fixtures/unavailable-tree-items.js';
import type { TreeGiven } from '../../core/test/fixtures/unavailable-tree-items.js';

const ends: Array<() => void> = [];
afterEach(() => { for (const end of ends.splice(0)) end(); document.body.replaceChildren(); });

const rows = (nodes: readonly TreeGiven[], level = 1): string => nodes.map(({ id, label, disabled, children }) => `<li class="hw-tree-item" role="treeitem" data-hw-value="${id}" aria-level="${level}"${disabled ? ' aria-disabled="true"' : ''}>${children ? `<button class="hw-tree-toggle" type="button" data-hw-tree-toggle${disabled ? ' disabled' : ''}></button>` : ''}<span data-hw-tree-label>${label}</span></li>${children ? rows(children, level + 1) : ''}`).join('');
function setup(disabled = false) {
  const container = document.createElement('div'), chosen: string[] = [], opened: string[][] = []; container.innerHTML = `<ul class="hw-tree-view" data-hw="tree-view" role="tree" aria-label="Files"${disabled ? ' aria-disabled="true"' : ''}>${rows(treeItems)}</ul>`; document.body.append(container);
  const controller = createTreeView(container.querySelector<HTMLElement>('ul')!, { expanded: openBranches, getExpandLabel: 'Open {label}', getCollapseLabel: 'Close {label}', onValueChange: value => { chosen.push(value); }, onExpandedChange: value => { opened.push(value); } }); ends.push(controller.destroy);
  return { container, chosen, opened, controller };
}

testUnavailableTreeItems(async ({ disabled }) => ({ ...setup(disabled), run: async step => { step(); await Promise.resolve(); } }));

it('[tabs-disabled-focusable] focus() of the controller goes to an unavailable item, and select() and toggle() refuse it', () => {
  const { container, controller, chosen, opened } = setup(), item = container.querySelector<HTMLElement>('[data-hw-value="archive"]')!; controller.focus('archive'); expect(document.activeElement).toBe(item); expect(item.tabIndex).toBe(0);
  controller.select('archive'); controller.toggle('archive'); expect([controller.value, controller.expanded, chosen, opened]).toEqual(['', openBranches, [], []]);
});
