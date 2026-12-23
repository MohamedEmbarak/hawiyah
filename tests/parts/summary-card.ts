import type { Fixture } from './support';

export default {
  vanilla: '<section class="hw-card hw-summary-card" aria-labelledby="address"><div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="address">Address</h3><div class="hw-summary-card-actions">Change</div></div>List</section>',
  react: ({ SummaryCard }, h) => [h(SummaryCard, { title: 'Address', actions: 'Change' }, 'List')],
  vue: ({ SummaryCard }, h) => [h(SummaryCard, { title: 'Address' }, { actions: () => 'Change', default: () => 'List' })],
  angular: '<hw-summary-card title="Address"><span hwSummaryCardActions>Change</span>List</hw-summary-card>',
} satisfies Fixture;
