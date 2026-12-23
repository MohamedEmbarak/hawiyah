---
source:
  summary: e63aee1e245c
  example: 1068f5014b09
  variants-and-states: 84440306c169
  api: b2139c9734dc
  accessibility: c799d590dff8
  rtl-and-localisation: 596141c6e821
  platforms-code-reference: a04b62a8c3d3
---
# مجموعة أزرار اختيار

تطلب مجموعة أزرار الاختيار اختيارًا واحدًا من قائمة خيارات ظاهرة. وتعرض أزرار اختيار أصلية داخل عنصر `fieldset` يذكر عنصر `legend` فيه السؤال، ويمكن أن يكون لكل خيار وصف.

## مثال

استخدم مجموعة أزرار الاختيار لخيارات قليلة يقارن القارئ بينها قبل أن يختار أحدها. وللقائمة الطويلة استخدم [قائمة الاختيار](./select.md)، أو المكوّن [اختيار قابل للبحث](./combobox.md) عندما يفيد البحث. وتعرض [مجموعة التبديل](./toggle-group.md) خيارين أو ثلاثة، تسمية كل منها كلمة أو كلمتان، أجزاءً متصلة. ولأكثر من اختيار واحد استخدم [مجموعة مربعات الاختيار](./checkbox-group.md). أما [الخيار الواحد](./radio.md) فزر اختيار منفرد، لتخطيط يكتبه التطبيق بنفسه.

تطرح التسمية السؤال، وكل خيار إجابة واحدة. وقيمة المجموعة هي `value` الخيار المحدَّد، أو السلسلة النصية الفارغة إذا لم يُحدَّد خيار. ويُرسلها النموذج بالاسم المكتوب في `name`، ولا يُرسل شيئًا عن مجموعة ليس فيها اختيار.

يستطيع القارئ أن يغيّر اختياره، ولا يستطيع أن يلغيه، ولذلك تضمّ خيارات السؤال الاختياري إجابة مثل «لا يوجد تفضيل».

```html live example=basic static
<fieldset class="hw-field hw-radio-group" id="basic-delivery" data-hw="radio-group" data-orientation="vertical" aria-describedby="basic-delivery-hint">
  <legend class="hw-label">كيف تفضّل استلام الوثيقة؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="basic-delivery-0"><input class="hw-radio" id="basic-delivery-0" name="delivery" type="radio" value="wallet">في المحفظة الرقمية</label>
    <label class="hw-choice" for="basic-delivery-1"><input class="hw-radio" id="basic-delivery-1" name="delivery" type="radio" value="post">بالبريد</label>
    <label class="hw-choice" for="basic-delivery-2"><input class="hw-radio" id="basic-delivery-2" name="delivery" type="radio" value="branch">من أحد الفروع</label>
  </div>
  <p class="hw-hint" id="basic-delivery-hint">يمكنك تغيير اختيارك قبل طباعة الوثيقة.</p>
</fieldset>
```

```tsx live example=basic
<RadioGroup
  label="كيف تفضّل استلام الوثيقة؟"
  name="delivery"
  hint="يمكنك تغيير اختيارك قبل طباعة الوثيقة."
  options={[
    { value: 'wallet', label: 'في المحفظة الرقمية' },
    { value: 'post', label: 'بالبريد' },
    { value: 'branch', label: 'من أحد الفروع' },
  ]}
/>
```

```vue live example=basic
<RadioGroup
  label="كيف تفضّل استلام الوثيقة؟"
  name="delivery"
  hint="يمكنك تغيير اختيارك قبل طباعة الوثيقة."
  :options="[
    { value: 'wallet', label: 'في المحفظة الرقمية' },
    { value: 'post', label: 'بالبريد' },
    { value: 'branch', label: 'من أحد الفروع' },
  ]"
/>
```

```ts live example=basic framework=angular
template: `<hw-radio-group
  label="كيف تفضّل استلام الوثيقة؟"
  name="delivery"
  hint="يمكنك تغيير اختيارك قبل طباعة الوثيقة."
  [options]="[
    { value: 'wallet', label: 'في المحفظة الرقمية' },
    { value: 'post', label: 'بالبريد' },
    { value: 'branch', label: 'من أحد الفروع' },
  ]"
/>`
```

## الأشكال والحالات

### أوصاف الخيارات

يشرح `description` الخيار في سطر ثانٍ. وتبقى التسمية اسم الخيار، وتربط الخاصية `aria-describedby` الوصف به.

الخيار الذي يحمل `disabled` لا يمكن اختياره. ولا يتلقى التركيز، ونصه خافت، ولذلك يذكر النص الإرشادي للمجموعة السبب.

```html live example=descriptions static
<fieldset class="hw-field hw-radio-group" id="descriptions-speed" data-hw="radio-group" data-orientation="vertical" aria-describedby="descriptions-speed-hint">
  <legend class="hw-label">متى تحتاج إلى الوثيقة؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="descriptions-speed-0">
      <input class="hw-radio" id="descriptions-speed-0" name="speed" type="radio" value="standard" aria-labelledby="descriptions-speed-0-label" aria-describedby="descriptions-speed-0-description">
      <span id="descriptions-speed-0-label">عادي</span><span class="hw-choice-description" id="descriptions-speed-0-description">تجهز الوثيقة خلال خمسة أيام عمل.</span>
    </label>
    <label class="hw-choice" for="descriptions-speed-1">
      <input class="hw-radio" id="descriptions-speed-1" name="speed" type="radio" value="express" aria-labelledby="descriptions-speed-1-label" aria-describedby="descriptions-speed-1-description">
      <span id="descriptions-speed-1-label">مستعجل</span><span class="hw-choice-description" id="descriptions-speed-1-description">تجهز الوثيقة في يوم العمل التالي، برسوم إضافية.</span>
    </label>
    <label class="hw-choice" for="descriptions-speed-2">
      <input class="hw-radio" id="descriptions-speed-2" name="speed" type="radio" value="same-day" aria-labelledby="descriptions-speed-2-label" aria-describedby="descriptions-speed-2-description" disabled>
      <span id="descriptions-speed-2-label">في اليوم نفسه</span><span class="hw-choice-description" id="descriptions-speed-2-description">تجهز الوثيقة اليوم، برسوم أعلى.</span>
    </label>
  </div>
  <p class="hw-hint" id="descriptions-speed-hint">يُغلق استقبال طلبات اليوم نفسه عند الساعة 12:00.</p>
</fieldset>
```

```tsx live example=descriptions
<RadioGroup
  label="متى تحتاج إلى الوثيقة؟"
  name="speed"
  hint="يُغلق استقبال طلبات اليوم نفسه عند الساعة 12:00."
  options={[
    { value: 'standard', label: 'عادي', description: 'تجهز الوثيقة خلال خمسة أيام عمل.' },
    { value: 'express', label: 'مستعجل', description: 'تجهز الوثيقة في يوم العمل التالي، برسوم إضافية.' },
    { value: 'same-day', label: 'في اليوم نفسه', description: 'تجهز الوثيقة اليوم، برسوم أعلى.', disabled: true },
  ]}
/>
```

```vue live example=descriptions
<RadioGroup
  label="متى تحتاج إلى الوثيقة؟"
  name="speed"
  hint="يُغلق استقبال طلبات اليوم نفسه عند الساعة 12:00."
  :options="[
    { value: 'standard', label: 'عادي', description: 'تجهز الوثيقة خلال خمسة أيام عمل.' },
    { value: 'express', label: 'مستعجل', description: 'تجهز الوثيقة في يوم العمل التالي، برسوم إضافية.' },
    { value: 'same-day', label: 'في اليوم نفسه', description: 'تجهز الوثيقة اليوم، برسوم أعلى.', disabled: true },
  ]"
/>
```

```ts live example=descriptions framework=angular
template: `<hw-radio-group
  label="متى تحتاج إلى الوثيقة؟"
  name="speed"
  hint="يُغلق استقبال طلبات اليوم نفسه عند الساعة 12:00."
  [options]="[
    { value: 'standard', label: 'عادي', description: 'تجهز الوثيقة خلال خمسة أيام عمل.' },
    { value: 'express', label: 'مستعجل', description: 'تجهز الوثيقة في يوم العمل التالي، برسوم إضافية.' },
    { value: 'same-day', label: 'في اليوم نفسه', description: 'تجهز الوثيقة اليوم، برسوم أعلى.', disabled: true },
  ]"
/>`
```

### خيارات متجاورة

تضع `orientation="horizontal"` الخيارات بعضها إلى جانب بعض، وتنقل ما لا تتسع له المساحة إلى صف تالٍ. واستخدمها لتسميات قليلة قصيرة: فالمقارنة بين خيارات لها أوصاف أسهل عندما يقع بعضها تحت بعض.

تبدأ هذه المجموعة باختيار، وهو `defaultValue` في React وVue، و`value` في Angular، و`checked` في الترميز. وابدأ دون اختيار عندما لا يستطيع التطبيق أن يعرف الإجابة.

```html live example=horizontal static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="horizontal-language" data-hw="radio-group" data-orientation="horizontal">
  <legend class="hw-label">لغة الوثيقة</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="horizontal-language-0"><input class="hw-radio" id="horizontal-language-0" name="language" type="radio" value="ar" checked>العربية</label>
    <label class="hw-choice" for="horizontal-language-1"><input class="hw-radio" id="horizontal-language-1" name="language" type="radio" value="en">الإنجليزية</label>
    <label class="hw-choice" for="horizontal-language-2"><input class="hw-radio" id="horizontal-language-2" name="language" type="radio" value="both">العربية والإنجليزية</label>
  </div>
</fieldset>
```

```tsx live example=horizontal
<RadioGroup
  label="لغة الوثيقة"
  name="language"
  orientation="horizontal"
  defaultValue="ar"
  options={[
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'الإنجليزية' },
    { value: 'both', label: 'العربية والإنجليزية' },
  ]}
/>
```

```vue live example=horizontal
<RadioGroup
  label="لغة الوثيقة"
  name="language"
  orientation="horizontal"
  default-value="ar"
  :options="[
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'الإنجليزية' },
    { value: 'both', label: 'العربية والإنجليزية' },
  ]"
/>
```

```ts live example=horizontal framework=angular
template: `<hw-radio-group
  label="لغة الوثيقة"
  name="language"
  orientation="horizontal"
  value="ar"
  [options]="[
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'الإنجليزية' },
    { value: 'both', label: 'العربية والإنجليزية' },
  ]"
/>`
```

### مجموعة مطلوبة

تعرض المجموعة المطلوبة علامة بعد تسميتها. وعندما لا يكون فيها اختيار يوقف المتصفح الإرسال، وينقل التركيز إلى أول خيار متاح، ويعرض رسالته الخاصة بلغة المتصفح.

أما التطبيق الذي يتحقق من النموذج بنفسه فيمرّر رسالته إلى `error`، كما في [نموذج ملخص الأخطاء](./error-summary.md#after-a-submission).

```html live example=required static
<fieldset class="hw-field hw-radio-group" id="required-moved" data-hw="radio-group" data-orientation="vertical">
  <legend class="hw-label">هل غيّرت المنشأة عنوانها هذا العام؟<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="required-moved-0"><input class="hw-radio" id="required-moved-0" name="moved" type="radio" value="yes" required>نعم</label>
    <label class="hw-choice" for="required-moved-1"><input class="hw-radio" id="required-moved-1" name="moved" type="radio" value="no" required>لا</label>
  </div>
</fieldset>
```

```tsx live example=required
<RadioGroup
  label="هل غيّرت المنشأة عنوانها هذا العام؟"
  name="moved"
  required
  options={[
    { value: 'yes', label: 'نعم' },
    { value: 'no', label: 'لا' },
  ]}
/>
```

```vue live example=required
<RadioGroup
  label="هل غيّرت المنشأة عنوانها هذا العام؟"
  name="moved"
  required
  :options="[
    { value: 'yes', label: 'نعم' },
    { value: 'no', label: 'لا' },
  ]"
/>
```

```ts live example=required framework=angular
template: `<hw-radio-group
  label="هل غيّرت المنشأة عنوانها هذا العام؟"
  name="moved"
  [required]="true"
  [options]="[
    { value: 'yes', label: 'نعم' },
    { value: 'no', label: 'لا' },
  ]"
/>`
```

### خطأ من التطبيق

تعرض `error` ما وجده التطبيق، مثل خيار لم يعد متاحًا. وتُعلِّم المجموعة بأنها غير صالحة، وتبقى إلى أن يزيلها التطبيق. واذكر فيها المشكلة وطريقة تصحيحها.

```html live example=error static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="error-appointment" data-hw="radio-group" data-orientation="vertical" aria-describedby="error-appointment-error" aria-invalid="true">
  <legend class="hw-label">فترة الموعد</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="error-appointment-0"><input class="hw-radio" id="error-appointment-0" name="appointment" type="radio" value="morning">الفترة الصباحية</label>
    <label class="hw-choice" for="error-appointment-1"><input class="hw-radio" id="error-appointment-1" name="appointment" type="radio" value="evening" checked>الفترة المسائية</label>
  </div>
  <p class="hw-error" id="error-appointment-error">لم تبقَ مواعيد في الفترة المسائية. اختر الفترة الصباحية.</p>
</fieldset>
```

```tsx live example=error
<RadioGroup
  label="فترة الموعد"
  name="appointment"
  defaultValue="evening"
  error="لم تبقَ مواعيد في الفترة المسائية. اختر الفترة الصباحية."
  options={[
    { value: 'morning', label: 'الفترة الصباحية' },
    { value: 'evening', label: 'الفترة المسائية' },
  ]}
/>
```

```vue live example=error
<RadioGroup
  label="فترة الموعد"
  name="appointment"
  default-value="evening"
  error="لم تبقَ مواعيد في الفترة المسائية. اختر الفترة الصباحية."
  :options="[
    { value: 'morning', label: 'الفترة الصباحية' },
    { value: 'evening', label: 'الفترة المسائية' },
  ]"
/>
```

```ts live example=error framework=angular
template: `<hw-radio-group
  label="فترة الموعد"
  name="appointment"
  value="evening"
  error="لم تبقَ مواعيد في الفترة المسائية. اختر الفترة الصباحية."
  [options]="[
    { value: 'morning', label: 'الفترة الصباحية' },
    { value: 'evening', label: 'الفترة المسائية' },
  ]"
/>`
```

### مجموعة مخصّصة للقراءة فقط

تعرض المجموعة المخصّصة للقراءة فقط اختيارًا لا يستطيع القارئ تغييره. وتبقى في ترتيب التنقل بالمفتاح Tab، ويُرسل النموذج قيمتها. ويبيّن النص الإرشادي سبب ثبات الاختيار.

```html live example=readonly static differences=radio-group-adapter-attributes
<fieldset class="hw-field hw-radio-group" id="readonly-priority" data-hw="radio-group" data-orientation="vertical" data-hw-readonly="true" aria-describedby="readonly-priority-hint">
  <legend class="hw-label">أولوية الطلب</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="readonly-priority-0"><input class="hw-radio" id="readonly-priority-0" name="priority" type="radio" value="normal" checked readonly aria-disabled="true">عادية</label>
    <label class="hw-choice" for="readonly-priority-1"><input class="hw-radio" id="readonly-priority-1" name="priority" type="radio" value="urgent" readonly aria-disabled="true">عاجلة</label>
  </div>
  <p class="hw-hint" id="readonly-priority-hint">يحدّدها الموظف المختص.</p>
</fieldset>
```

```tsx live example=readonly
<RadioGroup
  label="أولوية الطلب"
  name="priority"
  defaultValue="normal"
  readOnly
  hint="يحدّدها الموظف المختص."
  options={[
    { value: 'normal', label: 'عادية' },
    { value: 'urgent', label: 'عاجلة' },
  ]}
/>
```

```vue live example=readonly
<RadioGroup
  label="أولوية الطلب"
  name="priority"
  default-value="normal"
  readonly
  hint="يحدّدها الموظف المختص."
  :options="[
    { value: 'normal', label: 'عادية' },
    { value: 'urgent', label: 'عاجلة' },
  ]"
/>
```

```ts live example=readonly framework=angular
template: `<hw-radio-group
  label="أولوية الطلب"
  name="priority"
  value="normal"
  [readOnly]="true"
  hint="يحدّدها الموظف المختص."
  [options]="[
    { value: 'normal', label: 'عادية' },
    { value: 'urgent', label: 'عاجلة' },
  ]"
/>`
```

### مجموعة معطَّلة

تخرج المجموعة المعطَّلة من ترتيب التنقل بالمفتاح Tab، ولا يُرسَل منها شيء. ويبيّن النص الإرشادي متى يمكن الاختيار.

```html live example=disabled static
<fieldset class="hw-field hw-radio-group" id="disabled-payment" data-hw="radio-group" data-orientation="vertical" aria-describedby="disabled-payment-hint" disabled>
  <legend class="hw-label">طريقة الدفع</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="disabled-payment-0"><input class="hw-radio" id="disabled-payment-0" name="payment" type="radio" value="card" disabled>بطاقة بنكية</label>
    <label class="hw-choice" for="disabled-payment-1"><input class="hw-radio" id="disabled-payment-1" name="payment" type="radio" value="transfer" disabled>تحويل بنكي</label>
  </div>
  <p class="hw-hint" id="disabled-payment-hint">يمكنك الاختيار بعد اعتماد الطلب.</p>
</fieldset>
```

```tsx live example=disabled
<RadioGroup
  label="طريقة الدفع"
  name="payment"
  disabled
  hint="يمكنك الاختيار بعد اعتماد الطلب."
  options={[
    { value: 'card', label: 'بطاقة بنكية' },
    { value: 'transfer', label: 'تحويل بنكي' },
  ]}
/>
```

```vue live example=disabled
<RadioGroup
  label="طريقة الدفع"
  name="payment"
  disabled
  hint="يمكنك الاختيار بعد اعتماد الطلب."
  :options="[
    { value: 'card', label: 'بطاقة بنكية' },
    { value: 'transfer', label: 'تحويل بنكي' },
  ]"
/>
```

```ts live example=disabled framework=angular
template: `<hw-radio-group
  label="طريقة الدفع"
  name="payment"
  [disabled]="true"
  hint="يمكنك الاختيار بعد اعتماد الطلب."
  [options]="[
    { value: 'card', label: 'بطاقة بنكية' },
    { value: 'transfer', label: 'تحويل بنكي' },
  ]"
/>`
```

### تسمية مخفية

تُخفي `labelHidden` التسمية بصريًا عندما يعرض عنوان فوق المجموعة السؤال نفسه. وتبقى التسمية اسم المجموعة لقارئ الشاشة. وتُخفى معها علامة المجموعة المطلوبة، فيذكر العنوان أو النص الإرشادي عندئذ أن الإجابة مطلوبة.

```html live example=hidden-label static
<div class="hw-stack">
  <h3>لمن هذا الطلب؟</h3>
  <fieldset class="hw-field hw-radio-group" id="hidden-label-applicant" data-hw="radio-group" data-orientation="vertical">
    <legend class="hw-label hw-sr-only">لمن هذا الطلب؟</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="hidden-label-applicant-0"><input class="hw-radio" id="hidden-label-applicant-0" name="applicant" type="radio" value="self">لي</label>
      <label class="hw-choice" for="hidden-label-applicant-1"><input class="hw-radio" id="hidden-label-applicant-1" name="applicant" type="radio" value="family">لأحد أفراد أسرتي</label>
      <label class="hw-choice" for="hidden-label-applicant-2"><input class="hw-radio" id="hidden-label-applicant-2" name="applicant" type="radio" value="employee">لأحد الموظفين</label>
    </div>
  </fieldset>
</div>
```

```tsx live example=hidden-label
<div className="hw-stack">
  <h3>لمن هذا الطلب؟</h3>
  <RadioGroup
    label="لمن هذا الطلب؟"
    labelHidden
    name="applicant"
    options={[
      { value: 'self', label: 'لي' },
      { value: 'family', label: 'لأحد أفراد أسرتي' },
      { value: 'employee', label: 'لأحد الموظفين' },
    ]}
  />
</div>
```

```vue live example=hidden-label
<div class="hw-stack">
  <h3>لمن هذا الطلب؟</h3>
  <RadioGroup
    label="لمن هذا الطلب؟"
    label-hidden
    name="applicant"
    :options="[
      { value: 'self', label: 'لي' },
      { value: 'family', label: 'لأحد أفراد أسرتي' },
      { value: 'employee', label: 'لأحد الموظفين' },
    ]"
  />
</div>
```

```ts live example=hidden-label framework=angular
template: `<div class="hw-stack">
  <h3>لمن هذا الطلب؟</h3>
  <hw-radio-group
    label="لمن هذا الطلب؟"
    [labelHidden]="true"
    name="applicant"
    [options]="[
      { value: 'self', label: 'لي' },
      { value: 'family', label: 'لأحد أفراد أسرتي' },
      { value: 'employee', label: 'لأحد الموظفين' },
    ]"
  />
</div>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createRadioGroup

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `value` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

تهيّئ الدالة `createRadioGroup(root, options)` عنصر `fieldset` فيه أزرار اختيار أصلية، وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="radio-group"`. ويوفّر الترميز عنصر `legend`، والخيارات، والنص الإرشادي والخطأ اللذين يُكتب معرّفاهما في الخاصية `aria-describedby` لعنصر `fieldset`. ويشير زر الاختيار الذي له وصف إلى نصَّيه في الخاصيتين `aria-labelledby` و`aria-describedby`. وتضبط `data-orientation` ترتيب الخيارات.

`name` و`form` و`required` و`disabled` خصائص لأزرار الاختيار، وتعطّلها `disabled` كلها إذا كُتبت على عنصر `fieldset`. وتأخذ أزرار الاختيار التي ليس لها `name` معرّف الجذر اسمًا لها. وتجعل `data-hw-readonly="true"` على الجذر المجموعة مخصّصة للقراءة فقط. ويتابع المتحكم ما يتغيّر لاحقًا من `disabled` و`data-hw-readonly`. وقبل إضافة زر اختيار أو إزالته أتلف المتحكم، ثم أنشئه من جديد بعد ذلك.

تسمّي `label` المجموعة التي ليس لها عنصر `legend` ولا `aria-label` ولا `aria-labelledby`؛ وتُقرأ أيضًا من `data-hw-label`. وتحلّ `value` محلّ الاختيار المكتوب في الترميز، بعد إعادة ضبط النموذج أيضًا. ودونها ترجع المجموعة عند إعادة الضبط إلى زر الاختيار الذي يحمل `checked` في الترميز.

يُرسل المتحكم الحدث `hw:change` على الجذر ومعه القيمة في `detail.value`، ويتلقّى `onValueChange` النص نفسه. ويُرجع المتحكم `value` و`setValue(value)` و`destroy()` التي تعيد الترميز إلى ما كان عليه. ولا تُبلِّغ `setValue` عن القيمة المُمرَّرة إليها؛ وإذا مُرِّرت إليها السلسلة النصية الفارغة، أو قيمة لا يحملها أي زر اختيار، أفرغت المجموعة.

### React

جدول: خصائص RadioGroup

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `options` | `readonly Option[]` | `true` | — |
| `labelHidden` | `boolean` | `false` | `false` |
| `orientation` | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `required` | `boolean` | `false` | — |
| `readOnly` | `boolean` | `false` | — |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |

تحمل RadioGroup سلسلة نصية. مرّر `value` مع `onValueChange` لمجموعة متحكَّم فيها، أو `defaultValue` لمجموعة غير متحكَّم فيها. وعند إعادة ضبط النموذج ترجع المجموعة إلى `defaultValue`، وتُبلِّغ عنها عندما تتغيّر القيمة. ويسري ذلك على المجموعة المتحكَّم فيها أيضًا: فإذا لم تُمرَّر `defaultValue` أفرغتها إعادة الضبط.

تأخذ `options` بنودًا من النوع `Option`: لكل بند `value` لا تتكرّر في المجموعة، و`label`، وعند الحاجة `description` و`disabled`.

`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` المجموعة. ويسمّي المكوّن [حقل](./field.md) المحيط بها المجموعةَ أيضًا؛ غير أن النوع يظل يطلب الخاصية، فاكتب عندئذ `label={undefined}`. و`label` و`hint` و`error` محتوى قابل للعرض.

تصل `name` و`form` إلى أزرار الاختيار، وإذا لم تُمرَّر `name` كان معرّف المجموعة اسمًا مشتركًا لها. وتصل الخصائص الأخرى لعنصر `fieldset` الأصلي، مثل `id` و`className` و`disabled`، ومعها المرجع `ref`، إلى عنصر `fieldset`. ومعرّف كل زر اختيار هو معرّف المجموعة تتبعه شرطة ثم رقم ترتيب خياره، ويبدأ الترقيم من 0.

### Vue

جدول: خصائص RadioGroup وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `options` | prop | `readonly Option[]` | `true` | — |
| `labelHidden` | prop | `boolean` | `false` | `false` |
| `orientation` | prop | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |

يربط `v-model` السلسلة النصية، وتضبط الخاصية `defaultValue` الاختيار الأولي لمجموعة غير متحكَّم فيها. ويُبلِّغ الحدث `update:modelValue` عن كل تغيير. وعند إعادة ضبط النموذج ترجع المجموعة إلى `defaultValue`، مع `v-model` أيضًا: فإذا لم تُمرَّر هذه الخاصية أفرغتها إعادة الضبط. ولكل `Option` الحقول التي يصفها قسم React.

`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` أو المكوّن [حقل](./field.md) المحيط بها المجموعةَ. وتصل الخصائص مثل `id` و`class` إلى عنصر `fieldset`. ومعرّف كل زر اختيار هو معرّف المجموعة تتبعه شرطة ثم رقم ترتيب خياره، وإذا لم تُمرَّر `name` كان معرّف المجموعة اسمًا مشتركًا لأزرار الاختيار. ولا يعرض المكوّن أي منفذ، ولا يتيح أي عضو عبر مرجع القالب.

### Angular

جدول: مُدخلات hw-radio-group ومخرجاته ومحتواه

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
| `options` | input | `readonly Option[]` | `false` | `[]` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `orientation` | input | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |

يحمل `HwRadioGroupComponent` (`hw-radio-group`) السلسلة النصية. اربط `[(value)]` ربطًا ثنائي الاتجاه، أو استخدم المكوّن عنصرَ تحكم في النموذج مع `ngModel` أو `formControl`. وعند إعادة ضبط النموذج ترجع المجموعة إلى الاختيار الذي بدأت به؛ أما مع نماذج Angular فالقرار لنموذج البيانات. ولكل `Option` الحقول التي يصفها قسم React.

المُدخل `label` مطلوب ما لم تسمِّ `aria-label` أو `aria-labelledby` أو عنصر `hw-field` محيط المجموعةَ. وتُكتب هاتان الخاصيتان و`aria-describedby` و`aria-invalid` على `hw-radio-group`، وتصل إلى عنصر `fieldset`. ويضبط `controlId` معرّف عنصر `fieldset`. ومعرّف كل زر اختيار هو هذا المعرّف تتبعه شرطة ثم رقم ترتيب خياره، وهو أيضًا اسم المجموعة التي ليس لها `name`. ودون `controlId` تأخذ المجموعة معرّف عنصر `hw-field` المحيط، أو معرّفًا مولَّدًا.

يُرسَل `focused` و`blurred` عندما يدخل التركيز المجموعة وعندما يغادرها، لا عندما ينتقل بين خياراتها.

توقف نماذج Angular التحقق الذي يجريه المتصفح، فلا تمنع المجموعة المطلوبة الإرسال فيها. وبجانب `ngModel` أو `formControl` تصبح `required` قاعدة من قواعد نموذج البيانات، ويكون للمجموعة التي ليس فيها اختيار الخطأ `required`. ويقرؤه التطبيق ويمرّر رسالته إلى `error`:

```ts title="delivery-form.ts"
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HwButtonDirective, HwRadioGroupComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-delivery-form',
  imports: [HwButtonDirective, HwRadioGroupComponent, ReactiveFormsModule],
  template: `
    <form class="hw-stack" [formGroup]="form" (ngSubmit)="send()">
      <hw-radio-group formControlName="delivery" required label="How would you like to receive the document?" [options]="options" [error]="error" />
      <div class="hw-inline">
        <button hwButton type="submit">Send the request</button>
      </div>
    </form>
  `,
})
export class DeliveryFormComponent {
  readonly options = [
    { value: 'post', label: 'By post' },
    { value: 'branch', label: 'At a branch' },
  ];
  readonly delivery = new FormControl('', { nonNullable: true });
  readonly form = new FormGroup({ delivery: this.delivery });

  get error(): string {
    return this.delivery.touched && this.delivery.hasError('required') ? 'Choose how you would like to receive the document.' : '';
  }

  send(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    // The application sends the answers here.
  }
}
```

## إمكانية الوصول

المجموعة عنصر `fieldset` أصلي يسمّيه عنصر `legend` الذي فيه، وكل خيار زر اختيار أصلي داخل تسميته، فيوفّر المتصفح الأدوار والتحديد والمفاتيح. وتشكّل تسمية الخيار ووصفه هدفًا واحدًا للنقر.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: مجموعة أزرار اختيار

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى الخيار المحدَّد، أو إلى أول خيار متاح إذا لم يُحدَّد خيار، ثم إلى خارج المجموعة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الخيار المحدَّد، أو إلى خيار متاح إذا لم يُحدَّد خيار، ثم إلى خارج المجموعة. |
| <kbd>السهم السفلي</kbd>، <kbd>السهم العلوي</kbd> | ينقل التركيز إلى الخيار المتاح التالي أو السابق ويحدّده. |
| <kbd>السهم الأيسر</kbd>، <kbd>السهم الأيمن</kbd> | ينقل التركيز إلى خيار متاح مجاور ويحدّده. |
| <kbd>Space</kbd> | يحدّد الخيار الذي عليه التركيز. |

- يصف النص الإرشادي والخطأ المجموعة عبر الخاصية `aria-describedby`. والخطأ نص، وتُظهره أيضًا حافة كل خيار. وليس له دور، ولذلك ينقل التطبيق التركيز بعد الإرسال إلى خيار من المجموعة أو إلى [ملخص الأخطاء](./error-summary.md)، الذي يقود رابطه إلى الخيار المحدَّد، أو إلى أول خيار متاح.
- لا تحمل المجموعة المطلوبة التي ليس فيها اختيار `aria-invalid="true"` إلا بعد إرسال فاشل، وتبقى كذلك إلى أن يُحدَّد خيار أو يُعاد ضبط النموذج.
- يحمل كل زر اختيار في المجموعة المخصّصة للقراءة فقط `aria-disabled="true"`، ويظل قادرًا على تلقي التركيز. ولا يغيّر الاختيارَ نقرٌ ولا مفتاح سهم ولا <kbd>Space</kbd>.
- عند تكبير النص أو في حاوية ضيقة تمتد التسمية الطويلة على أكثر من سطر، وتبقى دائرتها بجانب السطر الأول.

## الاتجاه والتوطين

ليس في مجموعة أزرار الاختيار نص مدمج: يكتب التطبيق السؤال والخيارات والنص الإرشادي والخطأ بلغة الصفحة. وتقع الدائرة عند بداية تسميتها، أي في جهة اليمين في العربية، وتتبع الخيارات المتجاورة اتجاه الصفحة.

- تختلف المتصفحات في النص المكتوب من اليمين إلى اليسار: فبعضها ينتقل إلى الخيار التالي بمفتاح <kbd>السهم الأيسر</kbd>، وبعضها بمفتاح <kbd>السهم الأيمن</kbd>. أما <kbd>السهم السفلي</kbd> فيقود إلى الخيار التالي في اتجاهَي القراءة كليهما.
- يخزّن التطبيق `value` الخيار، وهي نفسها في كل اللغات، ولا يترجم إلا `label` و`description`.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مجموعة أزرار الاختيار بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تربط [ملاحظات عناصر الاختيار](../nic-choices.md) عنصر التحكم بقياس 20px، والهالة التي تظهر عند المرور بالمؤشر، والنقطة، ومظهر الخيارات المعطَّلة والمخصّصة للقراءة فقط، بورقة أنماط كود المنصات المزوَّدة، مع درجة الثقة في كل ربط. أما الإطار الذي يُظهر التركيز فتكييف.
- تستخدم التسمية والنص الإرشادي والخطأ أنماط حقول النماذج التي تربطها [ملاحظات حقول الإدخال](../nic-inputs.md) بورقة الأنماط نفسها.
- تصف [ملاحظات عناصر الاختيار](../nic-choices.md) عناصر تحكم منفردة. أما وصف الخيار، ووضع الخيارات بعضها إلى جانب بعض، والحافة التي تُعلِّم كل خيار بالخطأ، فقرارات من هوية.
