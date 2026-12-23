import type { Fixture } from './support';

export default {
  vanilla: `<button class="hw-button hw-icon-button" type="button" data-variant="outline" data-size="sm" data-shape="circle" aria-label="Search" aria-pressed="true"><span class="hw-icon" data-icon="search-01" aria-hidden="true"></span></button>`,
  react: ({ Icon, IconButton }, h) => [h(IconButton, { label: 'Search', variant: 'outline', size: 'sm', shape: 'circle', 'aria-pressed': true }, h(Icon, { name: 'search-01' }))],
  vue: ({ Icon, IconButton }, h) => [h(IconButton, { label: 'Search', variant: 'outline', size: 'sm', shape: 'circle', 'aria-pressed': true }, () => h(Icon, { name: 'search-01' }))],
  angular: '<hw-icon-button label="Search" variant="outline" size="sm" shape="circle" [pressed]="true"><hw-icon name="search-01" /></hw-icon-button>',
} satisfies Fixture;
