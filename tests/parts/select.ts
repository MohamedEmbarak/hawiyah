import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-label" for="city">City</label><select class="hw-select" id="city" data-size="lg" data-variant="filled" aria-invalid="true"><option value="a">Abha</option></select><p class="hw-error">Choose a city.</p></div>',
  react: ({ Select }, h) => [h(Select, { label: 'City', size: 'lg', variant: 'filled', error: 'Choose a city.', options: [{ value: 'a', label: 'Abha' }] })],
  vue: ({ Select }, h) => [h(Select, { label: 'City', size: 'lg', variant: 'filled', error: 'Choose a city.', options: [{ value: 'a', label: 'Abha' }] })],
  angular: `<hw-select label="City" size="lg" variant="filled" error="Choose a city." [options]="[{value: 'a', label: 'Abha'}]" />`,
} satisfies Fixture;
