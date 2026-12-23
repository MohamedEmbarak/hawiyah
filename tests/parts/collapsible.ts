import type { Fixture } from './support';

export default {
  vanilla: '<details class="hw-collapsible" data-hw="collapsible" open><summary class="hw-collapsible-trigger" aria-disabled="true">More</summary><div class="hw-collapsible-content">Text</div></details>',
  react: ({ Collapsible }, h) => [h(Collapsible, { label: 'More', defaultOpen: true, disabled: true }, 'Text')],
  vue: ({ Collapsible }, h) => [h(Collapsible, { label: 'More', defaultOpen: true, disabled: true }, () => 'Text')],
  angular: '<hw-collapsible label="More" open disabled>Text</hw-collapsible>',
} satisfies Fixture;
