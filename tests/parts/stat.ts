import type { Fixture } from './support';

const words = { label: 'Overdue', value: 7, unit: 'days', description: 'Today', trend: '2 more', tone: 'danger', variant: 'plain', icon: 'file-01', trendTone: 'danger', trendDirection: 'up', trendLabel: 'Up:', chartLabel: 'It rose from 5 to 7', chartPlacement: 'bottom' } as const;

export default {
  vanilla: '<div class="hw-stat" data-tone="danger" data-variant="plain"><span class="hw-icon-background" data-variant="featured" data-size="sm" data-tone="primary" aria-hidden="true"><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span></span><span class="hw-stat-label">Overdue</span><span class="hw-stat-label-end">Help</span><strong class="hw-stat-value"><bdi>7</bdi> <span class="hw-stat-unit">days</span></strong><p class="hw-stat-description">Today</p><span class="hw-stat-trend" data-tone="danger" data-direction="up"><span class="hw-icon" data-icon="arrow-up-02" aria-hidden="true"></span><span class="hw-sr-only">Up: </span>2 more</span><div class="hw-stat-chart" role="img" aria-label="It rose from 5 to 7" data-placement="bottom">Chart</div><div class="hw-stat-actions">All</div></div>',
  react: ({ Stat }, h) => [h(Stat, { ...words, labelEnd: 'Help', chart: 'Chart', actions: 'All' })],
  vue: ({ Stat }, h) => [h(Stat, words, { 'label-end': () => 'Help', chart: () => 'Chart', actions: () => 'All' })],
  angular: '<hw-stat label="Overdue" [value]="7" unit="days" description="Today" trend="2 more" tone="danger" variant="plain" icon="file-01" trendTone="danger" trendDirection="up" trendLabel="Up:" chartLabel="It rose from 5 to 7" chartPlacement="bottom"><i hwStatLabelEnd>Help</i><i hwStatChart>Chart</i><i hwStatActions>All</i></hw-stat>',
} satisfies Fixture;
