import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-stat" data-tone="danger" data-variant="plain"><span class="hw-stat-label">Overdue</span><strong class="hw-stat-value">7</strong><p class="hw-stat-description">Today</p><span class="hw-stat-trend" data-tone="danger">2 more</span></div>',
  react: ({ Stat }, h) => [h(Stat, { label: 'Overdue', value: 7, description: 'Today', trend: '2 more', tone: 'danger', variant: 'plain', trendTone: 'danger' })],
  vue: ({ Stat }, h) => [h(Stat, { label: 'Overdue', value: 7, description: 'Today', trend: '2 more', tone: 'danger', variant: 'plain', trendTone: 'danger' })],
  angular: '<hw-stat label="Overdue" [value]="7" description="Today" trend="2 more" tone="danger" variant="plain" trendTone="danger" />',
} satisfies Fixture;
