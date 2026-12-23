import type { Fixture } from './support';

const items = [{ value: 'a', label: 'Details' }, { value: 'b', label: 'Review', description: 'Check it.' }, { value: 'c', label: 'Send' }];

export default {
  apart: { 'data-active-index': 'an option of the vanilla controller' },
  vanilla: `<ol class="hw-stepper" data-hw="stepper" aria-label="Steps" data-hw-complete-label="Done" data-hw-upcoming-label="Later"><li class="hw-step"><span>Details</span></li><li class="hw-step" aria-current="step"><span>Review</span><p class="hw-hint">Check it.</p></li><li class="hw-step"><span>Send</span></li></ol>`,
  react: ({ Stepper }, h) => [h(Stepper, { label: 'Steps', completeLabel: 'Done', upcomingLabel: 'Later', activeIndex: 1, items })],
  vue: ({ Stepper }, h) => [h(Stepper, { label: 'Steps', completeLabel: 'Done', upcomingLabel: 'Later', activeIndex: 1, items })],
  angular: '<hw-stepper label="Steps" completeLabel="Done" upcomingLabel="Later" [activeIndex]="1" [items]="items" />',
  state: { items },
} satisfies Fixture;
