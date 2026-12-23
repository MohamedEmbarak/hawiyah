import type { Fixture } from './support';

const items = [
  { id: 'a', title: 'Renew a licence', href: '/renew', description: 'What you need.', category: 'Guide', metadata: [{ label: 'Pages', value: '4' }], icon: 'file-01' as const },
  { id: 'b', title: 'Offices', metadata: [{ value: 'Riyadh' }], image: { src: '/map.png', alt: '' } },
], sections = [{ id: 'news', title: 'News', items: [{ id: 'c', title: 'Opening' }] }];

export default {
  vanilla: `<ul class="hw-result-list" role="list" aria-label="Results"><li class="hw-result"><span class="hw-result-icon" aria-hidden="true"><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span></span><div class="hw-result-body"><h3 class="hw-result-title"><a class="hw-link" href="/renew"><mark class="hw-result-match">Renew</mark> a licence</a></h3><p class="hw-result-description">What you need.</p><ul class="hw-result-metadata" role="list"><li><span class="hw-badge" data-tone="neutral">Guide</span></li><li><span class="hw-result-label">Pages</span> <bdi>4</bdi></li></ul><div class="hw-result-actions">Save</div></div></li>`
    + '<li class="hw-result"><div class="hw-result-body"><h3 class="hw-result-title">Offices</h3><ul class="hw-result-metadata" role="list"><li><bdi>Riyadh</bdi></li></ul><div class="hw-result-actions">Save</div></div><img class="hw-result-image" loading="lazy" src="/map.png" alt=""></li></ul>'
    + '<div class="hw-result-sections"><section class="hw-result-section" aria-labelledby="news"><h3 class="hw-result-section-title" id="news">News</h3><ul class="hw-result-list" role="list" data-variant="compact"><li class="hw-result"><div class="hw-result-body"><h4 class="hw-result-title">Opening</h4></div></li></ul></section></div>',
  react: ({ ResultList }, h) => [h(ResultList, { key: 1, label: 'Results', items, query: 'renew', renderActions: () => 'Save' }), h(ResultList, { key: 2, sections, variant: 'compact' })],
  vue: ({ ResultList }, h) => [h(ResultList, { label: 'Results', items, query: 'renew' }, { actions: () => 'Save' }), h(ResultList, { sections, variant: 'compact' })],
  angular: '<ng-template #save>Save</ng-template><hw-result-list label="Results" query="renew" [items]="items" [actionsTemplate]="save" /><hw-result-list variant="compact" [sections]="sections" />',
  state: { items, sections },
} satisfies Fixture;
