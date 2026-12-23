import type { Fixture } from './support';

export default {
  vanilla: '<header class="hw-page-header"><div class="hw-page-header-main"><div><h1>Requests</h1><p>All of them.</p></div><div class="hw-page-header-actions"><button type="button">New</button></div></div></header>',
  react: ({ PageHeader }, h) => [h(PageHeader, { title: 'Requests', description: 'All of them.', actions: h('button', { type: 'button' }, 'New') })],
  vue: ({ PageHeader }, h) => [h(PageHeader, { title: 'Requests', description: 'All of them.' }, { actions: () => h('button', { type: 'button' }, 'New') })],
  angular: '<hw-page-header title="Requests" description="All of them."><button hwPageHeaderActions type="button">New</button></hw-page-header>',
} satisfies Fixture;
