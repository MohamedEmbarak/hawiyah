import type { Fixture } from './support';

const items = [{ id: 'fees', label: 'Fees', children: [{ id: 'late', label: 'Late', disabled: true }] }];

export default {
  vanilla: `<nav class="hw-content-nav" data-hw="content-navigation" data-sticky="true" aria-label="On this page"><h2 class="hw-content-nav-heading">On this page</h2><ul class="hw-content-nav-list"><li><a class="hw-content-nav-link" href="#fees" data-hw-section="fees"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">Fees</span></a>
    <ul class="hw-content-nav-sublist"><li><span class="hw-content-nav-link" role="link" aria-disabled="true" data-hw-section="late"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">Late</span></span></li></ul></li></ul></nav><section id="fees"></section>`,
  react: ({ ContentNavigation }, h) => [h(ContentNavigation, { label: 'On this page', sticky: true, items }), h('section', { id: 'fees' })],
  vue: ({ ContentNavigation }, h) => [h(ContentNavigation, { label: 'On this page', sticky: true, items }), h('section', { id: 'fees' })],
  angular: '<hw-content-navigation label="On this page" sticky [items]="items" /><section id="fees"></section>',
  state: { items },
  // The section in view is found in the next frame.
  show: () => new Promise(done => setTimeout(done, 40)),
} satisfies Fixture;
