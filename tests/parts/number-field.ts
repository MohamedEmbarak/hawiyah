import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-field hw-number-field" data-hw="number-field"><label class="hw-label" for="copies">Copies</label><div class="hw-number-field-control"><button class="hw-button hw-number-field-decrement" type="button" data-variant="secondary" data-size="lg" aria-label="Fewer" data-hw-number-decrement><span class="hw-icon" data-icon="minus-sign" data-size="md" aria-hidden="true"></span></button>
    <input class="hw-input" id="copies" type="number" data-size="lg" data-variant="filled" value="2" data-hw-number-input><button class="hw-button hw-number-field-increment" type="button" data-variant="secondary" data-size="lg" aria-label="More" data-hw-number-increment><span class="hw-icon" data-icon="add-01" data-size="md" aria-hidden="true"></span></button></div></div>`,
  react: ({ NumberField }, h) => [h(NumberField, { label: 'Copies', incrementLabel: 'More', decrementLabel: 'Fewer', defaultValue: 2, size: 'lg', variant: 'filled' })],
  vue: ({ NumberField }, h) => [h(NumberField, { label: 'Copies', incrementLabel: 'More', decrementLabel: 'Fewer', defaultValue: 2, size: 'lg', variant: 'filled' })],
  angular: '<hw-number-field label="Copies" incrementLabel="More" decrementLabel="Fewer" [value]="2" size="lg" variant="filled" />',
} satisfies Fixture;
