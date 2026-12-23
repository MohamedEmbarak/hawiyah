---
source:
  summary: dfcd37475a84
  example: 66f7a0ab75bc
  variants-and-states: 2dca4d66777d
  api: 4363c2486ee2
  accessibility: ed89a0478a4e
  rtl-and-localisation: 26c92e397764
  platforms-code-reference: 1595fc8447eb
---
# تقدم الخطوات

يبيّن مكوّن تقدم الخطوات موضع القارئ في عملية من عدة خطوات: بقائمة الخطوات على الشاشات العريضة، وبحلقة تقع بجانبها الخطوة الحالية والخطوة التالية على الشاشات الضيقة. ويتولّى التطبيق التقدّم.

## مثال

عندما يبلغ عرض نافذة العرض 60rem أو أكثر يُظهر المكوّن القائمة المرتّبة التي يعرضها [مكوّن الخطوات](./stepper.md)، وخطواتها بعضها تحت بعض. وفي العروض الأصغر يُظهر حلقة تمتلئ بقدر التقدّم، وموضع القارئ بين الخطوات بالكلمات، والخطوة الحالية، والخطوة التالية. ولا يظهر من الشكلين إلا واحد في كل مرة. وفي مقطع `html` تُكتب النصوص على الجذر، ويملأ المتحكم الحلقة والنص الذي بجانبها.

استخدم مكوّن تقدم الخطوات مع نموذج من عدة خطوات يملؤه القرّاء على الجوال أيضًا. واستخدم [مكوّن الخطوات](./stepper.md) عندما تتسع المساحة للقائمة كاملة في كل العروض، و[شريط التقدّم](./progress.md) عندما يكون للمهمة مقدار يُقاس لا خطوات.

ويتحقق التطبيق من إجابات الخطوة ويخزّنها قبل أن ينقل التقدّم، ثم ينقل التركيز إلى عنوان الخطوة الجديدة.

```html live example=request static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
  data-hw-label="مراحل الطلب" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
  data-hw-progress-label="الخطوة {position} من {total}" data-hw-next-label="التالي: {label}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>المنشأة</span></li>
    <li class="hw-step" data-hw-value="documents" aria-current="step"><span>المستندات</span></li>
    <li class="hw-step" data-hw-value="review"><span>المراجعة</span></li>
    <li class="hw-step" data-hw-value="submission"><span>التقديم</span></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=request
<StepProgress
  label="مراحل الطلب"
  current="documents"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  getProgressLabel={(position, total) => 'الخطوة ' + position + ' من ' + total}
  getNextLabel={(item) => 'التالي: ' + item.label}
  items={[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]}
/>
```

```vue live example=request
<StepProgress
  label="مراحل الطلب"
  current="documents"
  complete-label="مكتملة"
  upcoming-label="لم تبدأ"
  :get-progress-label="(position, total) => 'الخطوة ' + position + ' من ' + total"
  :get-next-label="(item) => 'التالي: ' + item.label"
  :items="[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]"
/>
```

```ts live example=request framework=angular
template: `<hw-step-progress
  label="مراحل الطلب"
  current="documents"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  [getProgressLabel]="(position, total) => 'الخطوة ' + position + ' من ' + total"
  [getNextLabel]="(item) => 'التالي: ' + item.label"
  [items]="[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]"
/>`
```

## الأشكال والحالات

قيمة `display` هي `responsive` ما لم تُضبط. وتُبقي الصفحة المطبوعة علامات الحلقة والقائمة. والورق من مقاس A4 في الوضع الرأسي أضيق من 60rem، فتُطبع الحلقة مع القيمة `responsive`.

### الانتقال إلى الخطوة التالية

ينقل التطبيق التقدّم بتغيير `current` أو `activeIndex`، فيتغيّر الشكلان معًا. وفي أمثلة React وVue وAngular يغيّر الزران `activeIndex`. وليس في مقطع `html` برنامج نصي، فلا يفعل زرّاه شيئًا؛ ويأتي بعد المثال الاستدعاء الذي ينقل التقدّم.

```html live example=move static differences=step-progress-adapter-markup
<div class="hw-stack">
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
    data-hw-label="مراحل الطلب" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
    data-hw-progress-label="الخطوة {position} من {total}" data-hw-next-label="التالي: {label}">
    <ol class="hw-stepper">
      <li class="hw-step" data-hw-value="establishment" aria-current="step"><span>المنشأة</span></li>
      <li class="hw-step" data-hw-value="documents"><span>المستندات</span></li>
      <li class="hw-step" data-hw-value="review"><span>المراجعة</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
  <div class="hw-inline">
    <button type="button" class="hw-button" data-variant="secondary" data-size="md">السابق</button>
    <button type="button" class="hw-button" data-variant="primary" data-size="md">متابعة</button>
  </div>
</div>
```

```tsx live example=move
import { useState } from 'react';
import { Button, StepProgress } from '@hawiyah/react';

const steps = [
  { value: 'establishment', label: 'المنشأة' },
  { value: 'documents', label: 'المستندات' },
  { value: 'review', label: 'المراجعة' },
];

export default function Example() {
  const [index, setIndex] = useState(0);
  return (
    <div className="hw-stack">
      <StepProgress
        label="مراحل الطلب"
        activeIndex={index}
        items={steps}
        completeLabel="مكتملة"
        upcomingLabel="لم تبدأ"
        getProgressLabel={(position, total) => `الخطوة ${position} من ${total}`}
        getNextLabel={(item) => `التالي: ${item.label}`}
      />
      <div className="hw-inline">
        <Button variant="secondary" onClick={() => setIndex((current) => Math.max(0, current - 1))}>السابق</Button>
        <Button onClick={() => setIndex((current) => Math.min(steps.length - 1, current + 1))}>متابعة</Button>
      </div>
    </div>
  );
}
```

```vue live example=move
<script setup lang="ts">
import { ref } from 'vue';
import { Button, StepProgress } from '@hawiyah/vue';

const steps = [
  { value: 'establishment', label: 'المنشأة' },
  { value: 'documents', label: 'المستندات' },
  { value: 'review', label: 'المراجعة' },
];
const index = ref(0);
</script>

<template>
  <div class="hw-stack">
    <StepProgress
      label="مراحل الطلب"
      :active-index="index"
      :items="steps"
      complete-label="مكتملة"
      upcoming-label="لم تبدأ"
      :get-progress-label="(position, total) => `الخطوة ${position} من ${total}`"
      :get-next-label="(item) => `التالي: ${item.label}`"
    />
    <div class="hw-inline">
      <Button variant="secondary" @click="index = Math.max(0, index - 1)">السابق</Button>
      <Button @click="index = Math.min(steps.length - 1, index + 1)">متابعة</Button>
    </div>
  </div>
</template>
```

```ts live example=move framework=angular
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwStepProgressComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwButtonDirective, HwStepProgressComponent],
  template: `
    <div class="hw-stack">
      <hw-step-progress
        label="مراحل الطلب"
        [activeIndex]="index()"
        [items]="steps"
        completeLabel="مكتملة"
        upcomingLabel="لم تبدأ"
        [getProgressLabel]="progressLabel"
        [getNextLabel]="nextLabel"
      />
      <div class="hw-inline">
        <button hwButton variant="secondary" (click)="move(-1)">السابق</button>
        <button hwButton (click)="move(1)">متابعة</button>
      </div>
    </div>
  `,
})
export class ExampleComponent {
  readonly steps = [
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
  ];
  readonly index = signal(0);

  readonly progressLabel = (position: number, total: number): string => `الخطوة ${position} من ${total}`;
  readonly nextLabel = (item: { label: string }): string => `التالي: ${item.label}`;

  move(by: number): void {
    this.index.update((current) => Math.min(this.steps.length - 1, Math.max(0, current + by)));
  }
}
```

وفي ترميز vanilla ينشئ التطبيق الذي ينقل التقدّم المتحكم بنفسه. ولا يحمل الجذر حينئذٍ `data-hw`، لأن `enhance()` تنشئ له متحكمًا ثانيًا:

```ts
import { createStepProgress } from '@hawiyah/vanilla';

const progress = createStepProgress(document.querySelector<HTMLElement>('.hw-stepper-responsive')!);
// Once the answers of the step are checked and stored:
progress.setActiveIndex(progress.activeIndex + 1);
```

### الحلقة في كل العروض

تُظهر `display="radial"` الحلقة في كل العروض. استخدمها عندما تكون الحاوية ضيقة على الشاشة العريضة أيضًا، مثل لوحة جانبية أو بطاقة.

```html live example=radial static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="primary"
  data-hw-label="مراحل الطلب" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
  data-hw-progress-label="الخطوة {position} من {total}" data-hw-next-label="التالي: {label}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>المنشأة</span></li>
    <li class="hw-step" data-hw-value="documents"><span>المستندات</span></li>
    <li class="hw-step" data-hw-value="review" aria-current="step"><span>المراجعة</span></li>
    <li class="hw-step" data-hw-value="submission"><span>التقديم</span></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=radial
<StepProgress
  display="radial"
  label="مراحل الطلب"
  current="review"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  getProgressLabel={(position, total) => 'الخطوة ' + position + ' من ' + total}
  getNextLabel={(item) => 'التالي: ' + item.label}
  items={[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]}
/>
```

```vue live example=radial
<StepProgress
  display="radial"
  label="مراحل الطلب"
  current="review"
  complete-label="مكتملة"
  upcoming-label="لم تبدأ"
  :get-progress-label="(position, total) => 'الخطوة ' + position + ' من ' + total"
  :get-next-label="(item) => 'التالي: ' + item.label"
  :items="[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]"
/>
```

```ts live example=radial framework=angular
template: `<hw-step-progress
  display="radial"
  label="مراحل الطلب"
  current="review"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  [getProgressLabel]="(position, total) => 'الخطوة ' + position + ' من ' + total"
  [getNextLabel]="(item) => 'التالي: ' + item.label"
  [items]="[
    { value: 'establishment', label: 'المنشأة' },
    { value: 'documents', label: 'المستندات' },
    { value: 'review', label: 'المراجعة' },
    { value: 'submission', label: 'التقديم' },
  ]"
/>`
```

### القائمة في كل العروض

تُظهر `display="list"` القائمة في كل العروض، وعلى الجوال أيضًا. ويقع وصف الخطوة `description` تحت تسميتها. ولا يظهر مع الحلقة إلا وصف الخطوة الحالية.

```html live example=list static differences=step-progress-adapter-markup
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="list" data-tone="primary"
  data-hw-label="مراحل الطلب" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
  data-hw-progress-label="الخطوة {position} من {total}">
  <ol class="hw-stepper">
    <li class="hw-step" data-hw-value="establishment"><span>المنشأة</span><p class="hw-hint">الاسم والسجل</p></li>
    <li class="hw-step" data-hw-value="documents" aria-current="step"><span>المستندات</span><p class="hw-hint">العقد والمخطط</p></li>
    <li class="hw-step" data-hw-value="review"><span>المراجعة</span><p class="hw-hint">راجع الإجابات</p></li>
  </ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
```

```tsx live example=list
<StepProgress
  display="list"
  label="مراحل الطلب"
  current="documents"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  getProgressLabel={(position, total) => 'الخطوة ' + position + ' من ' + total}
  items={[
    { value: 'establishment', label: 'المنشأة', description: 'الاسم والسجل' },
    { value: 'documents', label: 'المستندات', description: 'العقد والمخطط' },
    { value: 'review', label: 'المراجعة', description: 'راجع الإجابات' },
  ]}
/>
```

```vue live example=list
<StepProgress
  display="list"
  label="مراحل الطلب"
  current="documents"
  complete-label="مكتملة"
  upcoming-label="لم تبدأ"
  :get-progress-label="(position, total) => 'الخطوة ' + position + ' من ' + total"
  :items="[
    { value: 'establishment', label: 'المنشأة', description: 'الاسم والسجل' },
    { value: 'documents', label: 'المستندات', description: 'العقد والمخطط' },
    { value: 'review', label: 'المراجعة', description: 'راجع الإجابات' },
  ]"
/>
```

```ts live example=list framework=angular
template: `<hw-step-progress
  display="list"
  label="مراحل الطلب"
  current="documents"
  completeLabel="مكتملة"
  upcomingLabel="لم تبدأ"
  [getProgressLabel]="(position, total) => 'الخطوة ' + position + ' من ' + total"
  [items]="[
    { value: 'establishment', label: 'المنشأة', description: 'الاسم والسجل' },
    { value: 'documents', label: 'المستندات', description: 'العقد والمخطط' },
    { value: 'review', label: 'المراجعة', description: 'راجع الإجابات' },
  ]"
/>`
```

### قبل الخطوة الأولى وبعد الأخيرة

عندما تكون قيمة `activeIndex` هي -1 فإن العملية لم تبدأ، وعندما تساوي عدد البنود تكون كل الخطوات مكتملة؛ ولا توجد خطوة حالية في الحالتين. والموضع الذي تتلقاه `getProgressLabel` هو 0 قبل الخطوة الأولى. ويساوي الموضع العدد الكلي في الخطوة الأخيرة، وكذلك بعد اكتمال كل الخطوات. ولا تكون قيمة الوسيط الثالث `complete` هي true إلا عند اكتمالها، فيمكن للتطبيق أن يُرجع نصًّا آخر للنهاية؛ وتحمله في الترميز الخاصية `data-hw-progress-complete-label`. وتستخدم الأمثلة اللون المحايد في `tone`، الذي يحلّ محلّ لون العلامة التجارية في الحلقة والعلامات.

```html live example=ends static differences=step-progress-adapter-markup
<div class="hw-stack">
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="neutral"
    data-hw-label="مراحل الطلب رقم 004512" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
    data-hw-progress-label="لم تبدأ أي خطوة بعد" data-hw-next-label="التالي: {label}">
    <ol class="hw-stepper" data-active-index="-1">
      <li class="hw-step" data-hw-value="establishment"><span>المنشأة</span></li>
      <li class="hw-step" data-hw-value="documents"><span>المستندات</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
  <div class="hw-stepper-responsive" data-hw="step-progress" data-display="radial" data-tone="neutral"
    data-hw-label="مراحل الطلب رقم 004513" data-hw-complete-label="مكتملة" data-hw-upcoming-label="لم تبدأ"
    data-hw-progress-label="اكتملت كل الخطوات">
    <ol class="hw-stepper" data-active-index="2">
      <li class="hw-step" data-hw-value="establishment"><span>المنشأة</span></li>
      <li class="hw-step" data-hw-value="documents"><span>المستندات</span></li>
    </ol>
    <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
  </div>
</div>
```

```tsx live example=ends
<div className="hw-stack">
  <StepProgress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004512"
    activeIndex={-1}
    completeLabel="مكتملة"
    upcomingLabel="لم تبدأ"
    getProgressLabel={() => 'لم تبدأ أي خطوة بعد'}
    getNextLabel={(item) => 'التالي: ' + item.label}
    items={[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]}
  />
  <StepProgress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004513"
    activeIndex={2}
    completeLabel="مكتملة"
    upcomingLabel="لم تبدأ"
    getProgressLabel={() => 'اكتملت كل الخطوات'}
    items={[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]}
  />
</div>
```

```vue live example=ends
<div class="hw-stack">
  <StepProgress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004512"
    :active-index="-1"
    complete-label="مكتملة"
    upcoming-label="لم تبدأ"
    :get-progress-label="() => 'لم تبدأ أي خطوة بعد'"
    :get-next-label="(item) => 'التالي: ' + item.label"
    :items="[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]"
  />
  <StepProgress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004513"
    :active-index="2"
    complete-label="مكتملة"
    upcoming-label="لم تبدأ"
    :get-progress-label="() => 'اكتملت كل الخطوات'"
    :items="[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]"
  />
</div>
```

```ts live example=ends framework=angular
template: `<div class="hw-stack">
  <hw-step-progress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004512"
    [activeIndex]="-1"
    completeLabel="مكتملة"
    upcomingLabel="لم تبدأ"
    [getProgressLabel]="() => 'لم تبدأ أي خطوة بعد'"
    [getNextLabel]="(item) => 'التالي: ' + item.label"
    [items]="[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]"
  />
  <hw-step-progress
    display="radial"
    tone="neutral"
    label="مراحل الطلب رقم 004513"
    [activeIndex]="2"
    completeLabel="مكتملة"
    upcomingLabel="لم تبدأ"
    [getProgressLabel]="() => 'اكتملت كل الخطوات'"
    [items]="[
      { value: 'establishment', label: 'المنشأة' },
      { value: 'documents', label: 'المستندات' },
    ]"
  />
</div>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createStepProgress

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `current` | `string` | `false` | — |
| `activeIndex` | `number` | `false` | — |
| `label` | `string` | `false` | — |
| `completeLabel` | `string` | `false` | — |
| `upcomingLabel` | `string` | `false` | — |
| `errorLabel` | `string` | `false` | — |
| `getProgressLabel` | `(position: number, total: number, complete: boolean) => string` | `false` | — |
| `getPreviousLabel` | `(item: StepProgressStep) => string` | `false` | — |
| `getNextLabel` | `(item: StepProgressStep) => string` | `false` | — |
| `formatValue` | `(value: number) => string` | `false` | — |
| `onStepSelect` | `(value: string) => void` | `false` | — |

اكتب عنصر `div` بالصنف `hw-stepper-responsive` والخاصيتين `data-display` و`data-tone`. ويحتوي على عنصر `ol` بالصنف `hw-stepper`، خطواته عناصر `li` بالصنف `hw-step`، وعلى عنصر `div` بالصنف `hw-stepper-mobile`، يحتوي على عنصر `span` بالصنف `hw-stepper-ring` وعنصر `div` بالصنف `hw-stepper-summary`. وتقرأ ورقة الأنماط `data-display` و`data-tone`؛ ولا يكتب المتحكم أيًّا منهما.

ويجوز أن تكون الحلقة والملخّص فارغين، كما في الأمثلة، لأن المتحكم يملؤهما. ويمكن أن تكتب الصفحة المعروضة على الخادم الشكلين كاملين، فيكونان صحيحين قبل أن يعمل البرنامج النصي. ويتولّى المتحكم بعد ذلك العناصر التي يجدها:

```html
<div class="hw-stepper-responsive" data-hw="step-progress" data-display="responsive" data-tone="primary"
  data-hw-label="Request progress" data-hw-complete-label="Completed" data-hw-upcoming-label="Not started"
  data-hw-progress-label="Step {position} of {total}" data-hw-next-label="Next: {label}">
  <ol class="hw-stepper" aria-label="Request progress">
    <li class="hw-step" data-hw-value="establishment" data-state="complete"><span>Establishment</span><span class="hw-sr-only" data-hw-step-status> Completed</span></li>
    <li class="hw-step" data-hw-value="documents" data-state="current" aria-current="step"><span>Documents</span></li>
    <li class="hw-step" data-hw-value="review" data-state="upcoming"><span>Review</span><span class="hw-sr-only" data-hw-step-status> Not started</span></li>
    <li class="hw-step" data-hw-value="submission" data-state="upcoming"><span>Submission</span><span class="hw-sr-only" data-hw-step-status> Not started</span></li>
  </ol>
  <div class="hw-stepper-mobile" role="group" aria-label="Request progress">
    <span class="hw-stepper-ring" aria-hidden="true" style="--hw-step-progress: 50%">2/4</span>
    <div class="hw-stepper-summary">
      <p class="hw-stepper-position">Step 2 of 4</p>
      <strong>Documents</strong>
      <p class="hw-stepper-next">Next: Review</p>
    </div>
  </div>
</div>
```

تُبقي الدالة `createStepProgress(root, options)` الشكلين على الخطوة نفسها، وتنشئ الدالة `enhance()` المتحكم للجذر الذي يحمل `data-hw="step-progress"`. وتضمّ الخطوة تسميتها في عنصر `span`، وعند الحاجة وصفها في عنصر `p` بالصنف `hw-hint`. وتحمل الخطوة قيمتها في `data-hw-value`، ويجوز أن تحمل حالة صريحة في `data-status`، وتتقدّم هذه الحالة على غيرها. ويكتب المتحكم حالة كل خطوة كما تكتبها `createStepper` في [مكوّن الخطوات](./stepper.md)، ويكتب تقدّم الحلقة في `--hw-step-progress`، والرقمين فيها، والنصوص التي بجانبها. وتتقدّم `activeIndex` على `current`؛ وإذا غابتا معًا كانت الخطوة الحالية هي التي يشير إليها `data-active-index` على القائمة، أو الخطوة التي تحمل `aria-current="step"`.

والخيارات `label` و`completeLabel` و`upcomingLabel` و`getProgressLabel` مطلوبة، ويلزم `errorLabel` متى كانت حالة إحدى الخطوات error. ويكون كل نص خيارًا أو خاصيةً على الجذر، كما تكتبه مقاطع `html` في هذه الصفحة. ويكون نص `getProgressLabel` حينئذٍ قالبًا فيه {position} و{total}، ويكون نصّا `getPreviousLabel` و`getNextLabel`، في `data-hw-previous-label` و`data-hw-next-label`، قالبين فيهما {label} و{value}. أما `formatValue` فخيار فقط. وتحتفظ القائمة أو المجموعة باسمها إذا كان لها اسم في الترميز. وللمتحكم المُرجَع `current`، وهي قيمة الخطوة الحالية، و`activeIndex` و`setCurrent(value)` و`setActiveIndex(index)` و`refresh()` و`destroy()`. وتلقّي `setCurrent` قيمة لا تحملها أي خطوة يعني أن العملية لم تبدأ. واستدعِ `refresh()` بعد تغيير الخطوات في الترميز: فتبقى الخطوة الحالية حالية ولو تغيّر موضعها.

ويجوز أن تكون تسمية الخطوة رابطًا، وهو عنصر `a` بالصنف `hw-step-trigger` ومعه `href`، أو زرًّا: فمع `onStepSelect` ينشئ المتحكم الأزرار بنفسه، ودون هذا الخيار اكتب عنصر `button` بالصنف نفسه. والخطوات المكتملة والخطوات التي فيها خطأ والخطوة الحالية عناصر تحكم، أما الخطوة القادمة فلا تكون كذلك إلا مع `data-hw-selectable="true"`، وتُبقي `data-hw-selectable="false"` تسمية الخطوة نصًّا عاديًّا. ويصل الاختيار إلى `onStepSelect(value)` وإلى الحدث `hw:change` في `detail.stepSelect`، ويجيب التطبيق بالاستدعاء `setCurrent(value)`.

### React

جدول: خصائص StepProgress

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `items` | `readonly Item[]` | `true` | — |
| `current` | `string` | `false` | — |
| `activeIndex` | `number` | `false` | — |
| `completeLabel` | `string` | `true` | — |
| `upcomingLabel` | `string` | `true` | — |
| `errorLabel` | `string` | `false` | — |
| `getProgressLabel` | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | `(item: Item) => string` | `false` | — |
| `getNextLabel` | `(item: Item) => string` | `false` | — |
| `formatValue` | `(value: number) => string` | `false` | — |
| `onStepSelect` | `(value: string) => void` | `false` | — |
| `display` | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `string` | `false` | — |

الخاصية `items` هي قائمة الخطوات. وكل خطوة كائن من النوع `StepItem`، أو من نوع يوسّعه، له `value` و`label`، وعند الحاجة وصف، وحالة قيمتها current أو complete أو upcoming أو error، و`href` و`selectable`. وتتطلب الخطوة ذات الحالة error النص `errorLabel`؛ وهي ليست مكتملة، وتبقى الخطوة الحالية إذا كان القارئ فيها. والخاصية `current` هي قيمة `value` للخطوة الحالية. وتبدأ `activeIndex` من الصفر، وتتقدّم على `current`، وتتقدّم الحالة الصريحة للبند عليهما معًا. والرقم الذي يقع خارج النطاق من -1 إلى عدد البنود يعني أن العملية لم تبدأ. وتُرجع `getProgressLabel` النص الظاهر الذي يذكر موضع القارئ بين الخطوات، وتُرجع `getPreviousLabel` و`getNextLabel` نصَّي الخطوتين اللتين قبل الخطوة الحالية وبعدها؛ ولا تُستدعى أي منهما حيث لا توجد خطوة كهذه، ودون الدالة لا يظهر نص في موضعها. وتكتب `formatValue` الأرقام في الحلقة وفي علامات القائمة، ودونها تكون بالأرقام اللاتينية. وتلزم واحدة من `label` و`aria-label` و`aria-labelledby`، وهي تسمّي الشكلين كليهما. وتظهر تسمية الخطوة الحالية في الشكلين كليهما، فلا تكتب فيها `id` إذا كانت محتوى قابلًا للعرض وليست نصًّا. وتصل الخصائص الأخرى لعنصر `div` الأصلي إلى الجذر.

وتكون تسمية الخطوة في القائمة رابطًا مع `href`، وزرًّا مع `onStepSelect` يبلّغ عن قيمة `value` للخطوة؛ ويجيب التطبيق بقيمة `current` التالية. والخطوات المكتملة والخطوات التي فيها خطأ والخطوة الحالية عناصر تحكم، أما الخطوة القادمة فلا تكون كذلك إلا مع `selectable: true`، وتُبقي `selectable: false` التسمية نصًّا عاديًّا. وتبقى التسميات بجانب الحلقة نصًّا دائمًا.

### Vue

جدول: خصائص StepProgress وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `items` | prop | `readonly StepItem[]` | `true` | — |
| `current` | prop | `string` | `false` | — |
| `activeIndex` | prop | `number` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `completeLabel` | prop | `string` | `true` | — |
| `upcomingLabel` | prop | `string` | `true` | — |
| `errorLabel` | prop | `string` | `false` | — |
| `getProgressLabel` | prop | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | prop | `(item: StepItem) => string` | `false` | — |
| `getNextLabel` | prop | `(item: StepItem) => string` | `false` | — |
| `formatValue` | prop | `(value: number) => string` | `false` | — |
| `display` | prop | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | prop | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `stepSelect` | event | `(value: string) => void` | `false` | — |

تعمل الخصائص كما تعمل في React؛ والحقلان `label` و`description` للبند سلسلتان نصيتان. وتسمّي الخاصية `aria-label` أو `aria-labelledby` الشكلين كليهما بدلًا من `label`، وتصل الخصائص الأخرى إلى الجذر. وليس للمكوّن منفذ. ولا تكون تسميات الخطوات أزرارًا إلا ما دام للحدث `stepSelect` مستمع.

### Angular

جدول: مُدخلات hw-step-progress ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `label` | input | `string` | `false` | `''` |
| `items` | input | `readonly HwStepItem[]` | `true` | — |
| `current` | input | `string` | `false` | — |
| `activeIndex` | input | `number` | `false` | — |
| `completeLabel` | input | `string` | `true` | — |
| `upcomingLabel` | input | `string` | `true` | — |
| `errorLabel` | input | `string` | `false` | — |
| `getProgressLabel` | input | `(position: number, total: number, complete: boolean) => string` | `true` | — |
| `getPreviousLabel` | input | `(item: HwStepItem) => string` | `false` | — |
| `getNextLabel` | input | `(item: HwStepItem) => string` | `false` | — |
| `formatValue` | input | `(value: number) => string` | `false` | — |
| `display` | input | `'responsive' \| 'radial' \| 'list'` | `false` | `'responsive'` |
| `tone` | input | `'primary' \| 'neutral'` | `false` | `'primary'` |
| `stepSelected` | output | `string` | `false` | — |

يُطبَّق `HwStepProgressComponent` على `hw-step-progress`، والعنصر المضيف هو الجذر: يحمل الصنف `hw-stepper-responsive` والخاصيتين `data-display` و`data-tone`. وتعمل المُدخلات كما تعمل الخصائص في React؛ والحقلان `label` و`description` في `HwStepItem` سلسلتان نصيتان. وإذا كُتبت `aria-label` أو `aria-labelledby` أو `aria-describedby` على العنصر المضيف، وصلت إلى القائمة وإلى مجموعة الحلقة، ولا يحتفظ العنصر المضيف بأي منها. ولا تكون تسميات الخطوات أزرارًا إلا ما دام المُخرج `stepSelected` مربوطًا.

## إمكانية الوصول

القائمة عنصر قائمة مرتّبة أصلي، تحمل فيه الخطوة الحالية `aria-current="step"`، وتحمل كل خطوة أخرى حالتها نصًّا مخفيًا بصريًا. وشكل الحلقة مجموعة. وللشكلين كليهما الاسم الذي يعطيه التطبيق، ولا تعرض التقنيات المساعدة التقدّم إلا مرة واحدة، لأن أحد الشكلين فقط يظهر في كل مرة.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: تقدم الخطوات

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى الخطوة التالية التي هي رابط أو زر، ومن آخرها إلى ما بعد المكوّن. ودون خطوات كهذه لا يتوقف التركيز عند المكوّن. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الخطوة السابقة التي هي رابط أو زر، أو إلى عنصر التحكم السابق في الصفحة. |
| <kbd>Enter</kbd> | يتبع رابط الخطوة، أو يبلّغ عن اختيار الخطوة التي هي زر. |
| <kbd>Space</kbd> | يبلّغ عن اختيار الخطوة التي هي زر. |

- الحلقة والرقمان فيها مخفية عن التقنيات المساعدة. وتذكر `getProgressLabel` المعنى نفسه بالكلمات بجانب الحلقة، فاجعلها تُرجع نصًّا كاملًا، مثل «الخطوة 2 من 4».
- يذكر شكل الحلقة الخطوة الحالية، ويذكر مع `getPreviousLabel` و`getNextLabel` الخطوتين المجاورتين لها، وكلها نصوص؛ أما الزر الذي يعود بالقارئ إلى الخطوة السابقة فيضيفه التطبيق.
- نص حالة الخطوة جزء من اسم رابطها أو زرها، مثل «المنشأة مكتملة».
- لا يُعلَن تغيّر الخطوة. وينقل التطبيق التركيز إلى عنوان الخطوة الجديدة، ليتابع القارئ من هناك. فامنح ذلك العنوان `tabindex` بقيمة -1، وانقل التركيز إليه بعد عرض الخطوة، كما تبيّن صفحة المكوّن [لوحة تأكيد الطلب](./confirmation-panel.md) لعنوانها.
- عند تكبير النص إلى ضعف حجمه تلتف تسميات القائمة وأوصافها على أكثر من سطر، وينتقل النص الذي بجانب الحلقة إلى ما تحتها عندما تضيق المساحة.

## الاتجاه والتوطين

ليس في مكوّن تقدم الخطوات نص مدمج: يكتب التطبيق بلغة الصفحة الاسم وتسميات الخطوات وأوصافها ونصوص الحالة ونصوص `getProgressLabel` و`getPreviousLabel` و`getNextLabel`. وتتبع القائمة والملخّص اتجاه الصفحة، وتمتلئ الحلقة من الأعلى مع اتجاه عقارب الساعة في اتجاهَي القراءة كليهما.

- تُرجع `getProgressLabel` و`getPreviousLabel` و`getNextLabel` النص كاملًا، لترتّب كل لغة الأرقام والكلمات بحسب حاجتها.
- تكتب `formatValue` الأرقام في الحلقة وفي علامات القائمة، بالأرقام العربية المشرقية مثلًا؛ ولا يختار المكوّن الأرقام بحسب لغة الصفحة. واستخدم الأرقام نفسها في `getProgressLabel`.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مكوّن تقدم الخطوات بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تسجّل [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) أن قالب النموذج يصف مؤشر خطوات دائريًا للأجهزة المحمولة والشاشات الصغيرة، وتستخلص منه التقدّم الحالي، وسياق الخطوات المحيطة به، ومكافئًا نصيًا. ولا يثبت بذلك عرض محدّد لنقطة التحوّل؛ فالعرض 60rem من اختيار هوية.
- تصف [ملاحظات مكوّن الخطوات](../stepper-states.md) القائمة وحالاتها ونصوص الحالة المخفية وترتيب الأولوية بين `activeIndex` و`current` والحالة الصريحة، وهي واحدة في مكوّن تقدم الخطوات ومكوّن الخطوات.
- يُدرج مكوّن تقدم الخطوات بين مكوّنات المحتوى والحالة الجديدة في [خارطة الطريق](../roadmap.md).
