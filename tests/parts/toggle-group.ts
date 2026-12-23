import type { Fixture } from './support';

export default {
  vanilla: `<fieldset class="hw-toggle-group" data-variant="outline" data-hw="toggle-group" data-hw-readonly="true"><legend class="hw-label">City</legend><label><input type="radio" name="city" value="a" checked>Abha</label></fieldset>
    <fieldset class="hw-toggle-group" data-variant="segmented" aria-invalid="true" data-hw="toggle-group"><legend class="hw-label">Way</legend><label><input type="radio" name="way" value="a">Post</label><p class="hw-error">Choose a way.</p></fieldset>`,
  react: ({ ToggleGroup }, h) => [h(ToggleGroup, { label: 'City', variant: 'outline', readOnly: true, name: 'city', options: [{ value: 'a', label: 'Abha' }], defaultValue: 'a' }), h(ToggleGroup, { label: 'Way', name: 'way', options: [{ value: 'a', label: 'Post' }], error: 'Choose a way.' })],
  vue: ({ ToggleGroup }, h) => [h(ToggleGroup, { label: 'City', variant: 'outline', readonly: true, name: 'city', options: [{ value: 'a', label: 'Abha' }], defaultValue: 'a' }), h(ToggleGroup, { label: 'Way', name: 'way', options: [{ value: 'a', label: 'Post' }], error: 'Choose a way.' })],
  angular: '<hw-toggle-group label="City" variant="outline" readOnly name="city" [options]="options" value="a" /><hw-toggle-group label="Way" name="way" [options]="ways" error="Choose a way." />',
  state: { options: [{ value: 'a', label: 'Abha' }], ways: [{ value: 'a', label: 'Post' }] },
} satisfies Fixture;
