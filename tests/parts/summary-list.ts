import type { Fixture } from './support';

const items = [{ id: 'city', term: 'City', value: 'Abha', actions: [{ value: 'change', label: 'Change' }] }, { id: 'phone', term: 'Phone' }];

export default {
  vanilla: `<dl class="hw-summary-list" data-hw="summary-list" data-hw-action-label="{label} {term}" tabindex="-1"><div class="hw-summary-row"><dt class="hw-summary-term">City</dt><dd class="hw-summary-value"><bdi>Abha</bdi></dd><dd class="hw-summary-actions"><button type="button" class="hw-button" data-variant="link" data-hw-action="change">Change</button></dd></div><div class="hw-summary-row"><dt class="hw-summary-term">Phone</dt><dd class="hw-summary-value" data-missing="true">Not given</dd></div></dl>`,
  react: ({ SummaryList }, h) => [h(SummaryList, { items, missingMessage: 'Not given', getActionLabel: '{label} {term}', onAction: () => {} })],
  vue: ({ SummaryList }, h) => [h(SummaryList, { items, missingMessage: 'Not given', getActionLabel: '{label} {term}', onAction: () => {} })],
  angular: '<hw-summary-list [items]="items" missingMessage="Not given" getActionLabel="{label} {term}" (action)="(0)" />',
  state: { items },
} satisfies Fixture;
