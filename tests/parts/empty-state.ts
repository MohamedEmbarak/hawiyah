import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-empty"><span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01" aria-hidden="true"></span></span><h3>No requests</h3><p>Change the filters.</p></div>',
  react: ({ EmptyState, Icon }, h) => [h(EmptyState, { title: 'No requests', description: 'Change the filters.', icon: h(Icon, { name: 'search-01' }) })],
  vue: ({ EmptyState, Icon }, h) => [h(EmptyState, { title: 'No requests', description: 'Change the filters.' }, { icon: () => h(Icon, { name: 'search-01' }) })],
  angular: '<hw-empty-state title="No requests" description="Change the filters."><hw-icon hwEmptyIcon name="search-01" /></hw-empty-state>',
} satisfies Fixture;
