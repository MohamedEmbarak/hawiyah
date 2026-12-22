---
source:
  summary: 57f4ac18e1b5
  example: 5a970c620204
  variants-and-states: 2c51cd884a26
  api: df03bfbf0bd1
  accessibility: 06c42d130be5
  rtl-and-localisation: e84147998fae
  platforms-code-reference: 8e1ca74f634d
---
# حقول التاريخ

تطلب حقول التاريخ تاريخًا يعرفه القارئ، مثل تاريخ الميلاد، في ثلاثة عناصر إدخال نصية لليوم والشهر والسنة، لكل منها تسمية. والقيمة تاريخ ميلادي واحد بصيغة ISO، حتى عندما يكتب القارئ تاريخًا هجريًا.

## مثال

استخدم حقول التاريخ لتاريخ يتذكره القارئ أو ينقله من وثيقة. أما التاريخ الذي يبحث عنه القارئ في تقويم، مثل الموعد، فاستخدم له المكوّن [اختيار تاريخ](./date-picker.md).

للمجموعة تسمية ظاهرة، ولكل عنصر إدخال تسميته. ويعرض النص الإرشادي تاريخًا كما يُكتب؛ ويبيّن اليوم الأكبر من 12 أي الأرقام هو اليوم. ويبقى ما يكتبه القارئ ظاهرًا ما دام ليس تاريخًا صحيحًا، وتكون القيمة عندئذ فارغة. والتاريخ الناقص، أو الذي لا وجود له، يمنع إرسال النموذج وإن كان التاريخ اختياريًا.

تُرسل `name` التاريخ بصيغة ISO مع النموذج. وتخصّص قيمة الإكمال التلقائي bday عناصر الإدخال لتاريخ الميلاد المحفوظ في المتصفح. ويتحقق المكوّن من وجود التاريخ ومن وقوعه ضمن حدوده. وكل قاعدة أخرى، مثل الحد الأدنى للعمر، من مسؤولية التطبيق، ويتحقق الخادم مرة أخرى من التاريخ المُرسَل.

```html live example=basic static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="basic-birth" data-hw="date-fields" data-hw-name="birth-date" data-hw-autocomplete="bday" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 1990." aria-describedby="basic-birth-hint">
  <legend class="hw-label">تاريخ الميلاد</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="basic-birth-hint">مثال: 27 3 1990.</p>
</fieldset>
```

```tsx live example=basic
<DateFields
  label="تاريخ الميلاد"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="birth-date"
  autoComplete="bday"
  hint="مثال: 27 3 1990."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 1990."
/>
```

```vue live example=basic
<DateFields
  label="تاريخ الميلاد"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="birth-date"
  autocomplete="bday"
  hint="مثال: 27 3 1990."
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 1990."
/>
```

```ts live example=basic framework=angular
template: `<hw-date-fields
  label="تاريخ الميلاد"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="birth-date"
  autocomplete="bday"
  hint="مثال: 27 3 1990."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 1990."
/>`
```

## الأشكال والحالات

### تاريخ مطلوب ضمن حدود

تمنع المجموعة المطلوبة الإرسال وهي فارغة، وتعرض نص `requiredMessage`. و`min` و`max` تاريخان ميلاديان بصيغة ISO، وكلاهما مقبول. ويُبلَّغ عن التاريخ الواقع خارجهما بنص `invalidMessage`، ولذلك يذكر هذا النص الحدّين. ويحسب التطبيق الحدّ الذي يعتمد على تاريخ اليوم.

```html live example=limits static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="limits-expiry" data-hw="date-fields" data-hw-name="passport-expiry" data-hw-required="true" data-hw-min="2027-01-01" data-hw-max="2036-12-31" data-hw-required-message="أدخل تاريخ انتهاء جواز السفر." data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا من 1 يناير 2027 إلى 31 ديسمبر 2036." aria-describedby="limits-expiry-hint">
  <legend class="hw-label">تاريخ انتهاء جواز السفر<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="limits-expiry-hint">مثال: 27 3 2030.</p>
</fieldset>
```

```tsx live example=limits
<DateFields
  label="تاريخ انتهاء جواز السفر"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="passport-expiry"
  required
  min="2027-01-01"
  max="2036-12-31"
  hint="مثال: 27 3 2030."
  requiredMessage="أدخل تاريخ انتهاء جواز السفر."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا من 1 يناير 2027 إلى 31 ديسمبر 2036."
/>
```

```vue live example=limits
<DateFields
  label="تاريخ انتهاء جواز السفر"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="passport-expiry"
  required
  min="2027-01-01"
  max="2036-12-31"
  hint="مثال: 27 3 2030."
  required-message="أدخل تاريخ انتهاء جواز السفر."
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا صحيحًا من 1 يناير 2027 إلى 31 ديسمبر 2036."
/>
```

```ts live example=limits framework=angular
template: `<hw-date-fields
  label="تاريخ انتهاء جواز السفر"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="passport-expiry"
  [required]="true"
  min="2027-01-01"
  max="2036-12-31"
  hint="مثال: 27 3 2030."
  requiredMessage="أدخل تاريخ انتهاء جواز السفر."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا من 1 يناير 2027 إلى 31 ديسمبر 2036."
/>`
```

### تاريخ هجري

عند ضبط `calendar` على `islamic-umalqura` يكتب القارئ تاريخًا بتقويم أم القرى، وتكون القيمة التاريخ الميلادي لليوم نفسه بصيغة ISO. ويغطي التقويم السنوات من 1343 إلى 1500، وإذا كتب القارئ سنة خارجها عُرض نص `unsupportedMessage`، وهو مطلوب مع هذا التقويم. والتطبيق الذي يتيح التقويمين يغيّر `calendar`: فتُعاد كتابة التاريخ الصحيح بالتقويم الآخر، وتبقى القيمة كما هي.

لا أثر للقيمة bday في هذا التقويم، لأن المتصفح يحفظ تاريخ الميلاد بالتقويم الميلادي.

```html live example=hijri static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="hijri-issue" data-hw="date-fields" data-hw-name="issue-date" data-hw-calendar="islamic-umalqura" data-hw-value="2024-03-25" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا هجريًا صحيحًا، مثل 27 9 1446." data-hw-unsupported-message="أدخل سنة هجرية من 1343 إلى 1500." aria-describedby="hijri-issue-hint">
  <legend class="hw-label">تاريخ الإصدار</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="hijri-issue-hint">تاريخ هجري، مثل 27 9 1446.</p>
</fieldset>
```

```tsx live example=hijri
<DateFields
  label="تاريخ الإصدار"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="issue-date"
  calendar="islamic-umalqura"
  defaultValue="2024-03-25"
  hint="تاريخ هجري، مثل 27 9 1446."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا هجريًا صحيحًا، مثل 27 9 1446."
  unsupportedMessage="أدخل سنة هجرية من 1343 إلى 1500."
/>
```

```vue live example=hijri
<DateFields
  label="تاريخ الإصدار"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="issue-date"
  calendar="islamic-umalqura"
  default-value="2024-03-25"
  hint="تاريخ هجري، مثل 27 9 1446."
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا هجريًا صحيحًا، مثل 27 9 1446."
  unsupported-message="أدخل سنة هجرية من 1343 إلى 1500."
/>
```

```ts live example=hijri framework=angular
template: `<hw-date-fields
  label="تاريخ الإصدار"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="issue-date"
  calendar="islamic-umalqura"
  value="2024-03-25"
  hint="تاريخ هجري، مثل 27 9 1446."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا هجريًا صحيحًا، مثل 27 9 1446."
  unsupportedMessage="أدخل سنة هجرية من 1343 إلى 1500."
/>`
```

### خطأ من التطبيق

تعرض `error` نتيجة قاعدة لا يستطيع التحقق منها إلا التطبيق. وتحلّ محلّ رسالة المكوّن، وتُعلَّم بها المجموعة كلها، لأن المكوّن لا يعرف عنصر الإدخال المقصود. ويبقى الخطأ ظاهرًا إلى أن يزيله التطبيق.

```html live example=error static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="error-expiry" data-hw="date-fields" data-hw-name="passport-expiry" data-hw-value="2026-03-10" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2030." aria-invalid="true" aria-describedby="error-expiry-error">
  <legend class="hw-label">تاريخ انتهاء جواز السفر</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-error" id="error-expiry-error">يجب أن يكون جواز السفر ساريًا حتى نهاية الزيارة.</p>
</fieldset>
```

```tsx live example=error
<DateFields
  label="تاريخ انتهاء جواز السفر"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="passport-expiry"
  defaultValue="2026-03-10"
  error="يجب أن يكون جواز السفر ساريًا حتى نهاية الزيارة."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2030."
/>
```

```vue live example=error
<DateFields
  label="تاريخ انتهاء جواز السفر"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="passport-expiry"
  default-value="2026-03-10"
  error="يجب أن يكون جواز السفر ساريًا حتى نهاية الزيارة."
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2030."
/>
```

```ts live example=error framework=angular
template: `<hw-date-fields
  label="تاريخ انتهاء جواز السفر"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="passport-expiry"
  value="2026-03-10"
  error="يجب أن يكون جواز السفر ساريًا حتى نهاية الزيارة."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2030."
/>`
```

### مجموعة مخصّصة للقراءة فقط

تبقى المجموعة المخصّصة للقراءة فقط في ترتيب التنقل بالمفتاح Tab ويُرسَل تاريخها، فيستطيع القارئ قراءته ونسخه. وينطبق `min` و`max` على التاريخ الذي يكتبه القارئ، لا على تاريخ مجموعة مخصّصة للقراءة فقط.

```html live example=readonly static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="readonly-approval" data-hw="date-fields" data-hw-name="approval-date" data-hw-value="2026-01-15" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026.">
  <legend class="hw-label">تاريخ الموافقة</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day" readonly></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month" readonly></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year" readonly></label>
  </div>
</fieldset>
```

```tsx live example=readonly
<DateFields
  label="تاريخ الموافقة"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="approval-date"
  defaultValue="2026-01-15"
  readOnly
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>
```

```vue live example=readonly
<DateFields
  label="تاريخ الموافقة"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="approval-date"
  default-value="2026-01-15"
  readonly
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>
```

```ts live example=readonly framework=angular
template: `<hw-date-fields
  label="تاريخ الموافقة"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="approval-date"
  value="2026-01-15"
  [readOnly]="true"
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>`
```

### مجموعة معطَّلة

تعطّل الخاصية `disabled` عنصر `fieldset` الأصلي: فتخرج عناصر الإدخال من ترتيب التنقل بالمفتاح Tab ولا يُرسَل أي تاريخ. ويبيّن النص الإرشادي متى يمكن إدخال التاريخ.

```html live example=disabled static differences=date-fields-adapter-attributes
<fieldset class="hw-field hw-date-fields" id="disabled-entry" data-hw="date-fields" data-hw-name="entry-date" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026." aria-describedby="disabled-entry-hint" disabled>
  <legend class="hw-label">تاريخ الدخول</legend>
  <div class="hw-date-fields-inputs">
    <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
    <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
    <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
  </div>
  <p class="hw-hint" id="disabled-entry-hint">يُتاح بعد إصدار التأشيرة.</p>
</fieldset>
```

```tsx live example=disabled
<DateFields
  label="تاريخ الدخول"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="entry-date"
  disabled
  hint="يُتاح بعد إصدار التأشيرة."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>
```

```vue live example=disabled
<DateFields
  label="تاريخ الدخول"
  day-label="اليوم"
  month-label="الشهر"
  year-label="السنة"
  name="entry-date"
  disabled
  hint="يُتاح بعد إصدار التأشيرة."
  incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>
```

```ts live example=disabled framework=angular
template: `<hw-date-fields
  label="تاريخ الدخول"
  dayLabel="اليوم"
  monthLabel="الشهر"
  yearLabel="السنة"
  name="entry-date"
  [disabled]="true"
  hint="يُتاح بعد إصدار التأشيرة."
  incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
  invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
/>`
```

### تسمية مخفية

تُخفي `labelHidden` التسمية بصريًا عندما يسأل عنوان قبلها عن التاريخ. وتبقى التسمية الاسمَ الميسّر للمجموعة.

```html live example=label-hidden static differences=date-fields-adapter-attributes
<div class="hw-stack">
  <h3>متى يسافر مقدّم الطلب؟</h3>
  <fieldset class="hw-field hw-date-fields" id="label-hidden-travel" data-hw="date-fields" data-hw-name="travel-date" data-hw-incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام." data-hw-invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026." aria-describedby="label-hidden-travel-hint">
    <legend class="hw-label hw-sr-only">تاريخ السفر</legend>
    <div class="hw-date-fields-inputs">
      <label class="hw-date-fields-part" data-part="day"><span class="hw-label">اليوم</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="day"></label>
      <label class="hw-date-fields-part" data-part="month"><span class="hw-label">الشهر</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="month"></label>
      <label class="hw-date-fields-part" data-part="year"><span class="hw-label">السنة</span><input class="hw-input" type="text" inputmode="numeric" data-hw-part="year"></label>
    </div>
    <p class="hw-hint" id="label-hidden-travel-hint">مثال: 27 3 2026.</p>
  </fieldset>
</div>
```

```tsx live example=label-hidden
<div className="hw-stack">
  <h3>متى يسافر مقدّم الطلب؟</h3>
  <DateFields
    label="تاريخ السفر"
    dayLabel="اليوم"
    monthLabel="الشهر"
    yearLabel="السنة"
    labelHidden
    name="travel-date"
    hint="مثال: 27 3 2026."
    incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
    invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
  />
</div>
```

```vue live example=label-hidden
<div class="hw-stack">
  <h3>متى يسافر مقدّم الطلب؟</h3>
  <DateFields
    label="تاريخ السفر"
    day-label="اليوم"
    month-label="الشهر"
    year-label="السنة"
    label-hidden
    name="travel-date"
    hint="مثال: 27 3 2026."
    incomplete-message="أدخل اليوم والشهر، والسنة بأربعة أرقام."
    invalid-message="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
  />
</div>
```

```ts live example=label-hidden framework=angular
template: `<div class="hw-stack">
  <h3>متى يسافر مقدّم الطلب؟</h3>
  <hw-date-fields
    label="تاريخ السفر"
    dayLabel="اليوم"
    monthLabel="الشهر"
    yearLabel="السنة"
    [labelHidden]="true"
    name="travel-date"
    hint="مثال: 27 3 2026."
    incompleteMessage="أدخل اليوم والشهر، والسنة بأربعة أرقام."
    invalidMessage="أدخل تاريخًا صحيحًا، مثل 27 3 2026."
  />
</div>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createDateFields

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `calendar` | `'gregory' \| 'islamic-umalqura'` | `false` | — |
| `min` | `string` | `false` | — |
| `max` | `string` | `false` | — |
| `name` | `string` | `false` | — |
| `required` | `boolean` | `false` | — |
| `autocomplete` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `dayLabel` | `string` | `false` | — |
| `monthLabel` | `string` | `false` | — |
| `yearLabel` | `string` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `incompleteMessage` | `string` | `false` | — |
| `invalidMessage` | `string` | `false` | — |
| `unsupportedMessage` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

تهيّئ الدالة `createDateFields(root, options)` عنصر `fieldset` فيه ثلاثة عناصر إدخال تحمل الخاصية `data-hw-part`، وقيمتها day أو month أو year؛ وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="date-fields"`. ويوفّر الترميز عنصر `legend`، وتسمية كل عنصر إدخال، وعلامة المجموعة المطلوبة، والنص الإرشادي الذي يُكتب معرّفه في الخاصية `aria-describedby` لعنصر `fieldset`. وتحمل كل تسمية اسم عنصر إدخالها في `data-part`، وبه تجعل ورقة الأنماط السنة أعرض.

يمكن كتابة كل خيار سوى `onValueChange` على عنصر `fieldset` أيضًا بالصيغة `data-hw-<name>`، ويُكتب الاسم فيها بأحرف صغيرة تفصل بين كلماته شرطات، كما في الأمثلة؛ والخيار المُمرَّر إلى الدالة المُنشئة هو الغالب. و`calendar` هو `gregory` ما لم يُضبط. وتُقرأ `value` بعد الخيار من `data-hw-value` ثم من نصوص عناصر الإدخال، وتُقرأ `required` أيضًا من الخاصية الأصلية لعنصر إدخال. ولا تسمّي `label` و`dayLabel` و`monthLabel` و`yearLabel` المجموعة أو عنصر الإدخال إلا إذا لم يسمِّه الترميز. وفي المجموعة المخصّصة للقراءة فقط تحمل عناصر الإدخال الثلاثة الخاصية `readonly`، وفي المجموعة المعطَّلة يحمل عنصر `fieldset` الخاصية `disabled`. وتضبط الخاصيتان `data-size` و`data-variant` على عنصر `fieldset` حجم عناصر الإدخال الثلاثة (`sm` أو `md` أو `lg`) ومظهرها (`outline` أو `filled`)؛ ودونهما تكون المجموعة بالحجم المتوسط وبالمظهر ذي الإطار.

تضيف `name` بعد صف عناصر الإدخال عنصر إدخال مخفيًا يحمل التاريخ بصيغة ISO؛ ولا تحتاج عناصر الإدخال الثلاثة إلى اسم خاص بها. وتُكتب الرسالة في عنصر من المجموعة يحمل الخاصية `data-hw-error`، وإلا ففي فقرة جديدة بعد النص الإرشادي. وما دامت في المجموعة فقرة بالصنف `hw-error` فيها نص من التطبيق، لا يكتب المتحكم رسالة. ويزيل المتحكم الخاصية `maxlength` من عناصر الإدخال، لأن المتصفح يقتطع بها النص الملصق قبل إزالة مسافاته.

يُرسل المتحكم الحدث `hw:change` على الجذر ومعه التاريخ بصيغة ISO في `detail.value`، ويتلقّى `onValueChange` التاريخ نفسه. ويُرجع المتحكم `value` و`calendar` و`setValue(value)` و`setCalendar(calendar)` و`destroy()`. ولا تُبلِّغ `setValue` عن القيمة المُمرَّرة إليها. وتعيد `setCalendar` كتابة التاريخ الصحيح بالتقويم الجديد، ولا تُبلِّغ إلا عن قيمة تتغيّر بتغيّره. ويتابع المتحكم ما يتغيّر لاحقًا من `disabled` و`data-hw-calendar` و`data-hw-min` و`data-hw-max` على الجذر، ومن `disabled` و`form` و`readonly` على عنصر إدخال اليوم. وتعيد `destroy()` الترميز إلى ما كان عليه.

### React

جدول: خصائص DateFields

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |
| `labelHidden` | `boolean` | `false` | `false` |
| `dayLabel` | `string` | `true` | — |
| `monthLabel` | `string` | `true` | — |
| `yearLabel` | `string` | `true` | — |
| `min` | `string` | `false` | — |
| `max` | `string` | `false` | — |
| `name` | `string` | `false` | — |
| `form` | `string` | `false` | — |
| `readOnly` | `boolean` | `false` | — |
| `autoComplete` | `string` | `false` | — |
| `incompleteMessage` | `string` | `true` | — |
| `invalidMessage` | `string` | `true` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `required` | `boolean` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `calendar` | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `unsupportedMessage` | `string` | `false` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | `'outline' \| 'filled'` | `false` | `'outline'` |

تحمل DateFields سلسلة نصية لتاريخ بصيغة ISO. مرّر `value` مع `onValueChange` لمجموعة متحكَّم فيها، أو `defaultValue` لمجموعة غير متحكَّم فيها. ويتلقّى `onValueChange` السلسلة النصية الفارغة حالما لا تعود النصوص تاريخًا صحيحًا، ولا يُستدعى لقيمة يضبطها التطبيق.

تُعرض `label` في عنصر `legend`. وهي مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` المجموعة. ويسمّي المكوّن [حقل](./field.md) المحيط بها المجموعةَ أيضًا؛ غير أن النوع يظل يطلب الخاصية، فاكتب عندئذ `label={undefined}`. ويطلب النوع أيضًا `requiredMessage` مع `required`، و`unsupportedMessage` مع تقويم أم القرى. و`label` و`hint` و`error` محتوى قابل للعرض.

تصل الخصائص الأخرى لعنصر `fieldset` الأصلي، مثل `id` و`className` و`disabled`، ومعها المرجع `ref`، إلى عنصر `fieldset`. ومعرّف كل عنصر إدخال هو معرّف المجموعة تتبعه شرطة ثم day أو month أو year.

### Vue

جدول: خصائص DateFields وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `labelHidden` | prop | `boolean` | `false` | `false` |
| `dayLabel` | prop | `string` | `true` | — |
| `monthLabel` | prop | `string` | `true` | — |
| `yearLabel` | prop | `string` | `true` | — |
| `calendar` | prop | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `min` | prop | `string` | `false` | — |
| `max` | prop | `string` | `false` | — |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `autocomplete` | prop | `string` | `false` | — |
| `requiredMessage` | prop | `string` | `false` | — |
| `incompleteMessage` | prop | `string` | `true` | — |
| `invalidMessage` | prop | `string` | `true` | — |
| `unsupportedMessage` | prop | `string` | `false` | — |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | prop | `'outline' \| 'filled'` | `false` | `'outline'` |

يربط `v-model` السلسلة النصية للتاريخ بصيغة ISO، وتضبط الخاصية `defaultValue` القيمة الأولية لمجموعة غير متحكَّم فيها. و`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` أو المكوّن [حقل](./field.md) المحيط بها المجموعةَ. و`requiredMessage` مطلوبة مع `required`، و`unsupportedMessage` مع تقويم أم القرى.

تصل الخصائص مثل `id` و`class` إلى عنصر `fieldset`. ولا يعرض المكوّن أي منفذ. ويتيح مرجع القالب `element`، وهو عنصر `fieldset`، و`focus()`، وهي تنقل التركيز إلى اليوم.

### Angular

جدول: مُدخلات hw-date-fields ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `controlId` | input | `string \| null \| undefined` | `false` | — |
| `label` | input | `string` | `false` | `''` |
| `name` | input | `string` | `false` | `''` |
| `hint` | input | `string` | `false` | `''` |
| `error` | input | `string` | `false` | `''` |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `aria-invalid` | input | `boolean` | `false` | `false` |
| `form` | input | `string \| null` | `false` | `null` |
| `required` | input | `boolean` | `false` | — |
| `disabled` | input | `boolean` | `false` | `false` |
| `value` | input | `string` | `false` | `''` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `dayLabel` | input | `string` | `true` | — |
| `monthLabel` | input | `string` | `true` | — |
| `yearLabel` | input | `string` | `true` | — |
| `calendar` | input | `'gregory' \| 'islamic-umalqura'` | `false` | `'gregory'` |
| `min` | input | `string` | `false` | `''` |
| `max` | input | `string` | `false` | `''` |
| `autocomplete` | input | `string` | `false` | `''` |
| `requiredMessage` | input | `string` | `false` | `''` |
| `incompleteMessage` | input | `string` | `true` | — |
| `invalidMessage` | input | `string` | `true` | — |
| `unsupportedMessage` | input | `string` | `false` | `''` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | input | `'outline' \| 'filled'` | `false` | `'outline'` |

يحمل `HwDateFieldsComponent` (`hw-date-fields`) السلسلة النصية للتاريخ بصيغة ISO. اربط `[(value)]` ربطًا ثنائي الاتجاه، أو استخدم المكوّن عنصرَ تحكم في النموذج مع `ngModel` أو `formControl`. والمُدخل `label` مطلوب ما لم تسمِّ `aria-label` أو `aria-labelledby` أو عنصر `hw-field` محيط المجموعةَ. والمُدخل `requiredMessage` مطلوب مع `required`، و`unsupportedMessage` مع تقويم أم القرى. ويضبط `controlId` معرّف عنصر `fieldset`.

يُرسَل `focused` و`blurred` عندما يدخل التركيز المجموعة وعندما يغادرها، لا عندما ينتقل بين عناصر إدخالها. وتنقل `focus()` التركيز إلى اليوم.

يتحقق المكوّن أيضًا من صحة عنصر التحكم الخاص به في النموذج. ويعطي أحد أربعة أخطاء، ولا يعطي أي خطأ ما دام عنصر التحكم معطَّلًا أو مخصّصًا للقراءة فقط. وهذه هي الأخطاء بترتيب ورودها في الشيفرة التالية:

1. المجموعة المطلوبة فارغة.
2. أحد عناصر الإدخال فارغ، أو في السنة أقل من أربعة أرقام.
3. لا وجود لهذا التاريخ، أو يقع خارج `min` و`max`.
4. يقع التاريخ خارج تقويم أم القرى، ويحمل الخطأ أول أيام هذا التقويم وآخرها.

يسمّي الخطآن الثاني والثالث عنصر الإدخال الذي ينبغي تصحيحه. وتحمل الأخطاء كلها سوى الأول نصوص عناصر الإدخال الثلاثة، أو قيمة التطبيق عندما لا تستطيع عناصر الإدخال عرضها.

```ts title="control.errors"
{ required: true }

{ dateIncomplete: { part: 'year', actual: { day: '27', month: '3', year: '19' } } }

{ calendarDate: { part: 'day', actual: { day: '30', month: '2', year: '1990' },
    min: '', max: '' } }

{ calendarUnsupported: { calendar: 'islamic-umalqura', min: '1924-08-01', max: '2077-11-16',
    actual: { day: '1', month: '1', year: '1342' } } }
```

## إمكانية الوصول

المجموعة عنصر `fieldset` أصلي يسمّيه عنصر `legend` الذي فيه، ولكل عنصر إدخال تسمية ظاهرة تسمّيه. ويصف النص الإرشادي والخطأ المجموعة عبر الخاصية `aria-describedby`. ولا يكتب المكوّن نصًا نائبًا، فمكان مثال التاريخ هو النص الإرشادي.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: حقول التاريخ

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى اليوم، ثم إلى الشهر، ثم إلى السنة، ثم إلى خارج المجموعة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز في المجموعة بالترتيب المعاكس. |

- لا ينتقل التركيز إلى عنصر الإدخال التالي من تلقاء نفسه، فيستطيع القارئ تصحيح رقم في أي عنصر إدخال. والمفاتيح الأخرى هي مفاتيح عنصر الإدخال النصي الأصلي.
- تظهر الرسالة عندما يغادر التركيز المجموعة، أو بعد إرسال فاشل؛ ولا يُبلَّغ عن المجموعة المطلوبة الفارغة إلا بعد إرسال فاشل. أما قيمة التطبيق التي لا تستطيع عناصر الإدخال عرضها، مثل تاريخ خارج تقويم أم القرى، فيُبلَّغ عنها في الحال، لأن ثلاثة عناصر إدخال فارغة تُخفيها. وعندما تنقل نقرةٌ التركيز إلى خارج المجموعة، تنتظر الرسالة انتهاء النقرة، فلا يتحرك عنصر التحكم الذي تحت المؤشر.
- الرسالة فقرة تحمل `role="alert"`، وهي أيضًا رسالة التحقق الأصلية لعنصر الإدخال الذي ينبغي تصحيحه. ولا يحمل `aria-invalid="true"` إلا هذا العنصر. وبعد إرسال فاشل ينقل المتصفح التركيز إليه عندما يكون أول عنصر تحكم غير صالح في النموذج.
- يُعلِّم خطأ التطبيق عنصر `fieldset` بالخاصية `aria-invalid="true"`، وليس له دور. وعندما يرفض الخادم تاريخًا، ينقل التطبيق التركيز إلى اليوم أو إلى ملخص للأخطاء.
- تعرض المجموعة المطلوبة علامة واحدة بعد تسميتها، وتكتب `aria-required` على عناصر الإدخال. ولا تُكتب الخاصية الأصلية، لأن المتصفح يسأل بها عن كل عنصر إدخال على حدة.
- ينقل النقر على تسمية المكوّن [حقل](./field.md) المحيط بالمجموعة التركيز إلى اليوم. واكتب النص الإرشادي على حقول التاريخ لا على الحقل المحيط بها، فيقع فوق رسالة المكوّن.
- تقع عناصر الإدخال الثلاثة في صف واحد في صفحة عرضها 320 بكسل، وفي بطاقة ضيقة أيضًا. وعند تكبير النص ينتقل بعضها إلى صف تالٍ، فيبقى كل نص مقروءًا.

## الاتجاه والتوطين

ليس في حقول التاريخ نص مدمج: يكتب التطبيق كل تسمية ونص إرشادي ورسالة بلغة الصفحة. والترتيب هو اليوم ثم الشهر ثم السنة في اللغتين. ويتبع الصف اتجاه الصفحة، فيقع اليوم في اليمين في الصفحة العربية، بينما تُكتب الأرقام داخل كل عنصر إدخال من اليسار إلى اليمين.

- تُقبل الأرقام الهندية العربية والأرقام الفارسية، وتتحوّل إلى أرقام لاتينية في أثناء كتابتها. وتُزال المسافات وعلامات الاتجاه من النص الملصق؛ ويبقى كل محرف آخر ظاهرًا ليصحّحه القارئ.
- لا يعتمد التقويم على اللغة: تستطيع صفحة عربية أن تطلب تاريخًا ميلاديًا، وتستطيع صفحة إنجليزية أن تطلب تاريخًا هجريًا. ويذكر النص الإرشادي التقويم عندما يُحتمل أن يتوقع القارئ التقويم الآخر.
- `value` و`min` و`max` تواريخ ميلادية بصيغة ISO في التقويمين كليهما، دون وقت ودون منطقة زمنية.
- يغطي جدول أم القرى المثبَّت المدة من `1924-08-01` إلى `2077-11-16` (من 1343 إلى 1500 هـ). ولا يمكن إدخال تاريخ خارج هذه المدة إلا بالتقويم الميلادي.
- يُعزل تاريخ ISO داخل رسالة المكوّن باتجاه من اليسار إلى اليمين، فلا يغيّر النص العربي ترتيب أجزائه. أما نص `error` فيُعرض كما يعطيه التطبيق.
- يخزّن التطبيق التاريخ بصيغة ISO. وعندما تذكر الوثيقة تاريخًا هجريًا، يخزّن ذلك التاريخ أيضًا كما صدر، ولا يضع مكانه تاريخًا محسوبًا.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط حقول التاريخ بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تستخدم عناصر الإدخال الثلاثة وتسمياتها والنص الإرشادي والخطأ عناصر التحكم في النماذج التي تربطها [ملاحظات حقول الإدخال](../nic-inputs.md) بورقة أنماط كود المنصات المزوَّدة، مع درجة الثقة في كل ربط. أما طلب التاريخ المعروف في ثلاثة عناصر إدخال فقرار من هوية.
- لا يأخذ الخط السفلي لعنصر الإدخال لون النجاح إلا عندما يصبح التاريخ كله صحيحًا، ولا لون الخطأ إلا مع الرسالة؛ وهذا تكييف تصفه [ملاحظات ألوان التحقق](../input-validation-colors.md).
- تصف [ملاحظة موثوقية التقاويم](../date-calendars.md) مرجع أم القرى المثبَّت، ونطاقه المدعوم، وحدود مصادره، وتوصي بحفظ التاريخ في سجل الهوية كما صدر.
