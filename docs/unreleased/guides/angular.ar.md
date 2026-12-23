---
source:
  summary: 50e161c22720
  peers-and-imports: bf89dc898867
  stylesheet: 3e86c8abe780
  text-from-the-application: 5b02d03ad1af
  example: a09ede4ba4e1
  inputs-and-outputs: d7e2d6586922
  forms: 8d245d805b32
  text-inputs: ed2755a2d7c6
  server-rendering-and-hydration: f39b22fa9b78
  further-reading: 094f92c001f1
---
# محوّل Angular

محوّل Angular هو الحزمة `@hawiyah/angular`. ويعرض عناصر أصلية من قوالب Angular التي يملكها Angular، ويأخذ كل نص من التطبيق، ويحتاج إلى تحميل ورقة الأنماط من `@hawiyah/styles` مرة واحدة.

## الاعتماديات النظيرة والاستيراد

تُعلن `@hawiyah/angular` الحزم `@angular/common` و`@angular/core` و`@angular/forms` بالنطاق `^22.0.0` وRxJS بالنطاق `^7.8.0` اعتمادياتٍ نظيرة، فيوفّرها التطبيق. وتعتمد الحزمة على `@hawiyah/core` بالإصدار نفسه وعلى tslib؛ ولا تثبّت `@hawiyah/core` مباشرة إلا عندما تستورد شيفرة التطبيق دواله المساعدة. ويصف دليل [البدء](./getting-started.md) الحزم والإصدار، ولا تكرّر هذه الصفحة أمر التثبيت.

وكل مكوّن مكوّنٌ مستقل (standalone) يبدأ اسمه المُصدَّر بالبادئة Hw وينتهي باللاحقة Component، مثل `HwTextFieldComponent`، ومحدِّده (selector) هو الاسم نفسه بأحرف صغيرة تفصل بين كلماته شرطات، مثل `hw-text-field`. ولتسعة من مكوّنات التخطيط والتنقل محدِّدٌ بالخاصية أيضًا، مثل `[hwStack]`. وتصدّر الحزمة كذلك موجّهات تُلحق بالعناصر الأصلية، مثل `HwButtonDirective` للمحدِّدين `button[hwButton]` و`a[hwButton]`، و`HwLinkDirective` للمحدِّد `a[hwLink]`. ولا يُستورد شيء ضمنيًا: فيُضاف المكوّن أو الموجّه إلى المصفوفة `imports` في المكوّن الذي يستخدمه قالبه. ولا تُعلن الحزمة آثارًا جانبية، فيجوز لأداة التجميع أن تزيل الصادرات التي لا يستخدمها التطبيق.

```ts title="src/app/name-form.ts"
import { Component } from '@angular/core';
import { HwButtonDirective, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-name-form',
  imports: [HwTextFieldComponent, HwButtonDirective],
  template: `
    <hw-text-field label="Full name" name="full-name" autocomplete="name" />
    <button hwButton type="button">Continue</button>
  `,
})
export class NameForm {}
```

يملك Angular حالة كل مكوّن وشجرة DOM الخاصة به. وتعرض الحزمة عناصر أصلية، دون عناصر مخصّصة أو مخططات أو حقن HTML في وقت التشغيل أو أدوات عرض خاصة بالإطار، فليست ترقية `@hawiyah/vanilla` جزءًا من تطبيق Angular. ويُدرج النص بالاستيفاء ولا يُعامل أبدًا على أنه HTML موثوق: فيأخذ المكوّنان [جدول](../components/table.md) و[جدول بيانات](../components/data-table.md) قالبًا للخلية ذات المحتوى الغني، ويأخذ المكوّن [أقسام قابلة للطي](../components/accordion.md) قوالب للعنوان والمحتوى الغنيين، ولا يقبل أي مكوّن سلسلة نصية من HTML.

## ورقة الأنماط

تُحمَّل ورقة الأنماط مرة واحدة، في التطبيق لا في مكوّن. ولا تستوردها الحزمة أبدًا، لأن الأنماط لا تُحمَّل ضمنيًا أبدًا. وإعادة الضبط ملف منفصل، ويبقى استيرادها اختياريًا. ويحمّل هذا الدليل ورقة الأنماط في الملف src/styles.css، كما يفعل دليل [البدء](./getting-started.md)؛ ويصلح أي موضع يحمّلها مرة واحدة.

```css title="src/styles.css"
@import '@hawiyah/styles/styles.css';
/* Optional, only when the application wants the reset: */
@import '@hawiyah/styles/reset.css';
```

والسمة ووضع الألوان والكثافة هي الخصائص `data-hw-theme` و`data-hw-mode` و`data-hw-density` على عنصر سلف. وتكتب الصفحة الجديدة الكثافة auto على عنصرها الجذر، ولها على الهاتف أحجام الهواتف، كما يذكر دليل [السمات والطباعة](../guides/theming.md#sizes-for-phones). واللغة والاتجاه خاصيتان يكتبهما التطبيق، وهما مستقلتان عن السمة وإحداهما عن الأخرى. ولا يقرأ أي مكوّن الخاصية `lang` ولا لغة المستند ولا لغة المتصفح، ولا يعرض المكوّن الخاصية `dir` إلا في الموضع الذي يوفّرها فيه التطبيق.

```html title="src/index.html"
<html lang="ar" dir="rtl" data-hw-density="auto">
  <body>
    <app-root></app-root>
  </body>
</html>
```

## النصوص من التطبيق

لا تحتوي الحزمة على نصوص مدمجة ولا ترجمات، وليس لأي مكوّن تسمية افتراضية. والمحتوى الأساسي، مثل نص الزر أو الرابط وبنود القائمة، محتوى مُسقَط أو بيانات. وكل كلمة أخرى يضعها المكوّن على عناصره مُدخلٌ. ويُسمّى المُدخل الذي يحمل سلسلة نصية باللاحقة Label للأسماء والتسميات الظاهرة، أو باللاحقة Message لنصوص الحالة والتحقق. والنص الذي يتوقف على البيانات مُدخلٌ هو دالة يبدأ اسمها بالبادئة get وينتهي باللاحقة Label أو Message: تتلقى البيانات وتعيد السلسلة النصية كاملة، ولا يضيف المكوّن إليها كلمات ولا علامات ترقيم.

والنص الذي يحتاج إليه المكوّن دائمًا مُدخلٌ مطلوب، فيكون غيابه خطأً في أنواع القالب. ويتطلّب المكوّن [حوار](../components/dialog.md) المُدخلين `title` و`closeLabel`، ويتطلّب المكوّن [اختيار قابل للبحث](../components/combobox.md) المُدخلين `emptyMessage` و`getResultsMessage`. والنص الذي تحتاج إليه ميزة ما مطلوبٌ مع تلك الميزة: فالمُدخل `requiredMessage` في [اختيار قابل للبحث](../components/combobox.md) مطلوب مع `required`، والمُدخل `closeLabel` في [تنبيه](../components/alert.md) مطلوب ما دام مستمعٌ للمُخرج `dismissed` مربوطًا.

```ts title="src/app/city-select.ts"
import { Component } from '@angular/core';
import { HwComboboxComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-city-select',
  imports: [HwComboboxComponent],
  template: `
    <hw-combobox label="City" name="city" [options]="cities" [(value)]="city"
      emptyMessage="No matching cities" [getResultsMessage]="results" />
  `,
})
export class CitySelect {
  city = '';
  cities = [{ value: 'riyadh', label: 'Riyadh' }];
  results = (count: number) => `Results: ${count}`;
}
```

وعندما يغيب نص مطلوب في وقت التشغيل، لا يعرض المكوّن شيئًا مكانه ويحذف الخاصية؛ ولا يخترع اسمًا ولا يخفي عنصر التحكم. وأثناء التطوير يُصدر تحذيرًا مرة واحدة لكل مكوّن ولكل مُدخل عبر `console.warn`، بالبادئة «Hawiyah:». ويبقى البناء الذي تكون فيه `ngDevMode` بالقيمة false صامتًا. والقيد الذي تغيب رسالته يمنع إرسال النموذج مع ذلك.

والمكوّن الذي ينسّق تاريخًا أو يرتّب نصوصًا يأخذ من التطبيق الإعدادات المحلية، وهي وسم لغة واحد وفق BCP 47: فيتطلّب [تقويم](../components/calendar.md) و[اختيار تاريخ](../components/date-picker.md) و[جدول بيانات](../components/data-table.md) المُدخل `locale`، ولا يُصرَّف القالب الذي يخلو منه. ولا تختار الحزمة إعدادات محلية من عندها، ولا تستدعي بنفسها أي دالة من دوال التدويل.

## مثال

المثال [إدخال نصي](../components/text-field.md) بتسمية ظاهرة ونص إرشادي، ثم إدخال نصي داخل [حقل](../components/field.md) يوفّر التسمية والنص الإرشادي. والتسمية والنص الإرشادي مُدخلان يحملان نصًا، ويعرض المكوّن عنصر الإدخال الأصلي الذي يصفانه.

```html live example=text-field differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="text-field-name" id="text-field-name-label">الاسم الكامل</label>
  <input class="hw-input" id="text-field-name" name="full-name" autocomplete="name" aria-describedby="text-field-name-hint">
  <p class="hw-hint" id="text-field-name-hint">اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية.</p>
</div>
```

```tsx live example=text-field
<TextField label="الاسم الكامل" name="full-name" autoComplete="name" hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />
```

```vue live example=text-field
<TextField label="الاسم الكامل" name="full-name" autocomplete="name" hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />
```

```ts live example=text-field framework=angular
template: `<hw-text-field label="الاسم الكامل" name="full-name" autocomplete="name" hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />`
```

يجمع [حقل](../components/field.md) التسمية والنص الإرشادي ورسالة الخطأ حول عنصر تحكم واحد. ويأخذ مكوّن التحكم بالقيمة من هوية المُعلَن داخله المعرّفَ والاسمَ الميسّر والوصفَ من الحقل، فليس لعنصر التحكم في هذا المثال `label` خاص به.

```html live example=field differences=field-adapter-markup
<div class="hw-field">
  <label class="hw-label" for="field-title" id="field-title-label">عنوان الطلب</label>
  <input class="hw-input" id="field-title" name="title" aria-describedby="field-title-hint">
  <p class="hw-hint" id="field-title-hint">اكتب عنوانًا قصيرًا يميّز الطلب.</p>
</div>
```

```tsx live example=field
<Field controlId="field-title" label="عنوان الطلب" hint="اكتب عنوانًا قصيرًا يميّز الطلب.">
  <TextField name="title" />
</Field>
```

```vue live example=field
<Field control-id="field-title" label="عنوان الطلب" hint="اكتب عنوانًا قصيرًا يميّز الطلب.">
  <TextField name="title" />
</Field>
```

```ts live example=field framework=angular
template: `<hw-field controlId="field-title" label="عنوان الطلب" hint="اكتب عنوانًا قصيرًا يميّز الطلب."><hw-text-field name="title" /></hw-field>`
```

## المُدخلات والمُخرجات

يأخذ المكوّن بياناته وخياراته مُدخلاتٍ، ويُبلغ عن التغييرات عبر المُخرجات. وكل مكوّن تحكم بالقيمة، مثل [إدخال نصي](../components/text-field.md)، يأخذ المُدخلات والمُخرجات الواردة في الجدول التالي.

جدول: مدخلات كل مكوّن تحكم بالقيمة ومخرجاته

| المُدخل أو المُخرج | النوع والقيمة الافتراضية | ملاحظات |
| --- | --- | --- |
| `controlId` في [إدخال نصي](../components/text-field.md) | `string`؛ معرّف مولَّد | معرّف عنصر التحكم الأصلي. ويتقدّم معرّف التطبيق، ثم معرّف `hw-field` المحيط، ثم معرّف مولَّد يبقى هو نفسه على الخادم وبعد الإماهة (hydration). ومنه تُشتق معرّفات التسمية والنص الإرشادي ورسالة الخطأ. |
| `label` في [إدخال نصي](../components/text-field.md) | `string`؛ فارغ | التسمية الظاهرة. ودونها لا يُعرض عنصر تسمية. |
| `name` في [إدخال نصي](../components/text-field.md) | `string`؛ فارغ | الاسم الذي تُرسل القيمة تحته. |
| `form` | `string`؛ فارغ | معرّف النموذج المالك عندما لا يكون عنصر التحكم من العناصر المتفرّعة منه. ويُكتب في الخاصية `form` على كل عنصر تحكم أصلي يعرضه المكوّن. |
| `hint` و`error` في [إدخال نصي](../components/text-field.md) | `string`؛ فارغ | فقرتان بعد عنصر التحكم، بهذا الترتيب. وليس للمُدخل `error` في [إدخال نصي](../components/text-field.md) الذي يمرّره التطبيق أي دور. |
| `required` و`disabled` في [إدخال نصي](../components/text-field.md) | `boolean`؛ `false` | يُورث `required` أيضًا من `hw-field` المحيط. |
| `aria-label` و`aria-labelledby` و`aria-describedby` | `string \| null`؛ `null` | تُمرَّر إلى عنصر التحكم الأصلي، أو إلى عنصر `fieldset` في المجموعة. |
| `aria-invalid` | `boolean`؛ `false` | يُمرَّر؛ ولا تضبط `aria-invalid="false"` شيئًا. |
| `value` و`valueChange` في [إدخال نصي](../components/text-field.md) | بحسب عنصر التحكم | ويُكتبان أيضًا بالصيغة `[(value)]`. |
| `focused` و`blurred` في [إدخال نصي](../components/text-field.md) | حدث التركيز الأصلي | يُرسلان عند انتقال التركيز الأصلي إلى عنصر تحكم منفرد وعند مغادرته إياه. وتُرسلهما المجموعة، مثل `hw-radio-group` أو `hw-toggle-group`، عندما يدخل التركيز عنصر `fieldset` الخاص بها وعندما يغادره، ولا يُرسل الانتقال بين خيارين شيئًا. ويُرسلان لعناصر التحكم المخصّصة للقراءة فقط، ولا يُرسلان أبدًا للمعطَّلة. |

لا تُطلَق أبدًا مستمعات `focus` و`blur` المكتوبة على العنصر المضيف، لأن الأحداث الأصلية لا تنتشر إلى العناصر الأعلى: فاستخدم المُخرجين `focused` و`blurred` في [إدخال نصي](../components/text-field.md). ولا تستطيع الحزمة ضبط الخصائص الأصلية `enterkeyhint` و`autocapitalize` و`spellcheck` و`list` و`title` و`tabindex` على عنصر تحكم من هوية؛ ولضبطها، اكتب عنصر إدخال أصليًا بالصنف `hw-input` داخل `hw-field`.

وليس للحالة غير القيمة وضعٌ متحكَّم فيه فقط في Angular. وينطبق ذلك على حالات مثل `open` في [حوار](../components/dialog.md)، و`visible` في [كلمة المرور](../components/password-field.md)، و`expanded` في [عرض شجري](../components/tree-view.md)، و`sortKey` و`sortDirection` في [جدول بيانات](../components/data-table.md). والمُدخل المكتوب مرة واحدة هو الحالة الأولية، ويطبّق المكوّن التغيير الذي يُجريه القارئ ويُبلغ عنه عبر مُخرج يحمل اسم الحالة مع اللاحقة Change، مثل `openChange` في [حوار](../components/dialog.md). واربط الحالة ربطًا ثنائي الاتجاه بالصيغة `[(open)]` ليبقى متغيّر في مكوّن التطبيق موافقًا لها؛ ولرفض تغيير، اكتب القيمة السابقة من جديد في معالج المُخرج.

### الخصائص على العناصر المضيفة المغلِّفة

مكوّن التحكم بالقيمة عنصر مضيف يغلّف عنصر التحكم الأصلي الذي يعرضه. والخصائص `aria-label` و`aria-labelledby` و`aria-describedby` و`aria-invalid` المكتوبة على العنصر المضيف مُدخلاتٌ بهذه الأسماء. وتُمرَّر إلى عنصر التحكم الأصلي (إلى عنصر `fieldset` في المجموعة)، وتُزال من العنصر المضيف، وتكون موجودة على عنصر التحكم الأصلي في الترميز المعروض على الخادم. واكتبها خصائصَ أو اربطها بالصيغة `[aria-label]="expression"`؛ ولا يُدعم `[attr.aria-label]` على عنصر مضيف مغلِّف. وتبقى الخصائص `id` و`class` و`style` على العنصر المضيف، ويحتفظ عنصر التحكم الأصلي بمعرّف `controlId` في [إدخال نصي](../components/text-field.md)، فلا يتكرّر أي معرّف. والعناصر المضيفة لعناصر التحكم في النماذج صناديق كتلية، ما عدا `hw-toggle-group` الذي لا يولّد صندوقًا (`display: contents`) ليكون عنصر `fieldset` الخاص به هو العنصر الذي يرتّبه تخطيط flex أو grid، وتبقى الخاصية `hidden` على العنصر المضيف فعّالة.

```html title="src/app/names.html"
<hw-text-field aria-label="Full name" />
<hw-select [aria-label]="selectName" aria-describedby="note" [options]="cities" />
```

ويُسمّى عنصر التحكم، بهذا الترتيب، بالخاصية `aria-label`، ثم بالخاصية `aria-labelledby`، ثم بتسمية `hw-field` المحيط، ثم بالمُدخل `label` الخاص به. والمُدخل `label` نص لا يتطلّبه المكوّن إلا إذا تعذّر استخدامه دون اسم ولم يُعطَ أيٌّ من الثلاثة الأخرى: فلا تعرض عندئذ `hw-toggle-group` و`hw-search-field` و`hw-file-dropzone` عنصر `legend` ولا تسمية، وتُبلغ عن النص الغائب مرة واحدة أثناء التطوير.

### الحقل

يعرض `hw-field` عنصر `div` بالصنف `hw-field`، وتسميةً تشير خاصيتها `for` إلى عنصر التحكم، وعنصر التحكم المُسقَط، وفقرتي النص الإرشادي والخطأ. ويأخذ مكوّن التحكم بالقيمة من هوية المُعلَن داخله معرّفَ الحقل، ويكتسب عبر الحقل تسميته ووصفه وكونه مطلوبًا وحالة عدم صلاحيته، فلا يحتاج إلى `label` أو `controlId` أو `required` خاص به، كما يبيّن [حقل](../components/field.md).

```html title="src/app/applicant.html"
<hw-field label="Full name" hint="As written on the identity document" [error]="nameError" required>
  <hw-text-field name="name" [(value)]="name" />
</hw-field>
```

ويصل الحقل إلى عناصر التحكم المُعلَنة في القالب نفسه الذي فيه `hw-field`، لا إلى عناصر التحكم داخل عرض مكوّن آخر. ويُربط عنصر التحكم الأصلي عبر متغيّر مرجعي في القالب يكشف حالة الحقل.

```html title="src/app/city-native.html"
<hw-field #f label="City" hint="City of residence" [error]="cityError" required>
  <select class="hw-select" [id]="f.controlId" [required]="f.required"
    [attr.aria-describedby]="f.descriptionIds" [attr.aria-invalid]="f.invalid ? 'true' : null">
    <option value="riyadh">Riyadh</option>
    <option value="jeddah">Jeddah</option>
  </select>
</hw-field>
```

ويقرأ عنصر التحكم الذي يكتبه التطبيق الحالة نفسها من رمز الحقن المُصدَّر `HW_FIELD`، الذي نوع سياقه `HwFieldContext`، ويحقنه مع ضبط الخيارين optional وhost على القيمة true.

## النماذج

تنفّذ مكوّنات التحكم بالقيمة واجهة موصّل القيمة في نماذج Angular، فتعمل مع `ngModel` ومع النماذج التفاعلية عبر `formControl` و`formControlName`. ويمكن بدلًا من ذلك ربط عنصر التحكم بالصيغة `[(value)]`؛ ولا تُستخدم الطريقتان على عنصر التحكم نفسه. ويعرض المُدخل `error` في [إدخال نصي](../components/text-field.md) ملاحظات التحقق، أما القرارات المتعلقة بالصلاحية فللنموذج.

```ts title="src/app/applicant-form.ts"
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HwButtonDirective, HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-applicant-form',
  imports: [FormsModule, HwTextFieldComponent, HwButtonDirective],
  template: `
    <form #form="ngForm" (ngSubmit)="save()">
      <hw-text-field label="Full name" name="full-name" autocomplete="name"
        [(ngModel)]="fullName" [required]="true" />
      <button hwButton type="submit">Save</button>
      <button hwButton variant="secondary" type="button" (click)="form.resetForm()">Reset</button>
    </form>
  `,
})
export class ApplicantForm {
  fullName = '';
  save() {
    // The application saves the value here.
  }
}
```

وإعادة الضبط الأصلية للنموذج تغييرٌ في القيمة يُجريه النموذج. وعندما يكون على عنصر التحكم موجّه من نماذج Angular، يملك نموذج البيانات القيمة: فلا يغيّر المكوّن شيئًا بنفسه، ويعرض ما يحمله نموذج البيانات، وهو ما تكتبه موجّهات النماذج في Angular عند إعادة الضبط. ودون هذا الموجّه تعود القيمة إلى القيمة التي كان المكوّن يحملها بعد مُدخلاته الأولى، ويُرسلها `valueChange` في [إدخال نصي](../components/text-field.md) مرة واحدة، وذلك فقط عندما تختلف عن القيمة الحالية. وليس في Angular مُدخل للقيمة الافتراضية. وتُعاد أيضًا عناصر التحكم المخصّصة للقراءة فقط والمعطَّلة إلى قيمها، ولا تفعل إعادة الضبط التي مُنع سلوكها الافتراضي شيئًا. وتُخفى كلمة المرور في [كلمة المرور](../components/password-field.md) من جديد عند إعادة الضبط. ولإعادة الضبط من الشيفرة، استدعِ `resetForm()` أو تابع إعادة الضبط في مجموعة النموذج. وللإبقاء على قيمة عند إعادة الضبط، عالج الحدث `reset` للنموذج واستدعِ `preventDefault()`.

### حالة الصلاحية

يضبط مكوّن إدخال النص `aria-invalid="true"` على عنصر التحكم الأصلي الخاص به عندما يمرّر التطبيق نص `error` غير فارغ إلى [إدخال نصي](../components/text-field.md) أو `aria-invalid` صريحًا، أو عندما يكون في `hw-field` المحيط خطأ. ولا يُضبط أبدًا لأن عنصر تحكم مطلوبًا ما زال فارغًا قبل الإرسال. ويحتفظ المتصفح بتحققه الأصلي من قيود الإدخال: فعند إرسال يمنعه المتصفح، لا يُمنع السلوك الافتراضي للحدث `invalid`، فينقل المتصفح التركيز إلى عنصر التحكم ويعرض رسالته.

ويعرض عنصر التحكم المطلوب ذو التسمية الظاهرة علامة واحدة، هي عنصر `span` بالصنف `hw-required-marker` والخاصية `aria-hidden`، وهو الابن الأخير لتسميته، ولا يوجد مُدخل للرمز الذي تعرضه. ولا تكون العلامة أبدًا الوسيلة الوحيدة لنقل المعلومة: فتحتفظ مكوّنات إدخال النص بالخاصية الأصلية `required`. ولا تكتب نجمة في `label` بيدك.

## مكوّنات إدخال النص

تعرض خمسة مكوّنات عنصر `input` أو `textarea` أصليًا لإدخال نص أو رقم أو كلمة مرور. وتشترك في المُدخلات والمُخرجات المذكورة أعلاه، وفي قواعد [الحقل](#field) و[النماذج](#forms).

جدول: مكوّنات إدخال النص

| المكوّن | المحدِّد | القيمة | النص المطلوب |
| --- | --- | --- | --- |
| `HwTextFieldComponent` | `hw-text-field` | `string` | لا يوجد؛ ويحتاج عنصر التحكم إلى اسم من `label` أو `aria-label` أو `aria-labelledby` أو من `hw-field` محيط. |
| `HwTextareaComponent` | `hw-textarea` | `string` | لا يوجد؛ ويحتاج إلى الاسم نفسه الذي يحتاج إليه الإدخال النصي. |
| `HwNumberFieldComponent` | `hw-number-field` | `number \| null` | لا يوجد؛ ويحتاج إلى الاسم نفسه الذي يحتاج إليه الإدخال النصي. |
| `HwPasswordFieldComponent` | `hw-password-field` | `string` | `showLabel` و`hideLabel` في [كلمة المرور](../components/password-field.md). |
| `HwSearchFieldComponent` | `hw-search-field` | `string` | `clearLabel` في [حقل بحث](../components/search-field.md)، واسم من `label` أو `aria-label` أو `aria-labelledby` أو من `hw-field` محيط. |

يأخذ [إدخال نصي](../components/text-field.md) الخصائص الأصلية `type` و`min` و`max` و`step` و`minLength` و`maxLength` و`pattern` عندما يدعمها النوع. ولا يكتب `autocomplete` إلا عندما يُعطى، فيكتب التطبيق رمزًا قياسيًا للمعلومة المطلوبة من القارئ، مثل `name`. وعندما تكون قيمة `type` هي `number` يبقى ما يُرسله سلسلة نصية؛ أما [حقل رقمي](../components/number-field.md) فيحمل رقمًا، ويُرسل `null` لعنصر إدخال فارغ وللنص الذي لم يصبح رقمًا بعد، بينما يحتفظ عنصر الإدخال بما كتبه القارئ. وليس للمكوّن [مساحة نصية](../components/textarea.md) قيمة افتراضية للخاصية `rows`، فيأتي الارتفاع من ورقة الأنماط، ويضبط `[rows]="4"` عدد الأسطر. ولا يكتب المكوّن [كلمة المرور](../components/password-field.md) كذلك `autocomplete` إلا عندما يُعطى، لأن التطبيق يعرف هل يطلب الحقل كلمة المرور الحالية أم كلمة مرور جديدة، ولا تغيّر القيمة التي تكتبها نماذج Angular حالته `visible`. ويُبلغ المكوّن [حقل بحث](../components/search-field.md) عن الاستعلام عبر `searched` عند الضغط على Enter إذا لم يكن أي اقتراح نشطًا، ويحتاج إلى `searchLabel` عند ضبط `showSearchButton`، وإلى `getResultsMessage` عند تمرير `suggestions`.

ولا يكتب [إدخال نصي](../components/text-field.md) و[حقل رقمي](../components/number-field.md) قيمة في عنصر الإدخال الأصلي إلا عندما يتغيّر نموذج البيانات من الخارج، عبر ربط مُدخل أو `writeValue` أو إعادة ضبط النموذج، ولا يعرضها عنصر الإدخال بالفعل، فلا يُعاد أبدًا كتابة النص الذي يكتبه القارئ. وكتابة -5 تُثبت القيمة -5 في نموذج البيانات. وكتابة 1e2 تُثبت القيمة 100 في [حقل رقمي](../components/number-field.md) والسلسلة النصية 1e2 في [إدخال نصي](../components/text-field.md).

```ts title="src/app/quantity-form.ts"
import { Component } from '@angular/core';
import { HwNumberFieldComponent, HwTextareaComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-quantity-form',
  imports: [HwNumberFieldComponent, HwTextareaComponent],
  template: `
    <hw-number-field label="Quantity" name="quantity" [min]="1" [max]="10" [(value)]="quantity" />
    <hw-textarea label="Notes" name="notes" [rows]="4" [(value)]="notes" />
  `,
})
export class QuantityForm {
  quantity: number | null = null;
  notes = '';
}
```

## العرض على الخادم والإماهة

يُعرض كل مكوّن وموجّه مُصدَّر بالحزمة `@angular/platform-server` دون أن يُطلق استثناءً ودون أن يسجّل خطأً، ويمكن إماهة الناتج بالدالة `provideClientHydration()`. ولا تُخرج المكوّنات على الخادم إلا الترميز. ويبدأ في المتصفح قياسُ الفائض، وتتبّع التنقل داخل الصفحة، وحركة الأقسام القابلة للطي، والمستمعون على مستوى المستند، ويُطبَّق في المتصفح التحقق الأصلي من قيود الإدخال الذي تطبّقه بعض المكوّنات عبر `setCustomValidity`.

والخاصية `required`، و`aria-invalid` الناتجة عن `error` في [إدخال نصي](../components/text-field.md)، والرسائل موجودة في الترميز المعروض على الخادم، وكذلك `aria-label` و`aria-labelledby` و`aria-describedby` و`aria-invalid` المُمرَّرة إلى عنصر التحكم الأصلي. ولا تعمل على الخادم أي معالجة لإعادة الضبط أو التركيز أو عدم الصلاحية. والحالة التي لا ينتجها إلا التفاعل تبدأ فارغة على الخادم وفي المتصفح. ويُعرض [حوار](../components/dialog.md) و[لوحة جانبية](../components/drawer.md) ومربع الحوار في [اختيار تاريخ](../components/date-picker.md) مغلقةً على الخادم، ويفتح المتصفح أثناء تهيئة العرض مربع الحوار المفتوح افتراضيًا. ويُعرض [زر النسخ](../components/copy-button.md) في حالة الخمول، ولا يقرأ `navigator`، ولا يبدأ مؤقتًا، ولا يستدعي دالة `text` حتى يفعّله القارئ.

وتأتي المعرّفات المولَّدة من مصدر واحد قابل للحقن لكل تطبيق، هو `HwIdSource`، الذي يوفّره المُحقِن الجذر. وينشئ العرض على الخادم والإماهة مكوّنات الصفحة بالترتيب نفسه، فينتجان المعرّفات نفسها، وينتج عرضان للصفحة على الخادم ترميزًا متطابقًا. والتطبيقات التي تتشارك مستندًا واحدًا تضبط معرّف التطبيق في Angular، الذي يصبح جزءًا من كل معرّف مولَّد. والمعرّف الذي يمرّره التطبيق، مثل `controlId` في [إدخال نصي](../components/text-field.md)، يتقدّم دائمًا.

والروابط المضمّنة في الحزمة التي تشير إلى مواضع داخل الصفحة، مثل روابط التخطي في [هيكل التطبيق](../components/app-shell.md) وروابط [التنقل داخل الصفحة](../components/content-navigation.md)، تُعرض على الخادم وفي العرض الأول في المتصفح بمعرّف الجزء وحده، ويربطها المتصفح منذ أول تفاعل لتُحلّ بالنسبة إلى عنصر `base`. والتقويم المربوط عبر `ngModel` يعيد بناء شبكة أيامه مرة واحدة بعد الإماهة، لأن موجّه نموذج البيانات في نماذج Angular يسلّم قيمته في مهمة صغرى (microtask) بعد العرض الأول؛ ولا يحدث ذلك مع `[(value)]` ولا مع النماذج التفاعلية.

وتعرض اختبارات الحزمة كل صادر على الخادم وتُجري إماهة الناتج في نموذج DOM محاكى، ويذكر ملف README أنها لا تُغني عن بناء إنتاجي بأداة Angular CLI يُفحص في متصفح.

## للاستزادة

تذكر صفحات المكوّنات مُدخلات كل مكوّن ومُخرجاته في جدول Angular من قسم الواجهة البرمجية. ويعرض دليل [البدء](./getting-started.md) ورقة الأنماط وخاصيتي اللغة والاتجاه لطرق الاستخدام الأربع، وصفحة [زر](../components/button.md) هي أول صفحة مكوّن.
