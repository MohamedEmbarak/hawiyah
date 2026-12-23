import type { Fixture } from './support';

export default {
  vanilla: '<dl class="hw-description-list" data-variant="compact"><div><dt>Status</dt><dd>Open</dd></div></dl>',
  react: ({ DescriptionList }, h) => [h(DescriptionList, { variant: 'compact', items: [{ term: 'Status', description: 'Open' }] })],
  vue: ({ DescriptionList }, h) => [h(DescriptionList, { variant: 'compact', items: [{ term: 'Status', description: 'Open' }] })],
  angular: `<hw-description-list variant="compact" [items]="[{term: 'Status', description: 'Open'}]" />`,
} satisfies Fixture;
