import type { Fixture } from './support';

export default {
  vanilla: `<article class="hw-card hw-service-card" data-variant="featured"><header class="hw-card-header"><div class="hw-service-card-icon" aria-hidden="true">+</div><div><span class="hw-badge" data-tone="neutral">Papers</span><h3>Copy</h3></div></header><div class="hw-card-body"><p>Ask for it.</p><dl class="hw-description-list"><div><dt>Fee</dt><dd>None</dd></div></dl></div><footer class="hw-card-footer"><a class="hw-link" href="/copy">Start</a></footer></article>`,
  react: ({ ServiceCard }, h) => [h(ServiceCard, { title: 'Copy', description: 'Ask for it.', category: 'Papers', href: '/copy', actionLabel: 'Start', icon: '+', metadata: [{ term: 'Fee', description: 'None' }], 'data-variant': 'featured' } as never)],
  vue: ({ ServiceCard }, h) => [h(ServiceCard, { title: 'Copy', description: 'Ask for it.', category: 'Papers', href: '/copy', actionLabel: 'Start', metadata: [{ term: 'Fee', description: 'None' }], 'data-variant': 'featured' }, { icon: () => '+' })],
  angular: `<hw-service-card title="Copy" description="Ask for it." category="Papers" href="/copy" actionLabel="Start" variant="featured" [metadata]="[{term: 'Fee', description: 'None'}]"><span hwServiceIcon>+</span></hw-service-card>`,
} satisfies Fixture;
