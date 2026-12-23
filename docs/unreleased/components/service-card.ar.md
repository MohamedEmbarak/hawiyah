---
source:
  summary: c9c66c04bf57
  example: df51c1a9b072
  variants-and-states: 1a730d997601
  api: b3e8188e4c61
  accessibility: 13dcb36c90ab
  rtl-and-localisation: 4c8e6e08d36d
  platforms-code-reference: e9a47d769f54
---
# بطاقة خدمة

تلخّص بطاقة الخدمة خدمة واحدة في عنصر `article` يضمّ عنوانًا مع تصنيف اختياري، ووصفًا، وقائمة معلومات، وإجراءً واحدًا. ويتولّى التطبيق الوجهة والإجراء، ولا تبدأ البطاقة الخدمة بنفسها.

## مثال

العنوان هو اسم الخدمة. ويقارن القارئ بين الخدمات بالتصنيف والوصف والمعلومات، والإجراء رابط يذكر نصّه الخدمة.

استخدم بطاقة الخدمة لخدمة واحدة بين خدمات أخرى. واستخدم [تفاصيل الخدمة](./service-details.md) في صفحة الخدمة نفسها، و[البطاقة](./card.md) لمحتوى آخر، مثل حالة طلب.

```html live example=basic differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المستندات</span><h3>نسخة من مستند</h3></div></header>
  <div class="hw-card-body">
    <p>اطلب نسخة طبق الأصل من مستند محفوظ في سجلك.</p>
    <dl class="hw-description-list"><div><dt>المدة</dt><dd>3 أيام</dd></div><div><dt>الرسوم</dt><dd>مجانًا</dd></div></dl>
  </div>
  <footer class="hw-card-footer"><a class="hw-link" href="/services/document-copy">طلب نسخة من مستند</a></footer>
</article>
```

```tsx live example=basic
<ServiceCard
  title="نسخة من مستند"
  category="المستندات"
  description="اطلب نسخة طبق الأصل من مستند محفوظ في سجلك."
  metadata={[
    { term: 'المدة', description: '3 أيام' },
    { term: 'الرسوم', description: 'مجانًا' },
  ]}
  href="/services/document-copy"
  actionLabel="طلب نسخة من مستند"
/>
```

```vue live example=basic
<ServiceCard
  title="نسخة من مستند"
  category="المستندات"
  description="اطلب نسخة طبق الأصل من مستند محفوظ في سجلك."
  :metadata="[
    { term: 'المدة', description: '3 أيام' },
    { term: 'الرسوم', description: 'مجانًا' },
  ]"
  href="/services/document-copy"
  action-label="طلب نسخة من مستند"
/>
```

```ts live example=basic framework=angular
template: `<hw-service-card
  title="نسخة من مستند"
  category="المستندات"
  description="اطلب نسخة طبق الأصل من مستند محفوظ في سجلك."
  [metadata]="[
    { term: 'المدة', description: '3 أيام' },
    { term: 'الرسوم', description: 'مجانًا' },
  ]"
  href="/services/document-copy"
  actionLabel="طلب نسخة من مستند"
/>`
```

## الأشكال والحالات

### بطاقات في قائمة خدمات

ضع بطاقات المجموعة في [شبكة](./grid.md) تحت عنوان المجموعة. وتتساوى بطاقات الصف الواحد في الارتفاع، وتقع إجراءاتها في أسفلها. واذكر في كل بطاقة المعلومات نفسها بالترتيب نفسه، ليتمكّن القارئ من المقارنة بين الخدمات. ويذكر عنوان المجموعة هنا التصنيف، ولذلك لا تكرّره البطاقات.

يُعرض عنوان البطاقة في عنصر عنوان من المستوى الثالث ما لم تضبط `headingLevel` مستوى آخر. فاختر المستوى الذي يلي مستوى عنوان المجموعة: وهو هنا المستوى الثالث، ولذلك تأخذ البطاقات المستوى الرابع.

```html live example=list differences=service-card-angular-variant-icon
<section class="hw-stack">
  <h3>التراخيص التجارية</h3>
  <div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>إصدار ترخيص</h4></div></header>
      <div class="hw-card-body">
        <p>قدّم طلب ترخيص لنشاط جديد في موقع واحد.</p>
        <dl class="hw-description-list"><div><dt>المدة</dt><dd>3 أيام</dd></div><div><dt>الرسوم</dt><dd>مجانًا</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/new">طلب إصدار ترخيص</a></footer>
    </article>
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>تجديد ترخيص</h4></div></header>
      <div class="hw-card-body">
        <p>جدّد الترخيص قبل انتهاء صلاحيته.</p>
        <dl class="hw-description-list"><div><dt>المدة</dt><dd>يوم واحد</dd></div><div><dt>الرسوم</dt><dd>مجانًا</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/renewal">طلب تجديد ترخيص</a></footer>
    </article>
    <article class="hw-card hw-service-card">
      <header class="hw-card-header"><div><h4>إلغاء ترخيص</h4></div></header>
      <div class="hw-card-body">
        <p>أوقف النشاط وألغِ ترخيصه.</p>
        <dl class="hw-description-list"><div><dt>المدة</dt><dd>يومان</dd></div><div><dt>الرسوم</dt><dd>مجانًا</dd></div></dl>
      </div>
      <footer class="hw-card-footer"><a class="hw-link" href="/licences/cancellation">طلب إلغاء ترخيص</a></footer>
    </article>
  </div>
</section>
```

```tsx live example=list
import { Grid, ServiceCard } from '@hawiyah/react';

const services = [
  {
    title: 'إصدار ترخيص',
    description: 'قدّم طلب ترخيص لنشاط جديد في موقع واحد.',
    metadata: [{ term: 'المدة', description: '3 أيام' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/new',
    actionLabel: 'طلب إصدار ترخيص',
  },
  {
    title: 'تجديد ترخيص',
    description: 'جدّد الترخيص قبل انتهاء صلاحيته.',
    metadata: [{ term: 'المدة', description: 'يوم واحد' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/renewal',
    actionLabel: 'طلب تجديد ترخيص',
  },
  {
    title: 'إلغاء ترخيص',
    description: 'أوقف النشاط وألغِ ترخيصه.',
    metadata: [{ term: 'المدة', description: 'يومان' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/cancellation',
    actionLabel: 'طلب إلغاء ترخيص',
  },
];

export default function Example() {
  return (
    <section className="hw-stack">
      <h3>التراخيص التجارية</h3>
      <Grid minItemWidth="16rem">
        {services.map((service) => (
          <ServiceCard key={service.href} headingLevel={4} {...service} />
        ))}
      </Grid>
    </section>
  );
}
```

```vue live example=list
<script setup lang="ts">
import { Grid, ServiceCard } from '@hawiyah/vue';

const services = [
  {
    title: 'إصدار ترخيص',
    description: 'قدّم طلب ترخيص لنشاط جديد في موقع واحد.',
    metadata: [{ term: 'المدة', description: '3 أيام' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/new',
    actionLabel: 'طلب إصدار ترخيص',
  },
  {
    title: 'تجديد ترخيص',
    description: 'جدّد الترخيص قبل انتهاء صلاحيته.',
    metadata: [{ term: 'المدة', description: 'يوم واحد' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/renewal',
    actionLabel: 'طلب تجديد ترخيص',
  },
  {
    title: 'إلغاء ترخيص',
    description: 'أوقف النشاط وألغِ ترخيصه.',
    metadata: [{ term: 'المدة', description: 'يومان' }, { term: 'الرسوم', description: 'مجانًا' }],
    href: '/licences/cancellation',
    actionLabel: 'طلب إلغاء ترخيص',
  },
];
</script>

<template>
  <section class="hw-stack">
    <h3>التراخيص التجارية</h3>
    <Grid min-item-width="16rem">
      <ServiceCard v-for="service in services" :key="service.href" v-bind="service" :heading-level="4" />
    </Grid>
  </section>
</template>
```

```ts live example=list framework=angular
import { Component } from '@angular/core';
import { HwGridComponent, HwServiceCardComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwGridComponent, HwServiceCardComponent],
  template: `
    <section class="hw-stack">
      <h3>التراخيص التجارية</h3>
      <hw-grid minItemWidth="16rem">
        @for (service of services; track service.href) {
          <hw-service-card
            [headingLevel]="4"
            [title]="service.title"
            [description]="service.description"
            [metadata]="service.metadata"
            [href]="service.href"
            [actionLabel]="service.actionLabel"
          />
        }
      </hw-grid>
    </section>
  `,
})
export class ExampleComponent {
  readonly services = [
    {
      title: 'إصدار ترخيص',
      description: 'قدّم طلب ترخيص لنشاط جديد في موقع واحد.',
      metadata: [{ term: 'المدة', description: '3 أيام' }, { term: 'الرسوم', description: 'مجانًا' }],
      href: '/licences/new',
      actionLabel: 'طلب إصدار ترخيص',
    },
    {
      title: 'تجديد ترخيص',
      description: 'جدّد الترخيص قبل انتهاء صلاحيته.',
      metadata: [{ term: 'المدة', description: 'يوم واحد' }, { term: 'الرسوم', description: 'مجانًا' }],
      href: '/licences/renewal',
      actionLabel: 'طلب تجديد ترخيص',
    },
    {
      title: 'إلغاء ترخيص',
      description: 'أوقف النشاط وألغِ ترخيصه.',
      metadata: [{ term: 'المدة', description: 'يومان' }, { term: 'الرسوم', description: 'مجانًا' }],
      href: '/licences/cancellation',
      actionLabel: 'طلب إلغاء ترخيص',
    },
  ];
}
```

### الأيقونة

تدلّ الأيقونة الواقعة قبل العنوان على نوع الخدمة. وترسم البطاقة خلفية لها، فاستخدم [الأيقونة](./icon.md) لا [الأيقونة المميزة](./featured-icon.md)، التي تضيف خلفية ثانية. وتتجاوز التقنيات المساعدة هذه المنطقة كلها، ومعها تسمية الأيقونة إن كُتبت، ولذلك يجب أن يعرّف العنوان والتصنيف بالخدمة.

```html live example=icon differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div class="hw-service-card-icon" aria-hidden="true"><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span></div><div><span class="hw-badge" data-tone="neutral">المستندات</span><h3>حالة المستند</h3></div></header>
  <div class="hw-card-body">
    <p>استعلم عن حالة طلب مستند.</p>
  </div>
  <footer class="hw-card-footer"><a class="hw-link" href="/services/document-status">الاستعلام عن حالة طلب مستند</a></footer>
</article>
```

```tsx live example=icon
<ServiceCard
  title="حالة المستند"
  category="المستندات"
  description="استعلم عن حالة طلب مستند."
  icon={<Icon name="file-01" />}
  href="/services/document-status"
  actionLabel="الاستعلام عن حالة طلب مستند"
/>
```

```vue live example=icon
<ServiceCard
  title="حالة المستند"
  category="المستندات"
  description="استعلم عن حالة طلب مستند."
  href="/services/document-status"
  action-label="الاستعلام عن حالة طلب مستند"
>
  <template #icon><Icon name="file-01" /></template>
</ServiceCard>
```

```ts live example=icon framework=angular
template: `<hw-service-card
  title="حالة المستند"
  category="المستندات"
  description="استعلم عن حالة طلب مستند."
  href="/services/document-status"
  actionLabel="الاستعلام عن حالة طلب مستند"
>
  <hw-icon hwServiceIcon name="file-01" />
</hw-service-card>`
```

### إجراء مخصّص

للرابط الذي تعرضه البطاقة من `href` مظهر رابط داخل نص. وإذا أردت مظهرًا آخر، أو كان الإجراء أمرًا، فالتطبيق هو الذي يوفّر الإجراء: رابطًا بمظهر الزر إذا كان يقود إلى صفحة أخرى، أو [زرًا](./button.md) إذا كان يبدأ عملًا في هذه الصفحة. ومظهر الإجراءين في المثال واحد، ويبيّن العنصر للتقنيات المساعدة أيهما رابط وأيهما زر.

يحلّ الإجراء المخصّص محلّ الرابط، فلا تحتاج البطاقة معه إلى `href` ولا إلى `actionLabel`. وهو خاصية المكوّن `action` في React، والمنفذ `action` في Vue، والمحتوى الذي يحمل `hwServiceAction` في Angular.

```html live example=action differences=service-card-angular-variant-icon
<div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><h3>تسجيل عنوان المنشأة</h3></div></header>
    <div class="hw-card-body"><p>سجّل العنوان الذي تعمل فيه منشأتك.</p></div>
    <footer class="hw-card-footer"><a class="hw-button" href="/services/address" data-variant="secondary" data-size="md">تسجيل عنوان</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><h3>تحديث الملف الشخصي</h3></div></header>
    <div class="hw-card-body"><p>حدّث بيانات التواصل في ملفك الشخصي.</p></div>
    <footer class="hw-card-footer"><button class="hw-button" type="button" data-variant="secondary" data-size="md">بدء التحديث</button></footer>
  </article>
</div>
```

```tsx live example=action
<Grid minItemWidth="16rem">
  <ServiceCard
    title="تسجيل عنوان المنشأة"
    description="سجّل العنوان الذي تعمل فيه منشأتك."
    action={<a className="hw-button" href="/services/address" data-variant="secondary" data-size="md">تسجيل عنوان</a>}
  />
  <ServiceCard
    title="تحديث الملف الشخصي"
    description="حدّث بيانات التواصل في ملفك الشخصي."
    action={<Button variant="secondary">بدء التحديث</Button>}
  />
</Grid>
```

```vue live example=action
<Grid min-item-width="16rem">
  <ServiceCard title="تسجيل عنوان المنشأة" description="سجّل العنوان الذي تعمل فيه منشأتك.">
    <template #action><a class="hw-button" href="/services/address" data-variant="secondary" data-size="md">تسجيل عنوان</a></template>
  </ServiceCard>
  <ServiceCard title="تحديث الملف الشخصي" description="حدّث بيانات التواصل في ملفك الشخصي.">
    <template #action><Button variant="secondary">بدء التحديث</Button></template>
  </ServiceCard>
</Grid>
```

```ts live example=action framework=angular
template: `<hw-grid minItemWidth="16rem">
  <hw-service-card title="تسجيل عنوان المنشأة" description="سجّل العنوان الذي تعمل فيه منشأتك.">
    <a hwButton hwServiceAction variant="secondary" href="/services/address">تسجيل عنوان</a>
  </hw-service-card>
  <hw-service-card title="تحديث الملف الشخصي" description="حدّث بيانات التواصل في ملفك الشخصي.">
    <button hwButton hwServiceAction variant="secondary">بدء التحديث</button>
  </hw-service-card>
</hw-grid>`
```

### خدمة غير متاحة

البطاقة التي ليس لها `href` ولا إجراء مخصّص تعرض معلومات فقط. استخدمها ما دام بدء الخدمة غير ممكن، واذكر السبب أو الموعد بالكلمات، لأن البطاقة لا تبيّنه بشيء آخر.

```html live example=unavailable differences=service-card-angular-variant-icon
<article class="hw-card hw-service-card">
  <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المستندات</span><h3>تصحيح بيانات مستند</h3></div></header>
  <div class="hw-card-body">
    <p>اطلب تصحيح بيانات مستند محفوظ في سجلك.</p>
    <dl class="hw-description-list"><div><dt>حالة الخدمة</dt><dd>متوقفة حتى 4 أبريل</dd></div></dl>
  </div>
</article>
```

```tsx live example=unavailable
<ServiceCard
  title="تصحيح بيانات مستند"
  category="المستندات"
  description="اطلب تصحيح بيانات مستند محفوظ في سجلك."
  metadata={[{ term: 'حالة الخدمة', description: 'متوقفة حتى 4 أبريل' }]}
/>
```

```vue live example=unavailable
<ServiceCard
  title="تصحيح بيانات مستند"
  category="المستندات"
  description="اطلب تصحيح بيانات مستند محفوظ في سجلك."
  :metadata="[{ term: 'حالة الخدمة', description: 'متوقفة حتى 4 أبريل' }]"
/>
```

```ts live example=unavailable framework=angular
template: `<hw-service-card
  title="تصحيح بيانات مستند"
  category="المستندات"
  description="اطلب تصحيح بيانات مستند محفوظ في سجلك."
  [metadata]="[{ term: 'حالة الخدمة', description: 'متوقفة حتى 4 أبريل' }]"
/>`
```

### المظهر

ترسم القيمة `featured` إطارًا وخطًا في الأعلى باللون الأساسي، وهي للخدمة الواحدة التي يبحث عنها معظم القرّاء في الصفحة. وترسم `outlined` إطارًا رفيعًا بدلًا من الظل. وتقلّل `compact` المسافات بين العنوان والمتن والإجراء. وتعمل هنا أيضًا القيم `flat` و`elevated` و`ghost` من قيم [البطاقة](./card.md). واللون وحده لا يفيد من لا يراه، ولذلك تذكر البطاقة الأولى سبب تمييزها في تصنيفها أيضًا.

يأخذ مكوّن React قيم البطاقة في `variant`، ويأخذ القيمتين `featured` و`compact` في الخاصية `data-variant`. وفي Vue اكتب كل القيم في `data-variant`، كما في الترميز. وفي Angular يأخذ المُدخل `variant` القيم كلها.

```html live example=appearance differences=service-card-angular-variant-icon
<div class="hw-grid" style="--hw-layout-min-item: 16rem; --hw-layout-columns: auto-fit">
  <article class="hw-card hw-service-card" data-variant="featured">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">الأكثر طلبًا</span><h3>تجديد مستند</h3></div></header>
    <div class="hw-card-body"><p>جدّد المستند قبل انتهاء صلاحيته.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-renewal">طلب تجديد مستند</a></footer>
  </article>
  <article class="hw-card hw-service-card" data-variant="outlined">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المستندات</span><h3>توصيل مستند</h3></div></header>
    <div class="hw-card-body"><p>اطلب إرسال مستند إلى عنوانك.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-delivery">طلب توصيل مستند</a></footer>
  </article>
  <article class="hw-card hw-service-card" data-variant="compact">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المستندات</span><h3>التحقق من مستند</h3></div></header>
    <div class="hw-card-body"><p>تأكّد من أن المستند ما زال ساريًا.</p></div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/document-check">التحقق من سريان مستند</a></footer>
  </article>
</div>
```

```tsx live example=appearance
<Grid minItemWidth="16rem">
  <ServiceCard
    data-variant="featured"
    title="تجديد مستند"
    category="الأكثر طلبًا"
    description="جدّد المستند قبل انتهاء صلاحيته."
    href="/services/document-renewal"
    actionLabel="طلب تجديد مستند"
  />
  <ServiceCard
    variant="outlined"
    title="توصيل مستند"
    category="المستندات"
    description="اطلب إرسال مستند إلى عنوانك."
    href="/services/document-delivery"
    actionLabel="طلب توصيل مستند"
  />
  <ServiceCard
    data-variant="compact"
    title="التحقق من مستند"
    category="المستندات"
    description="تأكّد من أن المستند ما زال ساريًا."
    href="/services/document-check"
    actionLabel="التحقق من سريان مستند"
  />
</Grid>
```

```vue live example=appearance
<Grid min-item-width="16rem">
  <ServiceCard
    data-variant="featured"
    title="تجديد مستند"
    category="الأكثر طلبًا"
    description="جدّد المستند قبل انتهاء صلاحيته."
    href="/services/document-renewal"
    action-label="طلب تجديد مستند"
  />
  <ServiceCard
    data-variant="outlined"
    title="توصيل مستند"
    category="المستندات"
    description="اطلب إرسال مستند إلى عنوانك."
    href="/services/document-delivery"
    action-label="طلب توصيل مستند"
  />
  <ServiceCard
    data-variant="compact"
    title="التحقق من مستند"
    category="المستندات"
    description="تأكّد من أن المستند ما زال ساريًا."
    href="/services/document-check"
    action-label="التحقق من سريان مستند"
  />
</Grid>
```

```ts live example=appearance framework=angular
template: `<hw-grid minItemWidth="16rem">
  <hw-service-card
    variant="featured"
    title="تجديد مستند"
    category="الأكثر طلبًا"
    description="جدّد المستند قبل انتهاء صلاحيته."
    href="/services/document-renewal"
    actionLabel="طلب تجديد مستند"
  />
  <hw-service-card
    variant="outlined"
    title="توصيل مستند"
    category="المستندات"
    description="اطلب إرسال مستند إلى عنوانك."
    href="/services/document-delivery"
    actionLabel="طلب توصيل مستند"
  />
  <hw-service-card
    variant="compact"
    title="التحقق من مستند"
    category="المستندات"
    description="تأكّد من أن المستند ما زال ساريًا."
    href="/services/document-check"
    actionLabel="التحقق من سريان مستند"
  />
</hw-grid>`
```

## الواجهة البرمجية

### JavaScript

جدول: خصائص العنصر hw-service-card

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `class` | `'hw-service-card'` | `true` | — |
| `data-variant` | `'compact' \| 'featured'` | `false` | — |

ليس لبطاقة الخدمة متحكم في JavaScript، فالترميز هو واجهتها البرمجية. اكتب عنصر `article` بالصنفين `hw-card` و`hw-service-card`، وضع فيه أجزاء البطاقة الثلاثة.

يضمّ عنصر `header` بالصنف `hw-card-header` عنصر `div` واحدًا. وفي هذا العنصر التصنيف، في عنصر `span` بالصنف `hw-badge`، ثم عنصر العنوان الذي يحمل عنوان البطاقة، وهو ليس رابطًا. وتقع الأيقونة الاختيارية قبل عنصر `div`، في عنصر `div` خاص بها يحمل الصنف `hw-service-card-icon` والخاصية `aria-hidden="true"`.

ويضمّ عنصر `div` بالصنف `hw-card-body` الوصف في عنصر `p`، والمعلومات في عنصر `dl` بالصنف `hw-description-list`، وفيه يجمع عنصر `div` كل عنصر `dt` مع عنصر `dd` الخاص به.

ويضمّ عنصر `footer` بالصنف `hw-card-footer` الإجراء. ولا تكتب عنصر `footer` في بطاقة ليس لها إجراء.

تأخذ الخاصية `data-variant` القيمتين `featured` و`compact`، وتأخذ أيضًا قيم [البطاقة](./card.md). ودونها يكون للبطاقة المظهر الافتراضي.

### React

جدول: خصائص ServiceCard

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `category` | `ReactNode` | `false` | — |
| `description` | `ReactNode` | `false` | — |
| `metadata` | `readonly DescriptionItem[]` | `false` | — |
| `icon` | `ReactNode` | `false` | — |
| `href` | `string` | `false` | — |
| `actionLabel` | `string` | `false` | — |
| `action` | `ReactNode` | `false` | — |
| `target` | `string` | `false` | — |
| `rel` | `string` | `false` | — |
| `variant` | `'default' \| 'flat' \| 'elevated' \| 'outlined' \| 'ghost'` | `false` | — |
| `disabled` | `boolean` | `false` | — |

الخاصية `title` وحدها مطلوبة، وقيمة `headingLevel` هي 3 ما لم تُضبط. وتقبل `title` و`description` و`category`، ومعها الحقلان `term` و`description` في كل بند من `metadata`، أي محتوى React قابل للعرض. وتضع البطاقة `description` في عنصر `p`، فاكتب فيها نصًا أو عناصر سطرية. وإذا كانت `metadata` فارغة، فلا تُعرض القائمة. وتقع العناصر الأبناء في المتن بعد المعلومات.

عند كتابة `href` تعرض البطاقة [رابطًا](./link.md) في التذييل. والخاصية `actionLabel` هي نصّه الكامل، ويشترطها النوع مع `href`. وتحلّ `action` محلّ هذا الرابط، فلا يبقى للخاصية `href` أثر. وليس للبطاقة تذييل إذا غابت `href` وغابت `action`.

تُكتب `target` و`rel` على عنصر `article`، ولا تصلان إلى الرابط. وإذا كان الإجراء يفتح نافذة جديدة، فمرّر في `action` [رابطًا](./link.md) بالخاصية `external`، واذكر ذلك في نصّه.

تجعل الخاصية `disabled` البطاقة رمادية وتلغي النقر على الرابط، لكنها لا تجعل الإجراء غير متاح. فالرابط يحتفظ بوجهته ويبقى في ترتيب التنقل بلوحة المفاتيح، ولا تُبلَّغ التقنيات المساعدة بالحالة، ويظل معالج الإجراء المخصّص يعمل. وإذا كانت الخدمة غير متاحة، فلا تكتب `href` ولا `action`، كما في [خدمة غير متاحة](#service-that-is-not-available).

تصل الخصائص الأخرى لعنصر `article`، مثل `className` و`id`، إلى العنصر.

### Vue

جدول: خصائص ServiceCard وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `category` | prop | `string` | `false` | — |
| `description` | prop | `string` | `false` | — |
| `metadata` | prop | `readonly DescriptionItem[]` | `false` | — |
| `href` | prop | `string` | `false` | — |
| `actionLabel` | prop | `string` | `false` | — |
| `icon` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |
| `action` | slot | — | `false` | — |

الخاصية `title` وحدها مطلوبة. والنصوص سلاسل نصية، ويقبل الحقل `description` في بند من `metadata` عقدة VNode أيضًا. وإذا كانت `metadata` فارغة، فلا تُعرض القائمة. ويملأ المنفذ `icon` منطقة الأيقونة في الترويسة، ويقع المنفذ الافتراضي في المتن بعد المعلومات.

عند كتابة `href` تعرض البطاقة [رابطًا](./link.md) في التذييل، والخاصية `actionLabel` هي نصّه الكامل. ولا يشترطها النوع: فإذا غابت، بقي الرابط بلا اسم، وظهر عنها في بيئة التطوير تحذير في سجل رسائل المتصفح (console). ويحلّ المنفذ `action` محلّ هذا الرابط. وليس للبطاقة تذييل إذا غابت الخاصية `href` وغاب المنفذ `action`.

إذا كان الإجراء يفتح نافذة جديدة، فضع في المنفذ `action` [رابطًا](./link.md) بالخاصية `external`، واذكر ذلك في نصّه.

تصل الخصائص التي ليست من خصائص المكوّن إلى عنصر `article`. ومنها `data-variant`، التي تضبط المظهر.

### Angular

جدول: مُدخلات hw-service-card ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `3` |
| `category` | input | `string` | `false` | `''` |
| `description` | input | `string` | `false` | `''` |
| `metadata` | input | `readonly HwDescriptionItem[]` | `false` | `[]` |
| `href` | input | `string` | `false` | `''` |
| `actionLabel` | input | `string` | `false` | `''` |
| `variant` | input | `'default' \| 'flat' \| 'elevated' \| 'outlined' \| 'ghost' \| 'compact' \| 'featured'` | `false` | `'default'` |
| `[hwServiceIcon]` | content | — | `false` | — |
| `*` | content | — | `false` | — |
| `[hwServiceAction]` | content | — | `false` | — |

يُطبَّق `HwServiceCardComponent` على `hw-service-card`، ويعرض عنصر `article` داخله. والمُدخل `title` وحده مطلوب. والنصوص كلها سلاسل نصية، ومنها `term` و`description` في كل بند من `metadata`. وإذا كانت `metadata` فارغة، فلا تُعرض القائمة. ويملأ المحتوى الذي يحمل `hwServiceIcon` منطقة الأيقونة في الترويسة، ويقع المحتوى الآخر في المتن بعد المعلومات.

عند كتابة `href` تعرض البطاقة رابطًا في التذييل، والمُدخل `actionLabel` هو نصّه الكامل. ولا يشترطه المصرِّف: فإذا غاب، بقي الرابط بلا اسم، وظهر عنه في بيئة التطوير تحذير في سجل رسائل المتصفح (console). ويحلّ المحتوى الذي يحمل `hwServiceAction` محلّ هذا الرابط.

لعرض الوجهة بمظهر الزر، اكتب `hwButton` و`hwServiceAction` على عنصر `a`، واكتب الوجهة في `href`. وإذا كان الإجراء يفتح نافذة جديدة، فاجعله [رابطًا](./link.md): اكتب على عنصر `a` الخصائص `hwLink` و`external` و`hwServiceAction`، واذكر ذلك في نصّه.

تُكتب قيمة `variant` في الخاصية `data-variant` لعنصر `article`، حتى القيمة الافتراضية. وتُعرض منطقة الأيقونة والتذييل دائمًا، وتخفيهما ورقة الأنماط ما داما فارغين. وتبقى الخصائص التي ليست مُدخلات، مثل `class` و`id`، على `hw-service-card`.

## إمكانية الوصول

بطاقة الخدمة عنصر `article` تضمّ ترويسته عنوان البطاقة في عنصر عنوان. وليست البطاقة بكاملها عنصرًا تفاعليًا. والإجراء فيها رابط أصلي أو العنصر الذي يوفّره التطبيق، وسلوك لوحة المفاتيح هو سلوك هذا العنصر.

- العنوان ليس رابطًا، فلا يتوقف المفتاح <kbd>Tab</kbd> في البطاقة إلا عند الإجراء، ما لم يضف التطبيق إلى المتن روابط أو أزرارًا أخرى.
- نص الرابط هو اسمه الميسّر، ولا تضيف البطاقة إليه شيئًا. فاذكر فيه الخدمة، مثل «طلب نسخة من مستند»: فمن يتصفّح الروابط وحدها لا يستطيع التمييز بين عدة بطاقات نص الرابط في كل منها «تقديم الطلب».
- اضبط `headingLevel` على المستوى الذي يلي مستوى العنوان الواقع فوق البطاقات، كي لا ينقطع تسلسل العناوين في الصفحة. ولا يتغيّر مظهر عنوان البطاقة بتغيّر مستواه.
- منطقة الأيقونة مخفية عن التقنيات المساعدة. فاذكر بالكلمات ما تدلّ عليه الأيقونة.
- المعلومات عنصر `dl`، يقع فيه كل مصطلح مع وصفه في مجموعة واحدة.
- لا ينقل مظهر البطاقة شيئًا إلى التقنيات المساعدة. فإذا كانت الخدمة متوقفة أو مغلقة، فاذكر ذلك بالكلمات في الوصف أو في المعلومات.
- للبطاقة إجراء واحد. ومكان الإجراءات الأخرى هو الصفحة التي يفتحها هذا الإجراء.

## الاتجاه والتوطين

ليس في بطاقة الخدمة نص مدمج. فالتطبيق يكتب العنوان والتصنيف والوصف والمعلومات ونص الإجراء بلغة الصفحة. وتتبع البطاقة اتجاه الصفحة، فتبدأ الأيقونة والعنوان والإجراء من جهة بدء القراءة، في العربية وفي الإنجليزية.

- تُعرض المعلومة كما يكتبها التطبيق. فهو الذي يختار شكل الأرقام، ووحدة المدة أو الرسوم.
- نص الإجراء عبارة كاملة في كل لغة، ولا تركّبه البطاقة من أجزاء.
- يلتفّ العنوان الطويل والوصف الطويل داخل البطاقة. وتأخذ بطاقات الصف ارتفاع أطولها، فلا تحتاج لغة نصوصها أطول إلى تخطيط خاص بها.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط بطاقة الخدمة بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تُدرج بطاقة الخدمة في الصف Platform patterns من نطاق المكوّنات في [ملاحظات التغطية](../coverage.md). وتتألف من البطاقة والشارة والقائمة الوصفية والرابط في المكتبة.
- الحشوة ونصف قطر الزوايا والظل هي نفسها في مكوّن البطاقة، وتربطها [ملاحظات البطاقات](../nic-cards.md) بورقة أنماط كود المنصات المزوَّدة. ولا تذكر هذه الملاحظات بطاقة خاصة بالخدمات، ولا ما يقابل القيمتين `featured` و`compact`.
- تسجّل [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) ما يذكره قالب الخدمة من معلومات: الفئة المستفيدة، والمدة، والقنوات، والتكلفة، ووسيلة التواصل، والوصول إلى الأسئلة الشائعة. وتسجّل أيضًا أن المكوّنات لا تختلق هذه المعلومات، فتأخذها `metadata` من التطبيق.
- يطلب الصف 118 في [مراجعة قائمة التحقق](../dga-checklist-review.md) أزرارًا واضحة في البطاقات التي لها إجراء، ويجعلها اختيارية في البطاقات التي تعرض معلومات فقط. ومكان هذا الإجراء في بطاقة الخدمة هو التذييل: فللرابط الذي تعرضه البطاقة من `href` مظهر رابط، ويمكن أن يكون للإجراء المخصّص مظهر الزر.
