import type { Fixture } from './support';

export default {
  vanilla: '<article class="hw-service-details"><header><h2>Copy</h2><p>Ask for it.</p></header><dl class="hw-description-list"><div><dt>Fee</dt><dd>None</dd></div></dl><section><h3>You need</h3><ul><li>An ID</li></ul></section><footer>Start</footer></article>',
  react: ({ ServiceDetails }, h) => [h(ServiceDetails, { title: 'Copy', description: 'Ask for it.', metadata: [{ term: 'Fee', description: 'None' }], requirements: ['An ID'], requirementsLabel: 'You need', action: 'Start' })],
  vue: ({ ServiceDetails }, h) => [h(ServiceDetails, { title: 'Copy', description: 'Ask for it.', metadata: [{ term: 'Fee', description: 'None' }], requirements: ['An ID'], requirementsLabel: 'You need' }, { action: () => 'Start' })],
  angular: `<hw-service-details title="Copy" description="Ask for it." requirementsLabel="You need" [requirements]="['An ID']" [metadata]="[{term: 'Fee', description: 'None'}]"><span hwServiceAction>Start</span></hw-service-details>`,
} satisfies Fixture;
