---
source:
  summary: d82a74a7b407
  example: aab1bb0776e0
  variants-and-states: 9f8662f9c610
  api: 674bb18fbb8c
  accessibility: a8cdd28b0716
  rtl-and-localisation: 385df42b8538
  platforms-code-reference: bb94ace75c6e
---
# ملخص الأخطاء

يسرد ملخص الأخطاء ما منع إرسال النموذج من أخطاء، ويقود القارئ إلى كل حقل فيه خطأ. ويكتب التطبيق العنوان ورسالة لكل خطأ، ويُفرغ القائمة عندما لا يبقى خطأ.

## مثال

ضع الملخص في بداية النموذج، قبل أول حقل فيه. ويذكر العنوان ما حدث، وكل رسالة رابط يذكر ما ينبغي تصحيحه. وتظهر الرسالة نفسها عند الحقل أيضًا، لأن الملخص يقود إلى الحقول ولا يُغني عن رسائلها.

استخدم ملخص الأخطاء لنموذج يتحقق منه التطبيق بعد إرساله. أما الخطأ الذي لا يخص حقلًا، مثل خدمة لا تستجيب، فاستخدم له [التنبيه](./alert.md).

تحمل `items` الأخطاء بترتيب الحقول. و`fieldId` هو معرّف عنصر التحكم، أو معرّف المجموعة أو العنصر الحاوي الذي يضمّه. والأخطاء في هذا المثال موجودة في الصفحة من البداية، ولذلك أُوقفت `autoFocus`. أما في النموذج فاتركها مفعَّلة، ليعلم القارئ بالأخطاء في الحال.

```html live example=basic static differences=error-summary-field-attributes
<div class="hw-stack">
  <div class="hw-error-summary" id="basic-errors" role="group" tabindex="-1" aria-labelledby="basic-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h2 class="hw-error-summary-title" id="basic-errors-title">لم يُرسَل الطلب</h2>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#basic-name">اكتب اسمك الكامل.</a></li>
      <li><a class="hw-link" href="#basic-email">اكتب عنوان بريد إلكتروني، مثل name@example.com.</a></li>
    </ul>
  </div>
  <div class="hw-field">
    <label class="hw-label" for="basic-name" id="basic-name-label">الاسم الكامل</label>
    <input class="hw-input" id="basic-name" name="full-name" autocomplete="name" aria-invalid="true" aria-describedby="basic-name-error">
    <p class="hw-error" id="basic-name-error">اكتب اسمك الكامل.</p>
  </div>
  <div class="hw-field">
    <label class="hw-label" for="basic-email" id="basic-email-label">البريد الإلكتروني</label>
    <input class="hw-input" id="basic-email" name="email" type="email" autocomplete="email" aria-invalid="true" aria-describedby="basic-email-error">
    <p class="hw-error" id="basic-email-error">اكتب عنوان بريد إلكتروني، مثل name@example.com.</p>
  </div>
</div>
```

```tsx live example=basic
<div className="hw-stack">
  <ErrorSummary
    id="basic-errors"
    title="لم يُرسَل الطلب"
    autoFocus={false}
    items={[
      { fieldId: 'basic-name', message: 'اكتب اسمك الكامل.' },
      { fieldId: 'basic-email', message: 'اكتب عنوان بريد إلكتروني، مثل name@example.com.' },
    ]}
  />
  <TextField id="basic-name" label="الاسم الكامل" name="full-name" autoComplete="name" error="اكتب اسمك الكامل." />
  <TextField id="basic-email" label="البريد الإلكتروني" name="email" type="email" autoComplete="email" error="اكتب عنوان بريد إلكتروني، مثل name@example.com." />
</div>
```

```vue live example=basic
<div class="hw-stack">
  <ErrorSummary
    id="basic-errors"
    title="لم يُرسَل الطلب"
    :auto-focus="false"
    :items="[
      { fieldId: 'basic-name', message: 'اكتب اسمك الكامل.' },
      { fieldId: 'basic-email', message: 'اكتب عنوان بريد إلكتروني، مثل name@example.com.' },
    ]"
  />
  <TextField id="basic-name" label="الاسم الكامل" name="full-name" autocomplete="name" error="اكتب اسمك الكامل." />
  <TextField id="basic-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" error="اكتب عنوان بريد إلكتروني، مثل name@example.com." />
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-stack">
  <hw-error-summary
    id="basic-errors"
    title="لم يُرسَل الطلب"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'basic-name', message: 'اكتب اسمك الكامل.' },
      { fieldId: 'basic-email', message: 'اكتب عنوان بريد إلكتروني، مثل name@example.com.' },
    ]"
  />
  <hw-text-field controlId="basic-name" label="الاسم الكامل" name="full-name" autocomplete="name" error="اكتب اسمك الكامل." />
  <hw-text-field controlId="basic-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" error="اكتب عنوان بريد إلكتروني، مثل name@example.com." />
</div>`
```

## الأشكال والحالات

### نص تمهيدي ومستوى العنوان

يخبر المحتوى الواقع بين العنوان والقائمة القارئ بما يتوقعه، مثل أن إجاباته الأخرى محفوظة. وهو العناصر الأبناء للمكوّن في React، والمنفذ الافتراضي في Vue، والمحتوى المُسقَط في Angular.

تضع `headingLevel` العنوان في مستواه بين عناوين الصفحة؛ والمستوى هو 2 ما لم تُضبط. ويشير رابط هذا المثال إلى [مجموعة أزرار الاختيار](./radio-group.md)، وينقل التركيز إلى الخيار المحدَّد، أو إلى أول خيار متاح إذا لم يُحدَّد خيار.

```html live example=introduction static
<div class="hw-stack">
  <h2>استلام الوثيقة</h2>
  <div class="hw-error-summary" id="introduction-errors" role="group" tabindex="-1" aria-labelledby="introduction-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h3 class="hw-error-summary-title" id="introduction-errors-title">تنقص إجابة واحدة</h3>
    <p>إجاباتك الأخرى محفوظة.</p>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#introduction-delivery">اختر طريقة استلام الوثيقة.</a></li>
    </ul>
  </div>
  <fieldset class="hw-field hw-radio-group" id="introduction-delivery" data-hw="radio-group" data-orientation="vertical" aria-describedby="introduction-delivery-error" aria-invalid="true">
    <legend class="hw-label">كيف تفضّل استلام الوثيقة؟</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="introduction-delivery-0"><input class="hw-radio" id="introduction-delivery-0" name="delivery" type="radio" value="post">بالبريد</label>
      <label class="hw-choice" for="introduction-delivery-1"><input class="hw-radio" id="introduction-delivery-1" name="delivery" type="radio" value="branch">من أحد الفروع</label>
    </div>
    <p class="hw-error" id="introduction-delivery-error">اختر طريقة استلام الوثيقة.</p>
  </fieldset>
</div>
```

```tsx live example=introduction
<div className="hw-stack">
  <h2>استلام الوثيقة</h2>
  <ErrorSummary
    id="introduction-errors"
    title="تنقص إجابة واحدة"
    headingLevel={3}
    autoFocus={false}
    items={[
      { fieldId: 'introduction-delivery', message: 'اختر طريقة استلام الوثيقة.' },
    ]}
  >
    <p>إجاباتك الأخرى محفوظة.</p>
  </ErrorSummary>
  <RadioGroup
    id="introduction-delivery"
    label="كيف تفضّل استلام الوثيقة؟"
    name="delivery"
    error="اختر طريقة استلام الوثيقة."
    options={[
      { value: 'post', label: 'بالبريد' },
      { value: 'branch', label: 'من أحد الفروع' },
    ]}
  />
</div>
```

```vue live example=introduction
<div class="hw-stack">
  <h2>استلام الوثيقة</h2>
  <ErrorSummary
    id="introduction-errors"
    title="تنقص إجابة واحدة"
    :heading-level="3"
    :auto-focus="false"
    :items="[
      { fieldId: 'introduction-delivery', message: 'اختر طريقة استلام الوثيقة.' },
    ]"
  >
    <p>إجاباتك الأخرى محفوظة.</p>
  </ErrorSummary>
  <RadioGroup
    id="introduction-delivery"
    label="كيف تفضّل استلام الوثيقة؟"
    name="delivery"
    error="اختر طريقة استلام الوثيقة."
    :options="[
      { value: 'post', label: 'بالبريد' },
      { value: 'branch', label: 'من أحد الفروع' },
    ]"
  />
</div>
```

```ts live example=introduction framework=angular
template: `<div class="hw-stack">
  <h2>استلام الوثيقة</h2>
  <hw-error-summary
    id="introduction-errors"
    title="تنقص إجابة واحدة"
    [headingLevel]="3"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'introduction-delivery', message: 'اختر طريقة استلام الوثيقة.' },
    ]"
  >
    <p>إجاباتك الأخرى محفوظة.</p>
  </hw-error-summary>
  <hw-radio-group
    controlId="introduction-delivery"
    label="كيف تفضّل استلام الوثيقة؟"
    name="delivery"
    error="اختر طريقة استلام الوثيقة."
    [options]="[
      { value: 'post', label: 'بالبريد' },
      { value: 'branch', label: 'من أحد الفروع' },
    ]"
  />
</div>`
```

### حقل في قسم مغلق

يفتح الرابط عنصر `details` المغلق المحيط بحقله قبل أن ينقل التركيز، فيصل القارئ أيضًا إلى خطأ داخل قسم من [الأقسام القابلة للطي](./accordion.md) أو داخل [القسم القابل للطي](./collapsible.md). ويقود رابط هذا المثال إلى الخيار الأول في [مجموعة مربعات الاختيار](./checkbox-group.md).

```html live example=closed-section static
<div class="hw-stack">
  <div class="hw-error-summary" id="closed-section-errors" role="group" tabindex="-1" aria-labelledby="closed-section-errors-title" data-hw="error-summary" data-hw-auto-focus="false">
    <h2 class="hw-error-summary-title" id="closed-section-errors-title">لم يُرسَل الطلب</h2>
    <ul class="hw-error-summary-list">
      <li><a class="hw-link" href="#closed-section-documents">اختر وثيقة واحدة على الأقل.</a></li>
    </ul>
  </div>
  <div class="hw-accordion" data-hw="accordion">
    <details class="hw-accordion-item">
      <summary class="hw-accordion-trigger"><h3 class="hw-accordion-heading">الوثائق</h3></summary>
      <div class="hw-accordion-content">
        <fieldset class="hw-field hw-checkbox-group" id="closed-section-documents" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="closed-section-documents-error" aria-invalid="true">
          <legend class="hw-label">ما الوثائق التي ستحضرها معك؟</legend>
          <div class="hw-choice-list">
            <label class="hw-choice" for="closed-section-documents-0"><input class="hw-checkbox" id="closed-section-documents-0" name="documents" type="checkbox" value="identity">الهوية الوطنية</label>
            <label class="hw-choice" for="closed-section-documents-1"><input class="hw-checkbox" id="closed-section-documents-1" name="documents" type="checkbox" value="address">إثبات العنوان</label>
          </div>
          <p class="hw-error" id="closed-section-documents-error">اختر وثيقة واحدة على الأقل.</p>
        </fieldset>
      </div>
    </details>
  </div>
</div>
```

```tsx live example=closed-section
<div className="hw-stack">
  <ErrorSummary
    id="closed-section-errors"
    title="لم يُرسَل الطلب"
    autoFocus={false}
    items={[
      { fieldId: 'closed-section-documents', message: 'اختر وثيقة واحدة على الأقل.' },
    ]}
  />
  <Accordion
    items={[
      {
        value: 'documents',
        title: 'الوثائق',
        content: (
          <CheckboxGroup
            id="closed-section-documents"
            label="ما الوثائق التي ستحضرها معك؟"
            name="documents"
            error="اختر وثيقة واحدة على الأقل."
            options={[
              { value: 'identity', label: 'الهوية الوطنية' },
              { value: 'address', label: 'إثبات العنوان' },
            ]}
          />
        ),
      },
    ]}
  />
</div>
```

```vue live example=closed-section
<div class="hw-stack">
  <ErrorSummary
    id="closed-section-errors"
    title="لم يُرسَل الطلب"
    :auto-focus="false"
    :items="[
      { fieldId: 'closed-section-documents', message: 'اختر وثيقة واحدة على الأقل.' },
    ]"
  />
  <Accordion :items="[{ value: 'documents', title: 'الوثائق' }]">
    <template #content>
      <CheckboxGroup
        id="closed-section-documents"
        label="ما الوثائق التي ستحضرها معك؟"
        name="documents"
        error="اختر وثيقة واحدة على الأقل."
        :options="[
          { value: 'identity', label: 'الهوية الوطنية' },
          { value: 'address', label: 'إثبات العنوان' },
        ]"
      />
    </template>
  </Accordion>
</div>
```

```ts live example=closed-section framework=angular
template: `<div class="hw-stack">
  <hw-error-summary
    id="closed-section-errors"
    title="لم يُرسَل الطلب"
    [autoFocus]="false"
    [items]="[
      { fieldId: 'closed-section-documents', message: 'اختر وثيقة واحدة على الأقل.' },
    ]"
  />
  <hw-accordion [items]="[{ value: 'documents', title: 'الوثائق' }]" [contentTemplate]="documents" />
  <ng-template #documents>
    <hw-checkbox-group
      controlId="closed-section-documents"
      label="ما الوثائق التي ستحضرها معك؟"
      name="documents"
      error="اختر وثيقة واحدة على الأقل."
      [options]="[
        { value: 'identity', label: 'الهوية الوطنية' },
        { value: 'address', label: 'إثبات العنوان' },
      ]"
    />
  </ng-template>
</div>`
```

### بعد الإرسال

يتحقق التطبيق هنا من النموذج بنفسه. أرسله دون إجابات: يظهر الملخص وينتقل إليه التركيز. وإذا أعاد القارئ الإرسال وبقيت أخطاء، كان الملخص ظاهرًا من قبل، فيستدعي التطبيق `focus()`.

يحمل النموذج الخاصية novalidate. ودونها يوقف المتصفح الإرسال أولًا، ويُبلِّغ عن حقل واحد بنص من عنده.

```html live example=submission static differences=error-summary-field-attributes
<form class="hw-stack" novalidate>
  <div class="hw-error-summary" hidden></div>
  <div class="hw-field">
    <label class="hw-label" for="submission-name" id="submission-name-label">الاسم الكامل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
    <input class="hw-input" id="submission-name" name="full-name" autocomplete="name" required>
  </div>
  <fieldset class="hw-field hw-radio-group" id="submission-delivery" data-hw="radio-group" data-orientation="vertical">
    <legend class="hw-label">كيف تفضّل استلام الوثيقة؟<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="submission-delivery-0"><input class="hw-radio" id="submission-delivery-0" name="delivery" type="radio" value="post" required>بالبريد</label>
      <label class="hw-choice" for="submission-delivery-1"><input class="hw-radio" id="submission-delivery-1" name="delivery" type="radio" value="branch" required>من أحد الفروع</label>
    </div>
  </fieldset>
  <div class="hw-inline">
    <button class="hw-button" data-variant="primary" data-size="md" type="submit">إرسال الطلب</button>
  </div>
</form>
```

```tsx live example=submission
import { useRef, useState } from 'react';
import { Button, ErrorSummary, RadioGroup, TextField, type ErrorSummaryItem } from '@hawiyah/react';

const deliveries = [
  { value: 'post', label: 'بالبريد' },
  { value: 'branch', label: 'من أحد الفروع' },
];

export default function RequestForm() {
  const summary = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<ErrorSummaryItem[]>([]);
  const errorOf = (fieldId: string) => errors.find((error) => error.fieldId === fieldId)?.message;

  function check(form: HTMLFormElement) {
    const answers = new FormData(form);
    const found: ErrorSummaryItem[] = [];
    if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'اكتب اسمك الكامل.' });
    if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'اختر طريقة استلام الوثيقة.' });
    setErrors(found);
    if (found.length > 0) summary.current?.focus();
    // Without errors, the application sends the answers here.
  }

  return (
    <form className="hw-stack" noValidate onSubmit={(event) => { event.preventDefault(); check(event.currentTarget); }}>
      <ErrorSummary ref={summary} title="لم يُرسَل الطلب" items={errors} />
      <TextField id="submission-name" label="الاسم الكامل" name="full-name" autoComplete="name" required error={errorOf('submission-name')} />
      <RadioGroup id="submission-delivery" label="كيف تفضّل استلام الوثيقة؟" name="delivery" required options={deliveries} error={errorOf('submission-delivery')} />
      <div className="hw-inline">
        <Button type="submit">إرسال الطلب</Button>
      </div>
    </form>
  );
}
```

```vue live example=submission
<script setup lang="ts">
import { ref } from 'vue';
import { Button, ErrorSummary, RadioGroup, TextField, type ErrorSummaryItem } from '@hawiyah/vue';

const deliveries = [
  { value: 'post', label: 'بالبريد' },
  { value: 'branch', label: 'من أحد الفروع' },
];
const summary = ref<{ focus(): void } | null>(null);
const errors = ref<ErrorSummaryItem[]>([]);
const errorOf = (fieldId: string) => errors.value.find((error) => error.fieldId === fieldId)?.message;

function check(form: HTMLFormElement) {
  const answers = new FormData(form);
  const found: ErrorSummaryItem[] = [];
  if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'اكتب اسمك الكامل.' });
  if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'اختر طريقة استلام الوثيقة.' });
  errors.value = found;
  if (found.length > 0) summary.value?.focus();
  // Without errors, the application sends the answers here.
}
</script>

<template>
  <form class="hw-stack" novalidate @submit.prevent="check($event.currentTarget as HTMLFormElement)">
    <ErrorSummary ref="summary" title="لم يُرسَل الطلب" :items="errors" />
    <TextField id="submission-name" label="الاسم الكامل" name="full-name" autocomplete="name" required :error="errorOf('submission-name')" />
    <RadioGroup id="submission-delivery" label="كيف تفضّل استلام الوثيقة؟" name="delivery" required :options="deliveries" :error="errorOf('submission-delivery')" />
    <div class="hw-inline">
      <Button type="submit">إرسال الطلب</Button>
    </div>
  </form>
</template>
```

```ts live example=submission framework=angular
import { Component, signal, viewChild } from '@angular/core';
import { HwButtonDirective, HwErrorSummaryComponent, HwRadioGroupComponent, HwTextFieldComponent, type HwErrorSummaryItem } from '@hawiyah/angular';

@Component({
  selector: 'app-request-form',
  imports: [HwButtonDirective, HwErrorSummaryComponent, HwRadioGroupComponent, HwTextFieldComponent],
  template: `
    <form #form class="hw-stack" novalidate (submit)="$event.preventDefault(); check(form)">
      <hw-error-summary title="لم يُرسَل الطلب" [items]="errors()" />
      <hw-text-field controlId="submission-name" label="الاسم الكامل" name="full-name" autocomplete="name" [required]="true" [error]="errorOf('submission-name')" />
      <hw-radio-group controlId="submission-delivery" label="كيف تفضّل استلام الوثيقة؟" name="delivery" [required]="true" [options]="deliveries" [error]="errorOf('submission-delivery')" />
      <div class="hw-inline">
        <button hwButton type="submit">إرسال الطلب</button>
      </div>
    </form>
  `,
})
export class RequestFormComponent {
  readonly deliveries = [
    { value: 'post', label: 'بالبريد' },
    { value: 'branch', label: 'من أحد الفروع' },
  ];
  readonly errors = signal<HwErrorSummaryItem[]>([]);
  private readonly summary = viewChild.required(HwErrorSummaryComponent);

  errorOf(fieldId: string): string {
    return this.errors().find((error) => error.fieldId === fieldId)?.message ?? '';
  }

  check(form: HTMLFormElement): void {
    const answers = new FormData(form);
    const found: HwErrorSummaryItem[] = [];
    if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'اكتب اسمك الكامل.' });
    if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'اختر طريقة استلام الوثيقة.' });
    this.errors.set(found);
    if (found.length > 0) this.summary().focus();
    // Without errors, the application sends the answers here.
  }
}
```

ليس في مثال `html` برنامج نصي. ففي ترميز vanilla ينشئ التطبيق المتحكم بنفسه، ولا يحمل الجذر عندئذ `data-hw`، لأن `enhance()` تنشئ له متحكمًا ثانيًا. ويكتب البرنامج النصي أيضًا كل رسالة عند حقلها، كما تصف صفحة [الحقل](./field.md):

```ts title="request-form.ts"
import { createErrorSummary, type ErrorSummaryItem } from '@hawiyah/vanilla';

const root = document.querySelector<HTMLElement>('.hw-error-summary')!;
const form = root.closest('form')!;
const summary = createErrorSummary(root, { title: 'The request was not sent' });

/** Writes the message of a field below it, or removes it. */
function showMessage(fieldId: string, message?: string) {
  const control = document.getElementById(fieldId)!;
  const field = control.closest('.hw-field')!;
  field.querySelector('.hw-error')?.remove();
  control.removeAttribute('aria-invalid');
  control.removeAttribute('aria-describedby');
  if (!message) return;
  const text = document.createElement('p');
  text.className = 'hw-error';
  text.id = `${fieldId}-error`;
  text.textContent = message;
  field.append(text);
  control.setAttribute('aria-invalid', 'true');
  control.setAttribute('aria-describedby', text.id);
}

form.addEventListener('submit', (event) => {
  const answers = new FormData(form);
  const found: ErrorSummaryItem[] = [];
  if (!answers.get('full-name')) found.push({ fieldId: 'submission-name', message: 'Enter your full name.' });
  if (!answers.get('delivery')) found.push({ fieldId: 'submission-delivery', message: 'Choose how you would like to receive the document.' });
  for (const fieldId of ['submission-name', 'submission-delivery']) {
    showMessage(fieldId, found.find((error) => error.fieldId === fieldId)?.message);
  }
  summary.update(found);
  if (found.length > 0) {
    event.preventDefault();
    summary.focus();
  }
});
```

ليس لحقول هذا النموذج نص إرشادي. وعندما يكون للحقل نص إرشادي تذكر الخاصية `aria-describedby` النص الإرشادي والرسالة معًا.

## الواجهة البرمجية

### JavaScript

جدول: خيارات createErrorSummary

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `title` | `string` | `false` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `autoFocus` | `boolean` | `false` | — |
| `items` | `readonly ErrorSummaryItem[]` | `false` | — |

تهيّئ الدالة `createErrorSummary(root, options)` عنصرًا بالصنف `hw-error-summary`، وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="error-summary"`. ويكتب المتحكم `role="group"` و`tabindex` بقيمة -1 إذا لم يكتبهما الترميز، ويُخفي الجذر ما دامت القائمة فارغة.

العنصر الذي يحمل الصنف `hw-error-summary-title` في الترميز هو العنوان. ودونه يكتب المتحكم عنصر عنوان من `title` أو من `data-hw-title`، ومستواه `headingLevel` أو `data-hw-heading-level`، وإلا فالمستوى 2. و`autoFocus` مفعَّلة ما لم تكن قيمتها `false`، أو يحمل الجذر `data-hw-auto-focus="false"`.

الصفحة التي يعرضها الخادم ومعها أخطاؤها تكتب القائمة بنفسها، كما في الأمثلة. وتقود الروابط عندئذ إلى حقولها دون برنامج نصي أيضًا. وتحلّ `items` محلّ تلك القائمة.

للمتحكم المُرجَع ثلاثة توابع. يعرض `update(items)` قائمة أخرى، والقائمة الفارغة تُخفي الجذر. وينقل `focus()` التركيز إلى الملخص، ويعيد `destroy()` الترميز إلى ما كان عليه. ولا يُرسل المتحكم أي حدث.

### React

جدول: خصائص ErrorSummary

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `true` | — |
| `items` | `readonly ErrorSummaryItem[]` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | `boolean` | `false` | `true` |

لا تعرض ErrorSummary شيئًا ما دامت `items` فارغة. ولكل `ErrorSummaryItem` الحقلان `fieldId` و`message`. و`title` والعناصر الأبناء محتوى قابل للعرض.

تصل الخصائص الأخرى لعنصر `div` الأصلي، مثل `id` و`className`، ومعها المرجع `ref`، إلى الجذر. واستدعِ `focus()` من المرجع عندما يفشل الإرسال مرة أخرى. وتسمّي `aria-label` أو `aria-labelledby` الملخص بدلًا من العنوان.

### Vue

جدول: خصائص ErrorSummary وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `items` | prop | `readonly ErrorSummaryItem[]` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | prop | `boolean` | `false` | `true` |
| `default` | slot | — | `false` | — |

لا تعرض ErrorSummary شيئًا ما دامت `items` فارغة. ولكل `ErrorSummaryItem` الحقلان `fieldId` و`message`. ويقع المنفذ الافتراضي بين العنوان والقائمة، وتصل الخصائص مثل `id` و`class` إلى الجذر. ولا يُرسل المكوّن أي حدث.

يتيح المكوّن `focus()` عبر مرجع القالب، لنقل التركيز إلى الملخص عندما يفشل الإرسال مرة أخرى، كما في المثال الوارد في القسم [بعد الإرسال](#after-a-submission).

### Angular

جدول: مُدخلات hw-error-summary ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | input | `string` | `true` | — |
| `items` | input | `readonly HwErrorSummaryItem[]` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `autoFocus` | input | `boolean` | `false` | `true` |
| `*` | content | — | `false` | — |

ينطبق `HwErrorSummaryComponent` على `hw-error-summary`. والعنصر المضيف هو الجذر: فيحمل الصنف `hw-error-summary` والدور و`id` الذي يكتبه التطبيق عليه، ويحمل `hidden` ما دامت `items` فارغة. ولكل `HwErrorSummaryItem` الحقلان `message` و`fieldId`، والثاني هو قيمة `controlId` في [الإدخال النصي](./text-field.md) أو في عنصر تحكم آخر. والصف `*` هو المحتوى الواقع بين العنوان والقائمة.

ينقل التابع `focus()` في المكوّن التركيز إلى الملخص عندما يفشل الإرسال مرة أخرى، كما في المثال الوارد في القسم [بعد الإرسال](#after-a-submission). ومع نماذج Angular يملأ التطبيق `items` من أخطاء نموذج البيانات. وليس للمكوّن مُخرج.

## إمكانية الوصول

للملخص `role="group"`، ويسمّيه عنوانه. وعندما تظهر أخطاؤه ينتقل إليه التركيز، فيُعلن قارئ الشاشة عنوانه، ثم يتابع القارئ إلى الروابط. وليس له دور تنبيه، لأن انتقال التركيز يقود القارئ إليه.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: ملخص الأخطاء

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز من الملخص إلى رابطه الأول، ثم إلى الرابط التالي، ثم إلى النموذج. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الرابط السابق، ومن الرابط الأول إلى خارج الملخص. |
| <kbd>Enter</kbd> | يتبع الرابط الذي عليه التركيز، فيظهر حقله وينتقل التركيز إلى عنصر التحكم فيه. |

- ينتقل التركيز إلى الملخص عندما تظهر أخطاء في `items` بعد أن كانت فارغة، وعندما تُعرض الصفحة ومعها أخطاؤها أيضًا. ولا ينتقل التركيز مع أي تغيّر لاحق في القائمة، فلا يُقاطَع القارئ وهو يصحّح حقلًا.
- ينقل الرابط التركيز إلى عنصر التحكم الذي يحمل المعرّف. وإذا كان المعرّف لمجموعة أو لعنصر حاوٍ، انتقل التركيز إلى زر الاختيار المحدَّد فيه، وإلا فإلى أول حقل متاح فيه.
- يظهر الحقل كله مع تسميته، حتى إن كانت في الصفحة ترويسة مثبّتة. ولا يتغيّر عنوان URL للصفحة.
- لا يصل الرابط إلى حقل في تبويب غير معروض، ولذلك يعرض التطبيق ذلك التبويب أولًا.
- لا يُعرض البند الذي ليس له `message`، ولا يفعل الرابط شيئًا إذا لم يكن معرّفه في الصفحة. ويصدر عن كل منهما تحذير واحد في أثناء التطوير.
- نص كل رابط هو الرسالة نفسها، فيكون مفهومًا عندما يسرد قارئ الشاشة روابط الصفحة. واذكر فيها ما ينبغي تصحيحه، ولا تكتفِ بذكر وجود خطأ.

## الاتجاه والتوطين

ليس في ملخص الأخطاء نص مدمج: يكتب التطبيق العنوان والرسائل والنص الواقع بينهما بلغة الصفحة. ويتبع الملخص وعلامات قائمته اتجاه الصفحة.

- استخدم في الرسالة كلمات التسمية، ليعرف القارئ الحقل المقصود.
- يحتفظ عنوان البريد الإلكتروني، وأي نص لاتيني آخر داخل رسالة عربية، باتجاهه؛ فضعه في موضع تبقى فيه قراءة الجملة صحيحة، في آخرها مثلًا.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط ملخص الأخطاء بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تسجّل [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) أن تعليمات النموذج المزوَّدة تصف الحقول المطلوبة، وتطلب هذه الملاحظات أن يبقى التحقق من صحة النموذج مفهومًا باللغتين.
- لا تسجّل أي ملاحظة في المستودع ملخصًا للأخطاء في المواد المزوَّدة. وتصف [ملاحظات الإشعارات](../nic-notifications.md) شريط الإشعار ومربع الحوار وحدهما، ولذلك فإن الملخص، وإطاره المتساوي من كل الجهات، وانتقال التركيز إليه، قرارات من هوية.
- تستخدم الروابط الألوان والخط السفلي التي تربطها [ملاحظات الروابط](../nic-links.md) بورقة أنماط كود المنصات المزوَّدة.
