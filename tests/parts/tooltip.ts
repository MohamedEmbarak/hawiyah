import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-tooltip-anchor" data-hw="tooltip"><button type="button" class="hw-tooltip-trigger" data-hw-tooltip-trigger aria-describedby="tip">Help</button><span class="hw-tooltip" role="tooltip" id="tip" data-placement="bottom" data-align="center" hidden>Text</span></span>',
  react: ({ Tooltip }, h) => [h(Tooltip, { content: 'Text', placement: 'bottom', align: 'center' }, h('button', { type: 'button' }, 'Help'))],
  vue: ({ Tooltip }, h) => [h(Tooltip, { content: 'Text', placement: 'bottom', align: 'center' }, () => h('button', { type: 'button' }, 'Help'))],
  angular: '<hw-tooltip content="Text" placement="bottom" align="center"><button hwTooltipTrigger type="button">Help</button></hw-tooltip>',
} satisfies Fixture;
