import type { Fixture } from './support';

const texts = { label: 'Filter requests', filterLabel: 'Filter', getActiveMessage: '{count} applied', applyLabel: 'Apply', clearLabel: 'Clear' };

export default {
  vanilla: `<form class="hw-filter-panel" data-hw="filter-panel" data-open="true" aria-label="Filter requests"><button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>Filter <span class="hw-filter-panel-count">2 applied</span></button>
    <div class="hw-filter-panel-content">Fields<div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">Apply</button><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>Clear</button></div></div></form>`,
  react: ({ FilterPanel }, h) => [h(FilterPanel, { ...texts, activeCount: 2, defaultOpen: true, onClear: () => {} }, 'Fields')],
  vue: ({ FilterPanel }, h) => [h(FilterPanel, { ...texts, activeCount: 2, defaultOpen: true, onClear: () => {} }, () => 'Fields')],
  angular: '<hw-filter-panel label="Filter requests" filterLabel="Filter" getActiveMessage="{count} applied" applyLabel="Apply" clearLabel="Clear" [activeCount]="2" open (cleared)="(0)">Fields</hw-filter-panel>',
} satisfies Fixture;
