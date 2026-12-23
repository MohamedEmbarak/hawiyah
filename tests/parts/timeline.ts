import type { Fixture } from './support';

const items = [
  { id: 'a', title: 'Sent', status: 'complete' as const, icon: 'upload-01' as const, tone: 'success' as const, statusLabel: 'Accepted', byline: 'Sara' },
  { id: 'b', title: 'Review', status: 'current' as const }, { id: 'c', title: 'Decision' },
];

export default {
  vanilla: '<ol class="hw-timeline" role="list" aria-label="Steps" data-markers="icon" data-size="sm"><li class="hw-timeline-item" data-state="complete"><span class="hw-timeline-marker" data-tone="success" aria-hidden="true"><span class="hw-icon" data-icon="upload-01" aria-hidden="true"></span></span><h3>Sent <span class="hw-badge" data-tone="success">Accepted</span></h3><span class="hw-timeline-byline">Sara</span></li><li class="hw-timeline-item" data-state="current" aria-current="step"><span class="hw-timeline-marker" aria-hidden="true"></span><h3>Review</h3></li><li class="hw-timeline-item"><span class="hw-timeline-marker" aria-hidden="true"></span><h3>Decision</h3></li></ol>',
  react: ({ Timeline }, h) => [h(Timeline, { label: 'Steps', size: 'sm', items })],
  vue: ({ Timeline }, h) => [h(Timeline, { label: 'Steps', size: 'sm', items })],
  angular: '<hw-timeline label="Steps" size="sm" [items]="items" />',
  state: { items },
} satisfies Fixture;
