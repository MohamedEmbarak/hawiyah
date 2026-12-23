import type { Fixture } from './support';

export default {
  vanilla: `<span class="hw-chip" data-tone="info" data-variant="outline" data-size="lg">Riyadh<button type="button" aria-label="Remove"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span>`,
  react: ({ Chip }, h) => [h(Chip, { tone: 'info', variant: 'outline', size: 'lg', removeLabel: 'Remove', onRemove: () => {} }, 'Riyadh')],
  vue: ({ Chip }, h) => [h(Chip, { tone: 'info', variant: 'outline', size: 'lg', removeLabel: 'Remove', onRemove: () => {} }, () => 'Riyadh')],
  angular: '<hw-chip tone="info" variant="outline" size="lg" removeLabel="Remove" (removed)="(0)">Riyadh</hw-chip>',
} satisfies Fixture;
