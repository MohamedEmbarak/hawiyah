import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-alert" data-tone="danger" data-variant="outline" role="alert"><div class="hw-alert-content"><strong>Not saved</strong>Try again.</div><button type="button" class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" aria-label="Close"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></div>`,
  react: ({ Alert }, h) => [h(Alert, { tone: 'danger', variant: 'outline', title: 'Not saved', closeLabel: 'Close', onDismiss: () => {} }, 'Try again.')],
  vue: ({ Alert }, h) => [h(Alert, { tone: 'danger', variant: 'outline', title: 'Not saved', closeLabel: 'Close', onDismiss: () => {} }, () => 'Try again.')],
  angular: '<hw-alert tone="danger" variant="outline" title="Not saved" closeLabel="Close" (dismissed)="(0)">Try again.</hw-alert>',
} satisfies Fixture;
