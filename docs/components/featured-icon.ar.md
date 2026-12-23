---
source:
  summary: ff5fb46ad94c
  example: 86ef3b513be4
  variants-and-states: 97deeea5568d
  api: 530272b03159
  accessibility: ca4860a66a97
  rtl-and-localisation: b07a9f80a4e5
  platforms-code-reference: ff09c5f86c10
---
# أيقونة مميزة

الأيقونة المميزة أيقونة على خلفية ذات لون دلالي، مقاسها من 32px إلى 56px. وهي زخرفة بجانب عنوان أو نص، وتحلّ محلّ مكوّن الأيقونة عندما يزيد مقاس الرسم على 24px.

## مثال

تقع الأيقونة المميزة في هذا المثال بجانب عنوان خدمة. والعنوان هو الذي يعرّف بالخدمة، ولذلك تُخفى الأيقونة عن التقنيات المساعدة.

```html live example=basic static
<div class="hw-inline">
  <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="building-03"></span></span>
  <strong>تجديد السجل التجاري</strong>
</div>
```

```tsx live example=basic
<div className="hw-inline">
  <FeaturedIcon icon="building-03" size="lg" />
  <strong>تجديد السجل التجاري</strong>
</div>
```

```vue live example=basic
<div class="hw-inline">
  <FeaturedIcon icon="building-03" size="lg" />
  <strong>تجديد السجل التجاري</strong>
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-inline">
  <hw-featured-icon icon="building-03" size="lg" />
  <strong>تجديد السجل التجاري</strong>
</div>`
```

استخدم مكوّن [الأيقونة](./icon.md) للرسم الذي لا يزيد مقاسه على 24px، مثل رسم داخل زر أو بجانب سطر من النص. وليست الأيقونة المميزة عنصر تحكم: فالزر الذي يعرض أيقونة دون نص هو [زر الأيقونة](./icon-button.md).

## الأشكال والحالات

### اللون الدلالي

تضبط `tone` لون الأيقونة المميزة. والقيمتان `primary` و`neutral` للمحتوى العام، ودون `tone` تكون القيمة `primary`. أما القيم الأربع الأخرى فتدلّ كل منها على حالة، فلا تستخدمها إلا إذا ذكر النص الذي بجانب الأيقونة تلك الحالة.

```html live example=tones static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="primary" aria-hidden="true"><span class="hw-icon" data-icon="briefcase-01"></span></span>
    <span>خدمات المنشآت</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="neutral" aria-hidden="true"><span class="hw-icon" data-icon="folder-01"></span></span>
    <span>الطلبات المؤرشفة</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="info" aria-hidden="true"><span class="hw-icon" data-icon="information-circle"></span></span>
    <span>الطلب قيد المراجعة</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="success" aria-hidden="true"><span class="hw-icon" data-icon="checkmark-circle-02"></span></span>
    <span>تم تجديد السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="warning" aria-hidden="true"><span class="hw-icon" data-icon="alert-02"></span></span>
    <span>يقترب موعد انتهاء السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-tone="danger" aria-hidden="true"><span class="hw-icon" data-icon="cancel-circle"></span></span>
    <span>رُفض الطلب</span>
  </div>
</div>
```

```tsx live example=tones
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="briefcase-01" tone="primary" />
    <span>خدمات المنشآت</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="folder-01" tone="neutral" />
    <span>الطلبات المؤرشفة</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="information-circle" tone="info" />
    <span>الطلب قيد المراجعة</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="checkmark-circle-02" tone="success" />
    <span>تم تجديد السجل التجاري</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="alert-02" tone="warning" />
    <span>يقترب موعد انتهاء السجل التجاري</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="cancel-circle" tone="danger" />
    <span>رُفض الطلب</span>
  </div>
</div>
```

```vue live example=tones
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="briefcase-01" tone="primary" />
    <span>خدمات المنشآت</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="folder-01" tone="neutral" />
    <span>الطلبات المؤرشفة</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="information-circle" tone="info" />
    <span>الطلب قيد المراجعة</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="checkmark-circle-02" tone="success" />
    <span>تم تجديد السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="alert-02" tone="warning" />
    <span>يقترب موعد انتهاء السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="cancel-circle" tone="danger" />
    <span>رُفض الطلب</span>
  </div>
</div>
```

```ts live example=tones framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="briefcase-01" tone="primary" />
    <span>خدمات المنشآت</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="folder-01" tone="neutral" />
    <span>الطلبات المؤرشفة</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="information-circle" tone="info" />
    <span>الطلب قيد المراجعة</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="checkmark-circle-02" tone="success" />
    <span>تم تجديد السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="alert-02" tone="warning" />
    <span>يقترب موعد انتهاء السجل التجاري</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="cancel-circle" tone="danger" />
    <span>رُفض الطلب</span>
  </div>
</div>`
```

جدول: الألوان الدلالية للأيقونة المميزة

| اللون الدلالي | استخدامه |
| --- | --- |
| `primary` | خدمة أو قسم أو جزء آخر من المحتوى الذي تعرضه الصفحة. |
| `neutral` | محتوى أقل بروزًا، مثل الأرشيف أو نص المساعدة. |
| `info` | معلومة عن وضع قائم، مثل طلب قيد المراجعة. |
| `success` | خطوة مكتملة أو طلب مكتمل. |
| `warning` | أمر يحتاج إلى انتباه قبل أن يصبح مشكلة، مثل سجل يقترب موعد انتهائه. |
| `danger` | إخفاق أو رفض أو فقدان بيانات. |

يضمّ الكائن `toneIcons` في `@hawiyah/core` اسم أيقونة من أيقونات الحزم لكل حالة، ويستخدم المثال هذه الأيقونات.

### الحجم

تأخذ `size` القيمة `sm` أو `md` أو `lg` أو `xl`. ومقاسات الخلفية على الترتيب 32px و40px و48px و56px، ومقاسات الرسم 16px و20px و24px و28px. ودون `size` يكون مقاس الخلفية 40px. ولا يقلّ عرض الخلفية إذا طال النص الذي بجانبها.

```html live example=sizes static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="sm" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="md" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>كبير</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="xl" aria-hidden="true"><span class="hw-icon" data-icon="calendar-03"></span></span>
    <span>كبير جدًا</span>
  </div>
</div>
```

```tsx live example=sizes
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="calendar-03" size="xl" />
    <span>كبير جدًا</span>
  </div>
</div>
```

```vue live example=sizes
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="calendar-03" size="xl" />
    <span>كبير جدًا</span>
  </div>
</div>
```

```ts live example=sizes framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="calendar-03" size="xl" />
    <span>كبير جدًا</span>
  </div>
</div>`
```

### المظهر والهيئة

تأخذ `iconStyle` القيمة `light` لخلفية خفيفة من اللون الدلالي، أو `outline` لحدّ دون خلفية، أو `dark` لخلفية مملوءة باللون الدلالي. وتأخذ `shape` القيمة `circle` للدائرة، أو `square` للمربّع ذي الزوايا المستديرة. ودونهما تكون الأيقونة المميزة دائرة ذات خلفية خفيفة. واستخدم المظهر نفسه والهيئة نفسها لكل الأيقونات المميزة في القائمة أو الصفحة، لكي لا يميّز بينها إلا الرسم واللون الدلالي.

```html live example=styles static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="outline" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="dark" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span>دائرة</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="outline" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span class="hw-icon-background" data-variant="featured" data-size="lg" data-style="dark" data-shape="square" aria-hidden="true"><span class="hw-icon" data-icon="book-open-01"></span></span>
    <span>مربّع</span>
  </div>
</div>
```

```tsx live example=styles
<div className="hw-stack">
  <div className="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="outline" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="dark" />
    <span>دائرة</span>
  </div>
  <div className="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="outline" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" iconStyle="dark" shape="square" />
    <span>مربّع</span>
  </div>
</div>
```

```vue live example=styles
<div class="hw-stack">
  <div class="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="outline" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="dark" />
    <span>دائرة</span>
  </div>
  <div class="hw-inline">
    <FeaturedIcon icon="book-open-01" size="lg" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="outline" shape="square" />
    <FeaturedIcon icon="book-open-01" size="lg" icon-style="dark" shape="square" />
    <span>مربّع</span>
  </div>
</div>
```

```ts live example=styles framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-featured-icon icon="book-open-01" size="lg" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="outline" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="dark" />
    <span>دائرة</span>
  </div>
  <div class="hw-inline">
    <hw-featured-icon icon="book-open-01" size="lg" shape="square" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="outline" shape="square" />
    <hw-featured-icon icon="book-open-01" size="lg" iconStyle="dark" shape="square" />
    <span>مربّع</span>
  </div>
</div>`
```

## الواجهة البرمجية

### JavaScript

جدول: خصائص العنصر hw-icon-background

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `class` | `'hw-icon-background'` | `true` | — |
| `data-size` | `'sm' \| 'lg' \| 'xl' \| 'xs'` | `false` | — |
| `data-shape` | `'square'` | `false` | — |
| `data-variant` | `'featured'` | `false` | — |
| `data-tone` | `'danger' \| 'error' \| 'info' \| 'neutral' \| 'success' \| 'warning'` | `false` | — |
| `data-style` | `'outline' \| 'dark'` | `false` | — |

ليس للأيقونة المميزة متحكم في JavaScript، فالترميز هو واجهتها البرمجية: اكتب عنصر `span` بالصنف `hw-icon-background` والخاصية `data-variant="featured"`، وداخله عنصر `span` بالصنف `hw-icon` يحمل اسم الأيقونة في `data-icon`. ويحمل عنصر `span` الخارجي `aria-hidden="true"`، أو يحمل `role="img"` و`aria-label` إذا لم يكن بجانبه نص.

والخصائص الأخرى كلها اختيارية. ودون `data-size` و`data-tone` و`data-style` و`data-shape` يكون مقاس الخلفية 40px، واللون الدلالي `primary`، والمظهر `light`، والهيئة `circle`. ولا يذكر الجدول إلا القيم التي تغيّر ذلك؛ ويجوز أن تكتب القيم الأخرى أيضًا، مثل `md`. والقيمة `error` في `data-tone` مرادفة للقيمة `danger`.

والعنصر الذي لا يحمل `data-variant="featured"` استخدام آخر للصنف `hw-icon-background`: دائرة بلون النجاح مقاسها 48px، أو 30px عند كتابة `data-size="xs"`.

### React

جدول: خصائص FeaturedIcon

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `icon` | `IconName` | `true` | — |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | `'circle' \| 'square'` | `false` | — |
| `directional` | `boolean` | `false` | — |

تأخذ `icon` اسم أيقونة من أيقونات الحزم أو اسم أيقونة خاصة بالتطبيق، وتحدّد `directional` هل تنعكس الأيقونة، كما تبيّن صفحة [الأيقونة](./icon.md). وليس للخصائص `size` و`tone` و`iconStyle` و`shape` قيم افتراضية في المكوّن، لأن ورقة الأنماط هي التي تحدّدها: `md` و`primary` و`light` و`circle`. وسُمّيت الخاصية `iconStyle`، لأن `style` هي خاصية العنصر التي تُكتب فيها أنماطه مباشرة.

يعرض المكوّن عنصر `span` بالصنف `hw-icon-background` يحتوي على الأيقونة، ولا يقبل محتوى. وتصل الخصائص الأخرى، مثل `className` و`id` و`ref`، إلى عنصر `span` الخارجي. وتجعل `aria-label` أو `aria-labelledby` الأيقونة المميزة صورة تحمل ذلك الاسم. وتصدّر الحزمة النوع `FeaturedIconProps`.

### Vue

جدول: خصائص FeaturedIcon وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `icon` | prop | `IconName` | `true` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | prop | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | prop | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | prop | `'circle' \| 'square'` | `false` | — |
| `directional` | prop | `boolean` | `false` | — |

تأخذ `icon` اسم أيقونة من أيقونات الحزم أو اسم أيقونة خاصة بالتطبيق، وتحدّد `directional` هل تنعكس الأيقونة، كما تبيّن صفحة [الأيقونة](./icon.md). وليس للخصائص `size` و`tone` و`iconStyle` و`shape` قيم افتراضية في المكوّن، لأن ورقة الأنماط هي التي تحدّدها: `md` و`primary` و`light` و`circle`. وسُمّيت الخاصية `iconStyle`، لأن `style` هي خاصية العنصر التي تُكتب فيها أنماطه مباشرة.

يعرض المكوّن عنصر `span` بالصنف `hw-icon-background` يحتوي على الأيقونة. وليس له منفذ، ولا يُرسل أي حدث. وتصل الخصائص الأخرى، مثل `class` و`id`، إلى عنصر `span` الخارجي. وتجعل `aria-label` أو `aria-labelledby` الأيقونة المميزة صورة تحمل ذلك الاسم.

### Angular

جدول: مُدخلات hw-featured-icon ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `icon` | input | `IconName` | `true` | — |
| `size` | input | `'sm' \| 'md' \| 'lg' \| 'xl'` | `false` | — |
| `tone` | input | `'neutral' \| 'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `false` | — |
| `iconStyle` | input | `'light' \| 'outline' \| 'dark'` | `false` | — |
| `shape` | input | `'circle' \| 'square'` | `false` | — |
| `directional` | input | `boolean` | `false` | — |

يُطبَّق `HwFeaturedIconComponent` على `hw-featured-icon`، والعنصر المضيف هو الأيقونة المميزة نفسها: فتقع `class` و`id` والخصائص الأخرى المكتوبة عليه على العنصر الذي تنسّقه ورقة الأنماط. ولا يقبل المكوّن محتوى.

يأخذ المُدخل `icon` اسم أيقونة من أيقونات الحزم أو اسم أيقونة خاصة بالتطبيق، ويحدّد المُدخل `directional` هل تنعكس الأيقونة، كما تبيّن صفحة [الأيقونة](./icon.md). وليس للمُدخلات `size` و`tone` و`iconStyle` و`shape` قيم افتراضية في المكوّن، لأن ورقة الأنماط هي التي تحدّدها: `md` و`primary` و`light` و`circle`. وسُمّي المُدخل `iconStyle`، لأن `style` هي خاصية العنصر التي تُكتب فيها أنماطه مباشرة. وتجعل `aria-label` أو `aria-labelledby` المكتوبة على العنصر المضيف الأيقونة المميزة صورة تحمل ذلك الاسم.

## إمكانية الوصول

الأيقونة المميزة زخرفة تحمل `aria-hidden="true"`: فتتجاوزها التقنيات المساعدة، وتقرأ العنوان أو النص الذي بجانبها.

- اذكر الحالة في النص. فاللون الدلالي والرسم يكرّرانها لمن يراهما، ولا يغنيان عن النص.
- إذا لم يكن بجانب الأيقونة المميزة نص، احتاجت إلى اسم: فاكتب عليها `aria-label`. ويكتب المكوّن عندئذ `role="img"` أيضًا؛ أما في HTML فيحمل الترميز الخاصيتين.
- لا تستقبل الأيقونة المميزة التركيز، وليست عنصر تحكم. وللإجراء استخدم [الزر](./button.md) أو [زر الأيقونة](./icon-button.md).
- لا يُعلَن شيء عند ظهور الأيقونة المميزة. والرسالة التي تظهر أثناء عمل القارئ مكانها [التنبيه](./alert.md).
- في وضع الألوان القسرية يحيط بالأيقونة المميزة خط بلون النص في النظام، ويأخذ رسمها اللون نفسه.

## الاتجاه والتوطين

ليس في مكوّن الأيقونة المميزة نص مدمج. ويكتب التطبيق العنوان والنص و`aria-label` بلغة الصفحة.

- في الصف تقع الأيقونة المميزة عند بداية القراءة: على اليسار في الإنجليزية، وعلى اليمين في العربية، دون تغيير في الشيفرة.
- الأسهم الخمسة التي يعكسها مكوّن [الأيقونة](./icon.md) تلقائيًا تنعكس في الأيقونة المميزة أيضًا في React وVue وAngular. واضبط `directional` على `false` ليبقى السهم كما رُسم، وعلى `true` لينعكس سهم خاص بالتطبيق. أما في HTML فيحمل عنصر `span` الداخلي للسهم الذي ينعكس `data-directional="true"`.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مكوّن الأيقونة المميزة بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- مقاسات الخلفية والرسم، وأنصاف أقطار الزوايا، والأدوار الستة، والمظاهر الثلاثة، والهيئتان، كلها بحسب الأيقونة المميزة (Featured icon) في ملف Figma المزوَّد. وتسرد [ملاحظات الأيقونة المميزة](../dga-featured-icons.md) القيم والعقد التي قُرئت منها.
- في مجموعة المصدر دوران باسمَي Brand وGray، وهما هنا اللونان الدلاليان `primary` و`neutral`. والألوان هي الألوان الدلالية للسمة، ويختلف بعضها عن ألوان التعبئة المسجّلة؛ وتصف الملاحظات هذه الاختلافات، ولا تثبت تطابقًا مرئيًا مع العرض في Figma.
- يطلب الصف 23 في [مراجعة قائمة التحقق](../dga-checklist-review.md) الأيقونة المميزة لما زاد على 24px، دون تغيير في ألوانها ومقاساتها. ويقصر الصف 22 ألوان الحالة على الرسائل التي تخصّ حالة.
