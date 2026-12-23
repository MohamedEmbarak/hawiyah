import type { Fixture } from './support';

const items = [{ value: 'a', label: 'Details' }, { value: 'b', label: 'Send' }];
const texts = { label: 'Request', completeLabel: 'Done', upcomingLabel: 'Later', getProgressLabel: 'Step {position} of {total}', getNextLabel: 'Then: {label}' };

export default {
  vanilla: `<div class="hw-stepper-responsive" data-display="radial" data-tone="neutral"><ol class="hw-stepper" aria-label="Request"><li class="hw-step" data-state="current" aria-current="step"><span>Details</span></li><li class="hw-step" data-state="upcoming"><span>Send</span><span class="hw-sr-only">Later</span></li></ol>
    <div class="hw-stepper-mobile" role="group" aria-label="Request"><span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%">1/2</span><div class="hw-stepper-summary"><p class="hw-stepper-position">Step 1 of 2</p><p class="hw-stepper-next">Then: Send</p></div></div></div>`,
  react: ({ StepProgress }, h) => [h(StepProgress, { ...texts, items, activeIndex: 0, display: 'radial', tone: 'neutral' })],
  vue: ({ StepProgress }, h) => [h(StepProgress, { ...texts, items, activeIndex: 0, display: 'radial', tone: 'neutral' })],
  angular: '<hw-step-progress label="Request" completeLabel="Done" upcomingLabel="Later" getProgressLabel="Step {position} of {total}" getNextLabel="Then: {label}" [items]="items" [activeIndex]="0" display="radial" tone="neutral" />',
  state: { items },
} satisfies Fixture;
