---
source:
  summary: 97bc92baeb13
  example: 059b49acc5c8
  variants-and-states: 59bd118436b0
  api: d2121fe1ba97
  accessibility: 1af0fafcae71
  rtl-and-localisation: 1ef025e6a544
  platforms-code-reference: 956485a496e7
---
# أيقونة

يعرض مكوّن الأيقونة رسمًا صغيرًا يُختار باسمه، ويأخذ لون النص المحيط به. والأيقونة التي بجانب نص زخرفية ومخفية عن التقنيات المساعدة، أما الأيقونة التي لها تسمية فهي صورة تقرأ هذه التقنيات اسمها.

## مثال

تأخذ `name` اسم أيقونة من أيقونات الحزم. ويذكر النص الذي بجانب الأيقونة ما يحتاج القارئ إلى معرفته، فلا تحتاج الأيقونة إلى تسمية، وتتجاوزها التقنيات المساعدة.

```html live example=basic static
<div class="hw-inline">
  <span class="hw-icon" data-icon="location-01" data-size="md" aria-hidden="true"></span>
  <span>طريق الملك فهد، الرياض</span>
</div>
```

```tsx live example=basic
<div className="hw-inline">
  <Icon name="location-01" size="md" />
  <span>طريق الملك فهد، الرياض</span>
</div>
```

```vue live example=basic
<div class="hw-inline">
  <Icon name="location-01" size="md" />
  <span>طريق الملك فهد، الرياض</span>
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-inline">
  <hw-icon name="location-01" size="md" />
  <span>طريق الملك فهد، الرياض</span>
</div>`
```

استخدم هذا المكوّن للرسم الذي لا يزيد مقاسه على 24px. وللمقاس الأكبر استخدم [الأيقونة المميزة](./featured-icon.md)، التي تضع الأيقونة على خلفية دائرية أو مربّعة. أما الزر الذي يعرض أيقونة دون نص فهو [زر الأيقونة](./icon-button.md).

## الأشكال والحالات

### أيقونات الحزم وأيقونات التطبيق

تضمّ ورقة الأنماط أكثر من 60 أيقونة خطية للتنقل والأسهم، والإجراءات، والحالات، والنماذج والأمان، والملفات، والأماكن، وتفضيلات العرض في الموقع. ويعرض المثال أربعًا منها بجانب معلومات عن خدمة.

```html live example=packaged static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon" data-icon="clock-01" data-size="md" aria-hidden="true"></span>
    <span>يوم عمل واحد</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="globe-02" data-size="md" aria-hidden="true"></span>
    <span>إلكترونيًا، في أي وقت</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="briefcase-01" data-size="md" aria-hidden="true"></span>
    <span>أصحاب المنشآت</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="file-01" data-size="md" aria-hidden="true"></span>
    <span>عقد الإيجار</span>
  </div>
</div>
```

```tsx live example=packaged
<div className="hw-stack">
  <div className="hw-inline">
    <Icon name="clock-01" size="md" />
    <span>يوم عمل واحد</span>
  </div>
  <div className="hw-inline">
    <Icon name="globe-02" size="md" />
    <span>إلكترونيًا، في أي وقت</span>
  </div>
  <div className="hw-inline">
    <Icon name="briefcase-01" size="md" />
    <span>أصحاب المنشآت</span>
  </div>
  <div className="hw-inline">
    <Icon name="file-01" size="md" />
    <span>عقد الإيجار</span>
  </div>
</div>
```

```vue live example=packaged
<div class="hw-stack">
  <div class="hw-inline">
    <Icon name="clock-01" size="md" />
    <span>يوم عمل واحد</span>
  </div>
  <div class="hw-inline">
    <Icon name="globe-02" size="md" />
    <span>إلكترونيًا، في أي وقت</span>
  </div>
  <div class="hw-inline">
    <Icon name="briefcase-01" size="md" />
    <span>أصحاب المنشآت</span>
  </div>
  <div class="hw-inline">
    <Icon name="file-01" size="md" />
    <span>عقد الإيجار</span>
  </div>
</div>
```

```ts live example=packaged framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-icon name="clock-01" size="md" />
    <span>يوم عمل واحد</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="globe-02" size="md" />
    <span>إلكترونيًا، في أي وقت</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="briefcase-01" size="md" />
    <span>أصحاب المنشآت</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="file-01" size="md" />
    <span>عقد الإيجار</span>
  </div>
</div>`
```

تجد القائمة الكاملة في صف `data-icon` من الجدول الذي تحت العنوان [JavaScript](#javascript)، وفي النوع `IconName` الذي تصدّره `@hawiyah/core` وحزم أطر العمل، فيقترح المحرّر الأسماء أثناء كتابة `name`. وفي الحزمة `@hawiyah/styles` يوزّع ملف README الأسماء على مجموعات بحسب استخدامها، تحت العنوان «Curated interface icons»، ويضمّ المجلد dist/assets/icons رسوم الأيقونات في ملفات SVG تحمل الأسماء نفسها.

وعندما لا تكون في الحزم أيقونة مناسبة، يضيف التطبيق أيقونة خاصة به. ويطلب كود المنصات أن تتبع هذه الأيقونة إرشادات الأيقونات فيه، وأن تقدّم المنصة بعد ذلك طلبًا للموافقة عليها.

تحتاج هذه الأيقونة إلى ملف وقاعدة CSS. ويكون الملف من نوع SVG أو PNG بخلفية شفافة، ولا يؤخذ منه إلا الشكل، لأن الأيقونة تُرسم بلون النص. وتضبط القاعدة خاصية CSS المخصّصة `--hw-icon-image` لاسم لا تستخدمه الحزم:

```css
.hw-icon[data-icon='stamp'] {
  --hw-icon-image: url('/icons/stamp.svg');
}
```

وبعد ذلك تأخذ `name` هذا الاسم كما تأخذ أسماء الحزم. واكتب مسار الملف ابتداءً من جذر الموقع، كما في هذا المثال. أما المسار المكتوب نسبةً إلى ورقة أنماط التطبيق فلا يصحّ إلا إذا أعادت أداة التجميع كتابته، لأن المتصفح يبحث عن الملف بجانب ورقة أنماط هوية. وإذا كان الملف على خادم آخر، فلا يرسمه المتصفح إلا بإذن ذلك الخادم، كما يبيّن دليل [سياسة المحتوى](../guides/content-policy.md).

### الحجم واللون

تأخذ `size` القيمة `sm` أو `md` أو `lg`، ومقاساتها 14px و20px و24px على الترتيب. ودونها تأخذ الأيقونة المقاس الذي يضبطه المكوّن المحيط بها، مثل 20px داخل الزر، أو 24px إذا لم يحط بها مكوّن.

```html live example=sizes static
<div class="hw-stack">
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="sm" aria-hidden="true"></span>
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="md" aria-hidden="true"></span>
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="calendar-03" data-size="lg" aria-hidden="true"></span>
    <span>كبير</span>
  </div>
</div>
```

```tsx live example=sizes
<div className="hw-stack">
  <div className="hw-inline">
    <Icon name="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div className="hw-inline">
    <Icon name="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div className="hw-inline">
    <Icon name="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
</div>
```

```vue live example=sizes
<div class="hw-stack">
  <div class="hw-inline">
    <Icon name="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <Icon name="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <Icon name="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
</div>
```

```ts live example=sizes framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="sm" />
    <span>صغير</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="md" />
    <span>متوسط</span>
  </div>
  <div class="hw-inline">
    <hw-icon name="calendar-03" size="lg" />
    <span>كبير</span>
  </div>
</div>`
```

تأخذ الأيقونة لون النص المحيط بها، وليس للمكوّن خيار يضبط اللون. وللأيقونة التي يدلّ لونها على حالة استخدم [الأيقونة المميزة](./featured-icon.md)، واضبط لونها الدلالي.

### أيقونة لها تسمية

تحتاج الأيقونة إلى `label` عندما لا يذكر أي نص معناها. وتصبح الأيقونة عندئذ صورة، ويقرأ قارئ الشاشة تسميتها. فسمِّ المعنى، مثل «تم التحقق»، ولا تصف الرسم، مثل «علامة صح في دائرة».

```html live example=label static
<div class="hw-stack">
  <div class="hw-inline">
    <span>السجل التجاري</span>
    <span class="hw-icon" data-icon="checkmark-circle-02" data-size="md" role="img" aria-label="تم التحقق"></span>
  </div>
  <div class="hw-inline">
    <span>عقد الإيجار</span>
    <span class="hw-icon" data-icon="clock-01" data-size="md" role="img" aria-label="قيد المراجعة"></span>
  </div>
</div>
```

```tsx live example=label
<div className="hw-stack">
  <div className="hw-inline">
    <span>السجل التجاري</span>
    <Icon name="checkmark-circle-02" size="md" label="تم التحقق" />
  </div>
  <div className="hw-inline">
    <span>عقد الإيجار</span>
    <Icon name="clock-01" size="md" label="قيد المراجعة" />
  </div>
</div>
```

```vue live example=label
<div class="hw-stack">
  <div class="hw-inline">
    <span>السجل التجاري</span>
    <Icon name="checkmark-circle-02" size="md" label="تم التحقق" />
  </div>
  <div class="hw-inline">
    <span>عقد الإيجار</span>
    <Icon name="clock-01" size="md" label="قيد المراجعة" />
  </div>
</div>
```

```ts live example=label framework=angular
template: `<div class="hw-stack">
  <div class="hw-inline">
    <span>السجل التجاري</span>
    <hw-icon name="checkmark-circle-02" size="md" label="تم التحقق" />
  </div>
  <div class="hw-inline">
    <span>عقد الإيجار</span>
    <hw-icon name="clock-01" size="md" label="قيد المراجعة" />
  </div>
</div>`
```

لا تصل التسمية إلا إلى القرّاء الذين يستخدمون التقنيات المساعدة. وإذا اتسعت المساحة، فاكتب الحالة نصًّا ظاهرًا بجانب الأيقونة، ولا تكتب التسمية.

### داخل الزر

ليس للأيقونة التي بجانب نص [الزر](./button.md) تسمية، لأن النص هو الذي يسمّي الزر. ويضبط الزر لون الأيقونة ومقاسها، وهو 20px، أو 16px في الزر الصغير.

```html live example=button static
<div class="hw-inline">
  <button class="hw-button" type="button" data-variant="secondary" data-size="md"><span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>تنزيل الإيصال</button>
  <button class="hw-button" type="button" data-variant="outline" data-size="sm"><span class="hw-icon" data-icon="add-01" aria-hidden="true"></span>إضافة مستند</button>
</div>
```

```tsx live example=button
<div className="hw-inline">
  <Button variant="secondary"><Icon name="download-01" />تنزيل الإيصال</Button>
  <Button variant="outline" size="sm"><Icon name="add-01" />إضافة مستند</Button>
</div>
```

```vue live example=button
<div class="hw-inline">
  <Button variant="secondary"><Icon name="download-01" />تنزيل الإيصال</Button>
  <Button variant="outline" size="sm"><Icon name="add-01" />إضافة مستند</Button>
</div>
```

```ts live example=button framework=angular
template: `<div class="hw-inline">
  <button hwButton variant="secondary"><hw-icon name="download-01" />تنزيل الإيصال</button>
  <button hwButton variant="outline" size="sm"><hw-icon name="add-01" />إضافة مستند</button>
</div>`
```

### الأسهم في صفحة من اليمين إلى اليسار

في الصفحة التي تُقرأ من اليمين إلى اليسار، ينعكس السهم الذي يعني التقدّم أو الرجوع. ويعكس المكوّن تلقائيًا خمسة من أسهم الحزم: `arrow-left-01` و`arrow-left-02` و`arrow-right-01` و`arrow-right-02` و`arrow-up-right-01`. فاختر السهم الذي يصحّ في صفحة تُقرأ من اليسار إلى اليمين، واستخدمه في كل اللغات: فزر «الخطوة التالية» يأخذ `arrow-right-02` في الصفحة العربية أيضًا. ومنطقة المثال تُقرأ من اليمين إلى اليسار.

```html live example=direction static
<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <button class="hw-button" type="button" data-variant="secondary" data-size="md"><span class="hw-icon" data-icon="arrow-left-02" data-directional="true" aria-hidden="true"></span>الخطوة السابقة</button>
    <button class="hw-button" type="button" data-variant="primary" data-size="md">الخطوة التالية<span class="hw-icon" data-icon="arrow-right-02" data-directional="true" aria-hidden="true"></span></button>
  </div>
  <div class="hw-inline">
    <span class="hw-icon" data-icon="arrow-right-02" data-size="md" aria-hidden="true"></span>
    <span>المدخل في الجهة اليمنى</span>
  </div>
</div>
```

```tsx live example=direction
<div className="hw-stack" dir="rtl">
  <div className="hw-inline">
    <Button variant="secondary"><Icon name="arrow-left-02" />الخطوة السابقة</Button>
    <Button variant="primary">الخطوة التالية<Icon name="arrow-right-02" /></Button>
  </div>
  <div className="hw-inline">
    <Icon name="arrow-right-02" size="md" directional={false} />
    <span>المدخل في الجهة اليمنى</span>
  </div>
</div>
```

```vue live example=direction
<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <Button variant="secondary"><Icon name="arrow-left-02" />الخطوة السابقة</Button>
    <Button variant="primary">الخطوة التالية<Icon name="arrow-right-02" /></Button>
  </div>
  <div class="hw-inline">
    <Icon name="arrow-right-02" size="md" :directional="false" />
    <span>المدخل في الجهة اليمنى</span>
  </div>
</div>
```

```ts live example=direction framework=angular
template: `<div class="hw-stack" dir="rtl">
  <div class="hw-inline">
    <button hwButton variant="secondary"><hw-icon name="arrow-left-02" />الخطوة السابقة</button>
    <button hwButton variant="primary">الخطوة التالية<hw-icon name="arrow-right-02" /></button>
  </div>
  <div class="hw-inline">
    <hw-icon name="arrow-right-02" size="md" [directional]="false" />
    <span>المدخل في الجهة اليمنى</span>
  </div>
</div>`
```

تتولّى `directional` الحالات الأخرى. فاضبطها على `false` للسهم الذي يدلّ على جهة في الواقع، مثل جهة المدخل في المثال. واضبطها على `true` لسهم خاص بالتطبيق يعني التقدّم أو الرجوع. أما في HTML فلا ينعكس أي سهم تلقائيًا، فاكتب `data-directional="true"` على كل سهم يجب أن ينعكس.

## الواجهة البرمجية

### JavaScript

جدول: خصائص العنصر hw-icon

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `class` | `'hw-icon'` | `true` | — |
| `data-icon` | `'add-01' \| 'alert-02' \| 'arrow-data-transfer-vertical' \| 'arrow-down-01' \| 'arrow-down-02' \| 'arrow-left-01' \| 'arrow-left-02' \| 'arrow-right-01' \| 'arrow-right-02' \| 'arrow-up-01' \| 'arrow-up-02' \| 'arrow-up-right-01' \| 'book-open-01' \| 'briefcase-01' \| 'building-03' \| 'calendar-03' \| 'cancel-01' \| 'cancel-circle' \| 'certificate-01' \| 'checkmark-circle-02' \| 'clock-01' \| 'code' \| 'copy-01' \| 'download-01' \| 'exclamation-mark' \| 'file-01' \| 'filter-horizontal' \| 'folder-01' \| 'github' \| 'globe-02' \| 'grid-view' \| 'home-01' \| 'information-circle' \| 'layers-01' \| 'left-to-right-list-bullet' \| 'link-04' \| 'link-square-02' \| 'location-01' \| 'lock-password' \| 'menu-01' \| 'message-01' \| 'minus-sign' \| 'minus-sign-circle' \| 'moon-02' \| 'paint-board' \| 'play' \| 'reload' \| 'right-to-left-list-bullet' \| 'saudi-riyal' \| 'search-01' \| 'shield-01' \| 'sorting-05' \| 'source-code' \| 'sparkles' \| 'star' \| 'sun-03' \| 'thumbs-down' \| 'thumbs-up' \| 'tick-02' \| 'translate' \| 'upload-01' \| 'view' \| 'view-off-slash'` | `false` | — |
| `data-size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'` | `false` | — |
| `hidden` | `boolean` | `false` | — |
| `data-directional` | `'true'` | `false` | — |

ليس للأيقونة متحكم في JavaScript، فالترميز هو واجهتها البرمجية: اكتب عنصر `span` بالصنف `hw-icon`، واكتب اسم الأيقونة في الخاصية `data-icon`. واكتب في الترميز أيضًا ما تضيفه مكوّنات الحزم الأخرى تلقائيًا:

- تحمل الأيقونة التي بجانب نص `aria-hidden="true"`. وتحمل الأيقونة التي ليس بجانبها نص `role="img"` و`aria-label`.
- يحمل السهم الذي يعني التقدّم أو الرجوع `data-directional="true"`، سواء أكان من أسهم الحزم أم خاصًا بالتطبيق.

تأخذ `data-size` القيمة `sm` أو `md` أو `lg`. وتقرأ ورقة الأنماط أيضًا `xl` و`2xl`، ومقاساهما 30px و48px. ويطلب كود المنصات [الأيقونة المميزة](./featured-icon.md) لما زاد على 24px، ولذلك لا تتيح المكوّنات إلا القيم الثلاث الأولى. ولا تظهر الأيقونة التي تحمل الخاصية `hidden`.

وللأيقونة خاصيتا CSS مخصّصتان. فالخاصية `--hw-icon-image` تشير إلى ملف الأيقونة الخاصة بالتطبيق. والخاصية `--hw-icon-size` تضبط مقاس الأيقونة، وتتقدّم على `data-size` وعلى المقاس الذي يضبطه المكوّن المحيط بها. وإذا ضُبطت على عنصر يضمّ أيقونات، سرت عليها كلها، إلا إذا ضبطها أحد المكوّنات لأيقوناته، كما تفعل صفوف [درج التنقل](./navigation-drawer.md).

لا تعرض الأيقونة التي ليس لاسمها قاعدة أي رسم، ويبقى مكانها فارغًا. والصفحة التي تُفتح من ملف على الجهاز، دون خادم ويب، لا تعرض أي أيقونة أيضًا، لأن المتصفح لا يحمّل رسومها.

### React

جدول: خصائص Icon

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `name` | `IconName` | `true` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | `string` | `false` | — |
| `directional` | `boolean` | `false` | — |

يعرض المكوّن عنصر `span` واحدًا بالصنف `hw-icon`، ولا يقبل محتوى. وتصل الخصائص الأخرى، مثل `className` و`id` و`ref`، إلى عنصر `span`.

تسمّي الخاصية `label` الأيقونة وتجعلها صورة، ودونها يحمل عنصر `span` الخاصية `aria-hidden="true"`. وتسمّيها أيضًا `aria-label` أو `aria-labelledby`، وتتقدّم `aria-label` على `label`. والتسمية الفارغة كأنها لم تُكتب.

يقبل النوع `IconName` أيضًا كل سلسلة نصية أخرى، لأجل الأيقونات الخاصة بالتطبيق، فيجتاز الاسم المكتوب خطأً فحص الأنواع. وفي بيئة التطوير يظهر عنه تحذير في سجل رسائل المتصفح (console): تحذير واحد لكل اسم ليس له رسم، وتحذير واحد إذا لم تكن في الصفحة ورقة أنماط للأيقونات. ويبقى البناء الإنتاجي صامتًا. وتصدّر الحزمة أيضًا النوع `IconProps`.

### Vue

جدول: خصائص Icon وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `name` | prop | `IconName` | `true` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `directional` | prop | `boolean` | `false` | — |

يعرض المكوّن عنصر `span` واحدًا بالصنف `hw-icon`. وليس له منفذ، ولا يُرسل أي حدث. وتصل الخصائص الأخرى، مثل `class` و`id`، إلى عنصر `span`.

تسمّي الخاصية `label` الأيقونة وتجعلها صورة، ودونها يحمل عنصر `span` الخاصية `aria-hidden="true"`. وتسمّيها أيضًا `aria-label` أو `aria-labelledby`، وتتقدّم `aria-label` على `label`. والتسمية الفارغة كأنها لم تُكتب. والخاصية `directional` المكتوبة دون قيمة تعني `true`؛ فاكتب `:directional="false"` ليبقى السهم كما رُسم.

يقبل النوع `IconName` أيضًا كل سلسلة نصية أخرى، لأجل الأيقونات الخاصة بالتطبيق، فيجتاز الاسم المكتوب خطأً فحص الأنواع. وفي بيئة التطوير يظهر عنه تحذير في سجل رسائل المتصفح (console): تحذير واحد لكل اسم ليس له رسم، وتحذير واحد إذا لم تكن في الصفحة ورقة أنماط للأيقونات. ويبقى البناء الإنتاجي صامتًا.

### Angular

جدول: مُدخلات hw-icon ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `name` | input | `IconName` | `true` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | — |
| `label` | input | `string` | `false` | — |
| `directional` | input | `boolean` | `false` | — |

يُطبَّق `HwIconComponent` على `hw-icon`، والعنصر المضيف هو الأيقونة نفسها: فتقع `class` و`id` والخصائص الأخرى المكتوبة عليه على العنصر الذي تنسّقه ورقة الأنماط. ولا يقبل المكوّن محتوى. واجعل المحدِّد في قاعدة CSS الخاصة بالتطبيق `.hw-icon` لا `span.hw-icon`، لأن العنصر المضيف يحلّ محلّ عنصر `span`.

يسمّي المُدخل `label` الأيقونة ويجعلها صورة، ودونه يحمل العنصر المضيف `aria-hidden="true"`. وتسمّيها أيضًا `aria-label` أو `aria-labelledby` المكتوبة على العنصر المضيف، وتتقدّم `aria-label` على `label`. والتسمية الفارغة كأنها لم تُكتب. والمُدخل `directional` المكتوب دون قيمة يعني `true`؛ فاكتب `[directional]="false"` ليبقى السهم كما رُسم.

يقبل النوع `IconName` أيضًا كل سلسلة نصية أخرى، لأجل الأيقونات الخاصة بالتطبيق، فيجتاز الاسم المكتوب خطأً فحص الأنواع. وفي بيئة التطوير يظهر عنه تحذير في سجل رسائل المتصفح (console): تحذير واحد لكل اسم ليس له رسم، وتحذير واحد إذا لم تكن في الصفحة ورقة أنماط للأيقونات. ويبقى البناء الإنتاجي صامتًا.

## إمكانية الوصول

تتوقف حاجة الأيقونة إلى تسمية على النص المحيط بها.

- إذا كان بجانب الأيقونة نص يذكر المعنى نفسه، فلا تسمية لها. وهي تحمل `aria-hidden="true"`، ولا تقرأ التقنيات المساعدة إلا النص.
- إذا لم يكن بجانبها هذا النص، فلها تسمية. وهي تحمل `role="img"`، وتسميتها هي اسمها الميسّر.
- إذا كانت داخل زر أو رابط له نص، فلا تسمية لها. أما عنصر التحكم الذي لا يعرض نصًّا، فاكتب له تسمية خاصة به، كما في [زر الأيقونة](./icon-button.md)، واترك الأيقونة التي داخله دون تسمية.
- لا تستقبل الأيقونة التركيز، وليست عنصر تحكم. فضع الأيقونة التي يضغطها القارئ داخل زر أو رابط، فيكون حجمه هو حجم الهدف.
- لا يكفي لون الأيقونة وحده لبيان الحالة، بل يبيّنها النص الذي بجانب الأيقونة أو تسميتها.
- في وضع الألوان القسرية تأخذ الأيقونة لون النص في النظام، وتأخذ داخل الزر المعطَّل لون النص المعطَّل في النظام.

## الاتجاه والتوطين

ليس في مكوّن الأيقونة نص مدمج، ويكتب التطبيق التسمية بلغة الصفحة. ويتبع السهم أقرب خاصية `dir` تحيط به، فينعكس في منطقة لها `dir` خاصة بها حتى إن لم تتغيّر اللغة.

- تحتفظ أيقونات الحزم باتجاهها، ما عدا الأسهم الخمسة المذكورة أعلاه.
- ارسم ملف السهم الخاص بالتطبيق لصفحة تُقرأ من اليسار إلى اليمين، واضبط له `directional` إذا كان يعني التقدّم أو الرجوع.
- لا تضبط `directional` لأيقونة تدلّ على اتجاه النص، مثل `left-to-right-list-bullet`، ولا لشعار أو علم أو عنصر تحكم في الوسائط، مثل `play`.
- رمز الريال السعودي في المبلغ حرف من النص وليس أيقونة. أما الأيقونة `saudi-riyal` فللموضع الذي لا يمكن أن يحتوي على نص؛ وتصف [ملاحظات الريال السعودي](../saudi-riyal.md) الحالتين.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مكوّن الأيقونة بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- أيقونات الحزم، ما عدا `saudi-riyal`، ملفات من مجموعة Hugeicons Stroke Rounded أُخذت دون تغيير من نسخة واحدة مثبَّتة، كما تسجّل [ملاحظات الأيقونات](../nic-icons.md). ولا تثبت الملاحظات تطابقًا مرئيًا مع مكتبة الأيقونات في كود المنصات.
- تربط الملاحظات نفسها المقاسات 14px و20px و24px بورقة أنماط الويب المزوَّدة، وتسجّل المقاسين الأكبر في تلك الورقة، وهما 30px و48px.
- تطلب الصفوف من 20 إلى 24 في [مراجعة قائمة التحقق](../dga-checklist-review.md) أيقونات من مكتبة كود المنصات دون تغيير، وقصر ألوان الحالة على رسائل الحالة، والأيقونة المميزة لما زاد على 24px، وطلبًا لكل أيقونة تصمّمها المنصة بنفسها. وتعطي المراجعة هذه الصفوف التقييم «مغطّى مع حدود»: فلم يثبت أن أيقونات الحزم هي نفسها أيقونات تلك المكتبة.
