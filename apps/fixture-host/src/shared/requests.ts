// Content of the filter-panel, results-view and request-list cases: a list of service requests that a reader filters,
// sorts and pages. The texts, the data and the search are the application's part; the packages have none of them.
import { formatDate } from '@hawiyah/core';
import type { AppliedFilterItem, Option } from '@hawiyah/core';
import type { FixtureContext } from '../host';

type Translate = FixtureContext['t'];

/** Writes what a component reported to `data-log` of the adapter's section, for the spec to read. */
export function recorder(root: HTMLElement): (entry: unknown) => void {
  const section = root.closest('section')!, log: unknown[] = [];
  section.dataset.log = '[]';
  return (entry) => { log.push(entry); section.dataset.log = JSON.stringify(log); };
}

/** Arabic words for a number of things: one, two, 3 to 10, and from 11. */
const arabicCount = (count: number, one: string, two: string, few: string, many: string) =>
  count === 1 ? one : count === 2 ? two : count % 100 >= 3 && count % 100 <= 10 ? `${count} ${few}` : `${count} ${many}`;

export const filterTexts = (t: Translate) => ({
  label: t('Filter requests', 'تصفية الطلبات'),
  filterLabel: t('Filter', 'تصفية'),
  applyLabel: t('Apply filters', 'تطبيق التصفية'),
  clearLabel: t('Clear all', 'مسح الكل'),
  appliedLabel: t('Applied filters', 'عوامل التصفية المطبَّقة'),
  getActiveMessage: (count: number) => t(`${count} applied`, arabicCount(count, 'عامل واحد', 'عاملان', 'عوامل', 'عاملًا')),
  getRemoveLabel: ({ label }: AppliedFilterItem) => t(`Remove the filter (${label})`, `إزالة عامل التصفية (${label})`),
  removeTemplate: t('Remove the filter ({label})', 'إزالة عامل التصفية ({label})'),
  status: t('Status', 'الحالة'),
  details: t('Request details', 'بيانات الطلب'),
  number: t('Request number', 'رقم الطلب'),
  numberHint: t('For example, REQ-1042.', 'مثال: REQ-1042.'),
  numberError: t('No request has this number. Check it and try again.', 'لا يوجد طلب بهذا الرقم. تحقق من الرقم وحاول مرة أخرى.'),
  region: t('Region', 'المنطقة'),
  anyRegion: t('All regions', 'جميع المناطق'),
});

export const statuses = (t: Translate): Option[] => [
  { value: 'review', label: t('Under review', 'قيد المراجعة') },
  { value: 'documents', label: t('Awaiting documents', 'بانتظار استكمال المستندات') },
  { value: 'approved', label: t('Approved', 'معتمد') },
  { value: 'rejected', label: t('Rejected', 'مرفوض') },
];
export const regions = (t: Translate): Option[] => [
  { value: 'riyadh', label: t('Riyadh', 'الرياض') },
  { value: 'makkah', label: t('Makkah', 'مكة المكرمة') },
  { value: 'eastern', label: t('Eastern Province', 'المنطقة الشرقية') },
];
const services = (t: Translate) => [
  t('Issue a construction licence', 'إصدار رخصة إنشائية'),
  t('Renew a commercial licence', 'تجديد رخصة تجارية'),
  t('Certified copy of a document', 'نسخة مصدّقة من وثيقة'),
  t('Change of address', 'تحديث العنوان الوطني'),
];

/** 28 requests, one every 3 days before 28 February 2026. */
const requests = Array.from({ length: 28 }, (_, index) => ({
  number: `REQ-${1001 + index * 7}`,
  service: index % 4,
  region: ['riyadh', 'makkah', 'eastern'][index % 3]!,
  status: ['review', 'approved', 'documents', 'review', 'rejected'][index % 5]!,
  date: new Date(Date.UTC(2026, 1, 28 - index * 3)).toISOString().slice(0, 10),
}));

export interface RequestFilters { number: string; status: readonly string[]; region: string }
export interface RequestQuery extends RequestFilters { sort: string; pageSize: number; page: number }
const noFilters: RequestFilters = { number: '', status: [], region: '' };
export type RequestRow = Record<'number' | 'service' | 'region' | 'status' | 'date', string>;

/** The answer of the application's server. Without a query: the first page of all requests. */
export function search(t: Translate, change: Partial<RequestQuery> = {}): { rows: RequestRow[]; total: number; pages: number } {
  const query: RequestQuery = { ...noFilters, sort: 'newest', pageSize: 10, page: 1, ...change };
  const text = (options: Option[], value: string) => options.find((option) => option.value === value)!.label;
  const found = requests.filter((item) => (!query.number || item.number === query.number) && (!query.region || item.region === query.region) && (!query.status.length || query.status.includes(item.status)));
  const sorted = query.sort === 'oldest' ? [...found].reverse() : query.sort === 'number' ? [...found].sort((a, b) => Number(a.number.slice(4)) - Number(b.number.slice(4))) : found;
  return {
    total: found.length,
    pages: Math.max(1, Math.ceil(found.length / query.pageSize)),
    rows: sorted.slice((query.page - 1) * query.pageSize, query.page * query.pageSize).map((item) => ({
      number: item.number, service: services(t)[item.service]!, region: text(regions(t), item.region), status: text(statuses(t), item.status),
      date: formatDate(item.date, { locale: t('en-GB', 'ar-SA'), day: 'numeric', month: 'long', year: 'numeric' }),
    })),
  };
}

export const resultsTexts = (t: Translate) => ({
  title: t('My requests', 'طلباتي'),
  getResultsMessage: (total: number) => t(total === 1 ? '1 request' : `${total} requests`, arabicCount(total, 'طلب واحد', 'طلبان', 'طلبات', 'طلبًا')),
  loadingMessage: t('Loading the requests', 'جارٍ تحميل الطلبات'),
  emptyTitle: t('No request matches the filters', 'لا توجد طلبات مطابقة لعوامل التصفية'),
  emptyDescription: t('Remove a filter, or choose another status or region.', 'أزل أحد عوامل التصفية، أو اختر حالة أو منطقة أخرى.'),
  errorMessage: t('The requests could not be loaded. Check your connection and try again.', 'تعذّر تحميل الطلبات. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.'),
  retryLabel: t('Try again', 'إعادة المحاولة'),
  sortLabel: t('Sort by', 'الترتيب حسب'),
  sortOptions: [
    { value: 'newest', label: t('Newest first', 'الأحدث أولًا') },
    { value: 'oldest', label: t('Oldest first', 'الأقدم أولًا') },
    { value: 'number', label: t('Request number', 'رقم الطلب') },
    { value: 'fee', label: t('Fee (not available)', 'الرسوم (غير متاح)'), disabled: true },
  ] as Option[],
  pageSizeLabel: t('Per page', 'لكل صفحة'),
  pageSizeOptions: [5, 10, 25],
  exportLabel: t('Export the list', 'تصدير القائمة'),
  caption: t('Service requests', 'طلبات الخدمات'),
  columns: [
    { key: 'number', label: t('Number', 'الرقم'), rowHeader: true },
    { key: 'service', label: t('Service', 'الخدمة') },
    { key: 'region', label: t('Region', 'المنطقة') },
    { key: 'status', label: t('Status', 'الحالة') },
    { key: 'date', label: t('Submitted on', 'تاريخ التقديم') },
  ],
  paginationLabel: t('Pages of the request list', 'صفحات قائمة الطلبات'),
  previousLabel: t('Previous page', 'الصفحة السابقة'),
  nextLabel: t('Next page', 'الصفحة التالية'),
  getPageLabel: (page: number) => t(`Page ${page}`, `الصفحة ${page}`),
  getGapLabel: (start: number, end: number) => t(`Pages ${start} to ${end}`, `الصفحات من ${start} إلى ${end}`),
  jumpLabel: t('Page number', 'رقم الصفحة'),
  goLabel: t('Go', 'انتقال'),
});

/** The documented vanilla markup of a table, a pagination and the select of the results header. The hook of the table makes its
 * area a tab stop only while a side hides something, as the adapters do. */
export function tableMarkup(text: ReturnType<typeof resultsTexts>, rows: readonly RequestRow[], id: string): string {
  return `<div class="hw-table-wrap" data-hw="data-table" tabindex="0" role="region" aria-labelledby="${id}"><table class="hw-table"><caption id="${id}">${text.caption}</caption><thead><tr>${text.columns.map((column) => `<th scope="col">${column.label}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${text.columns.map((column) => (column.rowHeader ? `<th scope="row">${row[column.key as keyof RequestRow]}</th>` : `<td>${row[column.key as keyof RequestRow]}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
/** With a number of pages the page buttons are authored, else the controller renders them. */
export function paginationMarkup(text: ReturnType<typeof resultsTexts>, pages?: number): string {
  const arrow = (which: 'previous' | 'next', label: string) => `<button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="${which}" data-hw-${which} type="button" aria-label="${label}"></button>`;
  return `<nav class="hw-pagination" aria-label="${text.paginationLabel}">${arrow('previous', text.previousLabel)}${pages ? Array.from({ length: pages }, (_, index) => `<button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="${index + 1}" type="button" aria-label="${text.getPageLabel(index + 1)}">${index + 1}</button>`).join('') : '<span class="hw-pagination-items" data-hw-pagination-items></span>'}${arrow('next', text.nextLabel)}</nav>`;
}
export function selectMarkup(id: string, label: string, options: readonly Option[], hook: string): string {
  return `<div class="hw-results-control"><div class="hw-field"><label class="hw-label" for="${id}" id="${id}-label">${label}</label><select class="hw-select" id="${id}" ${hook}>${options.map((option) => `<option value="${option.value}"${option.disabled ? ' disabled' : ''}>${option.label}</option>`).join('')}</select></div></div>`;
}

export interface RequestListState extends ReturnType<typeof search> {
  /** What the controls of the panel show. */
  draft: RequestFilters;
  /** The filters in use. */
  applied: RequestFilters;
  sort: string; pageSize: number; page: number;
  status: 'ready' | 'loading' | 'empty' | 'error';
}
/** What the application of the request-list case keeps, and what it does when a component reports something. A request takes
 * 300 ms and fails while the browser is offline. The first page is there from the start, as after a server render. While the
 * body has `data-hold` no answer comes, so that a test can look at the list as it loads. */
export function createRequestList(t: Translate, changed: () => void) {
  let state: RequestListState = { ...search(t), draft: noFilters, applied: noFilters, sort: 'newest', pageSize: 10, page: 1, status: 'ready' }, latest = 0;
  const update = (change: Partial<RequestListState>) => { state = { ...state, ...change }; changed(); };
  const load = (change: Partial<RequestListState>) => {
    const request = ++latest;
    update({ ...change, status: 'loading' });
    const answer = (): void => {
      if (request !== latest) return;
      if (document.body.dataset.hold !== undefined) { setTimeout(answer, 20); return; }
      if (!navigator.onLine) { update({ status: 'error' }); return; }
      const { applied, sort, pageSize, page } = state, found = search(t, { ...applied, sort, pageSize, page });
      update({ ...found, status: found.total ? 'ready' : 'empty' });
    };
    setTimeout(answer, 300);
  };
  const without = (filters: RequestFilters, id: string): RequestFilters => (id === 'number' || id === 'region' ? { ...filters, [id]: '' } : { ...filters, status: filters.status.filter((value) => value !== id) });
  return {
    get state() { return state; },
    /** The chips: one for the number, one for each status, one for the region. */
    get items(): AppliedFilterItem[] {
      const { applied } = state, text = filterTexts(t), label = (options: Option[], value: string) => options.find((option) => option.value === value)!.label;
      return [
        ...(applied.number ? [{ id: 'number', label: `${text.number}: ${applied.number}` }] : []),
        ...applied.status.map((value) => ({ id: value, label: `${text.status}: ${label(statuses(t), value)}` })),
        ...(applied.region ? [{ id: 'region', label: `${text.region}: ${label(regions(t), applied.region)}` }] : []),
      ];
    },
    edit: (change: Partial<RequestFilters>) => update({ draft: { ...state.draft, ...change } }),
    check: (value: string, on: boolean) => update({ draft: { ...state.draft, status: statuses(t).map((option) => option.value).filter((status) => (status === value ? on : state.draft.status.includes(status))) } }),
    apply: () => load({ applied: state.draft, page: 1 }),
    clear: () => load({ draft: noFilters, applied: noFilters, page: 1 }),
    remove: (id: string) => load({ draft: without(state.draft, id), applied: without(state.applied, id), page: 1 }),
    sortBy: (sort: string) => load({ sort, page: 1 }),
    resize: (pageSize: number) => load({ pageSize, page: 1 }),
    turnTo: (page: number) => load({ page }),
    retry: () => load({}),
  };
}
