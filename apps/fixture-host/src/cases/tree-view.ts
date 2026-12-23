// Two trees. Of the services of a portal the reader takes several: a branch is checked with what stands below it, one node only
// groups others, one service is closed, the drafts never stop loading, and the archive loads when it opens, which fails the
// first time. Of the sections of a guide the reader opens one, and a search above them leaves only the matches.
import { Component, signal } from '@angular/core';
import { HwTreeViewComponent, type HwTreeNode } from '@hawiyah/angular';
import { filterTree } from '@hawiyah/core';
import { TreeView } from '@hawiyah/react';
import { createTreeView } from '@hawiyah/vanilla';
import { TreeView as VueTreeView } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

type Archive = 'closed' | 'loading' | 'error' | 'loaded';
/** The application loads the archive when it opens, and once more on request. The test decides when the answer comes. */
function archiveSource(report: (state: Archive) => void) {
  let tries = 0;
  const load = () => { const next = ++tries > 1 ? 'loaded' : 'error'; report('loading'); document.addEventListener('fixture:answer', () => report(next), { once: true }); };
  return { load, open: (expanded: readonly string[]) => { if (!tries && expanded.includes('archive')) load(); } };
}
const content = ({ t }: FixtureContext) => ({
  texts: {
    emptyMessage: t('No section matches the search.', 'لا يوجد قسم يطابق البحث.'),
    getExpandLabel: t('Show what is in {label}', 'عرض محتوى {label}'), getCollapseLabel: t('Hide what is in {label}', 'إخفاء محتوى {label}'),
    loadingMessage: t('Loading the services', 'جارٍ تحميل الخدمات'), errorMessage: t('The services could not be loaded.', 'تعذر تحميل الخدمات.'), retryLabel: t('Try again', 'إعادة المحاولة'),
  },
  servicesLabel: t('Services', 'الخدمات'), open: ['business', 'licences', 'people', 'drafts'], chosen: ['commercial'],
  services: (archive: Archive): HwTreeNode[] => [
    { id: 'business', label: t('Business services', 'خدمات الأعمال'), icon: 'home-01', children: [
      { id: 'licences', label: t('Licences', 'الرخص'), children: [
        { id: 'commercial', label: t('Commercial licence', 'رخصة تجارية') }, { id: 'health', label: t('Health permit', 'تصريح صحي') }, { id: 'closed', label: t('Street trading', 'البيع المتجول'), disabled: true },
      ] },
      { id: 'payments', label: t('Payments and invoices of the entities that your organisation works with', 'مدفوعات الجهات التي تتعامل معها منشأتك وفواتيرها') },
    ] },
    { id: 'people', label: t('For individuals', 'للأفراد'), selectable: false, children: [{ id: 'housing', label: t('Housing support', 'الدعم السكني') }] },
    { id: 'drafts', label: t('Drafts', 'المسودات'), hasChildren: true, status: 'loading' },
    { id: 'archive', label: t('Archive', 'الأرشيف'), ...(archive === 'loaded'
      ? { children: [{ id: 'first', label: t('Closed requests', 'الطلبات المغلقة') }, { id: 'second', label: t('Withdrawn requests', 'الطلبات المسحوبة') }] }
      : { hasChildren: true, ...(archive !== 'closed' && { status: archive }) }) },
  ],
  sectionsLabel: t('Sections of the guide', 'أقسام الدليل'), branches: ['start', 'apply'], searchLabel: t('Search the guide', 'البحث في الدليل'), countText: (count: number) => t(`Matches: ${count}`, `عدد النتائج: ${count}`),
  sections: [
    { id: 'start', label: t('Before the request', 'قبل تقديم الطلب'), children: [{ id: 'terms', label: t('Terms', 'الشروط') }, { id: 'documents', label: t('Documents', 'المستندات') }] },
    { id: 'apply', label: t('The request', 'الطلب'), children: [{ id: 'form', label: t('Form', 'النموذج') }, { id: 'fees', label: t('Fees', 'الرسوم') }] },
  ] as HwTreeNode[],
});

/** The list that a server writes: one item for each node, parents first. */
const itemsOf = (nodes: readonly HwTreeNode[], level: number, state: (node: HwTreeNode) => string): string => nodes.map((node) => {
  const { id, label, icon, children, disabled, selectable, hasChildren, status } = node, branch = Boolean(children?.length || hasChildren || status);
  const flags = [disabled && 'aria-disabled="true"', selectable === false && 'data-hw-selectable="false"', hasChildren && 'data-hw-has-children', status && `data-hw-status="${status}"`].filter(Boolean).join(' ');
  const toggle = branch ? '<button type="button" class="hw-tree-toggle" data-hw-tree-toggle><span class="hw-icon" data-icon="arrow-down-01" data-size="sm" aria-hidden="true"></span></button>' : '';
  return `<li class="hw-tree-item" role="treeitem" aria-level="${level}" data-hw-value="${id}" ${state(node)} ${flags}>${toggle}${icon ? `<span class="hw-icon" data-icon="${icon}" data-size="sm" aria-hidden="true"></span>` : ''}<span class="hw-tree-label" data-hw-tree-label>${label}</span></li>${itemsOf(children ?? [], level + 1, state)}`;
}).join('');
const idsOf = (nodes: readonly HwTreeNode[]): string[] => nodes.flatMap(({ id, children }) => [id, ...idsOf(children ?? [])]);

export default {
  vanilla(root, context) {
    const { texts, servicesLabel, open, chosen, services, sectionsLabel, branches, searchLabel, countText, sections } = content(context);
    const words = `data-hw-expand-label="${texts.getExpandLabel}" data-hw-collapse-label="${texts.getCollapseLabel}" data-hw-loading-message="${texts.loadingMessage}" data-hw-error-message="${texts.errorMessage}" data-hw-retry-label="${texts.retryLabel}" data-hw-empty-message="${texts.emptyMessage}"`;
    html(root, `<div class="hw-stack"><ul class="hw-tree-view" data-hw="tree-view" data-hw-multiple="true" aria-label="${servicesLabel}" ${words}>${itemsOf(services('closed'), 1, ({ id }) => `${open.includes(id) ? 'aria-expanded="true"' : ''} ${chosen.includes(id) ? 'aria-checked="true"' : ''}`)}</ul>
      <div><label class="hw-label" for="vanilla-query">${searchLabel}</label><input class="hw-input" type="search" id="vanilla-query"></div>
      <ul class="hw-tree-view" data-hw="tree-view" aria-label="${sectionsLabel}" ${words}>${itemsOf(sections, 1, ({ id }) => `${branches.includes(id) ? 'aria-expanded="true"' : ''} ${id === 'terms' ? 'aria-selected="true"' : ''}`)}</ul><p class="hw-hint" role="status"></p></div>`);
    const [list, guide] = [...root.querySelectorAll<HTMLElement>('.hw-tree-view')] as [HTMLElement, HTMLElement], input = root.querySelector('input')!;
    const source = archiveSource((state) => {
      const item = list.querySelector<HTMLElement>('[data-hw-value="archive"]')!; if (state !== 'loaded') item.dataset.hwStatus = state;
      else { item.removeAttribute('data-hw-status'); item.removeAttribute('data-hw-has-children'); item.insertAdjacentHTML('afterend', itemsOf(services(state).at(-1)!.children!, 2, () => '')); }
      tree.refresh();
    });
    const tree = createTreeView(list, { onExpandedChange: source.open, onRetry: source.load }), pages = createTreeView(guide);
    input.addEventListener('input', () => {
      const found = input.value ? filterTree(sections, input.value) : undefined, shown = found && idsOf(found.items);
      for (const item of guide.querySelectorAll<HTMLElement>('[data-hw-value]')) item.toggleAttribute('data-hw-filtered', Boolean(shown && !shown.includes(item.dataset.hwValue!)));
      pages.refresh(); pages.setExpanded(found?.expanded ?? branches); root.querySelector('p')!.textContent = found ? countText(found.count) : '';
    });
    return () => { tree.destroy(); pages.destroy(); };
  },
  react(root, context) {
    const { texts, servicesLabel, open, chosen, services, sectionsLabel, branches, searchLabel, countText, sections } = content(context);
    function Trees() {
      const [archive, setArchive] = useState<Archive>('closed'), [source] = useState(() => archiveSource(setArchive)), [query, setQuery] = useState(''), [expanded, setExpanded] = useState(branches), found = query ? filterTree(sections, query) : undefined;
      const search = (next: string) => { setQuery(next); setExpanded(next ? filterTree(sections, next).expanded : branches); };
      return h('div', { className: 'hw-stack' },
        h(TreeView, { ...texts, multiple: true, label: servicesLabel, items: services(archive), defaultValue: chosen, defaultExpanded: open, onExpandedChange: source.open, onRetry: source.load }),
        h('div', null, h('label', { className: 'hw-label', htmlFor: 'react-query' }, searchLabel), h('input', { className: 'hw-input', type: 'search', id: 'react-query', value: query, onChange: (event) => search(event.currentTarget.value) })),
        h(TreeView, { ...texts, label: sectionsLabel, items: found?.items ?? sections, defaultValue: 'terms', expanded, onExpandedChange: setExpanded }), h('p', { className: 'hw-hint', role: 'status' }, found && countText(found.count)));
    }
    return mountReact(root, h(Trees));
  },
  vue(root, context) {
    const { texts, servicesLabel, open, chosen, services, sectionsLabel, branches, searchLabel, countText, sections } = content(context);
    const archive = ref<Archive>('closed'), source = archiveSource((state) => { archive.value = state; }), query = ref(''), expanded = ref(branches);
    const search = (event: Event) => { query.value = (event.target as HTMLInputElement).value; expanded.value = query.value ? filterTree(sections, query.value).expanded : branches; };
    return mountVue(root, { render: () => {
      const found = query.value ? filterTree(sections, query.value) : undefined;
      return vh('div', { class: 'hw-stack' }, [
        vh(VueTreeView, { ...texts, multiple: true, label: servicesLabel, items: services(archive.value), defaultValue: chosen, defaultExpanded: open, 'onUpdate:expanded': source.open, onRetry: source.load }),
        vh('div', [vh('label', { class: 'hw-label', for: 'vue-query' }, searchLabel), vh('input', { class: 'hw-input', type: 'search', id: 'vue-query', value: query.value, onInput: search })]),
        vh(VueTreeView, { ...texts, label: sectionsLabel, items: found?.items ?? sections, defaultValue: 'terms', expanded: expanded.value, 'onUpdate:expanded': (next: string[]) => { expanded.value = next; } }), vh('p', { class: 'hw-hint', role: 'status' }, found && countText(found.count)),
      ]);
    } });
  },
  angular(root, context) {
    const { texts, servicesLabel, open, chosen, services, sectionsLabel, branches, searchLabel, countText, sections } = content(context);
    const words = Object.keys(texts).map((name) => `[${name}]="texts.${name}"`).join(' ');
    @Component({ selector: 'fixture-tree-view', standalone: true, imports: [HwTreeViewComponent], template: `<div class="hw-stack">
      <hw-tree-view ${words} multiple [label]="servicesLabel" [items]="services()" [value]="chosen" [expanded]="open" (expandedChange)="source.open($event)" (retried)="source.load()" />
      <div><label class="hw-label" for="angular-query">{{ searchLabel }}</label><input class="hw-input" type="search" id="angular-query" (input)="search($any($event.target).value)"></div>
      <hw-tree-view ${words} [label]="sectionsLabel" [items]="found()?.items ?? sections" value="terms" [(expanded)]="expanded" /><p class="hw-hint" role="status">{{ countText() }}</p></div>` })
    class FixtureTreeView {
      texts = texts; servicesLabel = servicesLabel; open = open; chosen = chosen; services = signal(services('closed')); source = archiveSource((state) => this.services.set(services(state)));
      sectionsLabel = sectionsLabel; searchLabel = searchLabel; sections = sections; expanded = signal(branches); found = signal<ReturnType<typeof filterTree<HwTreeNode>> | undefined>(undefined);
      countText() { const found = this.found(); return found ? countText(found.count) : ''; }
      search(query: string) { const found = query ? filterTree(sections, query) : undefined; this.found.set(found); this.expanded.set(found?.expanded ?? branches); }
    }
    return mountAngular(root, FixtureTreeView);
  },
} satisfies FixtureCase;
