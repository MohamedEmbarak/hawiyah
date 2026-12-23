import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-applied-filters" data-hw="applied-filters" role="group" aria-label="Applied"><span class="hw-chip" data-tone="neutral" data-hw-value="a">Riyadh<button type="button" aria-label="Remove Riyadh"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></div>',
  react: ({ AppliedFilters }, h) => [h(AppliedFilters, { label: 'Applied', items: [{ id: 'a', label: 'Riyadh' }], getRemoveLabel: 'Remove {label}', onRemove: () => {} })],
  vue: ({ AppliedFilters }, h) => [h(AppliedFilters, { label: 'Applied', items: [{ id: 'a', label: 'Riyadh' }], getRemoveLabel: 'Remove {label}', onRemove: () => {} })],
  angular: `<hw-applied-filters label="Applied" [items]="[{id: 'a', label: 'Riyadh'}]" getRemoveLabel="Remove {label}" (removed)="(0)" />`,
} satisfies Fixture;
