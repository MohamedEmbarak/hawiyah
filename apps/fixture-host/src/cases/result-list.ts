// result-list: the results of a search with marked words, documents with an icon, a compact list, and results by section.
// It moves nothing. The first entry of the search has content and buttons of the application.
import { Component } from '@angular/core';
import { HwResultListComponent, type HwResultListItem, type HwResultListSection } from '@hawiyah/angular';
import { getMatchSegments } from '@hawiyah/core';
import { ResultList } from '@hawiyah/react';
import { ResultList as VueResultList } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const picture = (colour: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="${colour}"/></svg>`)}`;
interface List { look: string; label?: string; query?: string; variant?: 'compact'; items?: readonly HwResultListItem[]; sections?: readonly HwResultListSection[] }
const texts = (t: FixtureContext['t']) => {
  const permit: HwResultListItem = { id: 'permit', title: t('Issue a building permit', 'إصدار رخصة بناء'), href: '#permit', description: t('Get a permit for a new building, or change the permit you have.', 'احصل على رخصة لمبنى جديد، أو عدّل الرخصة القائمة.'), category: t('Service', 'خدمة'), metadata: [{ label: t('Duration', 'المدة'), value: t('5 working days', '5 أيام عمل') }, { label: t('Fee', 'الرسوم'), value: t('Depends on the area', 'حسب المساحة') }], image: { src: picture('#1b8354'), alt: t('Plan of a two-storey house', 'مخطط منزل من طابقين') } };
  const news: HwResultListItem = { id: 'news', title: t('Permits are now issued within five days in every municipality of the region', 'إصدار الرخص خلال خمسة أيام في جميع بلديات المنطقة'), href: '#news', description: t('The new building rules start in January.', 'يبدأ العمل باشتراطات البناء الجديدة في يناير.'), category: t('News', 'خبر'), metadata: [{ value: t('27 October 2026', '27 أكتوبر 2026'), dateTime: '2026-10-27' }], image: { src: picture('#7a5cbf'), alt: '' } };
  const rules: HwResultListItem = { id: 'rules', title: t('Requirements for building in historic districts', 'اشتراطات البناء في المناطق التاريخية'), href: '#rules', description: t('For owners and engineering offices.', 'للملاك والمكاتب الهندسية.'), metadata: [{ value: 'PDF' }, { label: t('Size', 'الحجم'), value: t('2.4 MB', '2.4 م.ب') }, { label: t('Updated', 'آخر تحديث'), value: t('1 October 2026', '1 أكتوبر 2026'), dateTime: '2026-10-01' }], icon: 'file-01' };
  const plans: HwResultListItem = { id: 'plans', title: t('Archive of plans (on request)', 'أرشيف المخططات (عند الطلب)'), icon: 'folder-01' };
  return {
    note: t('Open for applications', 'التقديم متاح'), start: t('Start', 'ابدأ'), startPermit: t('Start: issue a building permit', 'ابدأ: إصدار رخصة بناء'),
    lists: [
      { look: 'search', label: t('Search results', 'نتائج البحث'), query: t('building permit', 'رخصه البناء'), items: [permit, news] },
      { look: 'documents', label: t('Documents', 'المستندات'), items: [rules, plans] },
      { look: 'compact', label: t('Latest', 'الأحدث'), variant: 'compact', items: [news, rules] },
      { look: 'sections', sections: [{ id: 'services', title: t('Services', 'الخدمات'), items: [permit] }, { id: 'guides', title: t('Guides', 'الأدلة'), items: [] }, { id: 'documents', title: t('Documents of the municipality', 'مستندات البلدية'), items: [rules, plans] }] },
    ] satisfies List[] as List[],
  };
};
/** The search shows what an application adds to an entry. */
const ofPermit = (look: string, item: HwResultListItem) => look === 'search' && item.id === 'permit';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { note, start, startPermit, lists } = texts(t);
    const marked = (text: string, query = '') => getMatchSegments(text, query).map((part) => part.match ? `<mark class="hw-result-match">${part.text}</mark>` : part.text).join('');
    const entry = ({ look, query, variant }: List, item: HwResultListItem, level: number) => {
      const { title, href, description, category, metadata = [], image, icon } = item, full = variant !== 'compact';
      const details = metadata.map(({ label, value, dateTime }) => `<li>${label ? `<span class="hw-result-label">${label}</span> ` : ''}<bdi>${dateTime ? `<time datetime="${dateTime}">${value}</time>` : value}</bdi></li>`).join('');
      return `<li class="hw-result">${full && icon ? `<span class="hw-result-icon" aria-hidden="true"><span class="hw-icon" data-icon="${icon}" aria-hidden="true"></span></span>` : ''}<div class="hw-result-body"><h${level} class="hw-result-title">${href ? `<a class="hw-link" href="${href}">${marked(title, query)}</a>` : marked(title, query)}</h${level}>${full && description ? `<p class="hw-result-description">${marked(description, query)}</p>` : ''}${ofPermit(look, item) ? `<p>${note}</p>` : ''}${category || details ? `<ul class="hw-result-metadata" role="list">${category ? `<li><span class="hw-badge" data-tone="neutral">${category}</span></li>` : ''}${details}</ul>` : ''}${ofPermit(look, item) ? `<div class="hw-result-actions"><button type="button" class="hw-button" data-variant="secondary" data-size="sm" aria-label="${startPermit}">${start}</button></div>` : ''}</div>${full && image ? `<img class="hw-result-image" loading="lazy" src="${image.src}" alt="${image.alt}">` : ''}</li>`;
    };
    const list = (of: List, items: readonly HwResultListItem[], level: number, name = '') => `<ul class="hw-result-list" role="list"${name}${of.variant ? ` data-variant="${of.variant}"` : ''}>${items.map((item) => entry(of, item, level)).join('')}</ul>`;
    html(root, lists.map((of) => `<div data-look="${of.look}">${of.items ? list(of, of.items, 3, ` aria-label="${of.label}"`)
      : `<div class="hw-result-sections">${of.sections!.map(({ title, items }, index) => items.length ? `<section class="hw-result-section" aria-labelledby="found-${index + 1}"><h3 class="hw-result-section-title" id="found-${index + 1}">${title}</h3>${list(of, items, 4)}</section>` : '').join('')}</div>`}</div>`).join(''));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const { note, start, startPermit, lists } = texts(t);
    return mountReact(root, lists.map(({ look, ...list }) => h('div', { key: look, 'data-look': look }, h(ResultList, {
      ...list as { label: string; items: readonly HwResultListItem[] },
      renderItem: (item: HwResultListItem) => ofPermit(look, item) && h('p', null, note),
      renderActions: (item: HwResultListItem) => ofPermit(look, item) && h('button', { type: 'button', className: 'hw-button', 'data-variant': 'secondary', 'data-size': 'sm', 'aria-label': startPermit }, start),
    }))));
  },
  vue(root, { t }) {
    const { note, start, startPermit, lists } = texts(t);
    return mountVue(root, { render: () => lists.map(({ look, ...list }) => vh('div', { key: look, 'data-look': look }, [vh(VueResultList, list, {
      item: ({ item }: { item: HwResultListItem }) => ofPermit(look, item) ? [vh('p', note)] : [],
      actions: ({ item }: { item: HwResultListItem }) => ofPermit(look, item) ? [vh('button', { type: 'button', class: 'hw-button', 'data-variant': 'secondary', 'data-size': 'sm', 'aria-label': startPermit }, start)] : [],
    })])) });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-result-list',
      standalone: true,
      imports: [HwResultListComponent],
      template: `@for (list of text.lists; track list.look) {<div [attr.data-look]="list.look"><ng-template #note let-item>@if (ofPermit(list.look, item)) {<p>{{ text.note }}</p>}</ng-template><ng-template #start let-item>@if (ofPermit(list.look, item)) {<button type="button" class="hw-button" data-variant="secondary" data-size="sm" [attr.aria-label]="text.startPermit">{{ text.start }}</button>}</ng-template><hw-result-list [label]="list.label ?? ''" [query]="list.query ?? ''" [variant]="list.variant" [items]="list.items ?? []" [sections]="list.sections" [itemTemplate]="note" [actionsTemplate]="list.look === 'search' ? start : undefined" /></div>}`,
    })
    class FixtureResultList {
      text = text; ofPermit = ofPermit;
    }
    return mountAngular(root, FixtureResultList);
  },
};

export default fixture;
