import type { Fixture } from './support';

export default {
  vanilla: '<ol class="hw-timeline" aria-label="Steps"><li class="hw-timeline-item" data-state="complete"><h3>Sent</h3></li><li class="hw-timeline-item" data-state="current" aria-current="step"><h3>Review</h3></li><li class="hw-timeline-item"><h3>Decision</h3></li></ol>',
  react: ({ Timeline }, h) => [h(Timeline, { label: 'Steps', items: [{ id: 'a', title: 'Sent', status: 'complete' }, { id: 'b', title: 'Review', status: 'current' }, { id: 'c', title: 'Decision' }] })],
  vue: ({ Timeline }, h) => [h(Timeline, { label: 'Steps', items: [{ id: 'a', title: 'Sent', status: 'complete' }, { id: 'b', title: 'Review', status: 'current' }, { id: 'c', title: 'Decision' }] })],
  angular: '<hw-timeline label="Steps" [items]="items" />',
  state: { items: [{ id: 'a', title: 'Sent', status: 'complete' }, { id: 'b', title: 'Review', status: 'current' }, { id: 'c', title: 'Decision' }] },
} satisfies Fixture;
