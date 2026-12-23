import type { Fixture } from './support';

export default {
  vanilla: '<progress class="hw-progress" max="100" value="40" data-size="lg" aria-label="Upload"></progress>',
  react: ({ Progress }, h) => [h(Progress, { label: 'Upload', value: 40, size: 'lg' })],
  vue: ({ Progress }, h) => [h(Progress, { label: 'Upload', value: 40, size: 'lg' })],
  angular: '<hw-progress label="Upload" [value]="40" size="lg" />',
} satisfies Fixture;
