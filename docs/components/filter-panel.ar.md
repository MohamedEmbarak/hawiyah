---
source:
  summary: 0245321b130a
  example: 4ba41c247f40
  variants-and-states: 38a5c45860a1
  api: 0f7c4b726902
  accessibility: d373040f91ef
  rtl-and-localisation: 4d39f5b5ee13
  platforms-code-reference: 1353783511a8
---
# لوحة التصفية

لوحة التصفية نموذج يضمّ العوامل التي تُصفّى بها قائمة، ويفتحه زر واحد ويغلقه عندما يقلّ عرض نافذة العرض عن 48rem. وتطوي مجموعة التصفية، وهي المكوّن FilterGroup، عناصر التحكم الخاصة بعامل واحد، ويعرض المكوّن AppliedFilters العوامل المستخدَمة وسومًا يستطيع القارئ إزالتها.

## مثال

تضمّ اللوحة عوامل التصفية في مجموعات، والزر الذي يطبّقها، وزرًا يمسحها. وتظهر كلها دائمًا عندما يبلغ عرض نافذة العرض 48rem أو أكثر. وعندما يقلّ العرض عن ذلك تبدأ اللوحة مغلقة، ويفتحها زر واحد ويغلقها، ويذكر عدد العوامل المستخدَمة، فتبقى القائمة قريبة من أعلى الصفحة الضيقة. والمعالجات في أمثلة React وVue وAngular شكلية لا تفعل شيئًا؛ وليس في مقطع `html` معالج، فيُرسل المتصفح نموذجه.

استخدم لوحة التصفية عندما يضيّق القارئ قائمة بعدة معايير ويطبّقها معًا. أما القائمة نفسها، ومعها عددها وترتيبها وصفحاتها، فموضعها [عرض النتائج](./results-view.md). واللوحة جزء من الصفحة، تقع بجانب القائمة أو فوقها؛ وإذا أردت عوامل التصفية في لوحة مشروطة فوق الصفحة، فاستخدم [اللوحة الجانبية](./drawer.md). وللبحث في قائمة بنص حرّ واحد استخدم [حقل البحث](./search-field.md)؛ ولطيّ أقسام من النص استخدم [الأقسام القابلة للطي](./accordion.md).

يوفّر التطبيق عناصر التحكم ويتولّى التصفية: يقرأ القيم، ويحمّل القائمة، ويذكر عدد النتائج، ويخزّن العوامل المستخدَمة، في عنوان URL للصفحة مثلًا، ليتمكّن القارئ من العودة إلى القائمة نفسها. ولا يجوز أن تقع اللوحة داخل نموذج آخر.

```html live example=basic static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="تصفية الطلبات" method="get">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>تصفية <span class="hw-filter-panel-count">2 قيد الاستخدام</span></button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">الحالة</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="basic-review"><input class="hw-checkbox" id="basic-review" name="status" value="review" type="checkbox" checked>قيد المراجعة</label></div>
        <div class="hw-field"><label class="hw-choice" for="basic-documents"><input class="hw-checkbox" id="basic-documents" name="status" value="documents" type="checkbox" checked>بانتظار المستندات</label></div>
        <div class="hw-field"><label class="hw-choice" for="basic-completed"><input class="hw-checkbox" id="basic-completed" name="status" value="completed" type="checkbox">مكتمل</label></div>
      </div>
    </details>
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">الموقع</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field">
          <label class="hw-label" for="basic-region" id="basic-region-label">المنطقة</label>
          <select class="hw-select" id="basic-region" name="region">
            <option value="">جميع المناطق</option>
            <option value="riyadh">الرياض</option>
            <option value="makkah">مكة المكرمة</option>
            <option value="eastern">المنطقة الشرقية</option>
          </select>
        </div>
      </div>
    </details>
    <div class="hw-filter-panel-actions">
      <button type="submit" class="hw-button" data-variant="primary" data-size="md">تطبيق التصفية</button>
      <button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>مسح الكل</button>
    </div>
  </div>
</form>
```

```tsx live example=basic
<FilterPanel
  label="تصفية الطلبات"
  filterLabel="تصفية"
  activeCount={2}
  getActiveMessage={(count) => count + ' قيد الاستخدام'}
  applyLabel="تطبيق التصفية"
  clearLabel="مسح الكل"
  onApply={() => undefined}
  onClear={() => undefined}
>
  <FilterGroup label="الحالة">
    <Checkbox label="قيد المراجعة" name="status" value="review" defaultChecked />
    <Checkbox label="بانتظار المستندات" name="status" value="documents" defaultChecked />
    <Checkbox label="مكتمل" name="status" value="completed" />
  </FilterGroup>
  <FilterGroup label="الموقع">
    <Select
      label="المنطقة"
      name="region"
      placeholder="جميع المناطق"
      options={[
        { value: 'riyadh', label: 'الرياض' },
        { value: 'makkah', label: 'مكة المكرمة' },
        { value: 'eastern', label: 'المنطقة الشرقية' },
      ]}
    />
  </FilterGroup>
</FilterPanel>
```

```vue live example=basic
<FilterPanel
  label="تصفية الطلبات"
  filter-label="تصفية"
  :active-count="2"
  :get-active-message="(count) => count + ' قيد الاستخدام'"
  apply-label="تطبيق التصفية"
  clear-label="مسح الكل"
  @apply="() => undefined"
  @clear="() => undefined"
>
  <FilterGroup label="الحالة">
    <Checkbox label="قيد المراجعة" name="status" value="review" :default-value="true" />
    <Checkbox label="بانتظار المستندات" name="status" value="documents" :default-value="true" />
    <Checkbox label="مكتمل" name="status" value="completed" />
  </FilterGroup>
  <FilterGroup label="الموقع">
    <Select
      label="المنطقة"
      name="region"
      placeholder="جميع المناطق"
      :options="[
        { value: 'riyadh', label: 'الرياض' },
        { value: 'makkah', label: 'مكة المكرمة' },
        { value: 'eastern', label: 'المنطقة الشرقية' },
      ]"
    />
  </FilterGroup>
</FilterPanel>
```

```ts live example=basic framework=angular
template: `<hw-filter-panel
  label="تصفية الطلبات"
  filterLabel="تصفية"
  [activeCount]="2"
  [getActiveMessage]="(count) => count + ' قيد الاستخدام'"
  applyLabel="تطبيق التصفية"
  clearLabel="مسح الكل"
  (applied)="null"
  (cleared)="null"
>
  <hw-filter-group label="الحالة">
    <hw-checkbox label="قيد المراجعة" name="status" submitValue="review" [value]="true" />
    <hw-checkbox label="بانتظار المستندات" name="status" submitValue="documents" [value]="true" />
    <hw-checkbox label="مكتمل" name="status" submitValue="completed" />
  </hw-filter-group>
  <hw-filter-group label="الموقع">
    <hw-select
      label="المنطقة"
      name="region"
      placeholder="جميع المناطق"
      [options]="[
        { value: 'riyadh', label: 'الرياض' },
        { value: 'makkah', label: 'مكة المكرمة' },
        { value: 'eastern', label: 'المنطقة الشرقية' },
      ]"
    />
  </hw-filter-group>
</hw-filter-panel>`
```

## الأشكال والحالات

العرض المقصود هو عرض نافذة العرض، لا عرض العمود الذي تقع فيه اللوحة، ويزداد الحدّ 48rem مع حجم النص الذي يضبطه القارئ في متصفحه. وفي تخطيط من عمودين ضع اللوحة في المنطقة الأولى من [التخطيط الجانبي](./sidebar.md)، والوسوم والقائمة في المنطقة الثانية:

```html
<div class="hw-sidebar">
  <form class="hw-filter-panel" data-hw="filter-panel">…</form>
  <div class="hw-stack">
    <div class="hw-applied-filters" data-hw="applied-filters">…</div>
    <section class="hw-results" data-hw="results-view">…</section>
  </div>
</div>
```

وما لم تُضبط للتخطيط الجانبي نقطة تحوّل أخرى، تقع منطقتاه إحداهما تحت الأخرى في العروض التي يظهر فيها زر اللوحة.

### لوحة مفتوحة من البداية

عندما يقلّ العرض عن 48rem تبدأ اللوحة مغلقة، أما المجموعة فتبدأ مفتوحة في كل العروض. وتبدأ اللوحة مفتوحة عند كتابة `data-open="true"` في ترميز vanilla، أو عند تمرير `defaultOpen` في React وVue، أو `open` في Angular. وتبدأ المجموعة مغلقة إذا خلا عنصر `details` فيها من الخاصية `open` في ترميز vanilla، أو كانت قيمة `defaultOpen` هي false في React وVue، أو كانت قيمة `open` هي false في Angular. وتجعل المجموعة المغلقة اللوحة الطويلة أقصر. وتُرسَل عناصر التحكم التي فيها مع غيرها، فاترك المجموعة مفتوحة ما دام فيها عامل مستخدَم.

```html live example=open static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="تصفية الطلبات" method="get" data-open="true">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>تصفية</button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group" open>
      <summary class="hw-filter-group-summary">الحالة</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="open-review"><input class="hw-checkbox" id="open-review" name="status" value="review" type="checkbox">قيد المراجعة</label></div>
        <div class="hw-field"><label class="hw-choice" for="open-documents"><input class="hw-checkbox" id="open-documents" name="status" value="documents" type="checkbox">بانتظار المستندات</label></div>
      </div>
    </details>
    <details class="hw-filter-group">
      <summary class="hw-filter-group-summary">طريقة التقديم</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field"><label class="hw-choice" for="open-online"><input class="hw-checkbox" id="open-online" name="channel" value="online" type="checkbox">قُدِّم إلكترونيًا</label></div>
        <div class="hw-field"><label class="hw-choice" for="open-centre"><input class="hw-checkbox" id="open-centre" name="channel" value="centre" type="checkbox">قُدِّم في مركز خدمة</label></div>
      </div>
    </details>
    <div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">تطبيق التصفية</button></div>
  </div>
</form>
```

```tsx live example=open
<FilterPanel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق التصفية" defaultOpen onApply={() => undefined}>
  <FilterGroup label="الحالة">
    <Checkbox label="قيد المراجعة" name="status" value="review" />
    <Checkbox label="بانتظار المستندات" name="status" value="documents" />
  </FilterGroup>
  <FilterGroup label="طريقة التقديم" defaultOpen={false}>
    <Checkbox label="قُدِّم إلكترونيًا" name="channel" value="online" />
    <Checkbox label="قُدِّم في مركز خدمة" name="channel" value="centre" />
  </FilterGroup>
</FilterPanel>
```

```vue live example=open
<FilterPanel label="تصفية الطلبات" filter-label="تصفية" apply-label="تطبيق التصفية" default-open @apply="() => undefined">
  <FilterGroup label="الحالة">
    <Checkbox label="قيد المراجعة" name="status" value="review" />
    <Checkbox label="بانتظار المستندات" name="status" value="documents" />
  </FilterGroup>
  <FilterGroup label="طريقة التقديم" :default-open="false">
    <Checkbox label="قُدِّم إلكترونيًا" name="channel" value="online" />
    <Checkbox label="قُدِّم في مركز خدمة" name="channel" value="centre" />
  </FilterGroup>
</FilterPanel>
```

```ts live example=open framework=angular
template: `<hw-filter-panel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق التصفية" open (applied)="null">
  <hw-filter-group label="الحالة">
    <hw-checkbox label="قيد المراجعة" name="status" submitValue="review" />
    <hw-checkbox label="بانتظار المستندات" name="status" submitValue="documents" />
  </hw-filter-group>
  <hw-filter-group label="طريقة التقديم" [open]="false">
    <hw-checkbox label="قُدِّم إلكترونيًا" name="channel" submitValue="online" />
    <hw-checkbox label="قُدِّم في مركز خدمة" name="channel" submitValue="centre" />
  </hw-filter-group>
</hw-filter-panel>`
```

### عوامل التصفية المطبَّقة

يعرض AppliedFilters العوامل المستخدَمة وسومًا في مجموعة لها اسم. ولكل بند في `items` الحقل `id`، الذي يتلقاه التطبيق عند إزالة العامل، والحقل `label`، وهو نص الوسم. وإذا كان العامل حقلًا نصيًا أو قائمة اختيار، فاكتب نصًّا يذكر الحقل وقيمته، مثل «المنطقة: الرياض». وضع الوسوم بين اللوحة والقائمة، ليصل إليها القارئ بعد تطبيق العوامل. ويكون للوسم زر إزالة ما دام التطبيق يستمع إلى الإزالة؛ وإلا فهو نص عادي.

ولا يزيل زر الإزالة العامل من تلقاء نفسه، ولا يُفرغ زر المسح أي عنصر تحكم، لأن القيم الأولية للنموذج قد تكون عوامل مستخدَمة بالفعل. وفي أمثلة React وVue وAngular يحفظ التطبيق في حالته العوامل المختارة والعوامل المطبَّقة، وتغيّرها المعالجات معًا. وليس في مقطع `html` برنامج نصي، فلا تغيّر أزرار الإزالة وزر المسح فيه شيئًا؛ ويأتي برنامجه النصي بعد الأمثلة.

```html live example=applied static differences=filter-panel-adapter-attributes
<div class="hw-stack">
  <form class="hw-filter-panel" data-hw="filter-panel" aria-label="تصفية الطلبات" method="get">
    <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>تصفية <span class="hw-filter-panel-count">2 قيد الاستخدام</span></button>
    <div class="hw-filter-panel-content">
      <details class="hw-filter-group" open>
        <summary class="hw-filter-group-summary">الحالة</summary>
        <div class="hw-filter-group-content">
          <div class="hw-field"><label class="hw-choice" for="applied-review"><input class="hw-checkbox" id="applied-review" name="status" value="review" type="checkbox" checked>قيد المراجعة</label></div>
          <div class="hw-field"><label class="hw-choice" for="applied-documents"><input class="hw-checkbox" id="applied-documents" name="status" value="documents" type="checkbox" checked>بانتظار المستندات</label></div>
          <div class="hw-field"><label class="hw-choice" for="applied-completed"><input class="hw-checkbox" id="applied-completed" name="status" value="completed" type="checkbox">مكتمل</label></div>
        </div>
      </details>
      <div class="hw-filter-panel-actions">
        <button type="submit" class="hw-button" data-variant="primary" data-size="md">تطبيق التصفية</button>
        <button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>مسح الكل</button>
      </div>
    </div>
  </form>
  <div class="hw-applied-filters" data-hw="applied-filters" role="group" aria-label="عوامل التصفية المطبَّقة">
    <ul role="list">
      <li data-hw-value="review"><span class="hw-chip" data-tone="neutral">قيد المراجعة<button type="button" aria-label="إزالة عامل التصفية (قيد المراجعة)"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li>
      <li data-hw-value="documents"><span class="hw-chip" data-tone="neutral">بانتظار المستندات<button type="button" aria-label="إزالة عامل التصفية (بانتظار المستندات)"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></span></li>
    </ul>
  </div>
</div>
```

```tsx live example=applied
import { useState } from 'react';
import { AppliedFilters, Checkbox, FilterGroup, FilterPanel } from '@hawiyah/react';

const statuses = [
  { label: 'قيد المراجعة', id: 'review' },
  { label: 'بانتظار المستندات', id: 'documents' },
  { label: 'مكتمل', id: 'completed' },
];

export default function Example() {
  const [chosen, setChosen] = useState(['review', 'documents']);
  const [applied, setApplied] = useState(chosen);

  const choose = (id: string, on: boolean) => setChosen((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
  const apply = (data: FormData) => setApplied(data.getAll('status').map(String));
  const remove = (id: string) => {
    choose(id, false);
    setApplied((ids) => ids.filter((other) => other !== id));
  };
  const clear = () => {
    setChosen([]);
    setApplied([]);
  };

  return (
    <div className="hw-stack">
      <FilterPanel
        label="تصفية الطلبات"
        filterLabel="تصفية"
        activeCount={applied.length}
        getActiveMessage={(count) => `${count} قيد الاستخدام`}
        applyLabel="تطبيق التصفية"
        clearLabel="مسح الكل"
        onApply={apply}
        onClear={clear}
      >
        <FilterGroup label="الحالة">
          {statuses.map(({ id, label }) => (
            <Checkbox key={id} label={label} name="status" value={id} checked={chosen.includes(id)} onChange={(event) => choose(id, event.currentTarget.checked)} />
          ))}
        </FilterGroup>
      </FilterPanel>
      <AppliedFilters
        label="عوامل التصفية المطبَّقة"
        items={statuses.filter(({ id }) => applied.includes(id))}
        getRemoveLabel={({ label }) => `إزالة عامل التصفية (${label})`}
        onRemove={remove}
      />
    </div>
  );
}
```

```vue live example=applied
<script setup lang="ts">
import { computed, ref } from 'vue';
import { AppliedFilters, Checkbox, FilterGroup, FilterPanel } from '@hawiyah/vue';

const statuses = [
  { label: 'قيد المراجعة', id: 'review' },
  { label: 'بانتظار المستندات', id: 'documents' },
  { label: 'مكتمل', id: 'completed' },
];
const chosen = ref(['review', 'documents']);
const applied = ref(chosen.value);
const items = computed(() => statuses.filter(({ id }) => applied.value.includes(id)));

function choose(id: string, on: boolean) {
  chosen.value = on ? [...chosen.value, id] : chosen.value.filter((other) => other !== id);
}

function apply(data: FormData) {
  applied.value = data.getAll('status').map(String);
}

function remove(id: string) {
  choose(id, false);
  applied.value = applied.value.filter((other) => other !== id);
}

function clear() {
  chosen.value = [];
  applied.value = [];
}
</script>

<template>
  <div class="hw-stack">
    <FilterPanel
      label="تصفية الطلبات"
      filter-label="تصفية"
      :active-count="applied.length"
      :get-active-message="(count) => `${count} قيد الاستخدام`"
      apply-label="تطبيق التصفية"
      clear-label="مسح الكل"
      @apply="apply"
      @clear="clear"
    >
      <FilterGroup label="الحالة">
        <Checkbox
          v-for="status in statuses"
          :key="status.id"
          :label="status.label"
          name="status"
          :value="status.id"
          :model-value="chosen.includes(status.id)"
          @update:model-value="(on) => choose(status.id, on)"
        />
      </FilterGroup>
    </FilterPanel>
    <AppliedFilters
      label="عوامل التصفية المطبَّقة"
      :items="items"
      :get-remove-label="({ label }) => `إزالة عامل التصفية (${label})`"
      @remove="remove"
    />
  </div>
</template>
```

```ts live example=applied framework=angular
import { Component, computed, signal } from '@angular/core';
import { HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent, type HwAppliedFilterItem } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent],
  template: `
    <div class="hw-stack">
      <hw-filter-panel
        label="تصفية الطلبات"
        filterLabel="تصفية"
        [activeCount]="applied().length"
        [getActiveMessage]="activeMessage"
        applyLabel="تطبيق التصفية"
        clearLabel="مسح الكل"
        (applied)="apply($event)"
        (cleared)="clear()"
      >
        <hw-filter-group label="الحالة">
          @for (status of statuses; track status.id) {
            <hw-checkbox
              [label]="status.label"
              name="status"
              [submitValue]="status.id"
              [value]="chosen().includes(status.id)"
              (valueChange)="choose(status.id, $event)"
            />
          }
        </hw-filter-group>
      </hw-filter-panel>
      <hw-applied-filters label="عوامل التصفية المطبَّقة" [items]="items()" [getRemoveLabel]="removeLabel" (removed)="remove($event)" />
    </div>
  `,
})
export class ExampleComponent {
  readonly statuses: HwAppliedFilterItem[] = [
    { label: 'قيد المراجعة', id: 'review' },
    { label: 'بانتظار المستندات', id: 'documents' },
    { label: 'مكتمل', id: 'completed' },
  ];
  readonly chosen = signal(['review', 'documents']);
  readonly applied = signal(this.chosen());
  readonly items = computed(() => this.statuses.filter(({ id }) => this.applied().includes(id)));

  readonly activeMessage = (count: number): string => `${count} قيد الاستخدام`;
  readonly removeLabel = ({ label }: HwAppliedFilterItem): string => `إزالة عامل التصفية (${label})`;

  choose(id: string, on: boolean): void {
    this.chosen.update((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)));
  }

  apply(data: FormData): void {
    this.applied.set(data.getAll('status').map(String));
  }

  remove(id: string): void {
    this.choose(id, false);
    this.applied.update((ids) => ids.filter((other) => other !== id));
  }

  clear(): void {
    this.chosen.set([]);
    this.applied.set([]);
  }
}
```

في ترميز vanilla ينشئ التطبيق المتحكمين بنفسه. ولا يحمل النموذج ولا مجموعة الوسوم حينئذٍ `data-hw`، لأن `enhance()` تنشئ لكل منهما متحكمًا ثانيًا:

```ts
import { createAppliedFilters, createFilterPanel } from '@hawiyah/vanilla';

const form = document.querySelector<HTMLFormElement>('.hw-filter-panel')!;
const boxes = [...form.querySelectorAll<HTMLInputElement>('input[name="status"]')];

const panel = createFilterPanel(form, {
  getActiveMessage: (count) => `${count} applied`,
  onApply: (data) => show(data.getAll('status').map(String)),
  onClear: () => {
    for (const box of boxes) box.checked = false;
    show([]);
  },
});
const chips = createAppliedFilters(document.querySelector<HTMLElement>('.hw-applied-filters')!, {
  getRemoveLabel: ({ label }) => `Remove the filter (${label})`,
  onRemove: (id) => {
    boxes.find((box) => box.value === id)!.checked = false;
    show(applied.filter((other) => other !== id));
  },
});

let applied = ['review', 'documents'];

function show(ids: string[]) {
  applied = ids;
  panel.setActiveCount(ids.length);
  chips.setItems(boxes.filter((box) => ids.includes(box.value)).map((box) => ({ id: box.value, label: box.labels![0]!.textContent!.trim() })));
}
```

وإذا كان التطبيق يكتفي بالاستماع إلى الحدث `hw:change`، حلّت خصائص في الترميز محلّ الخيارات. ويعطي الترميز التالي الأسماء وعدد العوامل المستخدَمة والنصوص التي تضمّ الرمزين النائبين {count} و{label}، ويكتب المتحكم العدد وأسماء أزرار الإزالة:

```html
<form class="hw-filter-panel" data-hw="filter-panel" data-hw-label="Filter requests" data-hw-active-count="2" data-hw-active-message="{count} applied" action="/requests" method="get">…</form>
<div class="hw-applied-filters" data-hw="applied-filters" data-hw-label="Applied filters" data-hw-remove-label="Remove the filter ({label})">…</div>
```

### قيم يتحقق منها المتصفح

يتحقق المتصفح من عناصر التحكم قبل إرسال النموذج. وإذا وجد عنصر تحكم غير صالح، فُتحت اللوحة وفُتحت المجموعة المحيطة به، ليتمكّن المتصفح من نقل التركيز إليه وعرض رسالته، ولا تُطبَّق العوامل. وفي الأمثلة يفتح الزرُّ الذي يطبّق العوامل المجموعةَ المغلقة، لأن رقم الطلب مكتوب بصيغة غير صحيحة.

```html live example=check static differences=filter-panel-adapter-attributes
<form class="hw-filter-panel" data-hw="filter-panel" aria-label="تصفية الطلبات" method="get" data-open="true">
  <button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>تصفية</button>
  <div class="hw-filter-panel-content">
    <details class="hw-filter-group">
      <summary class="hw-filter-group-summary">بيانات الطلب</summary>
      <div class="hw-filter-group-content">
        <div class="hw-field">
          <label class="hw-label" for="check-number" id="check-number-label">رقم الطلب</label>
          <input class="hw-input" id="check-number" name="number" value="1042" pattern="REQ-[0-9]{4}" aria-describedby="check-number-hint">
          <p class="hw-hint" id="check-number-hint">مثال: REQ-1042.</p>
        </div>
      </div>
    </details>
    <div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">تطبيق التصفية</button></div>
  </div>
</form>
```

```tsx live example=check
<FilterPanel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق التصفية" defaultOpen onApply={() => undefined}>
  <FilterGroup label="بيانات الطلب" defaultOpen={false}>
    <TextField label="رقم الطلب" hint="مثال: REQ-1042." name="number" defaultValue="1042" pattern="REQ-[0-9]{4}" />
  </FilterGroup>
</FilterPanel>
```

```vue live example=check
<FilterPanel label="تصفية الطلبات" filter-label="تصفية" apply-label="تطبيق التصفية" default-open @apply="() => undefined">
  <FilterGroup label="بيانات الطلب" :default-open="false">
    <TextField label="رقم الطلب" hint="مثال: REQ-1042." name="number" default-value="1042" pattern="REQ-[0-9]{4}" />
  </FilterGroup>
</FilterPanel>
```

```ts live example=check framework=angular
template: `<hw-filter-panel label="تصفية الطلبات" filterLabel="تصفية" applyLabel="تطبيق التصفية" open (applied)="null">
  <hw-filter-group label="بيانات الطلب" [open]="false">
    <hw-text-field label="رقم الطلب" hint="مثال: REQ-1042." name="number" value="1042" pattern="REQ-[0-9]{4}" />
  </hw-filter-group>
</hw-filter-panel>`
```

والتطبيق الذي يتحقق من القيم بنفسه يمنع إرسال النموذج. فلا تُطبَّق العوامل حينئذٍ وتبقى اللوحة مفتوحة، ليتمكّن التطبيق من عرض رسالته عند عنصر التحكم ونقل التركيز إليه. وفي React تُستدعى `onSubmit` قبل `onApply`، وفي Vue يُستدعى مستمع الحدث submit الأصلي قبل مستمع الحدث apply. وفي ترميز vanilla يُضاف المستمع إلى النموذج قبل إنشاء المتحكم، أو في مرحلة الالتقاط (capture). أما في Angular فيُستدعى مستمع الحدث submit على `hw-filter-panel` بعد `applied` ولا يستطيع منعه، ولذلك يستمع التطبيق في مرحلة الالتقاط، قبل المكوّن:

```ts
import { afterNextRender, Component, ElementRef, signal, viewChild } from '@angular/core';
import { HwFilterPanelComponent, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-request-filters',
  imports: [HwFilterPanelComponent, HwTextFieldComponent],
  template: `
    <hw-filter-panel #panel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" (applied)="load($event)">
      <hw-text-field label="Request number" name="number" [error]="error()" />
    </hw-filter-panel>
  `,
})
export class RequestFiltersComponent {
  private readonly panel = viewChild.required('panel', { read: ElementRef });
  readonly error = signal('');

  constructor() {
    afterNextRender(() => {
      this.panel().nativeElement.addEventListener('submit', (event: Event) => {
        const number = String(new FormData(event.target as HTMLFormElement).get('number'));
        const wrong = number !== '' && !number.startsWith('REQ-');
        this.error.set(wrong ? 'Start the number with REQ-.' : '');
        if (wrong) event.preventDefault();
      }, true);
    });
  }

  load(data: FormData): void {
    // The application loads the list.
  }
}
```

وإذا لم يكن هناك معالج يطبّق العوامل، أرسل المتصفح النموذج إلى العنوان المكتوب في `action`، وتقع القيم في ذلك العنوان ما دامت قيمة `method` هي `get`، ويكون الردّ صفحة جديدة. ويعمل ترميز vanilla الخالي من `data-open` قبل أن يعمل البرنامج النصي أيضًا: فهو يُظهر العوامل في كل العروض، ولا يُظهر الزر الذي يفتحها. أما React وVue وAngular فتكتب الحالة في الترميز المعروض على الخادم، فلا تُفتح اللوحة المغلقة، عندما يقلّ العرض عن 48rem، إلا بعد أن يعمل برنامجها النصي.

```tsx
<FilterPanel label="Filter requests" filterLabel="Filter" applyLabel="Apply filters" action="/requests" method="get">
  <FilterGroup label="Status">
    <Checkbox label="Under review" name="status" value="review" />
  </FilterGroup>
</FilterPanel>
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createFilterPanel وcreateAppliedFilters

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `getActiveMessage` | `(count: number) => string` | `false` | — |
| `activeCount` | `number` | `false` | — |
| `open` | `boolean` | `false` | — |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `onApply` | `(data: FormData) => void` | `false` | — |
| `onClear` | `() => void` | `false` | — |
| `createAppliedFilters label` | `string` | `false` | — |
| `createAppliedFilters items` | `readonly AppliedFilterItem[]` | `false` | — |
| `createAppliedFilters getRemoveLabel` | `(item: AppliedFilterItem) => string` | `false` | — |
| `createAppliedFilters onRemove` | `(id: string) => void` | `false` | — |

لوحة التصفية ترميز يكتبه التطبيق. اكتب عنصر `form` بالصنف `hw-filter-panel`. ويضمّ زرًا بالصنفين `hw-button` و`hw-filter-panel-toggle`، ويجوز أن تسبق نصَّه أيقونة، ويليه عنصر `div` بالصنف `hw-filter-panel-content`. ويضمّ هذا العنصر عناصر التحكم، وفي آخره عنصر `div` بالصنف `hw-filter-panel-actions` لزر الإرسال ولزر مسح اختياري يحمل `data-hw-clear`. ومجموعة التصفية عنصر `details` بالصنف `hw-filter-group`، يضمّ عنصر `summary` بالصنف `hw-filter-group-summary` وعنصر `div` بالصنف `hw-filter-group-content`. ويُكتب عدد العوامل المستخدَمة في عنصر `span` بالصنف `hw-filter-panel-count` داخل الزر الذي يفتح اللوحة.

تهيّئ الدالة `createFilterPanel(form, options)` اللوحة المكتوبة في الترميز، وتفعل الدالة `enhance()` ذلك لعنصر `form` الذي يحمل `data-hw="filter-panel"`. وتُطلق الدالة خطأً إذا غاب الزر أو المحتوى. ويحفظ المتحكم الحالة في `data-open` على النموذج، ويكتب `aria-expanded` و`aria-controls` على الزر. ويسمّي الخيار `label` النموذج، وهو مطلوب ما لم يحمل الترميز `aria-label` أو `aria-labelledby`؛ وتأخذ كل مجموعة اسمها من عنصر `summary` فيها ما لم يسمّها الترميز. والخيار `open` هو الحالة عندما يقلّ العرض عن 48rem؛ ودونه تُقرأ `data-open` المكتوبة في الترميز، وإلا كانت اللوحة مغلقة. ويتلقى `onOpenChange` كل تغيير لهذه الحالة. وما دام `activeCount` أكبر من 0 يعرض الزر نص `getActiveMessage`، وهو مطلوب حينئذٍ؛ ودون `activeCount` يبقى العدد المكتوب في الترميز كما هو. ويتلقى `onApply` بيانات النموذج المُرسَل في كائن من النوع FormData؛ ودونه يُرسل المتصفح النموذج بنفسه. ويُستدعى `onClear` عند تفعيل زر المسح. وللمتحكم الخاصية `open`، والتابعان `setOpen(open)` و`setActiveCount(count)`، والتابع `destroy()`، الذي يعيد الترميز إلى ما كان عليه.

وتهيّئ الدالة `createAppliedFilters(root, options)` عنصر `div` بالصنف `hw-applied-filters`، وتفعل `enhance()` ذلك للعنصر الذي يحمل `data-hw="applied-filters"`. و`items` هي العوامل المستخدَمة، ويضع التابع `setItems(items)` في المتحكم بنودًا أخرى محلّها لاحقًا. ودون `items` تُقرأ البنود المكتوبة في الترميز: عنصر `ul` فيه عنصر `li` لكل عامل، يحمل `id` العامل في `data-hw-value`، وفيه [وسم](./chip.md). ويسمّي الخيار `label` المجموعة، وهو مطلوب ما لم يسمّها الترميز. وتسمّي `getRemoveLabel` كل زر إزالة ليس له اسم ولا نص، وهي مطلوبة ما دام في المجموعة زر من هذا النوع. ويتلقى `onRemove` قيمة `id` للعامل. ويكون للوسوم التي يعرضها المتحكم زر إزالة إذا مُرِّر `onRemove`، أو إذا كان لوسم مكتوب في الترميز زر إزالة. والتطبيق الذي يكتب البنود في الترميز يُخرج عنصر `li` من الصفحة بنفسه. ويُخفي المتحكم المجموعة ما دامت فارغة؛ ويعيد `destroy()` الترميز إلى ما كان عليه.

ويُرسل المتحكمان أيضًا الحدث `hw:change`: على النموذج في حالة اللوحة، وعلى المجموعة في حالة الوسوم. و`detail` في الحدث كائن له حقل واحد. فهو في اللوحة open بالحالة الجديدة، أو apply ببيانات النموذج، أو clear بالقيمة true؛ ولا يُبلَّغ عن apply إلا ما دام `onApply` مُمرَّرًا. وهو في الوسوم remove بقيمة `id` للعامل.

### React

جدول: خصائص FilterPanel وFilterGroup وAppliedFilters

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `filterLabel` | `string` | `true` | — |
| `applyLabel` | `string` | `true` | — |
| `action` | `string` | `false` | — |
| `method` | `'get' \| 'post'` | `false` | `'get'` |
| `open` | `boolean` | `false` | — |
| `defaultOpen` | `boolean` | `false` | `false` |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `onApply` | `(data: FormData) => void` | `false` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `activeCount` | `number` | `false` | `0` |
| `getActiveMessage` | `(count: number) => string` | `false` | — |
| `onClear` | `() => void` | `false` | — |
| `clearLabel` | `string` | `false` | — |
| `FilterGroup label` | `string` | `true` | — |
| `FilterGroup open` | `boolean` | `false` | — |
| `FilterGroup defaultOpen` | `boolean` | `false` | `true` |
| `FilterGroup onOpenChange` | `(open: boolean) => void` | `false` | — |
| `AppliedFilters items` | `readonly AppliedFilterItem[]` | `true` | — |
| `AppliedFilters aria-label` | `string` | `false` | — |
| `AppliedFilters aria-labelledby` | `string` | `false` | — |
| `AppliedFilters label` | `string` | `false` | — |
| `AppliedFilters onRemove` | `(id: string) => void` | `false` | — |
| `AppliedFilters getRemoveLabel` | `(item: AppliedFilterItem) => string` | `false` | — |

تلزم واحدة من `label` و`aria-label` و`aria-labelledby`، وهي تسمّي النموذج. والخاصية `filterLabel` هي نص الزر الذي يفتح اللوحة، و`applyLabel` هي نص زر الإرسال. وما دامت `activeCount` أكبر من 0 يعرض الزر الأول أيضًا نص `getActiveMessage`، وهي مطلوبة مع `activeCount`. وتتلقى `onApply` بيانات النموذج المُرسَل في كائن من النوع FormData، وما دامت مُمرَّرة لا يُرسل المتصفح النموذج؛ ودونها يُرسَل النموذج إلى `action` بالطريقة `method`. وتعرض `onClear` زر المسح، ونصه `clearLabel`، وهي مطلوبة حينئذٍ. وتتحكّم `open` مع `onOpenChange` في الحالة عندما يقلّ العرض عن 48rem، وتضبط `defaultOpen` بدايتها. وتصل الخصائص الأخرى لعنصر `form` الأصلي إلى العنصر، وكذلك المرجع `ref`.

وتأخذ FilterGroup الخاصية `label` نصًّا لعنصر `summary` فيها، وعناصرها الأبناء هي عناصر التحكم. وتتحكّم `open` مع `onOpenChange` في حالتها، أو تضبط `defaultOpen` بدايتها. ويسمّي عنصر `summary` المجموعة ما لم تسمّها `aria-label` أو `aria-labelledby`. وتصل الخصائص الأخرى لعنصر `details` الأصلي والمرجع `ref` إلى هذا العنصر.

ولكل `AppliedFilterItem` الحقل `id`، الذي لا يتكرّر في `items`، والحقل `label`، وهو نص الوسم. ويحتاج AppliedFilters إلى واحد من الأسماء الثلاثة، مثل اللوحة. وتعرض `onRemove` زرًا في كل وسم، وتتلقى قيمة `id` لبنده، وتُرجع `getRemoveLabel`، وهي مطلوبة حينئذٍ، الاسم الميسّر لزر البند. ودون بنود لا يعرض المكوّن شيئًا. وتصل الخصائص الأخرى لعنصر `div` الأصلي والمرجع `ref` إلى المجموعة.

### Vue

جدول: خصائص FilterPanel وFilterGroup وAppliedFilters وأحداثها ومنافذها

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `false` | — |
| `filterLabel` | prop | `string` | `true` | — |
| `getActiveMessage` | prop | `(count: number) => string` | `false` | — |
| `activeCount` | prop | `number` | `false` | `0` |
| `applyLabel` | prop | `string` | `true` | — |
| `clearLabel` | prop | `string` | `false` | — |
| `action` | prop | `string` | `false` | — |
| `method` | prop | `'get' \| 'post'` | `false` | `'get'` |
| `open` | prop | `boolean` | `false` | — |
| `defaultOpen` | prop | `boolean` | `false` | `false` |
| `onApply` | prop | `((data: FormData) => void) \| ((data: FormData) => void)[]` | `false` | — |
| `onClear` | prop | `(() => void) \| (() => void)[]` | `false` | — |
| `update:open` | event | `(open: boolean) => void` | `false` | — |
| `default` | slot | — | `false` | — |
| `FilterGroup label` | prop | `string` | `true` | — |
| `FilterGroup open` | prop | `boolean` | `false` | — |
| `FilterGroup defaultOpen` | prop | `boolean` | `false` | `true` |
| `FilterGroup update:open` | event | `(open: boolean) => void` | `false` | — |
| `FilterGroup default` | slot | — | `false` | — |
| `AppliedFilters label` | prop | `string` | `false` | — |
| `AppliedFilters items` | prop | `readonly AppliedFilterItem[]` | `true` | — |
| `AppliedFilters getRemoveLabel` | prop | `(item: AppliedFilterItem) => string` | `false` | — |
| `AppliedFilters onRemove` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |

تعمل الخصائص كما تعمل في React. و`onApply` و`onClear` هما مستمعا الحدثين apply وclear، ويُكتبان @apply و@clear في القالب: فيُرسل المتصفح النموذج ما لم يكن مستمع مربوطًا بالحدث apply، ويُعرض زر المسح ما دام مستمع مربوطًا بالحدث clear. واربط الحالة عندما يقلّ العرض عن 48rem بالموجّه v-model على `open`، أو اضبط بدايتها بالخاصية `defaultOpen`. ويضمّ المنفذ الافتراضي عناصر التحكم. وتلزم واحدة من `label` و`aria-label` و`aria-labelledby` لتسمية النموذج. وتصل الخصائص والمستمعات الأخرى إلى عنصر `form`.

وتأخذ FilterGroup الخاصية `label`، والخاصية `open` مع الحدث `update:open` أو الخاصية `defaultOpen`، وعناصر التحكم في منفذها الافتراضي. وتصل الخصائص الأخرى إلى عنصر `details` فيها، وتحلّ فيه `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه عنصر `summary`.

ويأخذ AppliedFilters الخاصية `items`، ويأخذ اسمه بالطريقة نفسها كما في اللوحة. و`onRemove` هو مستمع الحدث remove، ويُكتب @remove في القالب: فما دام مربوطًا يكون لكل وسم زر، ويتلقى المستمع قيمة `id` للبند؛ وتسمّي `getRemoveLabel` الزر، وهي مطلوبة حينئذٍ. ودون بنود لا يعرض المكوّن شيئًا، وتصل الخصائص الأخرى إلى المجموعة.

### Angular

جدول: مُدخلات hw-filter-panel وhw-filter-group وhw-applied-filters ومخرجاتها ومحتواها

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `label` | input | `string` | `false` | `''` |
| `filterLabel` | input | `string` | `true` | — |
| `getActiveMessage` | input | `(count: number) => string` | `false` | — |
| `activeCount` | input | `number` | `false` | `0` |
| `applyLabel` | input | `string` | `true` | — |
| `clearLabel` | input | `string` | `false` | `''` |
| `action` | input | `string` | `false` | `''` |
| `method` | input | `'get' \| 'post'` | `false` | `'get'` |
| `open` | input | `boolean` | `false` | `false` |
| `openChange` | output | `boolean` | `false` | — |
| `applied` | output | `FormData` | `false` | — |
| `cleared` | output | `void` | `false` | — |
| `*` | content | — | `false` | — |
| `hw-filter-group aria-label` | input | `string \| null` | `false` | `null` |
| `hw-filter-group aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-filter-group aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-filter-group label` | input | `string` | `true` | — |
| `hw-filter-group open` | input | `boolean` | `false` | `true` |
| `hw-filter-group openChange` | output | `boolean` | `false` | — |
| `hw-filter-group *` | content | — | `false` | — |
| `hw-applied-filters label` | input | `string` | `false` | `''` |
| `hw-applied-filters items` | input | `readonly HwAppliedFilterItem[]` | `true` | — |
| `hw-applied-filters getRemoveLabel` | input | `(item: HwAppliedFilterItem) => string` | `false` | — |
| `hw-applied-filters removed` | output | `string` | `false` | — |

يعرض `HwFilterPanelComponent` (`hw-filter-panel`) عنصر `form` داخل العنصر المضيف، ويقع المحتوى المُسقَط فيه قبل الأزرار. وتعمل المُدخلات كما تعمل الخصائص في React. ويسمّي `label` النموذج، أو تسمّيه `aria-label` أو `aria-labelledby` على العنصر المضيف؛ وتصل مُدخلات ARIA الثلاثة إلى النموذج، ولا يحتفظ العنصر المضيف بأي منها، ويبقى عليه `id` أو `class`. ويُرسل المُخرج `applied` بيانات النموذج المُرسَل في كائن من النوع FormData، وما دام مستمع مربوطًا به لا يُرسل المتصفح النموذج؛ ودون مستمع يُرسَل النموذج إلى `action` بالطريقة `method`. ويُعرض زر المسح ما دام مستمع مربوطًا بالمُخرج `cleared`، ونصه `clearLabel`، وهو مطلوب حينئذٍ. واربط `[(open)]` ربطًا ثنائي الاتجاه بالحالة عندما يقلّ العرض عن 48rem.

ويعرض `HwFilterGroupComponent` (`hw-filter-group`) عنصر `details` داخل العنصر المضيف. ويأخذ المُدخل `label`، ويربط `[(open)]` حالته. ويسمّي عنصر `summary` المجموعة ما لم تسمّها `aria-label` أو `aria-labelledby` على العنصر المضيف.

و`HwAppliedFiltersComponent` (`hw-applied-filters`) هو المجموعة نفسها: فما دامت في `items` بنود يحمل العنصر المضيف دور المجموعة واسمها والصنف `hw-applied-filters`، وإلا كان مخفيًا. ويسمّيه `label` ما لم يحمل `aria-label` أو `aria-labelledby`. وما دام مستمع مربوطًا بالمُخرج `removed` يكون لكل وسم زر، ويُرسل المُخرج قيمة `id` للبند؛ ويسمّي `getRemoveLabel` الزر، وهو مطلوب حينئذٍ. و`HwAppliedFilterItem` هو نوع البند.

## إمكانية الوصول

اللوحة نموذج أصلي له اسم، فتسرده التقنيات المساعدة بين معالم الصفحة. والمجموعة عنصر `details` أصلي يحمل اسم عامل التصفية، فيسمع القارئ إلى أي عامل ينتمي عنصر التحكم. ويذكر زر اللوحة أهي مفتوحة أم مغلقة، ويكون عدد العوامل المستخدَمة جزءًا من اسمه.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: لوحة التصفية

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى عنصر التحكم التالي، ويتجاوز عناصر التحكم في اللوحة المغلقة أو المجموعة المغلقة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى عنصر التحكم السابق بالطريقة نفسها. |
| <kbd>Enter</kbd> | يفتح اللوحة أو المجموعة أو يغلقها من زر اللوحة أو من عنوان المجموعة، ويطبّق العوامل من حقل نصي أو من الزر الذي يطبّقها، ويفعّل زر المسح أو زر الإزالة في الوسم. |
| <kbd>Space</kbd> | يفتح اللوحة أو المجموعة أو يغلقها من زر اللوحة أو من عنوان المجموعة، ويغيّر مربع الاختيار، ويفعّل الزر. |

ولا يغلق المفتاح Escape اللوحة، فهي جزء من الصفحة ولا تغطي شيئًا.

### التركيز بعد تطبيق العوامل ومسحها

- عندما يقلّ العرض عن 48rem ويطبّق القارئ العوامل، تُغلق اللوحة وينتقل التركيز إلى زرها قبل أن يُبلَّغ التطبيق، فيكون آخر نقل للتركيز هو ما يجريه التطبيق. وعندما يبلغ العرض 48rem أو أكثر يبقى التركيز في موضعه.
- إذا كان التركيز خارج اللوحة، على زر إرسال في موضع آخر من الصفحة مثلًا، بقي في موضعه.
- بعد المسح تبقى اللوحة مفتوحة ويبقى التركيز على زر المسح. وفي React وVue ينتقل التركيز إلى زر الإرسال إذا اختفى زر المسح باختفاء معالجه.
- التطبيق الذي يغلق اللوحة بنفسه يضع التركيز، على زر اللوحة مثلًا، لأن عنصر التحكم الذي عليه التركيز يختفي مع المحتوى.
- إذا ضاقت النافذة عن 48rem، أو كبّر القارئ النص، والتركيز على عنصر تحكم في لوحة مغلقة، فُتحت اللوحة.

### التركيز بعد إزالة عامل تصفية

- عندما يزيل التطبيق البند ينتقل التركيز إلى زر الإزالة في الوسم التالي، وإلا ففي الوسم السابق. وبعد الوسم الأخير ينتقل إلى زر أقرب لوحة تصفية، أو إلى أول عنصر تحكم فيها عندما يبلغ العرض 48rem أو أكثر.
- قد يُزال البند بعد التفعيل بمدة، بعد أن يردّ الخادم مثلًا. ويبقى التركيز في موضعه إذا كان القارئ أو التطبيق قد نقله قبل ذلك إلى موضع آخر.
- إذا لم تكن في الصفحة لوحة تصفية، وضع التطبيق التركيز بعد إزالة الوسم الأخير.
- لا ينقل Safari التركيز إلى الزر الذي يُنقر بالفأرة، فلا ينتقل التركيز فيه إلا بعد الإزالة من لوحة المفاتيح.

### الأسماء والرسائل

- اجعل `getActiveMessage` تُرجع كلمات لا رقمًا وحده، لأن نصها يلي نص الزر في اسمه.
- اجعل `getRemoveLabel` تذكر عامل التصفية الذي يُزال. فمن يتنقّل بين الأزرار وحدها لا يميّزها إلا بالاسم.
- أعطِ الحقول داخل المجموعة تسميات خاصة بها؛ ويضيف اسم المجموعة إليها عامل التصفية الذي تنتمي إليه.
- لا تُعلن المكوّنات الثلاثة عدد النتائج ولا إزالة عامل التصفية. ويُعلن [عرض النتائج](./results-view.md) عددها، أو يذكره التطبيق في منطقة حيّة خاصة به.

## الاتجاه والتوطين

ليس في المكوّنات الثلاثة نص مدمج: يكتب التطبيق نصوص الأزرار والأسماء والتسميات بلغة الصفحة. ويتبع التخطيط اتجاه الصفحة: يقع سهم المجموعة في جهة نهاية القراءة من عنوانها، وتبدأ الوسوم من جهة بدء القراءة.

- تُرجع `getActiveMessage` و`getRemoveLabel` النص كاملًا، لترتّب كل لغة كلماتها وتختار الصيغة المناسبة للعدد. وللعربية عدة صيغ بحسب العدد، ولا يستطيع نص يضمّ {count} في الترميز أن يختار بينها.
- اكتب العدد في `getActiveMessage` بالأرقام التي تستخدمها الصفحة.
- تنتقل نصوص الوسوم والأزرار الطويلة إلى سطر جديد، فلا يُقتطع اسم عامل التصفية.
- لا تنسّق المكوّنات تاريخًا ولا رقمًا. فاكتب قيمة عامل التصفية في نص وسمه كما يعرضها التطبيق في المواضع الأخرى.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط لوحة التصفية بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تسجّل [متابعة التدقيق](../dga-audit-followup.md) ما تطلبه صفحة البحث في الملفات المزوَّدة من قائمة النتائج: أن تحتفظ بعبارة البحث، وأن يستطيع القارئ إعادة ضبط عوامل التصفية وإزالتها. وتضمّ لوحة التصفية العوامل والزر الذي يمسحها، ويزيل AppliedFilters كل عامل على حدة.
- تسجّل [مراجعة قائمة التحقق](../dga-checklist-review.md) معيارًا يقضي بأن يستطيع القرّاء تصفية النتائج بمعايير يختارونها.
- تُدرج لوحة التصفية بين مكوّنات النماذج الجديدة في [خارطة الطريق](../roadmap.md). ولا تسجّل الملاحظات ربطًا لها بملف من ملفات كود المنصات المزوَّدة.
