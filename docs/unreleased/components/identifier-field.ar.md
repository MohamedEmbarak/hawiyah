---
source:
  summary: 06eec1376378
  example: e863047bd6d5
  variants-and-states: 2f86d2c14b9f
  api: d1baf1a92c9a
  accessibility: de14dba8b837
  rtl-and-localisation: 84c917fc38d1
  platforms-code-reference: a304118edb23
---
# حقل رقم الهوية

يطلب حقل رقم الهوية رقمًا ذا صيغة معروفة، مثل رقم الهوية الوطنية أو رقم الآيبان، في عنصر إدخال نصي واحد، ويتحقق من طريقة كتابته. والقيمة هي الرقم دون مسافات أو شرطات، بأرقام لاتينية وأحرف كبيرة.

## مثال

تأخذ `format` اسم صيغة مضمّنة في الحزم. وتصف ثلاث منها أرقامًا سعودية من عشرة أرقام: يبدأ رقم الهوية الوطنية (`national-id`) بالرقم 1، ورقم الإقامة (`residency`) بالرقم 2، ورقم السجل التجاري (`commercial-registration`) بالرقم 7. ولا يُفحص أي شيء آخر في الرقم.

استخدم حقل رقم الهوية لرقم ينقله القارئ من وثيقة أو بطاقة. واستخدم للرمز المخصّص لمرة واحدة المكوّن [رمز التحقق](./pin-input.md)، وللكمية أو المبلغ المكوّن [حقل رقمي](./number-field.md)، ولأي نص آخر المكوّن [إدخال نصي](./text-field.md).

يذكر النص الإرشادي صيغة الرقم، وتعيدها `invalidMessage` في صورة تعليمات. وتُقبل المسافات والشرطات ثم تُزال. ولا يقتطع الحقل شيئًا: فالخانة الزائدة تبقى ظاهرة ويُبلَّغ عنها. والرقم الذي لا يطابق الصيغة يمنع إرسال النموذج.

تبيّن الصيغة كيف يُكتب الرقم، ولا تثبت أنه صدر، ولا لمن صدر. ويسأل التطبيق الخدمة المسؤولة، ويتحقق خادمه مرة أخرى من كل رقم مُرسَل. وقد تكون القيمة ناقصة في أثناء الكتابة، ولذلك يستخدمها التطبيق بعد أن يصبح النموذج صالحًا.

```html live example=basic static differences=identifier-field-adapter-attributes
<div class="hw-stack">
  <div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1.">
    <label class="hw-label" for="basic-national" id="basic-national-label">رقم الهوية الوطنية</label>
    <input class="hw-input" id="basic-national" name="national-id" type="text" inputmode="numeric" aria-describedby="basic-national-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-national-hint">10 أرقام تبدأ بالرقم 1.</p>
  </div>
  <div class="hw-field" data-hw="identifier-field" data-hw-format="residency" data-hw-invalid-message="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2.">
    <label class="hw-label" for="basic-residency" id="basic-residency-label">رقم الإقامة</label>
    <input class="hw-input" id="basic-residency" name="residency" type="text" inputmode="numeric" aria-describedby="basic-residency-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-residency-hint">10 أرقام تبدأ بالرقم 2.</p>
  </div>
  <div class="hw-field" data-hw="identifier-field" data-hw-format="commercial-registration" data-hw-invalid-message="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7.">
    <label class="hw-label" for="basic-commercial" id="basic-commercial-label">رقم السجل التجاري</label>
    <input class="hw-input" id="basic-commercial" name="commercial-registration" type="text" inputmode="numeric" aria-describedby="basic-commercial-hint" data-hw-identifier-input>
    <p class="hw-hint" id="basic-commercial-hint">10 أرقام تبدأ بالرقم 7.</p>
  </div>
</div>
```

```tsx live example=basic
<div className="hw-stack">
  <IdentifierField
    format="national-id"
    label="رقم الهوية الوطنية"
    name="national-id"
    hint="10 أرقام تبدأ بالرقم 1."
    invalidMessage="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
  />
  <IdentifierField
    format="residency"
    label="رقم الإقامة"
    name="residency"
    hint="10 أرقام تبدأ بالرقم 2."
    invalidMessage="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
  />
  <IdentifierField
    format="commercial-registration"
    label="رقم السجل التجاري"
    name="commercial-registration"
    hint="10 أرقام تبدأ بالرقم 7."
    invalidMessage="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
  />
</div>
```

```vue live example=basic
<div class="hw-stack">
  <IdentifierField
    format="national-id"
    label="رقم الهوية الوطنية"
    name="national-id"
    hint="10 أرقام تبدأ بالرقم 1."
    invalid-message="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
  />
  <IdentifierField
    format="residency"
    label="رقم الإقامة"
    name="residency"
    hint="10 أرقام تبدأ بالرقم 2."
    invalid-message="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
  />
  <IdentifierField
    format="commercial-registration"
    label="رقم السجل التجاري"
    name="commercial-registration"
    hint="10 أرقام تبدأ بالرقم 7."
    invalid-message="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
  />
</div>
```

```ts live example=basic framework=angular
template: `<div class="hw-stack">
  <hw-identifier-field
    format="national-id"
    label="رقم الهوية الوطنية"
    name="national-id"
    hint="10 أرقام تبدأ بالرقم 1."
    invalidMessage="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
  />
  <hw-identifier-field
    format="residency"
    label="رقم الإقامة"
    name="residency"
    hint="10 أرقام تبدأ بالرقم 2."
    invalidMessage="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
  />
  <hw-identifier-field
    format="commercial-registration"
    label="رقم السجل التجاري"
    name="commercial-registration"
    hint="10 أرقام تبدأ بالرقم 7."
    invalidMessage="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
  />
</div>`
```

## الأشكال والحالات

### قاعدة من التطبيق

تأخذ `format` أيضًا قاعدة، لرقم لا تصفه أي صيغة مضمّنة. ويقبل هذا الحقل رقم الهوية الوطنية أو رقم الإقامة: عشرة أرقام تبدأ بالرقم 1 أو 2.

`length` هو عدد المحارف مع البادئة، أو حدّاه الأدنى والأعلى. ويسرد `prefix` النصوص التي يمكن أن يبدأ بها الرقم، ويسمح `characters` بالأرقام وحدها، أو بالأرقام والأحرف اللاتينية. ويحمل `groups` أحجام المجموعات التي يُعرض بها الرقم. وإذا كانت قيمة `check` هي `mod-97` فُحص أيضًا رقما التدقيق في رقم الآيبان، كما يعرّفهما المعيار ISO 13616. ويمكن كتابة القاعدة في موضع استخدامها: فالكائن الجديد ذو المحتوى نفسه لا يغيّر شيئًا في الحقل.

```ts title="@hawiyah/core"
type IdentifierFormat = IdentifierFormatName | IdentifierFormatRule;

type IdentifierFormatName = 'national-id' | 'residency' | 'commercial-registration' | 'iban';

interface IdentifierFormatRule {
  length: number | { min: number; max: number };
  prefix?: readonly string[];
  characters: 'digits' | 'alphanumeric';
  groups?: readonly number[];
  check?: 'mod-97';
}
```

```html live example=rule static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format='{"length":10,"prefix":["1","2"],"characters":"digits"}' data-hw-invalid-message="أدخل 10 أرقام تبدأ بالرقم 1 أو 2.">
  <label class="hw-label" for="rule-holder" id="rule-holder-label">رقم الهوية الوطنية أو رقم الإقامة</label>
  <input class="hw-input" id="rule-holder" name="holder" type="text" inputmode="numeric" aria-describedby="rule-holder-hint" data-hw-identifier-input>
  <p class="hw-hint" id="rule-holder-hint">10 أرقام تبدأ بالرقم 1 أو 2.</p>
</div>
```

```tsx live example=rule
<IdentifierField
  format={{ length: 10, prefix: ['1', '2'], characters: 'digits' }}
  label="رقم الهوية الوطنية أو رقم الإقامة"
  name="holder"
  hint="10 أرقام تبدأ بالرقم 1 أو 2."
  invalidMessage="أدخل 10 أرقام تبدأ بالرقم 1 أو 2."
/>
```

```vue live example=rule
<IdentifierField
  :format="{ length: 10, prefix: ['1', '2'], characters: 'digits' }"
  label="رقم الهوية الوطنية أو رقم الإقامة"
  name="holder"
  hint="10 أرقام تبدأ بالرقم 1 أو 2."
  invalid-message="أدخل 10 أرقام تبدأ بالرقم 1 أو 2."
/>
```

```ts live example=rule framework=angular
template: `<hw-identifier-field
  [format]="{ length: 10, prefix: ['1', '2'], characters: 'digits' }"
  label="رقم الهوية الوطنية أو رقم الإقامة"
  name="holder"
  hint="10 أرقام تبدأ بالرقم 1 أو 2."
  invalidMessage="أدخل 10 أرقام تبدأ بالرقم 1 أو 2."
/>`
```

### رقم الآيبان

الصيغة المضمّنة `iban` هي صيغة رقم الآيبان السعودي: الحرفان SA، ثم رقما التدقيق، ثم 20 محرفًا. ويُفحص رقما التدقيق، فيُبلَّغ عن الخانة المكتوبة خطأً. أما رقم الآيبان من دولة أخرى فيحتاج إلى قاعدة.

يعرض الحقل الرقم في مجموعات من أربع خانات ما دام التركيز خارجه. وعندما يحرّره القارئ يعرض الرقم متصلًا، فيبقى مؤشر الكتابة في موضعه. ويُرسَل الرقم مع النموذج دون مسافات. والرقم في هذا المثال مختلَق.

```html live example=iban static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="iban" data-hw-invalid-message="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA.">
  <label class="hw-label" for="iban-refund" id="iban-refund-label">رقم الآيبان لإعادة المبلغ</label>
  <input class="hw-input" id="iban-refund" name="iban" type="text" value="SA5300000000001234567890" aria-describedby="iban-refund-hint" data-hw-identifier-input>
  <p class="hw-hint" id="iban-refund-hint">24 خانة تبدأ بالحرفين SA.</p>
</div>
```

```tsx live example=iban
<IdentifierField
  format="iban"
  label="رقم الآيبان لإعادة المبلغ"
  name="iban"
  defaultValue="SA5300000000001234567890"
  hint="24 خانة تبدأ بالحرفين SA."
  invalidMessage="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>
```

```vue live example=iban
<IdentifierField
  format="iban"
  label="رقم الآيبان لإعادة المبلغ"
  name="iban"
  default-value="SA5300000000001234567890"
  hint="24 خانة تبدأ بالحرفين SA."
  invalid-message="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>
```

```ts live example=iban framework=angular
template: `<hw-identifier-field
  format="iban"
  label="رقم الآيبان لإعادة المبلغ"
  name="iban"
  value="SA5300000000001234567890"
  hint="24 خانة تبدأ بالحرفين SA."
  invalidMessage="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>`
```

### حقل مطلوب

يعرض الحقل المطلوب علامة بعد تسميته. وعندما يكون الحقل فارغًا يوقف المتصفح الإرسال ويعرض رسالته الخاصة، بلغة المتصفح. أما `invalidMessage` فتُعرض للرقم الذي لا يطابق الصيغة.

```html live example=required static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="national-id" data-hw-invalid-message="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1.">
  <label class="hw-label" for="required-national" id="required-national-label">رقم الهوية الوطنية<span class="hw-required-marker" aria-hidden="true"> *</span></label>
  <input class="hw-input" id="required-national" name="national-id" type="text" inputmode="numeric" aria-describedby="required-national-hint" data-hw-identifier-input required>
  <p class="hw-hint" id="required-national-hint">10 أرقام تبدأ بالرقم 1.</p>
</div>
```

```tsx live example=required
<IdentifierField
  format="national-id"
  label="رقم الهوية الوطنية"
  name="national-id"
  required
  hint="10 أرقام تبدأ بالرقم 1."
  invalidMessage="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
/>
```

```vue live example=required
<IdentifierField
  format="national-id"
  label="رقم الهوية الوطنية"
  name="national-id"
  required
  hint="10 أرقام تبدأ بالرقم 1."
  invalid-message="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
/>
```

```ts live example=required framework=angular
template: `<hw-identifier-field
  format="national-id"
  label="رقم الهوية الوطنية"
  name="national-id"
  [required]="true"
  hint="10 أرقام تبدأ بالرقم 1."
  invalidMessage="أدخل رقم الهوية الوطنية كاملًا: 10 أرقام تبدأ بالرقم 1."
/>`
```

### خطأ من التطبيق

تعرض `error` جوابًا لا يستطيع إعطاءه إلا التطبيق، مثل رقم لا وجود له في السجل. وتحلّ محلّ رسالة المكوّن، وتبقى إلى أن يزيلها التطبيق.

```html live example=error static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="commercial-registration" data-hw-invalid-message="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7.">
  <label class="hw-label" for="error-commercial" id="error-commercial-label">رقم السجل التجاري</label>
  <input class="hw-input" id="error-commercial" name="commercial-registration" type="text" inputmode="numeric" value="7000000000" aria-invalid="true" aria-describedby="error-commercial-error" data-hw-identifier-input>
  <p class="hw-error" id="error-commercial-error">لا توجد منشأة مسجّلة بهذا الرقم.</p>
</div>
```

```tsx live example=error
<IdentifierField
  format="commercial-registration"
  label="رقم السجل التجاري"
  name="commercial-registration"
  defaultValue="7000000000"
  error="لا توجد منشأة مسجّلة بهذا الرقم."
  invalidMessage="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
/>
```

```vue live example=error
<IdentifierField
  format="commercial-registration"
  label="رقم السجل التجاري"
  name="commercial-registration"
  default-value="7000000000"
  error="لا توجد منشأة مسجّلة بهذا الرقم."
  invalid-message="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
/>
```

```ts live example=error framework=angular
template: `<hw-identifier-field
  format="commercial-registration"
  label="رقم السجل التجاري"
  name="commercial-registration"
  value="7000000000"
  error="لا توجد منشأة مسجّلة بهذا الرقم."
  invalidMessage="أدخل رقم السجل التجاري كاملًا: 10 أرقام تبدأ بالرقم 7."
/>`
```

### حقل مخصّص للقراءة فقط

يبقى الحقل المخصّص للقراءة فقط في ترتيب التنقل بالمفتاح Tab ويُرسَل رقمه، فيستطيع القارئ قراءته ونسخه. ويعرض المجموعات حتى عندما يكون عليه التركيز. وإذا كان عنصر الإدخال أضيق من رقم طويل، وقع آخر الرقم خارج الجزء الظاهر، ولذلك تكتب الصفحة التي تعرض الرقم فحسب الرقمَ نصًّا.

```html live example=readonly static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="iban" data-hw-invalid-message="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA.">
  <label class="hw-label" for="readonly-iban" id="readonly-iban-label">رقم آيبان المنشأة</label>
  <input class="hw-input" id="readonly-iban" name="iban" type="text" value="SA5300000000001234567890" data-hw-identifier-input readonly>
</div>
```

```tsx live example=readonly
<IdentifierField
  format="iban"
  label="رقم آيبان المنشأة"
  name="iban"
  defaultValue="SA5300000000001234567890"
  readOnly
  invalidMessage="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>
```

```vue live example=readonly
<IdentifierField
  format="iban"
  label="رقم آيبان المنشأة"
  name="iban"
  default-value="SA5300000000001234567890"
  readonly
  invalid-message="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>
```

```ts live example=readonly framework=angular
template: `<hw-identifier-field
  format="iban"
  label="رقم آيبان المنشأة"
  name="iban"
  value="SA5300000000001234567890"
  [readOnly]="true"
  invalidMessage="أدخل رقم آيبان من 24 خانة يبدأ بالحرفين SA."
/>`
```

### حقل معطَّل

يخرج الحقل المعطَّل من ترتيب التنقل بالمفتاح Tab ولا يُرسَل منه شيء. ويبيّن النص الإرشادي متى يمكن إدخال الرقم.

```html live example=disabled static differences=identifier-field-adapter-attributes
<div class="hw-field" data-hw="identifier-field" data-hw-format="residency" data-hw-invalid-message="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2.">
  <label class="hw-label" for="disabled-residency" id="disabled-residency-label">رقم الإقامة</label>
  <input class="hw-input" id="disabled-residency" name="residency" type="text" inputmode="numeric" aria-describedby="disabled-residency-hint" data-hw-identifier-input disabled>
  <p class="hw-hint" id="disabled-residency-hint">يُتاح بعد اختيار الجنسية.</p>
</div>
```

```tsx live example=disabled
<IdentifierField
  format="residency"
  label="رقم الإقامة"
  name="residency"
  disabled
  hint="يُتاح بعد اختيار الجنسية."
  invalidMessage="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
/>
```

```vue live example=disabled
<IdentifierField
  format="residency"
  label="رقم الإقامة"
  name="residency"
  disabled
  hint="يُتاح بعد اختيار الجنسية."
  invalid-message="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
/>
```

```ts live example=disabled framework=angular
template: `<hw-identifier-field
  format="residency"
  label="رقم الإقامة"
  name="residency"
  [disabled]="true"
  hint="يُتاح بعد اختيار الجنسية."
  invalidMessage="أدخل رقم الإقامة كاملًا: 10 أرقام تبدأ بالرقم 2."
/>`
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createIdentifierField

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `format` | `IdentifierFormat` | `false` | — |
| `value` | `string` | `false` | — |
| `invalidMessage` | `string` | `false` | — |
| `label` | `string` | `false` | — |
| `onValueChange` | `(value: string) => void` | `false` | — |

تهيّئ الدالة `createIdentifierField(root, options)` عنصرًا بالصنف `hw-field` فيه عنصر إدخال أصلي يحمل الخاصية `data-hw-identifier-input`؛ وتفعل الدالة `enhance()` ذلك للعنصر الذي يحمل `data-hw="identifier-field"`. ويوفّر الترميز التسمية، وعلامة الحقل المطلوب، والنص الإرشادي الذي يُكتب معرّفه في الخاصية `aria-describedby` لعنصر الإدخال. و`name` و`form` و`required` و`disabled` و`readonly` خصائص لعنصر الإدخال. وكذلك `data-size` (`sm` أو `md` أو `lg`) و`data-variant` (`outline` أو `filled`)، وهما تضبطان حجمه ومظهره؛ ودونهما يكون الحقل بالحجم المتوسط وبالمظهر ذي الإطار.

`format` مطلوبة: فإذا غابت، أو كان الاسم غير معروف، أطلقت الدالة المُنشئة خطأً. وتُقرأ مرة واحدة، من الخيار أو من `data-hw-format`، التي تحمل اسم صيغة أو قاعدة مكتوبة بصيغة JSON. وتُقرأ `invalidMessage` أيضًا من `data-hw-invalid-message`، وتُقرأ `value` من `data-hw-value` ثم من عنصر الإدخال، وتُقرأ `label` من `data-hw-label`. ولا تسمّي `label` عنصر الإدخال إلا إذا لم يسمِّه الترميز.

يكتب المتحكم الخصائص الناتجة عن الصيغة، ومنها `type` و`dir`، ويضيف الصنف `hw-identifier-field`. ويزيل الخاصية `maxlength`، لأن المتصفح يقتطع بها الرقم الملصق قبل إزالة مسافاته. وعندما تكون للصيغة مجموعات ينقل `name` إلى عنصر إدخال مخفي يحمل الرقم دون مسافات. وتُكتب الرسالة في عنصر من الجذر يحمل الخاصية `data-hw-error`، وإلا ففي فقرة جديدة بعد النص الإرشادي. وما دامت في الجذر فقرة بالصنف `hw-error` فيها نص من التطبيق، لا يكتب المتحكم رسالة.

يُرسل المتحكم الحدث `hw:change` على الجذر ومعه القيمة في `detail.value`، ويتلقّى `onValueChange` النص نفسه. ويُرجع المتحكم `value`، و`setValue(value)` التي لا تُبلِّغ عن القيمة المُمرَّرة إليها، و`destroy()` التي تعيد الترميز إلى ما كان عليه. ويتابع المتحكم ما يتغيّر لاحقًا من `disabled` و`form` و`name` و`readonly` و`required` على عنصر الإدخال.

تطبّق ثلاث دوال من `@hawiyah/core` الصيغة خارج الحقل، وعلى الخادم أيضًا. وتأخذ كل منها نصًا ثم الصيغة. فتعطي `normalizeIdentifier` قيمة النص المكتوب أو الملصق، وتُرجع `getIdentifierViolation` السلسلة النصية الفارغة للرقم الذي يطابق الصيغة وللنص الفارغ، وتكتب `formatIdentifier` الرقم في مجموعات الصيغة، لصفحة تعرضه نصًّا.

### React

جدول: خصائص IdentifierField

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `value` | `string` | `false` | — |
| `defaultValue` | `string` | `false` | `''` |
| `onValueChange` | `(value: string) => void` | `false` | — |
| `format` | `IdentifierFormat` | `true` | — |
| `invalidMessage` | `string` | `true` | — |
| `aria-label` | `string` | `false` | — |
| `aria-labelledby` | `string` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `size` | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | `'outline' \| 'filled'` | `false` | `'outline'` |

تحمل IdentifierField سلسلة نصية. مرّر `value` مع `onValueChange` لحقل متحكَّم فيه، أو `defaultValue` لحقل غير متحكَّم فيه. ويتلقّى `onValueChange` كل تغيير، وإن كان الرقم ناقصًا، ولا يُستدعى لقيمة يضبطها التطبيق.

`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` عنصر الإدخال. ويسمّي المكوّن [حقل](./field.md) المحيط به عنصرَ الإدخال أيضًا؛ غير أن النوع يظل يطلب الخاصية، فاكتب عندئذ `label={undefined}`. و`label` و`hint` و`error` محتوى قابل للعرض.

تصل الخصائص الأخرى لعنصر الإدخال الأصلي، مثل `name` و`form` و`required` و`disabled` و`readOnly` و`placeholder` و`autoComplete`، ومعها المرجع `ref`، إلى عنصر الإدخال. ويستثني النوع الخصائص الناتجة عن الصيغة، مثل وضع الإدخال والاتجاه والطول.

### Vue

جدول: خصائص IdentifierField وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `modelValue` | prop | `string` | `false` | — |
| `defaultValue` | prop | `string` | `false` | `''` |
| `format` | prop | `IdentifierFormat` | `true` | — |
| `invalidMessage` | prop | `string` | `true` | — |
| `name` | prop | `string` | `false` | — |
| `form` | prop | `string` | `false` | — |
| `disabled` | prop | `boolean` | `false` | `false` |
| `readonly` | prop | `boolean` | `false` | `false` |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:modelValue` | event | `(value: string) => void` | `false` | — |
| `size` | prop | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | prop | `'outline' \| 'filled'` | `false` | `'outline'` |

يربط `v-model` السلسلة النصية، وتضبط الخاصية `defaultValue` القيمة الأولية لحقل غير متحكَّم فيه. ويُبلِّغ الحدث `update:modelValue` عن كل تغيير، وإن كان الرقم ناقصًا. و`label` مطلوبة ما لم تسمِّ `aria-label` أو `aria-labelledby` أو المكوّن [حقل](./field.md) المحيط به عنصرَ الإدخال.

تصل الخصائص مثل `id` و`placeholder` و`autocomplete` إلى عنصر الإدخال. ولا يعرض المكوّن أي منفذ. ويتيح مرجع القالب `element`، وهو عنصر الإدخال، و`focus()`، وهي تنقل التركيز إليه.

### Angular

جدول: مُدخلات hw-identifier-field ومخرجاته ومحتواه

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
| `format` | input | `IdentifierFormat` | `true` | — |
| `invalidMessage` | input | `string` | `true` | — |
| `placeholder` | input | `string` | `false` | `''` |
| `autocomplete` | input | `string` | `false` | `''` |
| `valueChange` | output | `string` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `size` | input | `'sm' \| 'md' \| 'lg'` | `false` | `'md'` |
| `variant` | input | `'outline' \| 'filled'` | `false` | `'outline'` |

يحمل `HwIdentifierFieldComponent` (`hw-identifier-field`) السلسلة النصية. اربط `[(value)]` ربطًا ثنائي الاتجاه، أو استخدم المكوّن عنصرَ تحكم في النموذج مع `ngModel` أو `formControl`. والمُدخل `label` مطلوب ما لم تسمِّ `aria-label` أو `aria-labelledby` أو عنصر `hw-field` محيط عنصرَ الإدخال. ويضبط `controlId` معرّف عنصر الإدخال. ويُرسَل `focused` و`blurred` عندما يدخل التركيز عنصر الإدخال وعندما يغادره، وتنقل `focus()` التركيز إليه.

يتحقق المكوّن أيضًا من صحة عنصر التحكم الخاص به في النموذج. ويعطي أحد خطأين، ولا يعطي أي خطأ ما دام عنصر التحكم معطَّلًا أو مخصّصًا للقراءة فقط. ويعني الأول أن الحقل المطلوب فارغ. ويعني الثاني أن القيمة لا تطابق الصيغة: ويحمل هذه القيمة، ويميّز بداية الرقم، وهي incomplete، من أي نص آخر، وهو invalid.

```ts title="control.errors"
{ required: true }

{ identifier: { violation: 'incomplete', actual: '10000' } }

{ identifier: { violation: 'invalid', actual: '2000000000' } }
```

## إمكانية الوصول

الرقم عنصر إدخال نصي أصلي واحد تسمّيه تسميته، فيصادف القارئ موضع تركيز واحدًا، ويوفّر المتصفح تحرير النص ولصقه. وعندما يتكوّن الرقم من أرقام وحدها يضبط المكوّن وضع الإدخال على الأرقام، فتعرض الأجهزة اللمسية لوحة مفاتيح رقمية؛ وعندما تسمح الصيغة بالأحرف يطلب منها الأحرف الكبيرة.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: حقل رقم الهوية

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى عنصر الإدخال ومنه إلى خارجه؛ وللرقم موضع تركيز واحد. |

- يصف النص الإرشادي والرسالة عنصر الإدخال عبر الخاصية `aria-describedby`. ومكان صيغة الرقم هو النص الإرشادي، لأن النص النائب في `placeholder` يختفي حالما يبدأ القارئ الكتابة. وإذا أحاط بالحقل المكوّن [حقل](./field.md)، فاكتب النص الإرشادي على حقل رقم الهوية، فيقع فوق الرسالة.
- تظهر رسالة المكوّن عندما يغادر التركيز الحقل، أو بعد إرسال فاشل، وتزول حالما يطابق الرقم الصيغة. وعندما تنقل نقرةٌ التركيز إلى خارج الحقل، تنتظر الرسالة انتهاء النقرة، فلا يتحرك عنصر التحكم الذي تحت المؤشر.
- الرسالة فقرة تحمل `role="alert"`، وهي أيضًا رسالة التحقق الأصلية لعنصر الإدخال. ويحمل عنصر الإدخال `aria-invalid="true"` ما دامت الرسالة ظاهرة، وعندما يوقف المتصفح الإرسال لأن الحقل المطلوب فارغ. وبعد إرسال فاشل ينقل المتصفح التركيز إلى أول عنصر تحكم غير صالح في النموذج.
- ليس لخطأ التطبيق دور. وعندما يرفض الخادم رقمًا، ينقل التطبيق التركيز إلى الحقل أو إلى ملخص للأخطاء.

## الاتجاه والتوطين

ليس في حقل رقم الهوية نص مدمج: يكتب التطبيق التسمية والنص الإرشادي والرسائل بلغة الصفحة. وهي تتبع اتجاه الصفحة، أما الرقم فيُكتب من اليسار إلى اليمين في كل لغة.

- تتحوّل الأرقام الهندية العربية والأرقام الفارسية إلى أرقام لاتينية، وتتحوّل الأحرف اللاتينية الصغيرة إلى أحرف كبيرة عندما تسمح الصيغة بالأحرف. وتُزال المسافات والشرطات بأنواعها وعلامات الاتجاه. ويبقى كل محرف آخر ظاهرًا ويُبلَّغ عنه.
- القيمة نص وليست كمية: يخزّنها التطبيق نصًّا ولا يُجري عليها حسابًا.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط حقل رقم الهوية بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- يتبع المكوّن وصفات إدخال بيانات الخدمات السعودية في [ملاحظات التغطية](../coverage.md): عنصر إدخال نصي واحد بلوحة مفاتيح رقمية، ورقم يُخزَّن نصًّا، ورقم آيبان يُكتب من اليسار إلى اليمين في مجموعات، وفصلٌ بين فحص الصيغة والتحقق من الرقم نفسه.
- قاعدة الأرقام السعودية الثلاثة، أي عشرة أرقام أولها 1 أو 2 أو 7، قرار من هوية. ولا تذكر مواد كود المنصات المزوَّدة صيغة لهذه الأرقام، وتترك [ملاحظات التغطية](../coverage.md) التحقق منها للتطبيق.
- يستخدم عنصر الإدخال وتسميته والنص الإرشادي والخطأ عناصر التحكم في النماذج التي تربطها [ملاحظات حقول الإدخال](../nic-inputs.md) بورقة أنماط كود المنصات المزوَّدة، مع درجة الثقة في كل ربط.
