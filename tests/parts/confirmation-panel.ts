import type { Fixture } from './support';

export default {
  vanilla: `<section class="hw-confirmation" data-tone="info" aria-labelledby="sent"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></span><h1 class="hw-confirmation-title" id="sent" tabindex="-1">Request sent</h1><p class="hw-confirmation-description">A copy is on its way.</p>
    <p class="hw-confirmation-reference"><span>Number</span> <bdi class="hw-confirmation-reference-value">HW-1</bdi></p><div class="hw-confirmation-content">What happens next</div><div class="hw-confirmation-actions">Links</div></section>`,
  react: ({ ConfirmationPanel }, h) => [h(ConfirmationPanel, { title: 'Request sent', description: 'A copy is on its way.', tone: 'info', referenceLabel: 'Number', reference: 'HW-1', actions: 'Links' }, 'What happens next')],
  vue: ({ ConfirmationPanel }, h) => [h(ConfirmationPanel, { title: 'Request sent', description: 'A copy is on its way.', tone: 'info', referenceLabel: 'Number', reference: 'HW-1' }, { actions: () => 'Links', default: () => 'What happens next' })],
  angular: '<hw-confirmation-panel title="Request sent" description="A copy is on its way." tone="info" referenceLabel="Number" reference="HW-1">What happens next<span hwConfirmationActions>Links</span></hw-confirmation-panel>',
} satisfies Fixture;
