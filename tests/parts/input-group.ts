import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-input-group"><span class="hw-input-addon">SAR</span><input class="hw-input" aria-label="Amount"><span class="hw-input-addon">a month</span></div>',
  react: ({ InputGroup }, h) => [h(InputGroup, { start: 'SAR', end: 'a month' }, h('input', { className: 'hw-input', 'aria-label': 'Amount' }))],
  vue: ({ InputGroup }, h) => [h(InputGroup, null, { start: () => 'SAR', end: () => 'a month', default: () => h('input', { class: 'hw-input', 'aria-label': 'Amount' }) })],
  angular: '<hw-input-group><span hwInputStart>SAR</span><input class="hw-input" aria-label="Amount"><span hwInputEnd>a month</span></hw-input-group>',
} satisfies Fixture;
