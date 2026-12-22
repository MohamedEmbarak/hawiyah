---
source:
  summary: 6feab4989c71
  example: fcf150d5410a
  variants-and-states: 6f864b7d5dca
  api: a5ba5981c573
  accessibility: 831060289045
  rtl-and-localisation: a46012529da2
  platforms-code-reference: c4b8ecf4705a
---
# عرض النتائج

عرض النتائج هو الإطار المحيط بقائمة نتائج: عنوانها، وعدد النتائج، وعناصر التحكم في ترتيبها وفي عدد البنود في الصفحة، وصفحات القائمة. ويُعلم القارئ أيضًا عندما تكون القائمة قيد التحميل، وعندما لا توجد نتائج مطابقة، وعندما يتعذّر تحميلها.

## مثال

يسمّي العنوان المنطقة، ويذكر النص الذي بجانبه عدد النتائج. وتُعرض قائمة الاختيار الخاصة بالترتيب وقائمة الاختيار الخاصة بعدد البنود في الصفحة عندما تُمرَّر خياراتهما. أما قائمة النتائج فمن محتوى التطبيق، وهي هنا [جدول](./table.md)، وكذلك [ترقيم الصفحات](./pagination.md) تحتها. وليس لعناصر التحكم في هذا المثال معالجات، فتبقى البنود كما هي.

استخدم عرض النتائج حول قائمة يحمّلها التطبيق على أجزاء، مثل طلبات مقدّم الطلب أو نتائج البحث، وضع بجانبه [لوحة التصفية](./filter-panel.md) عندما يضيّق القارئ القائمة. أما الجدول الذي تقع صفوفه كلها في الصفحة ولا يحتاج إلا إلى الفرز فاستخدم له [جدول البيانات](./data-table.md). ولا تحتاج القائمة القصيرة التي تُعرض كاملة دائمًا إلا إلى عنوان.

لا يحمّل المكوّن البنود ولا يرتّبها ولا يعدّها. فهو يُبلّغ عن الترتيب وعن عدد البنود في الصفحة اللذين يختارهما القارئ؛ ويحمّل التطبيق البنود، ويذكر عددها، ويختار الحالة التي تُعرض. ويخزّن التطبيق أيضًا الترتيب وعدد البنود ورقم الصفحة، في عنوان URL للصفحة مثلًا، ليتمكّن القارئ من العودة إلى الجزء نفسه من القائمة.

```html live example=basic static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">8 طلبات</p>
    <div class="hw-results-controls">
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="basic-sort" id="basic-sort-label">الترتيب حسب</label>
          <select class="hw-select" id="basic-sort" data-hw-results-sort>
            <option value="newest">الأحدث أولًا</option>
            <option value="oldest">الأقدم أولًا</option>
          </select>
        </div>
      </div>
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="basic-page-size" id="basic-page-size-label">العدد في الصفحة</label>
          <select class="hw-select" id="basic-page-size" data-hw-results-page-size>
            <option value="3">3</option>
            <option value="10">10</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <div class="hw-results-content">
    <div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="basic-caption">
      <table class="hw-table">
        <caption id="basic-caption">طلبات الخدمات</caption>
        <thead><tr><th scope="col">الرقم المرجعي</th><th scope="col">الخدمة</th><th scope="col">الحالة</th></tr></thead>
        <tbody>
          <tr><th scope="row">طلب-1048</th><td>نسخة من مستند</td><td>قيد المراجعة</td></tr>
          <tr><th scope="row">طلب-1047</th><td>تغيير العنوان</td><td>مكتمل</td></tr>
          <tr><th scope="row">طلب-1046</th><td>تحديث الملف الشخصي</td><td>بانتظار المستندات</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <div class="hw-results-pagination">
    <nav class="hw-pagination" data-hw="pagination" aria-label="صفحات طلباتي" data-hw-total="3" data-hw-current="1">
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="الصفحة السابقة"></button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="1" type="button" aria-label="الصفحة 1">1</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="2" type="button" aria-label="الصفحة 2">2</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" type="button" aria-label="الصفحة 3">3</button>
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="الصفحة التالية"></button>
    </nav>
  </div>
</section>
```

```tsx live example=basic
<ResultsView
  title="طلباتي"
  resultsMessage="8 طلبات"
  sortLabel="الترتيب حسب"
  sortOptions={[
    { value: 'newest', label: 'الأحدث أولًا' },
    { value: 'oldest', label: 'الأقدم أولًا' },
  ]}
  pageSizeLabel="العدد في الصفحة"
  pageSizeOptions={[3, 10]}
  pagination={
    <Pagination
      label="صفحات طلباتي"
      totalPages={3}
      previousLabel="الصفحة السابقة"
      nextLabel="الصفحة التالية"
      getPageLabel={(page) => `الصفحة ${page}`}
      getGapLabel={(start, end) => `الصفحات من ${start} إلى ${end}`}
      jumpLabel="رقم الصفحة"
      goLabel="انتقال"
    />
  }
>
  <Table
    caption="طلبات الخدمات"
    emptyMessage="لا توجد طلبات خدمات."
    columns={[
      { key: 'reference', label: 'الرقم المرجعي', rowHeader: true },
      { key: 'service', label: 'الخدمة' },
      { key: 'status', label: 'الحالة' },
    ]}
    rows={[
      { reference: 'طلب-1048', service: 'نسخة من مستند', status: 'قيد المراجعة' },
      { reference: 'طلب-1047', service: 'تغيير العنوان', status: 'مكتمل' },
      { reference: 'طلب-1046', service: 'تحديث الملف الشخصي', status: 'بانتظار المستندات' },
    ]}
  />
</ResultsView>
```

```vue live example=basic
<ResultsView
  title="طلباتي"
  results-message="8 طلبات"
  sort-label="الترتيب حسب"
  :sort-options="[
    { value: 'newest', label: 'الأحدث أولًا' },
    { value: 'oldest', label: 'الأقدم أولًا' },
  ]"
  page-size-label="العدد في الصفحة"
  :page-size-options="[3, 10]"
>
  <Table
    caption="طلبات الخدمات"
    empty-message="لا توجد طلبات خدمات."
    :columns="[
      { key: 'reference', label: 'الرقم المرجعي', rowHeader: true },
      { key: 'service', label: 'الخدمة' },
      { key: 'status', label: 'الحالة' },
    ]"
    :rows="[
      { reference: 'طلب-1048', service: 'نسخة من مستند', status: 'قيد المراجعة' },
      { reference: 'طلب-1047', service: 'تغيير العنوان', status: 'مكتمل' },
      { reference: 'طلب-1046', service: 'تحديث الملف الشخصي', status: 'بانتظار المستندات' },
    ]"
  />
  <template #pagination>
    <Pagination
      label="صفحات طلباتي"
      :total-pages="3"
      previous-label="الصفحة السابقة"
      next-label="الصفحة التالية"
      :get-page-label="(page) => `الصفحة ${page}`"
      :get-gap-label="(start, end) => `الصفحات من ${start} إلى ${end}`"
      jump-label="رقم الصفحة"
      go-label="انتقال"
    />
  </template>
</ResultsView>
```

```ts live example=basic framework=angular
template: `<hw-results-view
  title="طلباتي"
  resultsMessage="8 طلبات"
  sortLabel="الترتيب حسب"
  [sortOptions]="[
    { value: 'newest', label: 'الأحدث أولًا' },
    { value: 'oldest', label: 'الأقدم أولًا' },
  ]"
  pageSizeLabel="العدد في الصفحة"
  [pageSizeOptions]="[3, 10]"
>
  <hw-table
    caption="طلبات الخدمات"
    emptyMessage="لا توجد طلبات خدمات."
    [columns]="[
      { key: 'reference', label: 'الرقم المرجعي', rowHeader: true },
      { key: 'service', label: 'الخدمة' },
      { key: 'status', label: 'الحالة' },
    ]"
    [rows]="[
      { reference: 'طلب-1048', service: 'نسخة من مستند', status: 'قيد المراجعة' },
      { reference: 'طلب-1047', service: 'تغيير العنوان', status: 'مكتمل' },
      { reference: 'طلب-1046', service: 'تحديث الملف الشخصي', status: 'بانتظار المستندات' },
    ]"
  />
  <hw-pagination
    hwResultsPagination
    label="صفحات طلباتي"
    [totalPages]="3"
    previousLabel="الصفحة السابقة"
    nextLabel="الصفحة التالية"
    [getPageLabel]="(page) => 'الصفحة ' + page"
    [getGapLabel]="(start, end) => 'الصفحات من ' + start + ' إلى ' + end"
    jumpLabel="رقم الصفحة"
    goLabel="انتقال"
  />
</hw-results-view>`
```

## الأشكال والحالات

يبقى العنوان وعناصر التحكم في مكانها في كل الحالات. والنص الذي بجانب العنوان منطقة حيّة واحدة لا تغادر الصفحة أبدًا، فتعلن التقنيات المساعدة كل تغيير فيه. ويضبط التطبيق الحالة في `status`:

جدول: حالات عرض النتائج

| الحالة | النص بجانب العنوان | القائمة والصفحات |
| --- | --- | --- |
| `ready` | نص `resultsMessage`، وفيه عدد النتائج. | تُعرض القائمة والصفحات. |
| `loading` | نص `loadingMessage`. | تبقى القائمة والصفحات، وتُعلَّم القائمة بأنها قيد التحميل. |
| `empty` | نص `emptyTitle`، للتقنيات المساعدة وحدها. | تُخفى القائمة والصفحات، وتُعرض مكانهما رسالة عدم وجود النتائج. |
| `error` | لا نص فيه؛ ويُعلن التنبيه الذي فوق القائمة نص `errorMessage`. | تبقى القائمة والصفحات. |

### الترتيب وعدد البنود والصفحات

في أمثلة React وVue وAngular يحفظ التطبيق في حالته الترتيب وعدد البنود في الصفحة ورقم الصفحة، ويعرض البنود التي تناسبها. ويعيد الترتيب الجديد أو العدد الجديد القارئَ إلى الصفحة الأولى، ويبقى التركيز على قائمة الاختيار. وبعد الانتقال إلى صفحة أخرى يستدعي التطبيق `focus()` في المكوّن، فينتقل التركيز إلى العنوان، ليبدأ القارئ من أول البنود الجديدة. وترتّب الأمثلة قائمة قصيرة وتقسّمها في المتصفح. وإذا كان الخادم يتولّى ذلك، أرسلت المعالجات نفسها طلبًا إليه: يضبط التطبيق `status` على `loading`، ثم على الحالة التي تناسب الرد. وليس في مقطع `html` برنامج نصي، فلا تغيّر عناصر التحكم فيه البنود؛ ويؤدي البرنامج النصي الوارد بعد الأمثلة هذه الخطوات.

```html live example=pages static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">5 طلبات</p>
    <div class="hw-results-controls">
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="pages-sort" id="pages-sort-label">الترتيب حسب</label>
          <select class="hw-select" id="pages-sort" data-hw-results-sort>
            <option value="newest">الأحدث أولًا</option>
            <option value="oldest">الأقدم أولًا</option>
          </select>
        </div>
      </div>
      <div class="hw-results-control">
        <div class="hw-field">
          <label class="hw-label" for="pages-page-size" id="pages-page-size-label">العدد في الصفحة</label>
          <select class="hw-select" id="pages-page-size" data-hw-results-page-size>
            <option value="2">2</option>
            <option value="5">5</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>طلب-1048: نسخة من مستند</li>
      <li>طلب-1047: تغيير العنوان</li>
    </ul>
  </div>
  <div class="hw-results-pagination">
    <nav class="hw-pagination" data-hw="pagination" aria-label="صفحات طلباتي" data-hw-total="3" data-hw-current="1">
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="الصفحة السابقة"></button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="1" type="button" aria-label="الصفحة 1">1</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="2" type="button" aria-label="الصفحة 2">2</button>
      <button class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" type="button" aria-label="الصفحة 3">3</button>
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="الصفحة التالية"></button>
    </nav>
  </div>
</section>
```

```tsx live example=pages
import { useRef, useState } from 'react';
import { Pagination, ResultsView } from '@hawiyah/react';

const requests = [
  'طلب-1048: نسخة من مستند',
  'طلب-1047: تغيير العنوان',
  'طلب-1046: تحديث الملف الشخصي',
  'طلب-1045: تجديد ترخيص',
  'طلب-1044: نسخة من إفادة',
];

export default function Example() {
  const results = useRef<HTMLElement>(null);
  const [sort, setSort] = useState('newest');
  const [pageSize, setPageSize] = useState(2);
  const [page, setPage] = useState(1);
  const sorted = sort === 'oldest' ? [...requests].reverse() : requests;

  return (
    <ResultsView
      ref={results}
      title="طلباتي"
      resultsMessage={`${requests.length} طلبات`}
      sortLabel="الترتيب حسب"
      sortOptions={[
        { value: 'newest', label: 'الأحدث أولًا' },
        { value: 'oldest', label: 'الأقدم أولًا' },
      ]}
      sort={sort}
      onSortChange={(value) => {
        setSort(value);
        setPage(1);
      }}
      pageSizeLabel="العدد في الصفحة"
      pageSizeOptions={[2, 5]}
      pageSize={pageSize}
      onPageSizeChange={(value) => {
        setPageSize(value);
        setPage(1);
      }}
      pagination={
        <Pagination
          label="صفحات طلباتي"
          page={page}
          totalPages={Math.ceil(requests.length / pageSize)}
          onPageChange={(value) => {
            setPage(value);
            results.current?.focus();
          }}
          previousLabel="الصفحة السابقة"
          nextLabel="الصفحة التالية"
          getPageLabel={(value) => `الصفحة ${value}`}
          getGapLabel={(start, end) => `الصفحات من ${start} إلى ${end}`}
          jumpLabel="رقم الصفحة"
          goLabel="انتقال"
        />
      }
    >
      <ul>
        {sorted.slice((page - 1) * pageSize, page * pageSize).map((request) => (
          <li key={request}>{request}</li>
        ))}
      </ul>
    </ResultsView>
  );
}
```

```vue live example=pages
<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Pagination, ResultsView } from '@hawiyah/vue';

const requests = [
  'طلب-1048: نسخة من مستند',
  'طلب-1047: تغيير العنوان',
  'طلب-1046: تحديث الملف الشخصي',
  'طلب-1045: تجديد ترخيص',
  'طلب-1044: نسخة من إفادة',
];
const results = useTemplateRef<{ focus(): void }>('results');
const sort = ref('newest');
const pageSize = ref(2);
const page = ref(1);
const shown = computed(() => {
  const sorted = sort.value === 'oldest' ? [...requests].reverse() : requests;
  return sorted.slice((page.value - 1) * pageSize.value, page.value * pageSize.value);
});

function sortBy(value: string) {
  sort.value = value;
  page.value = 1;
}

function resize(value: number) {
  pageSize.value = value;
  page.value = 1;
}

function turnTo(value: number) {
  page.value = value;
  results.value?.focus();
}
</script>

<template>
  <ResultsView
    ref="results"
    title="طلباتي"
    :results-message="`${requests.length} طلبات`"
    sort-label="الترتيب حسب"
    :sort-options="[
      { value: 'newest', label: 'الأحدث أولًا' },
      { value: 'oldest', label: 'الأقدم أولًا' },
    ]"
    :sort="sort"
    page-size-label="العدد في الصفحة"
    :page-size-options="[2, 5]"
    :page-size="pageSize"
    @update:sort="sortBy"
    @update:page-size="resize"
  >
    <ul>
      <li v-for="request in shown" :key="request">{{ request }}</li>
    </ul>
    <template #pagination>
      <Pagination
        label="صفحات طلباتي"
        :page="page"
        :total-pages="Math.ceil(requests.length / pageSize)"
        previous-label="الصفحة السابقة"
        next-label="الصفحة التالية"
        :get-page-label="(value) => `الصفحة ${value}`"
        :get-gap-label="(start, end) => `الصفحات من ${start} إلى ${end}`"
        jump-label="رقم الصفحة"
        go-label="انتقال"
        @update:page="turnTo"
      />
    </template>
  </ResultsView>
</template>
```

```ts live example=pages framework=angular
import { Component, computed, signal, viewChild } from '@angular/core';
import { HwPaginationComponent, HwResultsViewComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwPaginationComponent, HwResultsViewComponent],
  template: `
    <hw-results-view
      title="طلباتي"
      [resultsMessage]="requests.length + ' طلبات'"
      sortLabel="الترتيب حسب"
      [sortOptions]="sortOptions"
      [sort]="sort()"
      (sortChange)="sortBy($event)"
      pageSizeLabel="العدد في الصفحة"
      [pageSizeOptions]="pageSizeOptions"
      [pageSize]="pageSize()"
      (pageSizeChange)="resize($event)"
    >
      <ul>
        @for (request of shown(); track request) {
          <li>{{ request }}</li>
        }
      </ul>
      <hw-pagination
        hwResultsPagination
        label="صفحات طلباتي"
        [page]="page()"
        [totalPages]="totalPages()"
        (pageChange)="turnTo($event)"
        previousLabel="الصفحة السابقة"
        nextLabel="الصفحة التالية"
        [getPageLabel]="pageLabel"
        [getGapLabel]="gapLabel"
        jumpLabel="رقم الصفحة"
        goLabel="انتقال"
      />
    </hw-results-view>
  `,
})
export class ExampleComponent {
  private readonly results = viewChild.required(HwResultsViewComponent);
  readonly requests = [
    'طلب-1048: نسخة من مستند',
    'طلب-1047: تغيير العنوان',
    'طلب-1046: تحديث الملف الشخصي',
    'طلب-1045: تجديد ترخيص',
    'طلب-1044: نسخة من إفادة',
  ];
  readonly sortOptions = [
    { value: 'newest', label: 'الأحدث أولًا' },
    { value: 'oldest', label: 'الأقدم أولًا' },
  ];
  readonly pageSizeOptions = [2, 5];
  readonly sort = signal('newest');
  readonly pageSize = signal(2);
  readonly page = signal(1);
  readonly totalPages = computed(() => Math.ceil(this.requests.length / this.pageSize()));
  readonly shown = computed(() => {
    const sorted = this.sort() === 'oldest' ? [...this.requests].reverse() : this.requests;
    return sorted.slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize());
  });

  readonly pageLabel = (page: number): string => `الصفحة ${page}`;
  readonly gapLabel = (start: number, end: number): string => `الصفحات من ${start} إلى ${end}`;

  sortBy(sort: string): void {
    this.sort.set(sort);
    this.page.set(1);
  }

  resize(pageSize: number): void {
    this.pageSize.set(pageSize);
    this.page.set(1);
  }

  turnTo(page: number): void {
    this.page.set(page);
    this.results().focus();
  }
}
```

في ترميز vanilla ينشئ التطبيق المتحكم بنفسه. ولا يحمل عنصر `section` حينئذٍ `data-hw`، لأن `enhance()` تنشئ له متحكمًا ثانيًا. والأسماء loadRequests وshowEntries وshowPages في البرنامج النصي تمثّل دوالّ في التطبيق: تطلب الأولى البيانات من خادمه، وتكتب الثانية البنود، وتنشئ الثالثة [ترقيم الصفحات](./pagination.md) لعدد الصفحات الجديد. ويحمّل السطر الأخير الصفحة الأولى. ويضمّ الترميز أيضًا التنبيه والرسالة الواردين في [تعذّر التحميل](#a-failed-request):

```ts
import { createResultsView } from '@hawiyah/vanilla';

const results = createResultsView(document.querySelector<HTMLElement>('.hw-results')!, {
  onSortChange: () => load(1),
  onPageSizeChange: () => load(1),
  onRetry: () => load(page),
});
let page = 1;
let latest = 0;

async function load(next: number) {
  const request = ++latest;
  page = next;
  results.setStatus('loading', 'Loading the requests');
  try {
    const answer = await loadRequests({ sort: results.sort, pageSize: results.pageSize, page });
    if (request !== latest) return;
    showEntries(answer.entries);
    showPages(page, answer.pages, (chosen) => {
      results.focus();
      load(chosen);
    });
    if (answer.total) results.setStatus('ready', `${answer.total} requests`);
    else results.setStatus('empty');
  } catch {
    if (request === latest) results.setStatus('error');
  }
}

load(page);
```

### عناصر تحكم بجانب قائمتَي الاختيار

يضع `toolbar` عناصر تحكم أخرى بعد قائمتَي الاختيار، مثل زر يصدّر القائمة أو [مجموعة تبديل](./toggle-group.md) تغيّر طريقة عرضها. وهو منفذ في Vue، وعنصر يحمل الخاصية `hwResultsToolbar` في Angular، وتقع عناصر التحكم في ترميز vanilla في العنصر الذي يضمّ قائمتَي الاختيار.

```html live example=toolbar static
<section class="hw-results" data-hw="results-view">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">طلبان</p>
    <div class="hw-results-controls"><button type="button" class="hw-button" data-variant="secondary" data-size="md">تصدير القائمة</button></div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>طلب-1048: نسخة من مستند</li>
      <li>طلب-1047: تغيير العنوان</li>
    </ul>
  </div>
</section>
```

```tsx live example=toolbar
<ResultsView title="طلباتي" resultsMessage="طلبان" toolbar={<Button variant="secondary">تصدير القائمة</Button>}>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</ResultsView>
```

```vue live example=toolbar
<ResultsView title="طلباتي" results-message="طلبان">
  <template #toolbar><Button variant="secondary">تصدير القائمة</Button></template>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</ResultsView>
```

```ts live example=toolbar framework=angular
template: `<hw-results-view title="طلباتي" resultsMessage="طلبان">
  <button hwButton hwResultsToolbar variant="secondary">تصدير القائمة</button>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</hw-results-view>`
```

### التحميل

في أثناء تحميل البنود الأولى يضع التطبيق في القائمة [عنصر تحميل](./skeleton.md) أو محتوى مؤقتًا آخر. وفي المرات التالية يترك بنود الرد الأخير في مكانها، فتحتفظ الصفحة بارتفاعها ويحتفظ القارئ بموضعه فيها. ويُعلَن نص `loadingMessage`، وتحمل القائمة `aria-busy` إلى أن تتغيّر الحالة.

```html live example=loading static differences=results-view-adapter-attributes
<section class="hw-results" data-hw="results-view" data-status="loading">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">جارٍ تحميل الطلبات</p>
  </div>
  <div class="hw-results-content" aria-busy="true">
    <div class="hw-stack">
      <span class="hw-skeleton" aria-hidden="true"></span>
      <span class="hw-skeleton" aria-hidden="true"></span>
      <span class="hw-skeleton" aria-hidden="true"></span>
    </div>
  </div>
</section>
```

```tsx live example=loading
<ResultsView title="طلباتي" status="loading" loadingMessage="جارٍ تحميل الطلبات">
  <div className="hw-stack">
    <Skeleton />
    <Skeleton />
    <Skeleton />
  </div>
</ResultsView>
```

```vue live example=loading
<ResultsView title="طلباتي" status="loading" loading-message="جارٍ تحميل الطلبات">
  <div class="hw-stack">
    <Skeleton />
    <Skeleton />
    <Skeleton />
  </div>
</ResultsView>
```

```ts live example=loading framework=angular
template: `<hw-results-view title="طلباتي" status="loading" loadingMessage="جارٍ تحميل الطلبات">
  <div class="hw-stack">
    <hw-skeleton />
    <hw-skeleton />
    <hw-skeleton />
  </div>
</hw-results-view>`
```

### لا توجد نتائج

تذكر الرسالة في `emptyTitle` أنه لا توجد نتائج مطابقة، ويبيّن `emptyDescription` ما يستطيع القارئ فعله. ويقع عنوان الرسالة في المستوى الذي يلي مستوى عنوان المكوّن. وتُخفى القائمة والصفحات ولكنها لا تُزال من الصفحة، فتُعرض من جديد فور تغيّر الحالة.

```html live example=empty static
<section class="hw-results" data-hw="results-view" data-status="empty">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">لا توجد طلبات مطابقة لعوامل التصفية</p>
  </div>
  <div class="hw-empty">
    <h3>لا توجد طلبات مطابقة لعوامل التصفية</h3>
    <p>أزل أحد عوامل التصفية، أو اختر حالة أخرى أو منطقة أخرى.</p>
  </div>
  <div class="hw-results-content" hidden></div>
</section>
```

```tsx live example=empty
<ResultsView
  title="طلباتي"
  status="empty"
  emptyTitle="لا توجد طلبات مطابقة لعوامل التصفية"
  emptyDescription="أزل أحد عوامل التصفية، أو اختر حالة أخرى أو منطقة أخرى."
/>
```

```vue live example=empty
<ResultsView
  title="طلباتي"
  status="empty"
  empty-title="لا توجد طلبات مطابقة لعوامل التصفية"
  empty-description="أزل أحد عوامل التصفية، أو اختر حالة أخرى أو منطقة أخرى."
/>
```

```ts live example=empty framework=angular
template: `<hw-results-view
  title="طلباتي"
  status="empty"
  emptyTitle="لا توجد طلبات مطابقة لعوامل التصفية"
  emptyDescription="أزل أحد عوامل التصفية، أو اختر حالة أخرى أو منطقة أخرى."
/>`
```

### لا توجد نتائج، مع إجراء

يحلّ `empty` محلّ الرسالة الافتراضية، كأن تُعرض مكانها [حالة فارغة](./empty-state.md) فيها أيقونة وزر. ويبقى `emptyTitle` مطلوبًا، لأنه النص الذي يُعلَن؛ فأعطِ الرسالة العنوان نفسه. ويقع عنوان الحالة الفارغة في المستوى الثالث، وهو يلي المستوى الافتراضي لعنوان المكوّن؛ وتضبط `headingLevel` الخاصة بها مستوى آخر.

وفي ترميز vanilla يكتب التطبيق الرسالة في كل حال، فتقع الأيقونة والزر فيها؛ ويحلّ عنصر من نوع آخر محلّها إذا حمل `data-hw-results-empty`.

```html live example=empty-action static
<section class="hw-results" data-hw="results-view" data-status="empty">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status">لا توجد طلبات مطابقة لعوامل التصفية</p>
  </div>
  <div class="hw-empty">
    <span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span>
    <h3>لا توجد طلبات مطابقة لعوامل التصفية</h3>
    <p>تعرض القائمة الطلبات كلها من جديد بعد مسح عوامل التصفية.</p>
    <button class="hw-button" type="button" data-variant="secondary" data-size="md">مسح عوامل التصفية كلها</button>
  </div>
  <div class="hw-results-content" hidden></div>
</section>
```

```tsx live example=empty-action
<ResultsView
  title="طلباتي"
  status="empty"
  emptyTitle="لا توجد طلبات مطابقة لعوامل التصفية"
  empty={
    <EmptyState
      title="لا توجد طلبات مطابقة لعوامل التصفية"
      description="تعرض القائمة الطلبات كلها من جديد بعد مسح عوامل التصفية."
      icon={<span className="hw-icon" data-icon="search-01" />}
      action={<Button variant="secondary">مسح عوامل التصفية كلها</Button>}
    />
  }
/>
```

```vue live example=empty-action
<ResultsView title="طلباتي" status="empty" empty-title="لا توجد طلبات مطابقة لعوامل التصفية">
  <template #empty>
    <EmptyState title="لا توجد طلبات مطابقة لعوامل التصفية" description="تعرض القائمة الطلبات كلها من جديد بعد مسح عوامل التصفية.">
      <template #icon><span class="hw-icon" data-icon="search-01"></span></template>
      <template #action><Button variant="secondary">مسح عوامل التصفية كلها</Button></template>
    </EmptyState>
  </template>
</ResultsView>
```

```ts live example=empty-action framework=angular
template: `<hw-results-view title="طلباتي" status="empty" emptyTitle="لا توجد طلبات مطابقة لعوامل التصفية">
  <hw-empty-state
    hwResultsEmpty
    title="لا توجد طلبات مطابقة لعوامل التصفية"
    description="تعرض القائمة الطلبات كلها من جديد بعد مسح عوامل التصفية."
  >
    <span hwEmptyIcon class="hw-icon" data-icon="search-01"></span>
    <button hwButton hwEmptyAction variant="secondary">مسح عوامل التصفية كلها</button>
  </hw-empty-state>
</hw-results-view>`
```

### تعذّر التحميل

يذكر التنبيه في `errorMessage` ما الذي تعذّر وما يستطيع القارئ فعله. ويُعرض زره، ونصه `retryLabel`، ما دام التطبيق يستمع إليه؛ ويعيد المعالج إرسال الطلب ويضبط الحالة على `loading`. وتبقى بنود الرد الأخير تحت التنبيه؛ أما إذا فشل الطلب الأول فلا توجد بنود، ويُزيل التطبيق المحتوى المؤقت من القائمة. والمعالج في أمثلة React وVue وAngular شكلي لا يفعل شيئًا.

```html live example=error static
<section class="hw-results" data-hw="results-view" data-status="error">
  <div class="hw-results-header hw-toolbar">
    <h2 class="hw-results-title">طلباتي</h2>
    <p class="hw-results-status" role="status"></p>
  </div>
  <div class="hw-alert" data-tone="danger" role="alert">
    <div class="hw-alert-content">
      <p>تعذّر تحميل الطلبات. تحقق من اتصالك ثم أعد المحاولة.</p>
      <button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>إعادة المحاولة</button>
    </div>
  </div>
  <div class="hw-results-content">
    <ul>
      <li>طلب-1048: نسخة من مستند</li>
      <li>طلب-1047: تغيير العنوان</li>
    </ul>
  </div>
</section>
```

```tsx live example=error
<ResultsView
  title="طلباتي"
  status="error"
  errorMessage="تعذّر تحميل الطلبات. تحقق من اتصالك ثم أعد المحاولة."
  retryLabel="إعادة المحاولة"
  onRetry={() => undefined}
>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</ResultsView>
```

```vue live example=error
<ResultsView
  title="طلباتي"
  status="error"
  error-message="تعذّر تحميل الطلبات. تحقق من اتصالك ثم أعد المحاولة."
  retry-label="إعادة المحاولة"
  @retry="() => undefined"
>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</ResultsView>
```

```ts live example=error framework=angular
template: `<hw-results-view
  title="طلباتي"
  status="error"
  errorMessage="تعذّر تحميل الطلبات. تحقق من اتصالك ثم أعد المحاولة."
  retryLabel="إعادة المحاولة"
  (retried)="null"
>
  <ul>
    <li>طلب-1048: نسخة من مستند</li>
    <li>طلب-1047: تغيير العنوان</li>
  </ul>
</hw-results-view>`
```

يضمّ ترميز vanilla أجزاء كل حالة يستخدمها التطبيق، ويعرض المتحكم منها ما يخصّ الحالة الحالية. ويجوز أن تُكتب النصوص في الأجزاء نفسها، أو في خصائص على عنصر `section`، فينقلها المتحكم إلى التنبيه وإلى عنوان الرسالة وإلى النص الذي بجانب العنوان:

```html
<section
  class="hw-results"
  data-hw="results-view"
  data-hw-results-message="8 requests"
  data-hw-loading-message="Loading the requests"
  data-hw-empty-title="No request matches the filters"
  data-hw-error-message="The requests could not be loaded. Check your connection and try again."
>
  <div class="hw-results-header hw-toolbar">…</div>
  <div class="hw-alert" data-tone="danger" role="alert" hidden>
    <div class="hw-alert-content">
      <p></p>
      <button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>Try again</button>
    </div>
  </div>
  <div class="hw-empty" hidden>
    <h3></h3>
    <p>Remove a filter, or choose another status or region.</p>
  </div>
  <div class="hw-results-content">…</div>
</section>
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createResultsView

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `status` | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | — |
| `resultsMessage` | `string` | `false` | — |
| `loadingMessage` | `string` | `false` | — |
| `emptyTitle` | `string` | `false` | — |
| `errorMessage` | `string` | `false` | — |
| `sort` | `string` | `false` | — |
| `onSortChange` | `(sort: string) => void` | `false` | — |
| `pageSize` | `number` | `false` | — |
| `onPageSizeChange` | `(pageSize: number) => void` | `false` | — |
| `onRetry` | `() => void` | `false` | — |

عرض النتائج ترميز يكتبه التطبيق. اكتب عنصر `section` بالصنف `hw-results`. وابنه الأول عنصر `div` بالصنفين `hw-results-header` و`hw-toolbar`، ويضمّ عنوانًا بالصنف `hw-results-title`، وفقرة بالصنف `hw-results-status`، وعند الحاجة عنصر `div` بالصنف `hw-results-controls`. وفي هذا العنصر الأخير تقع كل قائمة اختيار مع تسميتها في عنصر `div` بالصنف `hw-field`، داخل عنصر آخر بالصنف `hw-results-control`؛ وتحمل قائمة الاختيار الخاصة بالترتيب `data-hw-results-sort`، وتحمل الخاصة بعدد البنود `data-hw-results-page-size`. ويلي الترويسةَ عنصر `div` بالصنف `hw-results-content` للقائمة، ثم عنصر `div` اختياري بالصنف `hw-results-pagination` للصفحات. وتقع قبل القائمة الأجزاء الاختيارية للحالات الأخرى: [تنبيه](./alert.md) يحمل زره `data-hw-results-retry`، ومعه عنصر بالصنف `hw-empty`، أو عنصر يحمل `data-hw-results-empty` لا يغيّر المتحكم نصه. وإذا غاب هذان العنصران معًا، عُرض نص عدم وجود النتائج بجانب العنوان.

تهيّئ الدالة `createResultsView(root, options)` عنصر `section`، وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="results-view"`. وتُطلق الدالة خطأً إذا غاب العنوان أو فقرة الحالة أو القائمة. و`status` هي الحالة في البداية؛ ودونها تُقرأ `data-status` المكتوبة في الترميز، وإلا كانت الحالة `ready`. وتحتاج كل حالة إلى نصها، ويؤخذ من `resultsMessage` أو `loadingMessage` أو `emptyTitle` أو `errorMessage`، ثم من خصائص عنصر `section` الواردة في [تعذّر التحميل](#a-failed-request)، ثم من الأجزاء المكتوبة في الترميز. ويحدّد `sort` و`pageSize` خيارًا في البداية؛ وعند إعادة تعيين النموذج المحيط بالعنصر يعود هذا الخيار، ويُبلَّغ التطبيق عن التغيير. وتُبلّغ `onSortChange` و`onPageSizeChange` و`onRetry` عمّا يفعله القارئ. ويُبلّغ الحدث `hw:change` على عنصر `section` عن ذلك أيضًا؛ و`detail` فيه كائن له حقل واحد: `sort` أو `pageSize`، أو retry بالقيمة true عند تفعيل زر التنبيه.

ويعرض التابع `setStatus(status, message)` في المتحكم إحدى الحالات ولا يُبلّغ عن شيء؛ وإذا مُرِّرت `message` حلّت من ذلك الحين محلّ نص تلك الحالة. وتضمّ `status` و`sort` و`pageSize` القيم الحالية. ويغيّر التابعان `setSort(sort)` و`setPageSize(pageSize)` قائمتَي الاختيار، ويُبلّغان عن التغيير كما لو أجراه القارئ؛ ولا أثر لقيمة ليس لها خيار. وينقل `focus()` التركيز إلى العنوان، ويعيد `destroy()` الترميز إلى ما كان عليه.

### React

جدول: خصائص ResultsView

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `title` | `string` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `status` | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | `string` | `false` | — |
| `loadingMessage` | `string` | `false` | — |
| `emptyTitle` | `string` | `false` | — |
| `emptyDescription` | `string` | `false` | — |
| `errorMessage` | `string` | `false` | — |
| `sortLabel` | `string` | `false` | — |
| `sortOptions` | `readonly Option[]` | `false` | — |
| `sort` | `string` | `false` | — |
| `defaultSort` | `string` | `false` | — |
| `onSortChange` | `(sort: string) => void` | `false` | — |
| `pageSizeLabel` | `string` | `false` | — |
| `pageSizeOptions` | `readonly number[]` | `false` | — |
| `formatPageSize` | `(pageSize: number) => string` | `false` | — |
| `pageSize` | `number` | `false` | — |
| `defaultPageSize` | `number` | `false` | — |
| `onPageSizeChange` | `(pageSize: number) => void` | `false` | — |
| `toolbar` | `ReactNode` | `false` | — |
| `empty` | `ReactNode` | `false` | — |
| `pagination` | `ReactNode` | `false` | — |
| `onRetry` | `() => void` | `false` | — |
| `retryLabel` | `string` | `false` | — |

الخاصية `title` هي نص العنوان، وهو يسمّي عنصر `section` ما لم تسمّه `aria-label` أو `aria-labelledby`؛ و`headingLevel` هي مستواه. ونص الحالة الحالية في `status` مطلوب: `resultsMessage` أو `loadingMessage` أو `emptyTitle` أو `errorMessage`. وتعرض `onRetry` زر التنبيه، ونصه `retryLabel`، وهي مطلوبة حينئذٍ.

وتضمّ `sortOptions` خيارات قائمة الاختيار الأولى، وكل منها `Option` له `value` و`label` و`disabled` اختياري، وتضمّ `pageSizeOptions` أرقام قائمة الاختيار الثانية. وتُرجع `formatPageSize` نص كل رقم منها، وقيمتها الافتراضية هي الدالة String. وتُعرض كل قائمة اختيار إذا كانت لها خيارات وتسمية، والتسميتان هما `sortLabel` و`pageSizeLabel`. وتتحكّم في القيمتين `sort` مع `onSortChange`، و`pageSize` مع `onPageSizeChange`؛ وتضبط `defaultSort` و`defaultPageSize` بدايتهما، وهي دونهما أول خيار غير معطَّل. ويُعرض هذا الخيار أيضًا إذا كانت القيمة لا تقابل أي خيار. وليس لقائمتَي الاختيار اسم، فلا يُرسلهما النموذج المحيط بالمكوّن. وعند إعادة تعيين ذلك النموذج تعود القيمتان إلى `defaultSort` و`defaultPageSize`، أو إلى الخيار الأول دونهما، ويُبلَّغ التطبيق عن التغيير.

وتُعرض `toolbar` و`empty` و`pagination` في مواضعها، والعناصر الأبناء هي القائمة. وما دامت قيمة `empty` هي null أو false تُعرض الرسالة الافتراضية. وتصل الخصائص الأخرى لعنصر `section` الأصلي إلى العنصر. ويتلقى المرجع `ref` عنصر `section`، وينقل `focus()` فيه التركيز إلى العنوان.

### Vue

جدول: خصائص ResultsView وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `status` | prop | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | prop | `string` | `false` | — |
| `loadingMessage` | prop | `string` | `false` | — |
| `emptyTitle` | prop | `string` | `false` | — |
| `emptyDescription` | prop | `string` | `false` | — |
| `errorMessage` | prop | `string` | `false` | — |
| `retryLabel` | prop | `string` | `false` | — |
| `sortLabel` | prop | `string` | `false` | — |
| `sortOptions` | prop | `readonly Option[]` | `false` | — |
| `sort` | prop | `string` | `false` | — |
| `defaultSort` | prop | `string` | `false` | — |
| `pageSizeLabel` | prop | `string` | `false` | — |
| `pageSizeOptions` | prop | `readonly number[]` | `false` | — |
| `formatPageSize` | prop | `(pageSize: number) => string` | `false` | — |
| `pageSize` | prop | `number` | `false` | — |
| `defaultPageSize` | prop | `number` | `false` | — |
| `onRetry` | prop | `(() => void) \| (() => void)[]` | `false` | — |
| `update:sort` | event | `(sort: string) => void` | `false` | — |
| `update:pageSize` | event | `(pageSize: number) => void` | `false` | — |
| `toolbar` | slot | — | `false` | — |
| `empty` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |
| `pagination` | slot | — | `false` | — |

تعمل الخصائص كما تعمل في React. واربط قائمتَي الاختيار بالموجّه v-model على `sort` وعلى `pageSize`، أو اضبط بدايتهما بالخاصيتين `defaultSort` و`defaultPageSize`. و`onRetry` هو مستمع الحدث retry، ويُكتب @retry في القالب، ويُعرض زر التنبيه ما دام المستمع مربوطًا. ويضمّ المنفذ الافتراضي القائمة، ويضمّ المنفذ `toolbar` عناصر التحكم التي تلي قائمتَي الاختيار، ويضمّ المنفذ `pagination` الصفحات. ويحلّ المنفذ `empty` محلّ الرسالة الافتراضية، وتُعرض هذه من جديد ما دام v-if يترك ذلك المنفذ دون محتوى. وتصل الخصائص الأخرى إلى عنصر `section`.

ويتيح المكوّن `focus()` عبر مرجع القالب، فينقل التركيز إلى العنوان، كما في المثال الوارد في [الترتيب وعدد البنود والصفحات](#order-page-size-and-pages).

### Angular

جدول: مُدخلات hw-results-view ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `number` | `false` | `2` |
| `status` | input | `'ready' \| 'loading' \| 'empty' \| 'error'` | `false` | `'ready'` |
| `resultsMessage` | input | `string` | `false` | `''` |
| `loadingMessage` | input | `string` | `false` | `''` |
| `emptyTitle` | input | `string` | `false` | `''` |
| `emptyDescription` | input | `string` | `false` | `''` |
| `errorMessage` | input | `string` | `false` | `''` |
| `retryLabel` | input | `string` | `false` | `''` |
| `sortLabel` | input | `string` | `false` | `''` |
| `sortOptions` | input | `readonly Option[]` | `false` | `[]` |
| `sort` | input | `string` | `false` | `''` |
| `pageSizeLabel` | input | `string` | `false` | `''` |
| `pageSizeOptions` | input | `readonly number[]` | `false` | — |
| `formatPageSize` | input | `(pageSize: number) => string` | `false` | — |
| `pageSize` | input | `number` | `false` | — |
| `sortChange` | output | `string` | `false` | — |
| `pageSizeChange` | output | `number` | `false` | — |
| `retried` | output | `void` | `false` | — |
| `[hwResultsToolbar]` | content | — | `false` | — |
| `[hwResultsEmpty]` | content | — | `false` | — |
| `*` | content | — | `false` | — |
| `[hwResultsPagination]` | content | — | `false` | — |

يعرض `HwResultsViewComponent` (`hw-results-view`) عنصر `section` داخل العنصر المضيف. وتعمل المُدخلات كما تعمل الخصائص في React. ويربط `[(sort)]` و`[(pageSize)]` قائمتَي الاختيار؛ والقيمة المضبوطة في البداية هي أيضًا القيمة التي تعود إليها كل منهما عند إعادة تعيين النموذج المحيط. ويُعرض زر التنبيه ما دام مستمع مربوطًا بالمُخرج `retried`. والمحتوى المُسقَط دون خاصية هو القائمة؛ ويوضع العنصر الذي يحمل `hwResultsToolbar` بين عناصر التحكم، ويحلّ العنصر الذي يحمل `hwResultsEmpty` محلّ الرسالة الافتراضية، ويضمّ العنصر الذي يحمل `hwResultsPagination` الصفحات. وما دامت كتلة @if حول عنصر يحمل `hwResultsEmpty` لا تعرض شيئًا، يبقى موضعه دون رسالة، ويُعرض نص `emptyTitle` بجانب العنوان؛ وتمنع ذلك كتلة @else فيها رسالة أخرى. ويُعرض العنصر الذي يضمّ عناصر التحكم والعنصر الذي يضمّ الصفحات دائمًا، وتخفيهما ورقة الأنماط ما داما فارغين.

وللمكوّن التابع `focus()`، الذي ينقل التركيز إلى العنوان؛ ولاستدعائه اقرأ المكوّن بالدالة viewChild. وتصل `aria-label` أو `aria-labelledby` أو `aria-describedby` المكتوبة على العنصر المضيف إلى عنصر `section`، ولا يحتفظ العنصر المضيف بأي منها؛ ويبقى عليه `id` والأصناف. و`HwResultsStatus` هو نوع `status`.

## إمكانية الوصول

عرض النتائج قسم يسمّيه عنوانه، فتسرده التقنيات المساعدة بين مناطق الصفحة. وقائمتا الاختيار عنصران أصليان لهما تسميتان ظاهرتان، والأزرار أزرار أصلية.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: عرض النتائج

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى عنصر التحكم التالي: قائمتا الاختيار، ثم عناصر التحكم التي تليهما، ثم زر التنبيه، ثم القائمة، ثم الصفحات. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى عنصر التحكم السابق في الترتيب نفسه. |
| <kbd>السهم السفلي</kbd>، <kbd>السهم العلوي</kbd> | ينتقل إلى الخيار التالي أو السابق في قائمة الاختيار التي عليها التركيز. |
| <kbd>Enter</kbd> | يفعّل الزر أو الرابط الذي عليه التركيز. |
| <kbd>Space</kbd> | يفعّل الزر الذي عليه التركيز، أو يفتح خيارات قائمة الاختيار التي عليها التركيز. |

### ما تعلنه التقنيات المساعدة

- النص الذي بجانب العنوان منطقة حيّة تبقى في الصفحة. فيُعلَن عدد النتائج الجديد، وبدء التحميل، وعدم وجود نتائج، دون نقل التركيز.
- يُعلن التنبيه الخطأ، وتكون المنطقة الحيّة فارغة حينئذٍ، فلا يُعلَن شيء مرتين.
- اكتب العدد مع الاسم المعدود، مثل «8 طلبات»، لأن النص يُعلَن وحده.
- في بعض الأنظمة تختار مفاتيح الأسهم الخيار فورًا، ويُبلَّغ التطبيق عن كل اختيار. والتطبيق الذي يُرسل طلبًا عند كل اختيار يتجاهل الرد على الطلب السابق.

### التركيز

- بعد الانتقال إلى صفحة أخرى استدعِ `focus()`: فالزر الذي فعّله القارئ يقع تحت القائمة، والبنود الجديدة تلي العنوان. ولا ينتقل التركيز إلى العنوان إلا من برنامج نصي، فلا يقف عنده المفتاح Tab.
- بعد اختيار ترتيب جديد أو عدد جديد من البنود يبقى التركيز على قائمة الاختيار.
- إذا اختفى زر التنبيه لأن القائمة تُحمَّل من جديد، انتقل التركيز الذي كان عليه إلى العنوان. ويحدث ذلك في React وVue أيضًا إذا اختفى الزر باختفاء معالجه.
- إذا استبدل التطبيق البند الذي عليه التركيز، أو أُخفيت القائمة والصفحات والتركيز فيها، وضع التطبيق التركيز بنفسه، باستدعاء `focus()` مثلًا.

### العناوين

- اضبط `headingLevel` على المستوى الذي يلي عناوين الصفحة المحيطة بالقائمة.
- يقع عنوان الرسالة الافتراضية لعدم وجود النتائج في المستوى الذي يلي مستوى عنوان المكوّن، ولا يتجاوز المستوى 6.

## الاتجاه والتوطين

ليس في عرض النتائج نص مدمج: يكتب التطبيق العنوان والتسميات والرسائل والخيارات بلغة الصفحة. ويقع العنوان في جهة بدء القراءة من الترويسة، وتقع عناصر التحكم في جهة نهاية القراءة، وتنتقل إلى ما تحت العنوان عندما تضيق المساحة.

- `resultsMessage` هو النص كاملًا مع العدد، فيختار التطبيق الصيغة المناسبة للعدد. وللعربية عدة صيغ بحسب العدد، مثل «طلبان» و«8 طلبات» و«11 طلبًا».
- في React وVue وAngular تنسّق `formatPageSize` أرقام `pageSizeOptions`، فيمكن أن يعرض التطبيق الأرقام العربية المشرقية؛ ودونها تكون الأرقام لاتينية.
- في ترميز vanilla يكتب التطبيق خيارات قائمتَي الاختيار، فيختار أرقامها أيضًا.
- لا تتوقف المساحة المخصَّصة للنص الذي بجانب العنوان على طوله، فتبقى عناصر التحكم في مكانها عندما يتغيّر النص.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط عرض النتائج بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تسجّل [متابعة التدقيق](../dga-audit-followup.md) ما تطلبه صفحة البحث في الملفات المزوَّدة من قائمة النتائج: عدد النتائج، والترتيب، والصفحات، وحالات للتحميل ولعدم وجود النتائج وللخطأ. ويوفّر عرض النتائج هذه الأجزاء.
- تطلب [مبادئ التصميم](../design-principles.md) أن تكون للقوائم حالات مفيدة عند خلوّها وعند وقوع خطأ.
- يُدرج عرض النتائج بين مكوّنات المحتوى والحالة الجديدة في [خارطة الطريق](../roadmap.md). ولا تسجّل الملاحظات ربطًا له بملف من ملفات كود المنصات المزوَّدة.
