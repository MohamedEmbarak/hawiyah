---
source:
  summary: b171e5c89ab6
  example: 3891113005b4
  variants-and-states: 7f9c8fa25c60
  api: 77e96e1acb85
  accessibility: 7b101532ab1e
  rtl-and-localisation: d738ac8c4168
  platforms-code-reference: c7a91b4bff75
---
# مجموعة مربعات اختيار

تطلب مجموعة مربعات الاختيار أي عدد من الاختيارات من قائمة خيارات ظاهرة. وتعرض مربعات اختيار أصلية داخل عنصر `fieldset` يذكر عنصر `legend` فيه السؤال، ويمكن أن تشترط اختيارًا واحدًا على الأقل.

## مثال

استخدم مجموعة مربعات الاختيار لخيارات قليلة يراها القارئ معًا. وللقائمة الطويلة التي تحتاج إلى تصفية استخدم [الاختيار المتعدد](./multi-select.md)، ولاختيار واحد لا أكثر [مجموعة أزرار الاختيار](./radio-group.md). ولعبارة واحدة يوافق عليها القارئ استخدم [مربع الاختيار](./checkbox.md)، ولإعداد يسري في الحال [مفتاح التبديل](./switch.md).

تطرح التسمية السؤال. ويذكر النص الإرشادي عدد الإجابات الممكنة، لأن القائمة وحدها لا تبيّنه. وقيمة المجموعة قائمة تضمّ `value` كل خيار محدَّد، بترتيب الخيارات لا بترتيب النقرات.

يُرسل النموذج قيمة كل خيار محدَّد على حدة بالاسم المكتوب في `name`. ولا يُولَّد هذا الاسم: فالمجموعة التي ليس لها اسم لا يُرسَل منها شيء.

```html live example=basic static
<fieldset class="hw-field hw-checkbox-group" id="basic-documents" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="basic-documents-hint">
  <legend class="hw-label">ما الوثائق التي تحتاج إليها؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="basic-documents-0"><input class="hw-checkbox" id="basic-documents-0" name="documents" type="checkbox" value="family">سجل الأسرة</label>
    <label class="hw-choice" for="basic-documents-1"><input class="hw-checkbox" id="basic-documents-1" name="documents" type="checkbox" value="residence">إثبات السكن</label>
    <label class="hw-choice" for="basic-documents-2"><input class="hw-checkbox" id="basic-documents-2" name="documents" type="checkbox" value="employment">خطاب التعريف الوظيفي</label>
  </div>
  <p class="hw-hint" id="basic-documents-hint">اختر كل ما تحتاج إليه.</p>
</fieldset>
```

```tsx live example=basic
<CheckboxGroup
  label="ما الوثائق التي تحتاج إليها؟"
  name="documents"
  hint="اختر كل ما تحتاج إليه."
  options={[
    { value: 'family', label: 'سجل الأسرة' },
    { value: 'residence', label: 'إثبات السكن' },
    { value: 'employment', label: 'خطاب التعريف الوظيفي' },
  ]}
/>
```

```vue live example=basic
<CheckboxGroup
  label="ما الوثائق التي تحتاج إليها؟"
  name="documents"
  hint="اختر كل ما تحتاج إليه."
  :options="[
    { value: 'family', label: 'سجل الأسرة' },
    { value: 'residence', label: 'إثبات السكن' },
    { value: 'employment', label: 'خطاب التعريف الوظيفي' },
  ]"
/>
```

```ts live example=basic framework=angular
template: `<hw-checkbox-group
  label="ما الوثائق التي تحتاج إليها؟"
  name="documents"
  hint="اختر كل ما تحتاج إليه."
  [options]="[
    { value: 'family', label: 'سجل الأسرة' },
    { value: 'residence', label: 'إثبات السكن' },
    { value: 'employment', label: 'خطاب التعريف الوظيفي' },
  ]"
/>`
```

## الأشكال والحالات

### أوصاف الخيارات

يشرح `description` الخيار في سطر ثانٍ. وتبقى التسمية اسم الخيار، وتربط الخاصية `aria-describedby` الوصف به.

الخيار الذي يحمل `disabled` لا يمكن اختياره. ولا يتلقى التركيز، ونصه خافت، ولذلك يذكر النص الإرشادي للمجموعة السبب.

```html live example=descriptions static
<fieldset class="hw-field hw-checkbox-group" id="descriptions-contact" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="descriptions-contact-hint">
  <legend class="hw-label">كيف يمكن للمكتب التواصل معك؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="descriptions-contact-0">
      <input class="hw-checkbox" id="descriptions-contact-0" name="contact" type="checkbox" value="email" aria-labelledby="descriptions-contact-0-label" aria-describedby="descriptions-contact-0-description">
      <span id="descriptions-contact-0-label">بالبريد الإلكتروني</span><span class="hw-choice-description" id="descriptions-contact-0-description">يصلك القرار مرفقًا في ملف PDF.</span>
    </label>
    <label class="hw-choice" for="descriptions-contact-1">
      <input class="hw-checkbox" id="descriptions-contact-1" name="contact" type="checkbox" value="sms" aria-labelledby="descriptions-contact-1-label" aria-describedby="descriptions-contact-1-description">
      <span id="descriptions-contact-1-label">برسالة نصية</span><span class="hw-choice-description" id="descriptions-contact-1-description">يصلك إشعار قصير عند تغيّر حالة الطلب.</span>
    </label>
    <label class="hw-choice" for="descriptions-contact-2">
      <input class="hw-checkbox" id="descriptions-contact-2" name="contact" type="checkbox" value="phone" aria-labelledby="descriptions-contact-2-label" aria-describedby="descriptions-contact-2-description" disabled>
      <span id="descriptions-contact-2-label">باتصال هاتفي</span><span class="hw-choice-description" id="descriptions-contact-2-description">يتصل بك الموظف في أوقات العمل.</span>
    </label>
  </div>
  <p class="hw-hint" id="descriptions-contact-hint">اختر كل ما يناسبك. ويحتاج الاتصال الهاتفي إلى رقم هاتف في ملفك.</p>
</fieldset>
```

```tsx live example=descriptions
<CheckboxGroup
  label="كيف يمكن للمكتب التواصل معك؟"
  name="contact"
  hint="اختر كل ما يناسبك. ويحتاج الاتصال الهاتفي إلى رقم هاتف في ملفك."
  options={[
    { value: 'email', label: 'بالبريد الإلكتروني', description: 'يصلك القرار مرفقًا في ملف PDF.' },
    { value: 'sms', label: 'برسالة نصية', description: 'يصلك إشعار قصير عند تغيّر حالة الطلب.' },
    { value: 'phone', label: 'باتصال هاتفي', description: 'يتصل بك الموظف في أوقات العمل.', disabled: true },
  ]}
/>
```

```vue live example=descriptions
<CheckboxGroup
  label="كيف يمكن للمكتب التواصل معك؟"
  name="contact"
  hint="اختر كل ما يناسبك. ويحتاج الاتصال الهاتفي إلى رقم هاتف في ملفك."
  :options="[
    { value: 'email', label: 'بالبريد الإلكتروني', description: 'يصلك القرار مرفقًا في ملف PDF.' },
    { value: 'sms', label: 'برسالة نصية', description: 'يصلك إشعار قصير عند تغيّر حالة الطلب.' },
    { value: 'phone', label: 'باتصال هاتفي', description: 'يتصل بك الموظف في أوقات العمل.', disabled: true },
  ]"
/>
```

```ts live example=descriptions framework=angular
template: `<hw-checkbox-group
  label="كيف يمكن للمكتب التواصل معك؟"
  name="contact"
  hint="اختر كل ما يناسبك. ويحتاج الاتصال الهاتفي إلى رقم هاتف في ملفك."
  [options]="[
    { value: 'email', label: 'بالبريد الإلكتروني', description: 'يصلك القرار مرفقًا في ملف PDF.' },
    { value: 'sms', label: 'برسالة نصية', description: 'يصلك إشعار قصير عند تغيّر حالة الطلب.' },
    { value: 'phone', label: 'باتصال هاتفي', description: 'يتصل بك الموظف في أوقات العمل.', disabled: true },
  ]"
/>`
```

### اختيار واحد على الأقل

تشترط `required` اختيارًا واحدًا على الأقل. وإذا لم يُحدَّد خيار أوقف المتصفح الإرسال، ونقل التركيز إلى أول خيار متاح، وعرض نص `requiredMessage` الذي يكتبه التطبيق. ولا تبيّن العلامة التي تلي التسمية عدد الاختيارات المطلوبة، فيبيّنه النص الإرشادي.

ليس في HTML قاعدة كهذه لمربعات الاختيار، فتتحقق المجموعة منها بنفسها، ولا يحمل أي مربع اختيار الخاصية الأصلية `required`. ولا يُحسب الخيار المحدَّد إذا كان معطَّلًا، ولا يُرسله النموذج.

```html live example=required static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="required-corrections" data-hw="checkbox-group" data-orientation="vertical" data-hw-required="true" data-hw-required-message="اختر بيانًا واحدًا على الأقل من بيانات السجل." aria-describedby="required-corrections-hint">
  <legend class="hw-label">ما البيانات التي ينبغي تصحيحها في السجل؟<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="required-corrections-0"><input class="hw-checkbox" id="required-corrections-0" name="corrections" type="checkbox" value="name">الاسم</label>
    <label class="hw-choice" for="required-corrections-1"><input class="hw-checkbox" id="required-corrections-1" name="corrections" type="checkbox" value="birth-date">تاريخ الميلاد</label>
    <label class="hw-choice" for="required-corrections-2"><input class="hw-checkbox" id="required-corrections-2" name="corrections" type="checkbox" value="address">العنوان</label>
  </div>
  <p class="hw-hint" id="required-corrections-hint">اختر بيانًا واحدًا على الأقل.</p>
</fieldset>
```

```tsx live example=required
<CheckboxGroup
  label="ما البيانات التي ينبغي تصحيحها في السجل؟"
  name="corrections"
  required
  requiredMessage="اختر بيانًا واحدًا على الأقل من بيانات السجل."
  hint="اختر بيانًا واحدًا على الأقل."
  options={[
    { value: 'name', label: 'الاسم' },
    { value: 'birth-date', label: 'تاريخ الميلاد' },
    { value: 'address', label: 'العنوان' },
  ]}
/>
```

```vue live example=required
<CheckboxGroup
  label="ما البيانات التي ينبغي تصحيحها في السجل؟"
  name="corrections"
  required
  required-message="اختر بيانًا واحدًا على الأقل من بيانات السجل."
  hint="اختر بيانًا واحدًا على الأقل."
  :options="[
    { value: 'name', label: 'الاسم' },
    { value: 'birth-date', label: 'تاريخ الميلاد' },
    { value: 'address', label: 'العنوان' },
  ]"
/>
```

```ts live example=required framework=angular
template: `<hw-checkbox-group
  label="ما البيانات التي ينبغي تصحيحها في السجل؟"
  name="corrections"
  [required]="true"
  requiredMessage="اختر بيانًا واحدًا على الأقل من بيانات السجل."
  hint="اختر بيانًا واحدًا على الأقل."
  [options]="[
    { value: 'name', label: 'الاسم' },
    { value: 'birth-date', label: 'تاريخ الميلاد' },
    { value: 'address', label: 'العنوان' },
  ]"
/>`
```

### خيارات متجاورة

تضع `orientation="horizontal"` الخيارات بعضها إلى جانب بعض، وتنقل ما لا تتسع له المساحة إلى صف تالٍ. واستخدمها لتسميات قصيرة متقاربة الطول.

تبدأ هذه المجموعة باختيارين: قائمة في `defaultValue` في React وVue، وفي `value` في Angular، و`checked` في الترميز.

```html live example=horizontal static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="horizontal-days" data-hw="checkbox-group" data-orientation="horizontal">
  <legend class="hw-label">في أي الأيام يمكنك زيارة الفرع؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="horizontal-days-0"><input class="hw-checkbox" id="horizontal-days-0" name="days" type="checkbox" value="sunday" checked>الأحد</label>
    <label class="hw-choice" for="horizontal-days-1"><input class="hw-checkbox" id="horizontal-days-1" name="days" type="checkbox" value="monday">الاثنين</label>
    <label class="hw-choice" for="horizontal-days-2"><input class="hw-checkbox" id="horizontal-days-2" name="days" type="checkbox" value="tuesday" checked>الثلاثاء</label>
    <label class="hw-choice" for="horizontal-days-3"><input class="hw-checkbox" id="horizontal-days-3" name="days" type="checkbox" value="wednesday">الأربعاء</label>
    <label class="hw-choice" for="horizontal-days-4"><input class="hw-checkbox" id="horizontal-days-4" name="days" type="checkbox" value="thursday">الخميس</label>
  </div>
</fieldset>
```

```tsx live example=horizontal
<CheckboxGroup
  label="في أي الأيام يمكنك زيارة الفرع؟"
  name="days"
  orientation="horizontal"
  defaultValue={['sunday', 'tuesday']}
  options={[
    { value: 'sunday', label: 'الأحد' },
    { value: 'monday', label: 'الاثنين' },
    { value: 'tuesday', label: 'الثلاثاء' },
    { value: 'wednesday', label: 'الأربعاء' },
    { value: 'thursday', label: 'الخميس' },
  ]}
/>
```

```vue live example=horizontal
<CheckboxGroup
  label="في أي الأيام يمكنك زيارة الفرع؟"
  name="days"
  orientation="horizontal"
  :default-value="['sunday', 'tuesday']"
  :options="[
    { value: 'sunday', label: 'الأحد' },
    { value: 'monday', label: 'الاثنين' },
    { value: 'tuesday', label: 'الثلاثاء' },
    { value: 'wednesday', label: 'الأربعاء' },
    { value: 'thursday', label: 'الخميس' },
  ]"
/>
```

```ts live example=horizontal framework=angular
template: `<hw-checkbox-group
  label="في أي الأيام يمكنك زيارة الفرع؟"
  name="days"
  orientation="horizontal"
  [value]="['sunday', 'tuesday']"
  [options]="[
    { value: 'sunday', label: 'الأحد' },
    { value: 'monday', label: 'الاثنين' },
    { value: 'tuesday', label: 'الثلاثاء' },
    { value: 'wednesday', label: 'الأربعاء' },
    { value: 'thursday', label: 'الخميس' },
  ]"
/>`
```

### خطأ من التطبيق

تعرض `error` ما وجده التطبيق. ولا تتحقق المجموعة من أي قاعدة سوى `required`، فيتحقق التطبيق من حدّ مثل اختيارين، ثم يتحقق منه الخادم مرة أخرى. ويُعلِّم الخطأ المجموعة بأنها غير صالحة، ويبقى إلى أن يزيله التطبيق.

```html live example=error static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="error-branches" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="error-branches-hint error-branches-error" aria-invalid="true">
  <legend class="hw-label">ما الفروع التي تناسبك؟</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="error-branches-0"><input class="hw-checkbox" id="error-branches-0" name="branches" type="checkbox" value="north" checked>فرع الشمال</label>
    <label class="hw-choice" for="error-branches-1"><input class="hw-checkbox" id="error-branches-1" name="branches" type="checkbox" value="centre" checked>فرع الوسط</label>
    <label class="hw-choice" for="error-branches-2"><input class="hw-checkbox" id="error-branches-2" name="branches" type="checkbox" value="south" checked>فرع الجنوب</label>
  </div>
  <p class="hw-hint" id="error-branches-hint">اختر فرعين على الأكثر.</p>
  <p class="hw-error" id="error-branches-error">اخترت ثلاثة فروع. اختر فرعين على الأكثر.</p>
</fieldset>
```

```tsx live example=error
<CheckboxGroup
  label="ما الفروع التي تناسبك؟"
  name="branches"
  defaultValue={['north', 'centre', 'south']}
  hint="اختر فرعين على الأكثر."
  error="اخترت ثلاثة فروع. اختر فرعين على الأكثر."
  options={[
    { value: 'north', label: 'فرع الشمال' },
    { value: 'centre', label: 'فرع الوسط' },
    { value: 'south', label: 'فرع الجنوب' },
  ]}
/>
```

```vue live example=error
<CheckboxGroup
  label="ما الفروع التي تناسبك؟"
  name="branches"
  :default-value="['north', 'centre', 'south']"
  hint="اختر فرعين على الأكثر."
  error="اخترت ثلاثة فروع. اختر فرعين على الأكثر."
  :options="[
    { value: 'north', label: 'فرع الشمال' },
    { value: 'centre', label: 'فرع الوسط' },
    { value: 'south', label: 'فرع الجنوب' },
  ]"
/>
```

```ts live example=error framework=angular
template: `<hw-checkbox-group
  label="ما الفروع التي تناسبك؟"
  name="branches"
  [value]="['north', 'centre', 'south']"
  hint="اختر فرعين على الأكثر."
  error="اخترت ثلاثة فروع. اختر فرعين على الأكثر."
  [options]="[
    { value: 'north', label: 'فرع الشمال' },
    { value: 'centre', label: 'فرع الوسط' },
    { value: 'south', label: 'فرع الجنوب' },
  ]"
/>`
```

### مجموعة مخصّصة للقراءة فقط

تعرض المجموعة المخصّصة للقراءة فقط اختيارات لا يستطيع القارئ تغييرها. وتبقى خياراتها في ترتيب التنقل بالمفتاح Tab، ويُرسل النموذج المحدَّد منها. ويبيّن النص الإرشادي سبب ثبات الاختيارات.

```html live example=readonly static differences=checkbox-group-adapter-attributes
<fieldset class="hw-field hw-checkbox-group" id="readonly-checks" data-hw="checkbox-group" data-orientation="vertical" data-hw-readonly="true" aria-describedby="readonly-checks-hint">
  <legend class="hw-label">إجراءات التحقق المكتملة</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="readonly-checks-0"><input class="hw-checkbox" id="readonly-checks-0" name="checks" type="checkbox" value="identity" checked readonly aria-disabled="true">الهوية</label>
    <label class="hw-choice" for="readonly-checks-1"><input class="hw-checkbox" id="readonly-checks-1" name="checks" type="checkbox" value="signature" readonly aria-disabled="true">التوقيع</label>
    <label class="hw-choice" for="readonly-checks-2"><input class="hw-checkbox" id="readonly-checks-2" name="checks" type="checkbox" value="payment" readonly aria-disabled="true">الدفع</label>
  </div>
  <p class="hw-hint" id="readonly-checks-hint">يحدّدها الموظف المختص.</p>
</fieldset>
```

```tsx live example=readonly
<CheckboxGroup
  label="إجراءات التحقق المكتملة"
  name="checks"
  defaultValue={['identity']}
  readOnly
  hint="يحدّدها الموظف المختص."
  options={[
    { value: 'identity', label: 'الهوية' },
    { value: 'signature', label: 'التوقيع' },
    { value: 'payment', label: 'الدفع' },
  ]}
/>
```

```vue live example=readonly
<CheckboxGroup
  label="إجراءات التحقق المكتملة"
  name="checks"
  :default-value="['identity']"
  readonly
  hint="يحدّدها الموظف المختص."
  :options="[
    { value: 'identity', label: 'الهوية' },
    { value: 'signature', label: 'التوقيع' },
    { value: 'payment', label: 'الدفع' },
  ]"
/>
```

```ts live example=readonly framework=angular
template: `<hw-checkbox-group
  label="إجراءات التحقق المكتملة"
  name="checks"
  [value]="['identity']"
  [readOnly]="true"
  hint="يحدّدها الموظف المختص."
  [options]="[
    { value: 'identity', label: 'الهوية' },
    { value: 'signature', label: 'التوقيع' },
    { value: 'payment', label: 'الدفع' },
  ]"
/>`
```

### مجموعة معطَّلة

تخرج المجموعة المعطَّلة من ترتيب التنقل بالمفتاح Tab، ولا يُرسَل منها شيء، ولا تشترط اختيارًا. ويبيّن النص الإرشادي متى يمكن الاختيار.

```html live example=disabled static
<fieldset class="hw-field hw-checkbox-group" id="disabled-services" data-hw="checkbox-group" data-orientation="vertical" aria-describedby="disabled-services-hint" disabled>
  <legend class="hw-label">الخدمات الإضافية</legend>
  <div class="hw-choice-list">
    <label class="hw-choice" for="disabled-services-0"><input class="hw-checkbox" id="disabled-services-0" name="services" type="checkbox" value="translation" disabled>الترجمة</label>
    <label class="hw-choice" for="disabled-services-1"><input class="hw-checkbox" id="disabled-services-1" name="services" type="checkbox" value="courier" disabled>التوصيل إلى العنوان</label>
  </div>
  <p class="hw-hint" id="disabled-services-hint">يمكنك الاختيار بعد إصدار الوثيقة.</p>
</fieldset>
```

```tsx live example=disabled
<CheckboxGroup
  label="الخدمات الإضافية"
  name="services"
  disabled
  hint="يمكنك الاختيار بعد إصدار الوثيقة."
  options={[
    { value: 'translation', label: 'الترجمة' },
    { value: 'courier', label: 'التوصيل إلى العنوان' },
  ]}
/>
```

```vue live example=disabled
<CheckboxGroup
  label="الخدمات الإضافية"
  name="services"
  disabled
  hint="يمكنك الاختيار بعد إصدار الوثيقة."
  :options="[
    { value: 'translation', label: 'الترجمة' },
    { value: 'courier', label: 'التوصيل إلى العنوان' },
  ]"
/>
```

```ts live example=disabled framework=angular
template: `<hw-checkbox-group
  label="الخدمات الإضافية"
  name="services"
  [disabled]="true"
  hint="يمكنك الاختيار بعد إصدار الوثيقة."
  [options]="[
    { value: 'translation', label: 'الترجمة' },
    { value: 'courier', label: 'التوصيل إلى العنوان' },
  ]"
/>`
```

### تسمية مخفية

تُخفي `labelHidden` التسمية بصريًا عندما يعرض عنوان فوق المجموعة السؤال نفسه. وتبقى التسمية اسم المجموعة لقارئ الشاشة. وتُخفى معها علامة المجموعة المطلوبة، فيذكر العنوان أو النص الإرشادي عندئذ عدد الاختيارات المطلوبة.

```html live example=hidden-label static
<div class="hw-stack">
  <h3>ما الإشعارات التي ترغب في تلقيها؟</h3>
  <fieldset class="hw-field hw-checkbox-group" id="hidden-label-notices" data-hw="checkbox-group" data-orientation="vertical">
    <legend class="hw-label hw-sr-only">ما الإشعارات التي ترغب في تلقيها؟</legend>
    <div class="hw-choice-list">
      <label class="hw-choice" for="hidden-label-notices-0"><input class="hw-checkbox" id="hidden-label-notices-0" name="notices" type="checkbox" value="decisions">القرارات الصادرة في طلباتي</label>
      <label class="hw-choice" for="hidden-label-notices-1"><input class="hw-checkbox" id="hidden-label-notices-1" name="notices" type="checkbox" value="appointments">التذكير بمواعيدي</label>
      <label class="hw-choice" for="hidden-label-notices-2"><input class="hw-checkbox" id="hidden-label-notices-2" name="notices" type="checkbox" value="services">التغييرات في الخدمات</label>
    </div>
  </fieldset>
</div>
```

```tsx live example=hidden-label
<div className="hw-stack">
  <h3>ما الإشعارات التي ترغب في تلقيها؟</h3>
  <CheckboxGroup
    label="ما الإشعارات التي ترغب في تلقيها؟"
    labelHidden
    name="notices"
    options={[
      { value: 'decisions', label: 'القرارات الصادرة في طلباتي' },
      { value: 'appointments', label: 'التذكير بمواعيدي' },
      { value: 'services', label: 'التغييرات في الخدمات' },
    ]}
  />
</div>
```

```vue live example=hidden-label
<div class="hw-stack">
  <h3>ما الإشعارات التي ترغب في تلقيها؟</h3>
  <CheckboxGroup
    label="ما الإشعارات التي ترغب في تلقيها؟"
    label-hidden
    name="notices"
    :options="[
      { value: 'decisions', label: 'القرارات الصادرة في طلباتي' },
      { value: 'appointments', label: 'التذكير بمواعيدي' },
      { value: 'services', label: 'التغييرات في الخدمات' },
    ]"
  />
</div>
```

```ts live example=hidden-label framework=angular
template: `<div class="hw-stack">
  <h3>ما الإشعارات التي ترغب في تلقيها؟</h3>
  <hw-checkbox-group
    label="ما الإشعارات التي ترغب في تلقيها؟"
    [labelHidden]="true"
    name="notices"
    [options]="[
      { value: 'decisions', label: 'القرارات الصادرة في طلباتي' },
      { value: 'appointments', label: 'التذكير بمواعيدي' },
      { value: 'services', label: 'التغييرات في الخدمات' },
    ]"
  />
</div>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createCheckboxGroup

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `label` | `string` | `false` | — |
| `value` | `readonly string[]` | `false` | — |
| `required` | `boolean` | `false` | — |
| `requiredMessage` | `string` | `false` | — |
| `onValueChange` | `(value: string[]) => void` | `false` | — |

تهيّئ الدالة `createCheckboxGroup(root, options)` عنصر `fieldset` فيه مربعات اختيار أصلية، وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="checkbox-group"`. ويوفّر الترميز عنصر `legend`، والخيارات، والنص الإرشادي والخطأ اللذين يُكتب معرّفاهما في الخاصية `aria-describedby` لعنصر `fieldset`. ويشير مربع الاختيار الذي له وصف إلى نصَّيه في الخاصيتين `aria-labelledby` و`aria-describedby`. وتضبط `data-orientation` ترتيب الخيارات.

`name` و`form` و`disabled` خصائص لمربعات الاختيار، وتعطّلها `disabled` كلها إذا كُتبت على عنصر `fieldset`. وتجعل `data-hw-readonly="true"` على الجذر المجموعة مخصّصة للقراءة فقط. ويتابع المتحكم ما يتغيّر لاحقًا من `disabled` و`data-hw-readonly`. وقبل إضافة مربع اختيار أو إزالته أتلف المتحكم، ثم أنشئه من جديد بعد ذلك.

تُقرأ `required` و`requiredMessage` أيضًا من `data-hw-required="true"` و`data-hw-required-message`. وتسمّي `label` المجموعة التي ليس لها عنصر `legend` ولا `aria-label` ولا `aria-labelledby`؛ وتُقرأ أيضًا من `data-hw-label`. وتحلّ `value` محلّ الاختيارات المكتوبة في الترميز، بعد إعادة ضبط النموذج أيضًا. ودونها ترجع المجموعة عند إعادة الضبط إلى مربعات الاختيار التي تحمل `checked` في الترميز.

يُرسل المتحكم الحدث `hw:change` على الجذر ومعه القائمة في `detail.value`، ويتلقّى `onValueChange` القائمة نفسها. ويُرجع المتحكم `value` و`setValue(value)` و`destroy()` التي تعيد الترميز إلى ما كان عليه. وتحدّد `setValue` خيارات القائمة المُمرَّرة إليها وحدها، ولا تُبلِّغ عنها. وتتجاهل القيمة التي لا يحملها أي مربع اختيار.

### React

جدول: خصائص CheckboxGroup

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
| `value` | `readonly string[]` | `false` | — |
| `defaultValue` | `readonly string[]` | `false` | `[]` |
| `onValueChange` | `(value: string[]) => void` | `false` | — |
| `requiredMessage` | `string` | `false` | — |

تحمل CheckboxGroup قائمة سلاسل نصية. مرّر `value` مع `onValueChange` لمجموعة متحكَّم فيها، أو `defaultValue` لمجموعة غير متحكَّم فيها. ويتلقّى `onValueChange` في كل استدعاء قائمة جديدة. وعند إعادة ضبط النموذج ترجع المجموعة إلى `defaultValue`، وتُبلِّغ عنها عندما تتغيّر القائمة. ويسري ذلك على المجموعة المتحكَّم فيها أيضًا: فإذا لم تُمرَّر `defaultValue` أفرغتها إعادة الضبط.

تأخذ `options` بنودًا من النوع `Option`: لكل بند `value` لا تتكرّر في المجموعة، و`label`، وعند الحاجة `description` و`disabled`. و`requiredMessage` مطلوبة مع `required`.

`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` المجموعة. ويسمّي المكوّن [حقل](./field.md) المحيط بها المجموعةَ أيضًا؛ غير أن النوع يظل يطلب الخاصية، فاكتب عندئذ `label={undefined}`. و`label` و`hint` و`error` محتوى قابل للعرض.

تصل `name` و`form` إلى مربعات الاختيار. وتصل الخصائص الأخرى لعنصر `fieldset` الأصلي، مثل `id` و`className` و`disabled`، ومعها المرجع `ref`، إلى عنصر `fieldset`. ومعرّف كل مربع اختيار هو معرّف المجموعة تتبعه شرطة ثم رقم ترتيب خياره، ويبدأ الترقيم من 0.

### Vue

جدول: خصائص CheckboxGroup وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `requiredMessage` | prop | `string` | `false` | — |
| `modelValue` | prop | `readonly string[]` | `false` | — |
| `defaultValue` | prop | `readonly string[]` | `false` | — |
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
| `update:modelValue` | event | `(value: string[]) => void` | `false` | — |

يربط `v-model` القائمة، وتضبط الخاصية `defaultValue` الاختيارات الأولية لمجموعة غير متحكَّم فيها، وتبدأ المجموعة دون اختيار إذا لم تُمرَّر. ويُبلِّغ الحدث `update:modelValue` عن كل تغيير بقائمة جديدة. وعند إعادة ضبط النموذج ترجع المجموعة إلى `defaultValue`، مع `v-model` أيضًا: فإذا لم تُمرَّر هذه الخاصية أفرغتها إعادة الضبط. ولكل `Option` الحقول التي يصفها قسم React. و`requiredMessage` مطلوبة مع `required`.

`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` أو المكوّن [حقل](./field.md) المحيط بها المجموعةَ. وتصل الخصائص مثل `id` و`class` إلى عنصر `fieldset`. ومعرّف كل مربع اختيار هو معرّف المجموعة تتبعه شرطة ثم رقم ترتيب خياره. ولا يعرض المكوّن أي منفذ، ولا يتيح أي عضو عبر مرجع القالب.

### Angular

جدول: مُدخلات hw-checkbox-group ومخرجاته ومحتواه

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
| `value` | input | `readonly string[]` | `false` | `[]` |
| `options` | input | `readonly Option[]` | `false` | `[]` |
| `readOnly` | input | `boolean` | `false` | `false` |
| `labelHidden` | input | `boolean` | `false` | `false` |
| `orientation` | input | `'horizontal' \| 'vertical'` | `false` | `'vertical'` |
| `requiredMessage` | input | `string` | `false` | `''` |
| `valueChange` | output | `string[]` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |

يحمل `HwCheckboxGroupComponent` (`hw-checkbox-group`) القائمة. اربط `[(value)]` ربطًا ثنائي الاتجاه، أو استخدم المكوّن عنصرَ تحكم في النموذج مع `ngModel` أو `formControl`. وعند إعادة ضبط النموذج ترجع المجموعة إلى الاختيارات التي بدأت بها؛ أما مع نماذج Angular فالقرار لنموذج البيانات، والقيمة null تُفرغ المجموعة. ولكل `Option` الحقول التي يصفها قسم React. والمُدخل `requiredMessage` مطلوب مع `required`.

المُدخل `label` مطلوب ما لم تسمِّ `aria-label` أو `aria-labelledby` أو عنصر `hw-field` محيط المجموعةَ. وتُكتب هاتان الخاصيتان و`aria-describedby` و`aria-invalid` على `hw-checkbox-group`، وتصل إلى عنصر `fieldset`. ويضبط `controlId` معرّف عنصر `fieldset`، ومعرّف كل مربع اختيار هو هذا المعرّف تتبعه شرطة ثم رقم ترتيب خياره. ودون `controlId` تأخذ المجموعة معرّف عنصر `hw-field` المحيط، أو معرّفًا مولَّدًا.

يُرسَل `focused` و`blurred` عندما يدخل التركيز المجموعة وعندما يغادرها، لا عندما ينتقل بين خياراتها.

توقف نماذج Angular التحقق الذي يجريه المتصفح، فلا تمنع المجموعة المطلوبة الإرسال فيها، ولا يُعرض نص `requiredMessage`. وبجانب `ngModel` أو `formControl` تصبح `required` قاعدة من قواعد نموذج البيانات، ويكون للمجموعة التي ليس فيها اختيار الخطأ `required`. ويقرؤه التطبيق ويمرّر رسالته إلى `error`، كما في [نموذج مجموعة أزرار الاختيار](./radio-group.md#angular).

## إمكانية الوصول

المجموعة عنصر `fieldset` أصلي يسمّيه عنصر `legend` الذي فيه، وكل خيار مربع اختيار أصلي داخل تسميته، فيوفّر المتصفح الأدوار والحالات والمفاتيح. وتشكّل تسمية الخيار ووصفه هدفًا واحدًا للنقر.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: مجموعة مربعات اختيار

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى الخيار المتاح التالي، ومن آخر خيار إلى خارج المجموعة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الخيار المتاح السابق، ومن أول خيار إلى خارج المجموعة. |
| <kbd>Space</kbd> | يحدّد الخيار الذي عليه التركيز، أو يلغي تحديده. |

- لكل خيار موضع تركيز خاص به، فتكلّف القائمة الطويلة من يستخدم لوحة المفاتيح خطوات كثيرة. واستخدم لها [الاختيار المتعدد](./multi-select.md)، الذي تقصّر تصفيته القائمة.
- يصف النص الإرشادي والخطأ المجموعة عبر الخاصية `aria-describedby`. والخطأ نص، وتُظهره أيضًا حافة كل خيار. وليس له دور، ولذلك ينقل التطبيق التركيز بعد الإرسال إلى خيار من المجموعة أو إلى [ملخص الأخطاء](./error-summary.md)، الذي يقود رابطه إلى أول خيار متاح.
- لا تحمل المجموعة المطلوبة التي ليس فيها اختيار `aria-invalid="true"` إلا بعد إرسال فاشل، وتبقى كذلك إلى أن يُحدَّد خيار أو يُعاد ضبط النموذج.
- يحمل كل مربع اختيار في المجموعة المخصّصة للقراءة فقط `aria-disabled="true"`، ويظل قادرًا على تلقي التركيز. ولا يغيّر الاختيارَ نقرٌ ولا <kbd>Space</kbd>.
- عند تكبير النص أو في حاوية ضيقة تمتد التسمية الطويلة على أكثر من سطر، ويبقى مربعها بجانب السطر الأول.

## الاتجاه والتوطين

ليس في مجموعة مربعات الاختيار نص مدمج: يكتب التطبيق السؤال والخيارات والنص الإرشادي والخطأ و`requiredMessage` بلغة الصفحة. ويعرض المتصفح نص `requiredMessage` كما كُتب. ويقع المربع عند بداية تسميته، أي في جهة اليمين في العربية، وتتبع الخيارات المتجاورة اتجاه الصفحة.

- يخزّن التطبيق `value` كل خيار محدَّد، وهي نفسها في كل اللغات، ولا يترجم إلا `label` و`description`.
- تتبع الرسالة التي فيها عدد، مثل عدد الاختيارات المسموح بها، قواعد لغتها. وللعربية صيغة خاصة بالمثنى، مثل «اختر فرعين».

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مجموعة مربعات الاختيار بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تربط [ملاحظات عناصر الاختيار](../nic-choices.md) عنصر التحكم بقياس 20px، والهالة التي تظهر عند المرور بالمؤشر، وعلامة التحديد، ومظهر الخيارات المعطَّلة والمخصّصة للقراءة فقط، بورقة أنماط كود المنصات المزوَّدة، مع درجة الثقة في كل ربط. أما الإطار الذي يُظهر التركيز فتكييف.
- تستخدم التسمية والنص الإرشادي والخطأ أنماط حقول النماذج التي تربطها [ملاحظات حقول الإدخال](../nic-inputs.md) بورقة الأنماط نفسها.
- تصف [ملاحظات عناصر الاختيار](../nic-choices.md) عناصر تحكم منفردة. أما قاعدة الاختيار الواحد على الأقل، ووصف الخيار، ووضع الخيارات بعضها إلى جانب بعض، والحافة التي تُعلِّم كل خيار بالخطأ، فقرارات من هوية.
