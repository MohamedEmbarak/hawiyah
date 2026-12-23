import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-accordion" data-hw="accordion"><details class="hw-accordion-item" data-hw-value="a" open><summary class="hw-accordion-trigger">Who</summary><div class="hw-accordion-content">All</div></details></div>`,
  react: ({ Accordion }, h) => [h(Accordion, { items: [{ value: 'a', title: 'Who', content: 'All' }], defaultExpanded: ['a'] })],
  vue: ({ Accordion }, h) => [h(Accordion, { items: [{ value: 'a', title: 'Who', content: 'All' }], defaultExpanded: ['a'] })],
  angular: `<hw-accordion [items]="[{value: 'a', title: 'Who', content: 'All'}]" [expanded]="['a']" />`,
} satisfies Fixture;
