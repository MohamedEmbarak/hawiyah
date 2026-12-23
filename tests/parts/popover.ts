import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-popover" data-hw="popover" data-align="end"><button class="hw-button" type="button" data-variant="secondary" data-size="md" data-hw-trigger aria-expanded="true">Details</button><div class="hw-popover-panel" role="region" aria-label="Details" data-hw-panel>Text</div></div>',
  react: ({ Button, Popover }, h) => [h(Popover, { label: 'Details', align: 'end', defaultOpen: true, trigger: h(Button, { variant: 'secondary' }, 'Details') }, 'Text')],
  vue: ({ Popover }, h) => [h(Popover, { label: 'Details', align: 'end', defaultOpen: true, triggerLabel: 'Details' }, () => 'Text')],
  angular: '<hw-popover label="Details" align="end" open triggerLabel="Details">Text</hw-popover>',
} satisfies Fixture;
