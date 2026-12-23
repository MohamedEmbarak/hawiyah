import type { Fixture } from './support';

export default {
  vanilla: '<span class="hw-indicator" data-placement="top-end" data-anchor="circle"><span>SA</span><span class="hw-indicator-mark hw-badge" data-tone="danger" data-size="sm" aria-hidden="true">3</span><span class="hw-sr-only">3 open requests</span></span>'
    + '<span class="hw-indicator" data-placement="bottom-start"><span>SA</span><span class="hw-indicator-mark" data-dot data-tone="success" aria-hidden="true"></span><span class="hw-sr-only">Online</span></span>'
    + '<span class="hw-indicator" data-inline><span class="hw-indicator-mark hw-badge" data-tone="danger" data-size="sm">12</span></span>',
  react: ({ Indicator }, h) => [h(Indicator, { key: 1, count: 3, anchor: 'circle', label: '3 open requests' }, h('span', null, 'SA')), h(Indicator, { key: 2, dot: true, tone: 'success', placement: 'bottom-start', label: 'Online' }, h('span', null, 'SA')), h(Indicator, { key: 3, count: 12 })],
  vue: ({ Indicator }, h) => [h(Indicator, { count: 3, anchor: 'circle', label: '3 open requests' }, () => h('span', 'SA')), h(Indicator, { dot: true, tone: 'success', placement: 'bottom-start', label: 'Online' }, () => h('span', 'SA')), h(Indicator, { count: 12 })],
  angular: '<hw-indicator [count]="3" anchor="circle" label="3 open requests"><span>SA</span></hw-indicator><hw-indicator dot tone="success" placement="bottom-start" label="Online"><span>SA</span></hw-indicator><hw-indicator [count]="12" />',
} satisfies Fixture;
