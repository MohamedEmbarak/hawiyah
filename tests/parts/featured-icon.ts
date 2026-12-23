import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-icon-background" data-variant="featured" data-size="lg" data-tone="success" data-style="outline" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="shield-01"></span></span>',
  react: ({ FeaturedIcon }, h) => [h(FeaturedIcon, { icon: 'shield-01', size: 'lg', tone: 'success', iconStyle: 'outline', shape: 'square' })],
  vue: ({ FeaturedIcon }, h) => [h(FeaturedIcon, { icon: 'shield-01', size: 'lg', tone: 'success', iconStyle: 'outline', shape: 'square' })],
  angular: '<hw-featured-icon icon="shield-01" size="lg" tone="success" iconStyle="outline" shape="square" />',
} satisfies Fixture;
