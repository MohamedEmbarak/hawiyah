import type { Fixture } from './support';

export default {
  vanilla: `<article class="hw-card hw-card-action hw-service-card" data-variant="featured"><header class="hw-card-header"><div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true">+</div><div><span class="hw-badge" data-tone="neutral">Papers</span><h3 class="hw-card-title" id="copy-title">Copy</h3></div></header><div class="hw-card-body"><p>Ask for it.</p><dl class="hw-description-list"><div><dt>Fee</dt><dd>None</dd></div></dl></div><footer class="hw-card-footer"><a class="hw-link hw-card-link" id="copy-action" href="/copy" aria-labelledby="copy-action copy-title">Start</a></footer></article>`,
  react: ({ ServiceCard }, h) => [h(ServiceCard, { title: 'Copy', description: 'Ask for it.', category: 'Papers', href: '/copy', actionLabel: 'Start', icon: '+', metadata: [{ term: 'Fee', description: 'None' }], variant: 'featured' })],
  vue: ({ ServiceCard }, h) => [h(ServiceCard, { title: 'Copy', description: 'Ask for it.', category: 'Papers', href: '/copy', actionLabel: 'Start', metadata: [{ term: 'Fee', description: 'None' }], variant: 'featured' }, { icon: () => '+' })],
  angular: `<hw-service-card title="Copy" description="Ask for it." category="Papers" href="/copy" actionLabel="Start" variant="featured" [metadata]="[{term: 'Fee', description: 'None'}]"><span hwServiceIcon>+</span></hw-service-card>`,
} satisfies Fixture;
