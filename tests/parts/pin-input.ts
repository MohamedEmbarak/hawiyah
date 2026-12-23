import type { Fixture } from './support';

export default {
  apart: { 'hw-pin-slots': 'only React has the cells' },
  vanilla: `<div class="hw-field hw-pin-input" data-hw="pin-input"><label class="hw-label" for="code">Code</label><input class="hw-input" id="code" inputmode="numeric" maxlength="4" aria-invalid="true" data-hw-pin-input><p class="hw-error">Enter the code.</p></div>`,
  react: ({ PinInput }, h) => [h(PinInput, { label: 'Code', length: 4, showSlots: true, error: 'Enter the code.' })],
  vue: ({ PinInput }, h) => [h(PinInput, { label: 'Code', length: 4, error: 'Enter the code.' })],
  angular: '<hw-pin-input label="Code" [length]="4" error="Enter the code." />',
} satisfies Fixture;
