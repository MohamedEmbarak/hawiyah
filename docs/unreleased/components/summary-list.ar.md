---
source:
  summary: 5f4406216cae
  example: cadefc3b0755
  variants-and-states: 9eea19e2ad3d
  api: 7891d4f9d9e2
  accessibility: 93029613d7da
  rtl-and-localisation: 50814b39d383
  platforms-code-reference: 9fe6a3e679d9
---
# ملخص البيانات

يعرض ملخص البيانات إجابات النموذج ليراجعها القارئ قبل الإرسال، وبجانب كل إجابة الروابط أو الأزرار التي تعدّلها. وتجمع بطاقة الملخص، وهي المكوّن SummaryCard، إجابات خطوة واحدة تحت عنوان.

## مثال

يضمّ كل صف مصطلحًا يسمّي المعلومة، ثم الإجابة، ثم رابطًا يعود إلى السؤال إذا كانت الإجابة قابلة للتعديل. ويتكرّر النص الظاهر للرابط، مثل «تعديل»، من صف إلى آخر، فتمنح `getActionLabel` كل رابط اسمًا كاملًا يذكر الإجابة التي يعدّلها؛ ويكتب مقطع `html` هذا الاسم في `aria-label`. ويظهر نص `missingMessage` في موضع الإجابة التي ليست لها قيمة.

استخدم ملخص البيانات في الصفحة التي يراجع فيها القارئ إجابات طلبه ويصحّحها. ولبيانات سجلّ لا يعدّلها القارئ في تلك الصفحة استخدم [القائمة الوصفية](./description-list.md)؛ وعندما يكون لكل صف عدة قيم استخدم [الجدول](./table.md).

يعرض ملخص البيانات الإجابات كما يقدّمها التطبيق. ويتولّى التطبيق تخزين الإجابات، والتحقق من صحتها قبل إرسال الطلب، وإعادة القارئ إلى هذه الصفحة بعد التصحيح.

```html live example=review static
<dl class="hw-summary-list">
  <div class="hw-summary-row">
    <dt class="hw-summary-term">الاسم التجاري</dt>
    <dd class="hw-summary-value"><bdi>مؤسسة المثال التجارية</bdi></dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/trade-name" aria-label="تعديل الاسم التجاري">تعديل</a></dd>
  </div>
  <div class="hw-summary-row">
    <dt class="hw-summary-term">رقم السجل التجاري</dt>
    <dd class="hw-summary-value"><bdi>7001234567</bdi></dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/registration" aria-label="تعديل رقم السجل التجاري">تعديل</a></dd>
  </div>
  <div class="hw-summary-row">
    <dt class="hw-summary-term">عنوان العمل</dt>
    <dd class="hw-summary-value" data-missing="true">لم تُدخَل إجابة</dd>
    <dd class="hw-summary-actions"><a class="hw-link" href="/requests/new/address" aria-label="إضافة عنوان العمل">إضافة</a></dd>
  </div>
</dl>
```

```tsx live example=review
<SummaryList
  missingMessage="لم تُدخَل إجابة"
  getActionLabel={(action, item) => action.label + ' ' + item.term.toLowerCase()}
  items={[
    { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/registration' }] },
    { id: 'address', term: 'عنوان العمل', actions: [{ value: 'add', label: 'إضافة', href: '/requests/new/address' }] },
  ]}
/>
```

```vue live example=review
<SummaryList
  missing-message="لم تُدخَل إجابة"
  :get-action-label="(action, item) => action.label + ' ' + item.term.toLowerCase()"
  :items="[
    { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/registration' }] },
    { id: 'address', term: 'عنوان العمل', actions: [{ value: 'add', label: 'إضافة', href: '/requests/new/address' }] },
  ]"
/>
```

```ts live example=review framework=angular
template: `<hw-summary-list
  missingMessage="لم تُدخَل إجابة"
  [getActionLabel]="(action, item) => action.label + ' ' + item.term.toLowerCase()"
  [items]="[
    { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/trade-name' }] },
    { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567', actions: [{ value: 'change', label: 'تعديل', href: '/requests/new/registration' }] },
    { id: 'address', term: 'عنوان العمل', actions: [{ value: 'add', label: 'إضافة', href: '/requests/new/address' }] },
  ]"
/>`
```

## الأشكال والحالات

يقع المصطلح والإجابة وإجراءات الصف في أعمدة تتحاذى في الصفوف كلها، وعندما يقلّ عرض نافذة العرض عن 40rem يقع بعضها تحت بعض. وتُبقي الصفحة المطبوعة الإجابات، وتحذف روابط الصفوف والبطاقة وأزرارها، وتتجنّب ورقة الأنماط أن ينقسم الصف بين صفحتين.

### إجابات تحت عنوان

بطاقة الملخص قسم يسمّيه عنوانه. وقيمة `headingLevel` هي 3 ما لم تُضبط؛ فاختر المستوى الذي يلي عناوين الصفحة المحيطة بالبطاقة. وتعدّل الروابط أو الأزرار التي بجانب العنوان المجموعة كلها، مثل رابط واحد يعود إلى الخطوة، فلا تحتاج صفوف هذه البطاقة إلى إجراءات خاصة بها.

```html live example=card static
<section class="hw-card hw-summary-card" aria-labelledby="establishment-title">
  <div class="hw-summary-card-header">
    <h3 class="hw-summary-card-title" id="establishment-title">المنشأة</h3>
    <div class="hw-summary-card-actions"><a class="hw-link" href="/requests/new/establishment">تعديل بيانات المنشأة</a></div>
  </div>
  <dl class="hw-summary-list">
    <div class="hw-summary-row"><dt class="hw-summary-term">الاسم التجاري</dt><dd class="hw-summary-value"><bdi>مؤسسة المثال التجارية</bdi></dd></div>
    <div class="hw-summary-row"><dt class="hw-summary-term">رقم السجل التجاري</dt><dd class="hw-summary-value"><bdi>7001234567</bdi></dd></div>
  </dl>
</section>
```

```tsx live example=card
<SummaryCard title="المنشأة" actions={<Link href="/requests/new/establishment">تعديل بيانات المنشأة</Link>}>
  <SummaryList
    missingMessage="لم تُدخَل إجابة"
    items={[
      { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية' },
      { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567' },
    ]}
  />
</SummaryCard>
```

```vue live example=card
<SummaryCard title="المنشأة">
  <template #actions><Link href="/requests/new/establishment">تعديل بيانات المنشأة</Link></template>
  <SummaryList
    missing-message="لم تُدخَل إجابة"
    :items="[
      { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية' },
      { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567' },
    ]"
  />
</SummaryCard>
```

```ts live example=card framework=angular
template: `<hw-summary-card title="المنشأة">
  <a hwLink hwSummaryCardActions href="/requests/new/establishment">تعديل بيانات المنشأة</a>
  <hw-summary-list
    missingMessage="لم تُدخَل إجابة"
    [items]="[
      { id: 'trade-name', term: 'الاسم التجاري', value: 'مؤسسة المثال التجارية' },
      { id: 'registration', term: 'رقم السجل التجاري', value: '7001234567' },
    ]"
  />
</hw-summary-card>`
```

### أزرار تنفّذ إجراءً على صف

الإجراء الذي له `href` رابط، والإجراء الذي ليس له `href` زر يعالجه التطبيق. ولا يُعرض الزر إلا ما دام التطبيق يستمع إليه، ويُبلغ عن `id` بنده وعن `value` الخاصة به. ولا تزيل القائمة أي صف من تلقاء نفسها: ففي أمثلة React وVue وAngular يُخرج المعالج البند من `items`، وينتقل التركيز إلى الصف التالي. وإذا كان القارئ لا يستطيع إضافة البند من جديد، فاطلب تأكيده أولًا، في [مربع حوار](./dialog.md) مثلًا. وليس في مقطع `html` برنامج نصي، فلا تفعل أزراره شيئًا؛ ويأتي معالجها بعد المثال.

```html live example=remove static
<dl class="hw-summary-list" data-hw="summary-list">
  <div class="hw-summary-row" data-hw-item="lease">
    <dt class="hw-summary-term">عقد الإيجار</dt>
    <dd class="hw-summary-value"><bdi>عقد الإيجار.pdf</bdi></dd>
    <dd class="hw-summary-actions">
      <a class="hw-link" href="/requests/new/lease" aria-label="استبدال عقد الإيجار">استبدال</a>
      <button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="إزالة عقد الإيجار">إزالة</button>
    </dd>
  </div>
  <div class="hw-summary-row" data-hw-item="plan">
    <dt class="hw-summary-term">مخطط الموقع</dt>
    <dd class="hw-summary-value"><bdi>مخطط الموقع.pdf</bdi></dd>
    <dd class="hw-summary-actions">
      <a class="hw-link" href="/requests/new/plan" aria-label="استبدال مخطط الموقع">استبدال</a>
      <button type="button" class="hw-button" data-variant="link" data-hw-action="remove" aria-label="إزالة مخطط الموقع">إزالة</button>
    </dd>
  </div>
</dl>
```

```tsx live example=remove
import { useState } from 'react';
import { SummaryList } from '@hawiyah/react';

export default function Example() {
  const [items, setItems] = useState([
    { id: 'lease', term: 'عقد الإيجار', value: 'عقد الإيجار.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/lease' }, { value: 'remove', label: 'إزالة' }] },
    { id: 'plan', term: 'مخطط الموقع', value: 'مخطط الموقع.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/plan' }, { value: 'remove', label: 'إزالة' }] },
  ]);
  return (
    <SummaryList
      items={items}
      missingMessage="لم تُدخَل إجابة"
      getActionLabel={(action, item) => `${action.label} ${item.term.toLowerCase()}`}
      onAction={({ item }) => setItems((current) => current.filter(({ id }) => id !== item))}
    />
  );
}
```

```vue live example=remove
<script setup lang="ts">
import { ref } from 'vue';
import { SummaryList } from '@hawiyah/vue';

const items = ref([
  { id: 'lease', term: 'عقد الإيجار', value: 'عقد الإيجار.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/lease' }, { value: 'remove', label: 'إزالة' }] },
  { id: 'plan', term: 'مخطط الموقع', value: 'مخطط الموقع.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/plan' }, { value: 'remove', label: 'إزالة' }] },
]);

function remove(item: string) {
  items.value = items.value.filter(({ id }) => id !== item);
}
</script>

<template>
  <SummaryList
    :items="items"
    missing-message="لم تُدخَل إجابة"
    :get-action-label="(action, item) => `${action.label} ${item.term.toLowerCase()}`"
    @action="({ item }) => remove(item)"
  />
</template>
```

```ts live example=remove framework=angular
import { Component, signal } from '@angular/core';
import { HwSummaryListComponent, type HwSummaryListAction, type HwSummaryListItem } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwSummaryListComponent],
  template: `
    <hw-summary-list
      [items]="items()"
      missingMessage="لم تُدخَل إجابة"
      [getActionLabel]="actionLabel"
      (action)="remove($event.item)"
    />
  `,
})
export class ExampleComponent {
  readonly items = signal<HwSummaryListItem[]>([
    { id: 'lease', term: 'عقد الإيجار', value: 'عقد الإيجار.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/lease' }, { value: 'remove', label: 'إزالة' }] },
    { id: 'plan', term: 'مخطط الموقع', value: 'مخطط الموقع.pdf', actions: [{ value: 'replace', label: 'استبدال', href: '/requests/new/plan' }, { value: 'remove', label: 'إزالة' }] },
  ]);

  readonly actionLabel = (action: HwSummaryListAction, item: HwSummaryListItem): string => `${action.label} ${item.term.toLowerCase()}`;

  remove(item: string): void {
    this.items.update((current) => current.filter(({ id }) => id !== item));
  }
}
```

في ترميز vanilla ينشئ التطبيق المتحكم بنفسه، ويزيل الصف في معالجه. ولا تحمل القائمة حينئذٍ `data-hw`، لأن `enhance()` تنشئ لها متحكمًا ثانيًا:

```ts
import { createSummaryList } from '@hawiyah/vanilla';

const list = document.querySelector<HTMLElement>('.hw-summary-list')!;
createSummaryList(list, {
  onAction: ({ item }) => list.querySelector(`[data-hw-item="${item}"]`)?.remove(),
});
```

وعندما تتبع الأسماء كلها صيغة واحدة، يمكن أن تحمل القائمة هذه الصيغة قالبًا، فلا تحتاج روابطها وأزرارها إلى `aria-label`:

```html
<dl class="hw-summary-list" data-hw="summary-list" data-hw-action-label="{label} {term}">
```

### محتوى مخصّص للإجابة

يمكن أن تضمّ الإجابة أكثر من نص عادي، مثل رابط إلى الملف الذي أرفقه القارئ. ففي React تقبل `value` في البند أي محتوى قابل للعرض؛ وفي Vue يعرض المنفذ `value`، وفي Angular يعرض `valueTemplate`، كل إجابة لها قيمة، ويتلقى كل منهما بندها. وتعزل القائمة الإجابة النصية عن اتجاه الصفحة، وتترك المحتوى المخصّص كما هو، ولذلك تكتب الأمثلة اسم الملف في عنصر `bdi`.

```html live example=content static
<dl class="hw-summary-list">
  <div class="hw-summary-row"><dt class="hw-summary-term">عقد الإيجار</dt><dd class="hw-summary-value"><a class="hw-link" href="/requests/new/files/lease"><bdi>عقد الإيجار.pdf</bdi></a></dd></div>
  <div class="hw-summary-row"><dt class="hw-summary-term">مخطط الموقع</dt><dd class="hw-summary-value"><a class="hw-link" href="/requests/new/files/plan"><bdi>مخطط الموقع.pdf</bdi></a></dd></div>
</dl>
```

```tsx live example=content
<SummaryList
  missingMessage="لم تُدخَل إجابة"
  items={[
    { id: 'lease', term: 'عقد الإيجار', value: <Link href="/requests/new/files/lease"><bdi>عقد الإيجار.pdf</bdi></Link> },
    { id: 'plan', term: 'مخطط الموقع', value: <Link href="/requests/new/files/plan"><bdi>مخطط الموقع.pdf</bdi></Link> },
  ]}
/>
```

```vue live example=content
<SummaryList
  missing-message="لم تُدخَل إجابة"
  :items="[
    { id: 'lease', term: 'عقد الإيجار', value: 'عقد الإيجار.pdf' },
    { id: 'plan', term: 'مخطط الموقع', value: 'مخطط الموقع.pdf' },
  ]"
>
  <template #value="{ item }"><Link :href="'/requests/new/files/' + item.id"><bdi>{{ item.value }}</bdi></Link></template>
</SummaryList>
```

```ts live example=content framework=angular
template: `<ng-template #file let-item><a hwLink [href]="'/requests/new/files/' + item.id"><bdi>{{ item.value }}</bdi></a></ng-template>
<hw-summary-list
  missingMessage="لم تُدخَل إجابة"
  [valueTemplate]="file"
  [items]="[
    { id: 'lease', term: 'عقد الإيجار', value: 'عقد الإيجار.pdf' },
    { id: 'plan', term: 'مخطط الموقع', value: 'مخطط الموقع.pdf' },
  ]"
/>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createSummaryList

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `getActionLabel` | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | `(event: SummaryListActionEvent) => void` | `false` | — |

القائمة التي ليس فيها أزرار، والبطاقة المحيطة بها، ترميز فقط. اكتب عنصر `dl` بالصنف `hw-summary-list`، ولكل إجابة عنصر `div` بالصنف `hw-summary-row` يحتوي على عنصر `dt` بالصنف `hw-summary-term`، وعنصر `dd` بالصنف `hw-summary-value`، وعند الحاجة عنصر `dd` ثانٍ بالصنف `hw-summary-actions` للروابط والأزرار. واكتب الإجابة النصية في عنصر `bdi`؛ أما الإجابة الغائبة فيحمل عنصر `dd` الخاص بها `data-missing="true"`، ويذكر غيابها نصًّا. والبطاقة عنصر `section` بالصنفين `hw-card` و`hw-summary-card`، يسمّيه عنوانه عبر `aria-labelledby`. وتحتوي البطاقة على عنصر `div` بالصنف `hw-summary-card-header`، ثم على القائمة. ويحمل العنوان في هذه الترويسة الصنف `hw-summary-card-title`، ويليه عنصر `div` اختياري بالصنف `hw-summary-card-actions`.

تربط الدالة `createSummaryList(root, options)` أزرار القائمة، وتفعل الدالة `enhance()` ذلك لعنصر `dl` الذي يحمل `data-hw="summary-list"`. اكتب قيمة الإجراء على الزر في `data-hw-action`، و`id` البند على صفه في `data-hw-item`. وعندما يفعّل القارئ الزر يُرسل المتحكم الحدث `hw:change` على القائمة ويستدعي `onAction`؛ ويُبلغ كل منهما عن `id` البند وعن قيمة الإجراء، ويحملهما الحدث في تفاصيله تحت المفتاح action. ولا يُبلغ الزر المعطَّل عن شيء. وتسمّي `getActionLabel` كل رابط وكل زر لا يعطيه الترميز اسمًا في `aria-label` أو `aria-labelledby` أو في نص مخفي بصريًا بالصنف `hw-sr-only`. ودون هذا الخيار يقرأ المتحكم قالب القائمة، الوارد في القسم [أزرار تنفّذ إجراءً على صف](#buttons-that-act-on-a-row)، وفيه يحلّ محلّ {label} و{term} و{value} التسمية الظاهرة والمصطلح والإجابة. ويمنح المتحكم القائمة `tabindex` بقيمة -1 إذا لم تكن لها قيمة، لأن التركيز ينتقل إليها عندما لا يبقى زر يتلقاه. وللمتحكم المُرجَع `refresh()`، التي تسمّي روابط الصفوف المضافة لاحقًا وأزرارها وتنقل التركيز إذا أُزيل صف بعد انتهاء `onAction`، و`destroy()`، التي تعيد الخصائص إلى ما كانت عليه.

### React

جدول: خصائص SummaryList وSummaryCard

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `items` | `readonly SummaryListItem[]` | `true` | — |
| `missingMessage` | `string` | `true` | — |
| `getActionLabel` | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | `(event: SummaryListActionEvent) => void` | `false` | — |
| `SummaryCard title` | `string` | `true` | — |
| `SummaryCard headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `SummaryCard actions` | `ReactNode` | `false` | — |

لكل `SummaryListItem` الحقل `id`، الذي لا يتكرّر في القائمة، والحقل `term`، والحقل `value`، وهو أي محتوى React قابل للعرض، والحقل الاختياري `actions`. وإذا لم تكن للبند `value`، أو كانت فارغة أو مسافات فقط، عُدّت الإجابة غائبة وظهر نص `missingMessage`؛ أما العدد 0 فهو إجابة. ولكل `SummaryListAction` الحقل `value`، الذي لا يتكرّر في الصف، والتسمية الظاهرة `label`، والحقل الاختياري `href`. والإجراء الذي له `href` رابط، والإجراء الذي ليس له `href` زر لا يُعرض إلا ما دامت `onAction` مُمرَّرة. وتتلقى `onAction` كائنًا من النوع `SummaryListActionEvent` له حقلان: item وهو `id` البند، وaction وهو `value` الإجراء. وتتلقى `getActionLabel` الإجراء وبنده، وتُرجع الاسم الميسّر كاملًا؛ وهي مطلوبة إذا كانت لأي بند إجراءات. وتُعرض السلسلة النصية أو العدد في عنصر `bdi`، ويُعرض أي محتوى آخر كما هو. وتصل الخصائص الأخرى لعنصر `dl` الأصلي إلى القائمة.

وتأخذ SummaryCard الخاصية `title`، التي تسمّي القسم، والخاصية `headingLevel`، والخاصية `actions`، التي تقع بجانب العنوان؛ وتليها العناصر الأبناء. وتحلّ `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان. وتصل الخصائص الأخرى لعنصر `section` الأصلي إلى البطاقة.

### Vue

جدول: خصائص SummaryList وSummaryCard وأحداثهما ومنافذهما

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `items` | prop | `readonly SummaryListItem[]` | `true` | — |
| `missingMessage` | prop | `string` | `true` | — |
| `getActionLabel` | prop | `(action: SummaryListAction, item: SummaryListItem) => string` | `false` | — |
| `onAction` | prop | `((event: SummaryListActionEvent) => void) \| ((event: SummaryListActionEvent) => void)[]` | `false` | — |
| `value` | slot | — | `false` | — |
| `SummaryCard title` | prop | `string` | `true` | — |
| `SummaryCard headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `SummaryCard actions` | slot | — | `false` | — |
| `SummaryCard default` | slot | — | `false` | — |

تعمل `items` و`missingMessage` و`getActionLabel` كما تعمل في React؛ والحقل `value` للبند سلسلة نصية. واستمع إلى حدث الإجراء بمعالج، يسرده التصريح خاصيةً باسم `onAction` (ويُكتب @action في القالب): فالمستمع المربوط يعرض الإجراءات التي ليس لها `href` أزرارًا، ويتلقى الكائن نفسه كما في React. ويعرض المنفذ `value` كل إجابة لها قيمة بدلًا من عنصر `bdi`، ويتلقى البند ورقم ترتيبه؛ ويبقى نص `missingMessage` للإجابة الغائبة. وتصل الخصائص الأخرى إلى عنصر `dl`.

وتأخذ SummaryCard الخاصيتين `title` و`headingLevel`. ويقع المنفذ `actions` بجانب العنوان، ويليه المنفذ الافتراضي، وفيه القائمة. وتحلّ `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان، وتصل الخصائص الأخرى إلى عنصر `section`.

### Angular

جدول: مُدخلات hw-summary-list وhw-summary-card ومخرجاتهما ومحتواهما

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `items` | input | `readonly HwSummaryListItem[]` | `true` | — |
| `missingMessage` | input | `string` | `true` | — |
| `getActionLabel` | input | `(action: HwSummaryListAction, item: HwSummaryListItem) => string` | `false` | — |
| `valueTemplate` | input | `TemplateRef<{ $implicit: HwSummaryListItem; index: number }>` | `false` | — |
| `action` | output | `HwSummaryListActionEvent` | `false` | — |
| `hw-summary-card aria-label` | input | `string \| null` | `false` | `null` |
| `hw-summary-card aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-summary-card aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-summary-card title` | input | `string` | `true` | — |
| `hw-summary-card headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `hw-summary-card [hwSummaryCardActions]` | content | — | `false` | — |
| `hw-summary-card *` | content | — | `false` | — |

يعرض `HwSummaryListComponent` (`hw-summary-list`) عنصر `dl` داخل العنصر المضيف. وتعمل `items` و`missingMessage` و`getActionLabel` كما تعمل في React؛ والحقل `value` للبند سلسلة نصية. والإجراء الذي ليس له `href` زر يُعرض ما دام مستمع مربوطًا بالمُخرج `action`، الذي يُرسل الكائن نفسه كما في React. ويعرض `valueTemplate` كل إجابة لها قيمة بدلًا من عنصر `bdi`؛ ويضمّ سياقه البند قيمةً ضمنية، ورقم ترتيبه. وإذا كُتبت `aria-label` أو `aria-labelledby` أو `aria-describedby` على العنصر المضيف، سمّت عنصر `dl` أو وصفته، ولا يحتفظ العنصر المضيف بأي منها.

ويعرض `HwSummaryCardComponent` (`hw-summary-card`) عنصر `section` داخل العنصر المضيف. ويقع المحتوى الذي يحمل `hwSummaryCardActions` بجانب العنوان، ويليه المحتوى الآخر، مثل القائمة. وتُعرض منطقة الإجراءات دائمًا، وتخفيها ورقة الأنماط ما دامت فارغة. وتصل مُدخلات ARIA الثلاثة إلى عنصر `section`، وتحلّ فيه `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان؛ ويبقى `id` أو `class` على العنصر المضيف.

## إمكانية الوصول

ملخص البيانات عنصر `dl` أصلي، تقدّمه التقنيات المساعدة قائمةً من المصطلحات وإجاباتها. وتقع روابط الصف وأزراره في عنصر `dd` خاص بها بعد الإجابة، وتحتفظ بسلوك لوحة المفاتيح للعناصر الأصلية.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: ملخص البيانات

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى الرابط التالي أو الزر التالي، صفًّا بعد صف، ومن آخرها إلى عنصر التحكم التالي في الصفحة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الرابط السابق أو الزر السابق، ومن أولها إلى عنصر التحكم السابق في الصفحة. |
| <kbd>Enter</kbd> | يتبع الرابط الذي عليه التركيز، أو يفعّل الزر الذي عليه التركيز. |
| <kbd>Space</kbd> | يفعّل الزر الذي عليه التركيز. |

### أسماء الروابط والأزرار

- اجعل `getActionLabel` تُرجع التسمية الظاهرة ثم موضوع الصف، مثل «تعديل الاسم التجاري». فالاسم يحتوي على التسمية الظاهرة، فيصل القارئ الذي ينطق تلك التسمية إلى عنصر التحكم.
- لا تعطِ صفين الاسم نفسه. فمن يتنقّل بين الروابط أو الأزرار وحدها لا يميّز الإجابات إلا بالاسم.
- في إصدارات التطوير يصدر تحذير عند غياب الاسم، وعندما لا يحتوي الاسم على التسمية الظاهرة، وعندما يشترك صفّان في اسم واحد.
- تُذكر الإجابة الغائبة نصًّا، فلا تعتمد على لونها الخافت. ويقرّر التطبيق هل الإجابة مطلوبة، ويتحقق منها.

### التركيز بعد إزالة صف

- عندما يزيل التطبيق الصف أو الزر بعد تفعيله، ينتقل التركيز إلى الإجراء نفسه في أقرب صف تالٍ يضمّه، وإلا ففي أقرب صف سابق يضمّه، وإلا فإلى القائمة. ويُتجاوز الصف الذي ليس فيه هذا الإجراء.
- قد يُزال الصف بعد التفعيل بمدة، بعد أن يردّ الخادم مثلًا. ويبقى التركيز في موضعه إذا كان القارئ أو التطبيق قد نقله قبل ذلك إلى موضع آخر.
- بعد إزالة الصف الأخير يقع التركيز على قائمة فارغة. والتطبيق الذي يعرض نصًّا بدلًا من القائمة ينقل التركيز إلى ذلك النص، ويحتاج النص حينئذٍ إلى `tabindex` بقيمة -1.
- ما دام مربع حوار التأكيد مفتوحًا يبقى التركيز داخله، ثم ينتقل بعد إغلاقه. فأغلق مربع الحوار قبل أن يزيله التطبيق من الصفحة.
- لا تُعلن القائمة إزالة الصف. وإذا احتاج القارئ إلى أن يُبلَّغ بها، فاذكرها في رسالة من التطبيق، في [منطقة الإشعارات الفورية](./toast-region.md) مثلًا.

## الاتجاه والتوطين

ليس في ملخص البيانات ولا في بطاقة الملخص نص مدمج: يكتب التطبيق بلغة الصفحة المصطلحات والإجابات وتسميات الإجراءات وعنوان البطاقة ونصَّي `missingMessage` و`getActionLabel`. وتتبع الأعمدة اتجاه الصفحة: يقع المصطلح في جهة بدء القراءة، وتقع الإجراءات في جهة نهايتها.

- تُعزل الإجابة النصية في عنصر `bdi`، فيحتفظ رقم السجل أو عنوان البريد الإلكتروني أو اسم الملف المكتوب بالحروف اللاتينية بترتيبه داخل النص العربي. ولا يُعزل المحتوى المخصّص: فاكتب فيه `bdi` حول مثل هذه القيمة.
- تُرجع `getActionLabel` الاسم كاملًا، لترتّب كل لغة الإجراء والمصطلح بحسب حاجتها.
- يُستخدم نص واحد في `missingMessage` لكل الإجابات الغائبة في القائمة، فصُغه ليوافق كل مصطلح، مذكرًا كان أم مؤنثًا، مثل «لم تُدخَل إجابة».
- لا تنسّق القائمة رقمًا ولا تاريخًا ولا مبلغًا. فاكتب كل إجابة بالصيغة التي يستخدمها التطبيق للغته.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط ملخص البيانات بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تذكر [مبادئ التصميم](../design-principles.md) التصحيح والمراجعة والتأكيد خطواتٍ تلي تعبئة الطلب في رحلة الخدمة. وملخص البيانات هو مكوّن المراجعة، وتعود روابطه إلى التصحيح.
- يُدرج ملخص البيانات وبطاقة الملخص بين مكوّنات المحتوى والحالة الجديدة في [خارطة الطريق](../roadmap.md). ولا تسجّل الملاحظات ربطًا لأي منهما بملف من ملفات كود المنصات المزوَّدة.
