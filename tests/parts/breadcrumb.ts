import type { Fixture } from './support';

export default {
  vanilla: '<nav class="hw-breadcrumb" aria-label="You are here"><ol><li><a href="/">Home</a></li><li><span aria-current="page">Requests</span></li></ol></nav>',
  react: ({ Breadcrumb }, h) => [h(Breadcrumb, { label: 'You are here', items: [{ label: 'Home', href: '/' }, { label: 'Requests', current: true }] })],
  vue: ({ Breadcrumb }, h) => [h(Breadcrumb, { label: 'You are here', items: [{ label: 'Home', href: '/' }, { label: 'Requests', current: true }] })],
  angular: `<hw-breadcrumb label="You are here" [items]="[{label: 'Home', href: '/'}, {label: 'Requests', current: true}]" />`,
} satisfies Fixture;
