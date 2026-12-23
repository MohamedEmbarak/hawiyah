import type { Fixture } from './support';

export default {
  vanilla: '<meter class="hw-meter" min="0" max="100" value="40" aria-label="Storage"></meter>',
  react: ({ Meter }, h) => [h(Meter, { label: 'Storage', value: 40 })],
  vue: ({ Meter }, h) => [h(Meter, { label: 'Storage', value: 40 })],
  angular: '<hw-meter label="Storage" [value]="40" />',
} satisfies Fixture;
