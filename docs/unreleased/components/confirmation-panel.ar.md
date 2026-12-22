---
source:
  summary: 33321035e5aa
  example: 00b2146bb05c
  variants-and-states: f04fa3a18948
  api: 88fec09c16ff
  accessibility: ad7d497a1894
  rtl-and-localisation: 1f4eaf44b673
  platforms-code-reference: d511e1ecf34a
---
# لوحة تأكيد الطلب

تذكر لوحة تأكيد الطلب نتيجة الإرسال، وتعرض الرقم المرجعي للطلب، وتبيّن ما يحدث بعد ذلك. وينسخ زر اختياري هذا الرقم، وينقل التطبيق التركيز إلى عنوان اللوحة عندما تحلّ محلّ النموذج.

## مثال

يذكر العنوان النتيجة بالكلمات. ويليه الوصف، ثم الرقم المرجعي وتسميته، ثم المحتوى، ثم الإجراءات، ولا يُعرض منها إلا ما يقدّمه التطبيق. ويقع زر النسخ بجانب الرقم المرجعي عند تمرير `copyLabel` و`copiedMessage` و`failedMessage` معًا.

اعرض اللوحة بعد أن يقبل الخادم الطلب، ومرّر إليها الرقم المرجعي الذي أصدره. ولا ترسل اللوحة شيئًا ولا تتحقق من شيء ولا تخزّن شيئًا. وقيمة `headingLevel` في أمثلة هذه الصفحة هي 2؛ أما في صفحة خاصة باللوحة فيبقى المستوى 1، وهو القيمة الافتراضية.

استخدم لوحة تأكيد الطلب عندما تكون النتيجة هي محتوى الصفحة. ولرسالة بجانب محتوى آخر استخدم [التنبيه](./alert.md)؛ ولإشعار قصير بعد إجراء يبقى القارئ بعده في الصفحة استخدم [منطقة الإشعارات الفورية](./toast-region.md).

```html live example=sent differences=confirmation-panel-adapter-markup
<section class="hw-confirmation" data-tone="success" aria-labelledby="sent-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h2 class="hw-confirmation-title" id="sent-title" tabindex="-1">أُرسل الطلب</h2>
  <p class="hw-confirmation-description">أُرسلت نسخة من الطلب إلى بريدك الإلكتروني.</p>
  <p class="hw-confirmation-reference">
    <span>رقم الطلب</span> <bdi class="hw-confirmation-reference-value">طلب-2026-004512</bdi>
    <span class="hw-copy" data-hw="copy-button" data-hw-text="طلب-2026-004512" data-hw-copied-message="نُسخ رقم الطلب" data-hw-failed-message="لم يُنسخ الرقم. حدّده ثم انسخه بنفسك.">
      <button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="نسخ رقم الطلب"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button>
      <span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span>
    </span>
  </p>
  <div class="hw-confirmation-content">
    <h3>الخطوات التالية</h3>
    <ol>
      <li>يُراجَع الطلب خلال ثلاثة أيام عمل.</li>
      <li>إذا نقص مستند، تصلك رسالة تذكر اسمه.</li>
    </ol>
  </div>
  <div class="hw-confirmation-actions"><a class="hw-button" href="/requests">الانتقال إلى طلباتي</a></div>
</section>
```

```tsx live example=sent
<ConfirmationPanel
  headingLevel={2}
  title="أُرسل الطلب"
  description="أُرسلت نسخة من الطلب إلى بريدك الإلكتروني."
  referenceLabel="رقم الطلب"
  reference="طلب-2026-004512"
  copyLabel="نسخ رقم الطلب"
  copiedMessage="نُسخ رقم الطلب"
  failedMessage="لم يُنسخ الرقم. حدّده ثم انسخه بنفسك."
  actions={<a className="hw-button" href="/requests">الانتقال إلى طلباتي</a>}
>
  <h3>الخطوات التالية</h3>
  <ol>
    <li>يُراجَع الطلب خلال ثلاثة أيام عمل.</li>
    <li>إذا نقص مستند، تصلك رسالة تذكر اسمه.</li>
  </ol>
</ConfirmationPanel>
```

```vue live example=sent
<ConfirmationPanel
  :heading-level="2"
  title="أُرسل الطلب"
  description="أُرسلت نسخة من الطلب إلى بريدك الإلكتروني."
  reference-label="رقم الطلب"
  reference="طلب-2026-004512"
  copy-label="نسخ رقم الطلب"
  copied-message="نُسخ رقم الطلب"
  failed-message="لم يُنسخ الرقم. حدّده ثم انسخه بنفسك."
>
  <h3>الخطوات التالية</h3>
  <ol>
    <li>يُراجَع الطلب خلال ثلاثة أيام عمل.</li>
    <li>إذا نقص مستند، تصلك رسالة تذكر اسمه.</li>
  </ol>
  <template #actions><a class="hw-button" href="/requests">الانتقال إلى طلباتي</a></template>
</ConfirmationPanel>
```

```ts live example=sent framework=angular
template: `<hw-confirmation-panel
  [headingLevel]="2"
  title="أُرسل الطلب"
  description="أُرسلت نسخة من الطلب إلى بريدك الإلكتروني."
  referenceLabel="رقم الطلب"
  reference="طلب-2026-004512"
  copyLabel="نسخ رقم الطلب"
  copiedMessage="نُسخ رقم الطلب"
  failedMessage="لم يُنسخ الرقم. حدّده ثم انسخه بنفسك."
>
  <h3>الخطوات التالية</h3>
  <ol>
    <li>يُراجَع الطلب خلال ثلاثة أيام عمل.</li>
    <li>إذا نقص مستند، تصلك رسالة تذكر اسمه.</li>
  </ol>
  <a hwConfirmationActions class="hw-button" href="/requests">الانتقال إلى طلباتي</a>
</hw-confirmation-panel>`
```

## الأشكال والحالات

تملأ اللوحة عرض حاويتها، فضعها في العمود الذي كان فيه النموذج. ولا يتجاوز عرض نصوصها 34rem، ويصغر العنوان عندما يقلّ عرض نافذة العرض عن 40rem. واكتب الجملة الواحدة في `description`، التي تقع في وسط اللوحة تحت العنوان؛ أما المحتوى فيبدأ من جهة بدء القراءة، ويناسب ما هو أطول، مثل عنوان تليه قائمة بالخطوات التالية. وتُبقي الصفحة المطبوعة الأيقونة والنصوص والرقم المرجعي والمحتوى، وتحذف زر النسخ والإجراءات، لأنها لا تعمل على الورق.

### اللون الدلالي

تضبط `tone` الأيقونة ولونها. والقيمة الافتراضية هي `success`. واستخدم `info` إذا استُلم الطلب وكانت نتيجته ستُقرَّر لاحقًا، و`warning` إذا بقي على القارئ إجراء يُكمله. ويذكر العنوان المعنى نفسه بالكلمات، لأن الأيقونة زخرفية. وليس للرقم المرجعي زر نسخ إذا غابت نصوص النسخ الثلاثة.

```html live example=tones
<div class="hw-stack">
  <section class="hw-confirmation" data-tone="info" aria-labelledby="review-title">
    <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></span>
    <h2 class="hw-confirmation-title" id="review-title" tabindex="-1">استُلم الطلب وهو قيد المراجعة</h2>
    <p class="hw-confirmation-description">تصلك النتيجة خلال خمسة أيام عمل.</p>
    <p class="hw-confirmation-reference"><span>رقم الطلب</span> <bdi class="hw-confirmation-reference-value">طلب-2026-004513</bdi></p>
    <div class="hw-confirmation-actions"><a class="hw-link" href="/requests">الانتقال إلى طلباتي</a></div>
  </section>
  <section class="hw-confirmation" data-tone="warning" aria-labelledby="missing-title">
    <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="alert-02" aria-hidden="true"></span></span>
    <h2 class="hw-confirmation-title" id="missing-title" tabindex="-1">أُرسل الطلب، وينقصه مستند واحد</h2>
    <p class="hw-confirmation-description">أضف عقد الإيجار خلال عشرة أيام. ويُغلق الطلب بعد هذه المدة.</p>
    <p class="hw-confirmation-reference"><span>رقم الطلب</span> <bdi class="hw-confirmation-reference-value">طلب-2026-004514</bdi></p>
    <div class="hw-confirmation-actions"><a class="hw-link" href="/requests/new/lease">إضافة عقد الإيجار</a></div>
  </section>
</div>
```

```tsx live example=tones
<div className="hw-stack">
  <ConfirmationPanel
    tone="info"
    headingLevel={2}
    title="استُلم الطلب وهو قيد المراجعة"
    description="تصلك النتيجة خلال خمسة أيام عمل."
    referenceLabel="رقم الطلب"
    reference="طلب-2026-004513"
    actions={<Link href="/requests">الانتقال إلى طلباتي</Link>}
  />
  <ConfirmationPanel
    tone="warning"
    headingLevel={2}
    title="أُرسل الطلب، وينقصه مستند واحد"
    description="أضف عقد الإيجار خلال عشرة أيام. ويُغلق الطلب بعد هذه المدة."
    referenceLabel="رقم الطلب"
    reference="طلب-2026-004514"
    actions={<Link href="/requests/new/lease">إضافة عقد الإيجار</Link>}
  />
</div>
```

```vue live example=tones
<div class="hw-stack">
  <ConfirmationPanel
    tone="info"
    :heading-level="2"
    title="استُلم الطلب وهو قيد المراجعة"
    description="تصلك النتيجة خلال خمسة أيام عمل."
    reference-label="رقم الطلب"
    reference="طلب-2026-004513"
  >
    <template #actions><Link href="/requests">الانتقال إلى طلباتي</Link></template>
  </ConfirmationPanel>
  <ConfirmationPanel
    tone="warning"
    :heading-level="2"
    title="أُرسل الطلب، وينقصه مستند واحد"
    description="أضف عقد الإيجار خلال عشرة أيام. ويُغلق الطلب بعد هذه المدة."
    reference-label="رقم الطلب"
    reference="طلب-2026-004514"
  >
    <template #actions><Link href="/requests/new/lease">إضافة عقد الإيجار</Link></template>
  </ConfirmationPanel>
</div>
```

```ts live example=tones framework=angular
template: `<div class="hw-stack">
  <hw-confirmation-panel
    tone="info"
    [headingLevel]="2"
    title="استُلم الطلب وهو قيد المراجعة"
    description="تصلك النتيجة خلال خمسة أيام عمل."
    referenceLabel="رقم الطلب"
    reference="طلب-2026-004513"
  >
    <a hwLink hwConfirmationActions href="/requests">الانتقال إلى طلباتي</a>
  </hw-confirmation-panel>
  <hw-confirmation-panel
    tone="warning"
    [headingLevel]="2"
    title="أُرسل الطلب، وينقصه مستند واحد"
    description="أضف عقد الإيجار خلال عشرة أيام. ويُغلق الطلب بعد هذه المدة."
    referenceLabel="رقم الطلب"
    reference="طلب-2026-004514"
  >
    <a hwLink hwConfirmationActions href="/requests/new/lease">إضافة عقد الإيجار</a>
  </hw-confirmation-panel>
</div>`
```

### العنوان والوصف وحدهما

الإرسال الذي لا يتابعه القارئ، مثل إبداء ملاحظاته على صفحة، لا يحتاج إلى رقم مرجعي ولا إلى خطوة تالية.

```html live example=short
<section class="hw-confirmation" data-tone="success" aria-labelledby="feedback-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h2 class="hw-confirmation-title" id="feedback-title" tabindex="-1">وصلتنا ملاحظاتك</h2>
  <p class="hw-confirmation-description">يقرأ ملاحظاتك الفريق المسؤول عن هذه الصفحة.</p>
</section>
```

```tsx live example=short
<ConfirmationPanel
  headingLevel={2}
  title="وصلتنا ملاحظاتك"
  description="يقرأ ملاحظاتك الفريق المسؤول عن هذه الصفحة."
/>
```

```vue live example=short
<ConfirmationPanel
  :heading-level="2"
  title="وصلتنا ملاحظاتك"
  description="يقرأ ملاحظاتك الفريق المسؤول عن هذه الصفحة."
/>
```

```ts live example=short framework=angular
template: `<hw-confirmation-panel
  [headingLevel]="2"
  title="وصلتنا ملاحظاتك"
  description="يقرأ ملاحظاتك الفريق المسؤول عن هذه الصفحة."
/>`
```

## الواجهة البرمجية

### JavaScript

جدول: خصائص العنصر hw-confirmation

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `class` | `'hw-confirmation'` | `true` | — |
| `data-tone` | `'info' \| 'warning'` | `false` | — |

> [!NOTE]
> تُقرأ هذه الأصناف والخصائص من ورقة الأنماط المنشورة، وهي خارج الواجهة المستقرة للإصدار 0.3.0.

ليس للوحة تأكيد الطلب متحكم في JavaScript، فالترميز هو واجهتها البرمجية: اكتب عنصر `section` بالصنف `hw-confirmation` يسمّيه عنوانه عبر `aria-labelledby`. ويحتوي، بهذا الترتيب، على عنصر `span` بالصنف `hw-confirmation-icon` حول أيقونة مضمّنة تحمل `aria-hidden="true"`، ثم على عنصر العنوان بالصنف `hw-confirmation-title` وبقيمة `tabindex` هي -1، ثم على ما يلزم من العناصر الآتية: عنصر `p` بالصنف `hw-confirmation-description`، وعنصر `p` بالصنف `hw-confirmation-reference`، وعنصر `div` بالصنف `hw-confirmation-content`، وعنصر `div` بالصنف `hw-confirmation-actions`. والأيقونة المضمّنة هي checkmark-circle-02 للقيمة success، وinformation-circle للقيمة info، وalert-02 للقيمة warning؛ والعنصر الذي لا يحمل `data-tone`، أو يحملها بالقيمة success، يأخذ ألوان النجاح. ويضمّ عنصر الرقم المرجعي عنصر `span` فيه التسمية، وعنصر `bdi` بالصنف `hw-confirmation-reference-value`، وعند الحاجة ترميز [زر النسخ](./copy-button.md)، وهو الجزء الوحيد الذي تربطه `enhance()`. وتنقل الصفحة التركيز إلى العنوان بنفسها، كما يبيّن القسم [التركيز بعد الإرسال](#focus-after-a-submission).

### React

جدول: خصائص ConfirmationPanel

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `title` | `string` | `true` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | `ReactNode` | `false` | — |
| `tone` | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `actions` | `ReactNode` | `false` | — |
| `ref` | `Ref<ConfirmationPanelHandle>` | `false` | — |
| `referenceLabel` | `string` | `false` | — |
| `reference` | `string` | `false` | — |
| `copyLabel` | `string` | `false` | — |
| `copiedMessage` | `string` | `false` | — |
| `failedMessage` | `string` | `false` | — |

الخاصية `title` هي عنوان اللوحة، وتسمّي القسم؛ وتضبط `headingLevel` مستوى هذا العنوان. وتُعرض `description` في فقرة بعده. وتُمرَّر `referenceLabel` و`reference` معًا، وكذلك `copyLabel` و`copiedMessage` و`failedMessage`، التي تضيف زر النسخ إلى الرقم المرجعي؛ ولا يقبل التصريح جزءًا من إحدى المجموعتين دون بقيتها. والعناصر الأبناء هي المحتوى الذي يبيّن ما يحدث بعد ذلك، وتليها `actions`. ويتلقى المرجع `ref` كائنًا من النوع `ConfirmationPanelHandle`: ينقل تابعه `focus()` التركيز إلى العنوان، ويحمل حقله element عنصر `section`، أو null قبل عرض اللوحة. وتحلّ `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان. وتصل الخصائص الأخرى لعنصر `section` الأصلي إلى اللوحة.

### Vue

جدول: خصائص ConfirmationPanel وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `title` | prop | `string` | `true` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | prop | `string` | `false` | — |
| `tone` | prop | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `referenceLabel` | prop | `string` | `false` | — |
| `reference` | prop | `string` | `false` | — |
| `copyLabel` | prop | `string` | `false` | — |
| `copiedMessage` | prop | `string` | `false` | — |
| `failedMessage` | prop | `string` | `false` | — |
| `default` | slot | — | `false` | — |
| `actions` | slot | — | `false` | — |

تعمل `title` و`headingLevel` و`tone` ونصوص الرقم المرجعي وزر نسخه كما تعمل في React؛ والخاصية `description` سلسلة نصية. والمنفذ `default` هو المحتوى، ويليه المنفذ `actions`. ويتيح المكوّن عبر مرجع القالب `focus()`، التي تنقل التركيز إلى العنوان. وفي إصدارات التطوير يُصدر المكوّن تحذيرًا إذا غابت `title`، أو كُتبت `reference` دون `referenceLabel`، أو `referenceLabel` دون `reference`، أو عُرض رقم مرجعي ومعه `copyLabel` وغابت `copiedMessage` أو `failedMessage`. ولا يُعرض زر النسخ ما دام أحد نصوصه غائبًا. وتحلّ `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان، وتصل الخصائص الأخرى إلى عنصر `section`.

### Angular

جدول: مُدخلات hw-confirmation-panel ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `title` | input | `string` | `true` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `1` |
| `description` | input | `string` | `false` | `''` |
| `tone` | input | `'success' \| 'info' \| 'warning'` | `false` | `'success'` |
| `referenceLabel` | input | `string` | `false` | `''` |
| `reference` | input | `string` | `false` | `''` |
| `copyLabel` | input | `string` | `false` | `''` |
| `copiedMessage` | input | `string` | `false` | `''` |
| `failedMessage` | input | `string` | `false` | `''` |
| `*` | content | — | `false` | — |
| `[hwConfirmationActions]` | content | — | `false` | — |

يعرض `HwConfirmationPanelComponent` (`hw-confirmation-panel`) عنصر `section` داخل العنصر المضيف. وتعمل `title` و`headingLevel` و`tone` ونصوص الرقم المرجعي وزر نسخه كما تعمل في React؛ والمُدخل `description` سلسلة نصية، ويصدر عن النص الغائب التحذير نفسه كما في Vue. ويبيّن المحتوى المُسقَط ما يحدث بعد ذلك، ويليه المحتوى الذي يحمل `hwConfirmationActions`. وتُعرض المنطقتان دائمًا، وتخفي ورقة الأنماط كلًّا منهما ما دامت فارغة. وينقل التابع `focus()` في المكوّن التركيز إلى العنوان. وتصل مُدخلات ARIA الثلاثة إلى عنصر `section`، وتحلّ فيه `aria-label` أو `aria-labelledby` محلّ الاسم الذي يعطيه العنوان؛ ويبقى `id` أو `class` على العنصر المضيف.

## إمكانية الوصول

لوحة تأكيد الطلب عنصر `section` يسمّيه عنوانه، فتقدّمه التقنيات المساعدة منطقةً اسمها نتيجة الإرسال. والأيقونة مخفية عن التقنيات المساعدة.

- اللوحة محتوى ثابت، وليس لها دور يُعلنها، فلا يعرف مستخدم قارئ الشاشة النتيجة إلا عندما ينتقل التركيز إلى العنوان، أو عندما تُفتح الصفحة وفيها اللوحة.
- يتبع `headingLevel` تسلسل العناوين في الصفحة المحيطة باللوحة، ويكون العنوان الذي يكتبه التطبيق داخل المحتوى أدنى منه بمستوى واحد.
- النص `copyLabel` هو الاسم الميسّر لزر النسخ، فاذكر فيه ما يُنسخ، مثل «نسخ رقم الطلب». ويبقى التركيز على الزر بعد التفعيل. ويُعلَن النص `copiedMessage` دون مقاطعة القارئ، ويكون مخفيًا بصريًا. ويُعلَن النص `failedMessage` أيضًا، ويبقى ظاهرًا في مربع الرقم المرجعي حتى التفعيل التالي.
- الرقم المرجعي نص يمكن تحديده، فيستطيع القارئ نسخه يدويًا إذا رفض المتصفح الوصول إلى الحافظة. ولا تُبلغ مكوّنات React وVue وAngular التطبيق بنتيجة النسخ؛ أما في ترميز vanilla فيُرسل زر النسخ الحدث `hw:change` مع النتيجة، كما تصف صفحة المكوّن [زر النسخ](./copy-button.md).

### التركيز بعد الإرسال

لا تأخذ اللوحة التركيز من تلقاء نفسها أبدًا. وعندما تحلّ محلّ النموذج يزول زر الإرسال الذي كان عليه التركيز، ولذلك ينقل التطبيق التركيز إلى العنوان بعد عرض اللوحة: فيقرأ قارئ الشاشة النتيجة، وينقل المفتاح <kbd>Tab</kbd> التركيز بعدها إلى داخل اللوحة. والعنوان خارج ترتيب التنقل بلوحة المفاتيح. ويظهر عليه مؤشر التركيز بعد الإرسال من لوحة المفاتيح، ولا يظهر بعد النقر على الزر. وافعل الأمر نفسه بعد تنقل يعالجه التطبيق دون تحميل صفحة.

يفترض مثال JavaScript أن اللوحة موجودة في الصفحة وتحمل الخاصية `hidden`، وتعمل دالته بعد أن يردّ الخادم. وتكتب الدالة الرقم في `data-hw-text` أيضًا، لأن زر النسخ ينسخ هذه القيمة لا النص الظاهر. وفي الأمثلة الثلاثة الأخرى يبقى الرقم فارغًا حتى يصل الرد، والنموذج فيها مكوّن يكتبه التطبيق، ويُبلغ عن الرقم عند وصوله.

```ts title="JavaScript"
const panel = document.querySelector<HTMLElement>('.hw-confirmation')!;

function onSent(number: string): void {
  panel.querySelector('.hw-confirmation-reference-value')!.textContent = number;
  panel.querySelector('.hw-copy')?.setAttribute('data-hw-text', number);
  document.querySelector('form')!.replaceWith(panel);
  panel.hidden = false;
  panel.querySelector<HTMLElement>('.hw-confirmation-title')!.focus();
}
```

```tsx title="React"
const [number, setNumber] = useState('');
const panel = useRef<ConfirmationPanelHandle>(null);

useEffect(() => {
  if (number) panel.current?.focus();
}, [number]);

return number
  ? <ConfirmationPanel ref={panel} title="Request sent" referenceLabel="Request number" reference={number} />
  : <RequestForm onSent={setNumber} />;
```

```vue title="Vue"
<script setup lang="ts">
const number = ref('');
const panel = ref<{ focus(): void } | null>(null);

async function onSent(value: string) {
  number.value = value;
  await nextTick();
  panel.value?.focus();
}
</script>

<template>
  <ConfirmationPanel v-if="number" ref="panel" title="Request sent" reference-label="Request number" :reference="number" />
  <RequestForm v-else @sent="onSent" />
</template>
```

```ts title="Angular"
@Component({
  selector: 'app-request',
  imports: [HwConfirmationPanelComponent, RequestFormComponent],
  template: `
    @if (number()) {
      <hw-confirmation-panel title="Request sent" referenceLabel="Request number" [reference]="number()" />
    } @else {
      <app-request-form (sent)="onSent($event)" />
    }
  `,
})
export class RequestComponent {
  @ViewChild(HwConfirmationPanelComponent) private panel?: HwConfirmationPanelComponent;
  private readonly injector = inject(Injector);
  readonly number = signal('');

  onSent(value: string): void {
    this.number.set(value);
    afterNextRender(() => this.panel?.focus(), { injector: this.injector });
  }
}
```

## الاتجاه والتوطين

ليس في لوحة تأكيد الطلب نص مدمج: يكتب التطبيق بلغة الصفحة العنوان والوصف وتسمية الرقم المرجعي ونصوص زر النسخ الثلاثة والمحتوى والإجراءات. وتقع الأيقونة والعنوان والوصف والرقم المرجعي والإجراءات في وسط اللوحة، فموضعها واحد في اتجاهَي القراءة كليهما؛ ويبدأ المحتوى من جهة بدء القراءة.

- يُعزل الرقم المرجعي في عنصر `bdi`، فيحتفظ رقم مثل HW-2026-004512 بترتيبه داخل النص العربي. وفي الوصف والمحتوى اكتب `bdi` حول مثل هذه القيمة.
- يُعرض الرقم المرجعي ويُنسخ كما يمرّره التطبيق. فمرّره بالأرقام وبالصيغة التي تقبلها الخدمة لاحقًا.
- اكتب كل نص من نصوص النسخ الثلاثة بما يناسب نوع الرقم المرجعي، لأن الاسم وصيغته يختلفان بين اللغات.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط لوحة تأكيد الطلب بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- يطلب الصف 163 في [مراجعة قائمة التحقق](../dga-checklist-review.md) رسالة تأكيد بعد أن يرسل القارئ ملاحظاته، تبيّن أنها وصلت. وتذكر لوحة تأكيد الطلب هذه النتيجة في عنوانها ووصفها.
- تذكر [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md)، في إرشادات ملاحظات المستخدمين، أن التأكيد المرئي ليس سجلًّا أُرسل إلى الخادم. ولذلك يعرض التطبيق اللوحة بعد أن يقبل الخادم الطلب.
- تصف [ملاحظات إجراء النسخ](../nic-copy-action.md) البرنامج النصي المزوَّد الذي ينسخ قيمة ظاهرة ويُبلغ عن النتيجة. وزر النسخ في اللوحة هو المكوّن CopyButton، الذي يحتفظ بزر أصلي وبرسالة داخل الصفحة.
- تُدرج لوحة تأكيد الطلب بين مكوّنات المحتوى والحالة الجديدة في [خارطة الطريق](../roadmap.md). ولا تسجّل الملاحظات ربطًا لتخطيط اللوحة بملف من ملفات كود المنصات المزوَّدة.
