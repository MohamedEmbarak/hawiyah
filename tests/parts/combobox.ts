import type { Fixture } from './support';

const options = [{ value: 'a', label: 'Permit' }, { value: 'b', label: 'Licence', disabled: true }];

export default {
  vanilla: `<div class="hw-field"><label class="hw-label" for="type" id="type-label">Type</label><div class="hw-combobox" data-hw="combobox" data-hw-results-message="{count} results"><input class="hw-input" id="type" data-size="lg" data-variant="filled" data-hw-combobox-input value="Permit"><input type="hidden" value="a" data-hw-combobox-value>
    <ul class="hw-listbox" data-hw-combobox-list aria-labelledby="type-label" hidden><li class="hw-option" role="option" data-hw-value="a" aria-selected="true">Permit</li><li class="hw-option" role="option" data-hw-value="b" aria-selected="false" aria-disabled="true">Licence</li></ul><span class="hw-sr-only" role="status" data-hw-combobox-status></span></div></div>`,
  react: ({ Combobox }, h) => [h(Combobox, { label: 'Type', emptyMessage: 'None', getResultsMessage: '{count} results', options, defaultValue: 'a', size: 'lg', variant: 'filled' })],
  vue: ({ Combobox }, h) => [h(Combobox, { label: 'Type', emptyMessage: 'None', getResultsMessage: '{count} results', options, defaultValue: 'a', size: 'lg', variant: 'filled' })],
  angular: '<hw-combobox label="Type" emptyMessage="None" getResultsMessage="{count} results" [options]="options" value="a" size="lg" variant="filled" />',
  state: { options },
  show: root => { const input = root.querySelector<HTMLInputElement>('.hw-input')!; input.focus(); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); },
} satisfies Fixture;
