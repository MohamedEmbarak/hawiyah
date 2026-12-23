import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-skeleton" data-variant="circle" aria-hidden="true"></span>',
  react: ({ Skeleton }, h) => [h(Skeleton, { variant: 'circle' })],
  vue: ({ Skeleton }, h) => [h(Skeleton, { variant: 'circle' })],
  angular: '<hw-skeleton variant="circle" />',
} satisfies Fixture;
