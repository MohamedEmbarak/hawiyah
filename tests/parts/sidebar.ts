import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-sidebar" data-side="end" data-collapse-at="lg"><nav aria-label="Sections"></nav><div>Content</div></div>',
  react: ({ Sidebar }, h) => [h(Sidebar, { side: 'end', collapseAt: 'lg' }, h('nav', { 'aria-label': 'Sections' }), h('div', null, 'Content'))],
  vue: ({ Sidebar }, h) => [h(Sidebar, { side: 'end', collapseAt: 'lg' }, () => [h('nav', { 'aria-label': 'Sections' }), h('div', 'Content')])],
  angular: '<hw-sidebar side="end" collapseAt="lg"><nav hwSidebar aria-label="Sections"></nav><div>Content</div></hw-sidebar>',
} satisfies Fixture;
