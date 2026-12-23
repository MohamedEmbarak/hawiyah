import type { Fixture } from './support';

export default {
  vanilla: '<details class="hw-filter-group" open><summary class="hw-filter-group-summary">Status</summary><div class="hw-filter-group-content">Fields</div></details>',
  react: ({ FilterGroup }, h) => [h(FilterGroup, { label: 'Status' }, 'Fields')],
  vue: ({ FilterGroup }, h) => [h(FilterGroup, { label: 'Status' }, () => 'Fields')],
  angular: '<hw-filter-group label="Status">Fields</hw-filter-group>',
} satisfies Fixture;
