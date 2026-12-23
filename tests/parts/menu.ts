import type { Fixture } from './support';

const items = [{ value: 'a', label: 'Edit' }, { value: 'b', label: 'Print', disabled: true }, { value: 'c', label: 'History', href: '/c' }, { value: 'd', label: 'Archive', href: '/d', disabled: true }];

export default {
  vanilla: `<div class="hw-menu" data-hw="menu" data-align="end"><button class="hw-button" type="button" data-variant="secondary" data-size="md" data-hw-trigger aria-expanded="true">Actions</button><div class="hw-menu-content" role="menu" aria-label="Actions" data-hw-panel>
    <button class="hw-menu-item" type="button" role="menuitem" data-hw-value="a">Edit</button><button class="hw-menu-item" type="button" role="menuitem" data-hw-value="b" disabled>Print</button><a class="hw-menu-item" role="menuitem" href="/c" data-hw-value="c">History</a><a class="hw-menu-item" role="menuitem" aria-disabled="true" data-hw-value="d">Archive</a></div></div>`,
  react: ({ Button, Menu }, h) => [h(Menu, { label: 'Actions', align: 'end', defaultOpen: true, items, trigger: h(Button, { variant: 'secondary' }, 'Actions') })],
  vue: ({ Menu }, h) => [h(Menu, { label: 'Actions', align: 'end', defaultOpen: true, items, triggerLabel: 'Actions' })],
  angular: '<hw-menu label="Actions" align="end" open [items]="items" triggerLabel="Actions" />',
  state: { items },
} satisfies Fixture;
