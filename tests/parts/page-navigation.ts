import type { Fixture } from './support';

const pages = { previous: { href: '/conditions', label: 'Previous page', title: 'Conditions' }, next: { href: '/fees', label: 'Next page', title: 'Fees' } };

export default {
  vanilla: `<nav class="hw-page-navigation" aria-label="Pages of the guide"><a class="hw-page-navigation-link" data-hw-previous rel="prev" href="/conditions"><span class="hw-icon" data-icon="arrow-left-01" data-directional="true" aria-hidden="true"></span><span class="hw-page-navigation-direction">Previous page</span> <span class="hw-page-navigation-title">Conditions</span></a>
    <a class="hw-page-navigation-link" data-hw-next rel="next" href="/fees"><span class="hw-icon" data-icon="arrow-right-01" data-directional="true" aria-hidden="true"></span><span class="hw-page-navigation-direction">Next page</span> <span class="hw-page-navigation-title">Fees</span></a></nav>`,
  react: ({ PageNavigation }, h) => [h(PageNavigation, { label: 'Pages of the guide', ...pages })],
  vue: ({ PageNavigation }, h) => [h(PageNavigation, { label: 'Pages of the guide', ...pages })],
  angular: '<hw-page-navigation label="Pages of the guide" [previous]="previous" [next]="next" />',
  state: pages,
} satisfies Fixture;
