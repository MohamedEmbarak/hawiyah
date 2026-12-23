import type { Fixture } from './support';

export default {
  vanilla: '<a class="hw-link" href="/here" data-variant="standalone" aria-current="page">Here</a><a class="hw-link" role="link" aria-disabled="true" tabindex="-1">Off</a>',
  react: ({ Link }, h) => [h(Link, { href: '/here', variant: 'standalone', 'aria-current': 'page' }, 'Here'), h(Link, { href: '/off', disabled: true }, 'Off')],
  vue: ({ Link }, h) => [h(Link, { href: '/here', variant: 'standalone', 'aria-current': 'page' }, () => 'Here'), h(Link, { href: '/off', disabled: true }, () => 'Off')],
  angular: '<a hwLink href="/here" variant="standalone" current>Here</a><a hwLink href="/off" disabled>Off</a>',
} satisfies Fixture;
