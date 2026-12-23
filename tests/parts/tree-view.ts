import type { Fixture } from './support';

const items = [{ id: 'a', label: 'Documents', children: [{ id: 'b', label: 'Form' }] }, { id: 'c', label: 'Messages', disabled: true }];

export default {
  apart: { 'data-node': 'Angular finds its items by it' },
  vanilla: `<ul class="hw-tree-view" data-hw="tree-view" aria-label="Folders" data-hw-expand-label="Open {label}" data-hw-collapse-label="Close {label}"><li class="hw-tree-item" role="treeitem" aria-level="1" aria-expanded="true" data-hw-value="a"><button class="hw-tree-toggle" type="button" data-hw-tree-toggle><span class="hw-icon" data-icon="minus-sign" data-size="sm" aria-hidden="true"></span></button><span data-hw-tree-label>Documents</span></li>
    <li class="hw-tree-item" role="treeitem" aria-level="2" aria-selected="true" data-hw-value="b"><span data-hw-tree-label>Form</span></li><li class="hw-tree-item" role="treeitem" aria-level="1" aria-disabled="true" data-hw-value="c"><span data-hw-tree-label>Messages</span></li></ul>`,
  react: ({ TreeView }, h) => [h(TreeView, { label: 'Folders', getExpandLabel: 'Open {label}', getCollapseLabel: 'Close {label}', items, defaultExpanded: ['a'], defaultValue: 'b' })],
  vue: ({ TreeView }, h) => [h(TreeView, { label: 'Folders', getExpandLabel: 'Open {label}', getCollapseLabel: 'Close {label}', items, defaultExpanded: ['a'], defaultValue: 'b' })],
  angular: `<hw-tree-view label="Folders" getExpandLabel="Open {label}" getCollapseLabel="Close {label}" [items]="items" [expanded]="['a']" value="b" />`,
  state: { items },
} satisfies Fixture;
