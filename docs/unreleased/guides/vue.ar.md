---
source:
  summary: a537fb275488
  peers-and-imports: d6cfb2463a1b
  stylesheet: b2087bf6410e
  models-and-events: 0717beaf6f99
  slots: 831c68c89c8f
  server-rendering: 3a0a9ca3f5e3
  text-from-the-application: 06272b49d156
  where-to-go-next: e59921afe5be
---
# Vue

يوفّر محوّل Vue، أي `@hawiyah/vue`، المكوّنات في صورة مكوّنات Vue 3 تعرض عناصر أصلية. ويتناول هذا الدليل اعتماديته النظيرة، والاستيراد، وورقة الأنماط، وربط القيم والأحداث، والمنافذ، والعرض على الخادم، وخصائص المكوّن النصية.

## الاعتماديات النظيرة والاستيراد

تعلن `@hawiyah/vue` اعتمادية نظيرة واحدة، هي Vue 3.5 أو إصدار لاحق من الفرع 3.x، وتعتمد على `@hawiyah/core` بالإصدار نفسه، فيؤدي تثبيت المحوّل إلى تثبيت الحزمة الأساسية. وتأتي ورقة الأنماط من `@hawiyah/styles`، وهي حزمة منفصلة. وتصف صفحة [البدء](getting-started.md) الحزم وإصداراتها، ويولّد قسم التثبيت في الصفحة الرئيسية للدليل الأمر من الإصدار المقيَّد.

والحزمة منشورة وحدة ES مع تعريفات أنواعها، ولا يعلن ملف البيان الخاص بها أي آثار جانبية. وكل مكوّن تصدير مُسمّى يُكتب دون بادئة: `Button` و`TextField` و`Dialog`. ولا تسجّل الحزمة أي مكوّن على مستوى التطبيق كله، فيستورد كل ملف المكوّنات التي يستخدمها قالبه. وتعيد الدالة createHawiyah() إضافة Vue تعطي مكوّنات التطبيق نصوصها المشتركة والإعدادات المحلية والتقويم، ولا تسجّل هي أيضًا أي مكوّن. وتكتب ملفات README وهذا الدليل المكوّن في القالب بصيغة PascalCase، وخصائصه بأحرف صغيرة تفصل بين كلماتها شرطات.

```vue title="src/App.vue"
<script setup lang="ts">
import { Button } from '@hawiyah/vue';
</script>

<template>
  <Button variant="primary">Continue</Button>
</template>
```

وتصدّر الحزمة أنواع البنود التي تأخذها خصائص المكوّنات، مثل `TabItem` و`MenuItem` و`TableColumn`، والنوع `Orientation` للخاصية `orientation` في المكوّن [تبويبات](../components/tabs.md). ولا تصدّر نوعًا للخاصية `variant` في المكوّن [زر](../components/button.md)، فيكتب التطبيق قيمها الحرفية.

## ورقة الأنماط

تُستورد ورقة الأنماط مرة واحدة، ولا يستوردها أي مكوّن من مكوّنات الحزمة. ويستوردها هذا الدليل عند نقطة دخول التطبيق. وإعادة الضبط ملف منفصل يختار التطبيق استيراده.

```ts title="src/main.ts"
import { createApp } from 'vue';
import App from './App.vue';
import '@hawiyah/styles/styles.css';

createApp(App).mount('#app');
```

واللغة والاتجاه والسمة ووضع الألوان والكثافة خصائص على عنصر سلف، وهي مستقلة بعضها عن بعض: `lang` و`dir` و`data-hw-theme` و`data-hw-mode` و`data-hw-density`. وتقرأ المكوّنات الاتجاه من `dir`، ولا تقرأ أبدًا `lang` ولا لغة المستند ولا لغة المتصفح. وتصف صفحة [البدء](getting-started.md) هذه الخصائص وإعادة الضبط الاختيارية. وتكتب الصفحة الجديدة الكثافة auto على عنصرها الجذر، ولها على الهاتف أحجام الهواتف، كما يذكر دليل [السمات والطباعة](../guides/theming.md#sizes-for-phones).

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <div id="app"></div>
  </body>
</html>
```

## ربط القيم والأحداث

تربط عناصر الإدخال النصية والاختيار والاختيار القابل للبحث والتبويبات وترقيم الصفحات قيمتها بالموجّه `v-model`. ويربط مربع الاختيار ومفتاح التبديل قيمة منطقية، ويربط زر الاختيار سلسلة نصية تُقارن بقيمته. ودون `v-model` يحتفظ المكوّن بحالته بنفسه، وتضبط القيمة الافتراضية حالته الأولى. والخاصية التي تُترك غير معرَّفة تجعل المكوّن غير متحكَّم فيه، ولا يُرسل المكوّن حدثًا عن تغيير يجريه التطبيق.

وفي المكوّن [إدخال نصي](../components/text-field.md)، يقابل `v-model` خاصية المكوّن `modelValue` من نوع السلسلة النصية مع الحدث `update:modelValue`، وتضبط `defaultValue` القيمة الأولى للحقل غير المتحكَّم فيه. ويربط المكوّنان [مربع اختيار](../components/checkbox.md) و[مفتاح تبديل](../components/switch.md) قيمة منطقية بالطريقة نفسها، ويربط المكوّن [تبويبات](../components/tabs.md) قيمة التبويب المحدَّد.

ويربط المكوّنان [حوار](../components/dialog.md) و[اختيار قابل للبحث](../components/combobox.md) حالة الفتح بالموجّه `v-model` على `open`؛ ودون `v-model` تضبط `defaultOpen` الحالة الأولى. ويربط المكوّن [كلمة المرور](../components/password-field.md) الخاصية `visible` بالطريقة نفسها، ودون `v-model` تضبط `defaultVisible` الحالة الأولى. وتعيد إعادة الضبط الأصلية للنموذج كل عنصر تحكم إلى قيمته الافتراضية أو إلى القيمة الفارغة، ويُرسل كل عنصر تحكم حدث التحديث الخاص به مرة واحدة، وفقط عندما تغيّر إعادة الضبط قيمته.

وتُرسل المكوّنات الأخرى أحداثًا تُسمّى باسم الإجراء. فيُرسل المكوّن [التنقل داخل الصفحة](../components/content-navigation.md) الحدث `currentChange`، ويُرسل المكوّن [زر النسخ](../components/copy-button.md) الحدث `copyResult`؛ وتكتب ملفات README المستمع في القالب باسم الحدث بأحرف صغيرة تفصل بين كلماته شرطات.

وتنتقل خصائص HTML الأصلية ومستمعو الأحداث الذين يكتبهم التطبيق على المكوّن إلى عنصر التحكم الأساسي فيه، وتُدمج الأصناف مع أصناف المكوّن، ولا يحلّ مستمعو المكوّن محلّ مستمعي التطبيق. وتُتيح عناصر التحكم في الحقول والمكوّن [زر](../components/button.md) الخاصية `element` والتابع `focus()` عبر مرجع القالب. ويُتيح المكوّن [حوار](../components/dialog.md) الخاصية `element` والتابعين `show()` و`close()`، ويضيف المكوّن [اختيار قابل للبحث](../components/combobox.md) التابعين `show()` و`close()`.

ويربط المثال المكوّن [إدخال نصي](../components/text-field.md) بمتغيّر `ref` عبر `v-model`. وفي مقاطع React وVue وAngular، تعرض الفقرة التي تحت الحقل القيمة المربوطة؛ أما مقطع `html` فترميز ثابت، فلا تغيّر الكتابة فيه شيئًا.

```html live example=model differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="model-name" id="model-name-label">الاسم الكامل</label>
  <input class="hw-input" id="model-name" name="full-name" autocomplete="name" value="أمينة الحربي">
</div>
<p>الاسم الذي أُدخل: أمينة الحربي</p>
```

```tsx live example=model
import { useState } from 'react';
import { TextField } from '@hawiyah/react';

export default function Example() {
  const [name, setName] = useState('أمينة الحربي');
  return (
    <>
      <TextField label="الاسم الكامل" name="full-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      <p>الاسم الذي أُدخل: {name}</p>
    </>
  );
}
```

```vue live example=model
<script setup lang="ts">
import { ref } from 'vue';
import { TextField } from '@hawiyah/vue';

const name = ref('أمينة الحربي');
</script>

<template>
  <TextField v-model="name" label="الاسم الكامل" name="full-name" autocomplete="name" />
  <p>الاسم الذي أُدخل: {{ name }}</p>
</template>
```

```ts live example=model framework=angular
import { Component, signal } from '@angular/core';
import { HwTextFieldComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-example',
  imports: [HwTextFieldComponent],
  template: `
    <hw-text-field label="الاسم الكامل" name="full-name" autocomplete="name" [(value)]="name" />
    <p>الاسم الذي أُدخل: {{ name() }}</p>
  `,
})
export class ExampleComponent {
  readonly name = signal('أمينة الحربي');
}
```

## المنافذ

يأخذ المكوّن المحتوى المركّب عبر المنافذ. وللمكوّن [حوار](../components/dialog.md) المنافذ `trigger` و`default` و`footer`. وفي المكوّن [حوار](../components/dialog.md)، يتلقى المنفذ `trigger` الدالة `open` التي تفتح مربع الحوار، ويتلقى المنفذان `default` و`footer` الدالة `close`. ويأخذ المكوّن [أقسام قابلة للطي](../components/accordion.md) المنفذين ذوي النطاق `title` و`content`، وهما يتلقيان البند وموضعه في القائمة. ويأخذ المكوّن [تبويبات](../components/tabs.md) المنفذين ذوي النطاق `tab` و`panel`، وهما يتلقيان البند وموضعه أيضًا، ويأخذ المكوّن [جدول](../components/table.md) منفذًا ذا نطاق لكل عمود يحلّ محلّ خلايا ذلك العمود.

ولا تحدّد تعريفات الأنواع في الحزمة نوعًا لأيّ من هذه المنافذ. وترد المنافذ التي يقرؤها المكوّن في جدول الواجهة البرمجية في صفحته، بالفئة `slot`، دون نوع.

وفي مقطع Vue، يفتح المثال [حوارًا](../components/dialog.md) من زر في المنفذ `trigger`، ويغلقه من زر في المنفذ `footer`.

```html live example=slots static differences=dialog-adapter-markup
<button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-dialog-open="slots-dialog">مراجعة الطلب</button>
<dialog class="hw-dialog" id="slots-dialog" data-hw="dialog" aria-labelledby="slots-dialog-title">
  <header class="hw-dialog-header">
    <h2 id="slots-dialog-title">مراجعة الطلب</h2>
    <button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="إغلاق" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>
  </header>
  <div class="hw-dialog-body">
    <p>تحقّق من تفاصيل طلبك قبل تقديمه.</p>
  </div>
  <footer class="hw-dialog-footer">
    <button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-dialog-close>تقديم الطلب</button>
  </footer>
</dialog>
```

```tsx live example=slots
<Dialog
  title="مراجعة الطلب"
  closeLabel="إغلاق"
  trigger={<Button variant="primary">مراجعة الطلب</Button>}
  footer={({ close }) => <Button variant="primary" onClick={close}>تقديم الطلب</Button>}
>
  <p>تحقّق من تفاصيل طلبك قبل تقديمه.</p>
</Dialog>
```

```vue live example=slots
<Dialog title="مراجعة الطلب" close-label="إغلاق">
  <template #trigger="{ open }"><Button variant="primary" @click="open">مراجعة الطلب</Button></template>
  <p>تحقّق من تفاصيل طلبك قبل تقديمه.</p>
  <template #footer="{ close }"><Button variant="primary" @click="close">تقديم الطلب</Button></template>
</Dialog>
```

```ts live example=slots framework=angular
template: `<button hwButton variant="primary" (click)="review.show()">مراجعة الطلب</button>
<hw-dialog #review title="مراجعة الطلب" closeLabel="إغلاق">
  <p>تحقّق من تفاصيل طلبك قبل تقديمه.</p>
  <button hwButton hwDialogFooter variant="primary" (click)="review.close()">تقديم الطلب</button>
</hw-dialog>`
```

## العرض على الخادم

لا يصل استيراد الحزمة ولا عرضها على الخادم إلى الكائنات العامة للمتصفح. وتأتي المعرّفات التي تولّدها المكوّنات للربط الميسّر من دالة المعرّفات التي توفّرها Vue، فيُنتج الخادم والعميل المعرّفات نفسها. ولا تربط معالجة إعادة الضبط في عناصر التحكم بالنموذج أي مستمع أثناء العرض على الخادم.

ويتوقف سلوكان على التركيب. فالحوار الذي يعرضه الخادم مفتوحًا يصبح مشروطًا بعد تركيب المكوّن، لأن مربع الحوار يصبح مشروطًا عبر الاستدعاء الأصلي للعرض المشروط في العنصر `dialog`. وتُعرض الروابط داخل الصفحة في روابط التخطي المضمّنة في الحزمة وفي روابط المكوّن [التنقل داخل الصفحة](../components/content-navigation.md) رابطًا يتكوّن من معرّف الجزء وحده على الخادم وفي العرض الأول، وبعد التركيب تُحلّ نسبةً إلى المستند الحالي تحت أي `<base href>`. وقبل الإماهة (hydration) ودون برنامج نصي، تفتح روابط التخطي المضمّنة في الحزمة وروابط التنقل داخل الصفحة، تحت `<base href>`، العنوان الأساسي مع معرّف الجزء؛ ويذكر سجل التغييرات رابط التخطي في ترويسة المنصة وروابط التنقل داخل الصفحة ضمن العيوب المعروفة.

ونقاط التحوّل في عناصر التخطيط الأساسية مكتوبة بلغة CSS وحدها، ويكتب الخادم والعميل خصائص CSS المخصّصة نفسها، فلا يتوقف أيّ من هذه العناصر على قياس لنافذة العرض ولا على الإماهة. ويُستثنى المكوّن [تبويبات](../components/tabs.md): فهو يقيس حاويته بعد التركيب لينقل التسميات الزائدة إلى عنصر الإظهار والإخفاء.

## النصوص من التطبيق

لا تحتوي الحزمة على نصوص مدمجة، فكل نص يضعه المكوّن على عناصره خاصية مكوّن دون قيمة افتراضية: الأسماء الميسّرة، وتسميات عناصر التحكم الداخلية، والعناوين التي يعرضها المكوّن، ورسائل المناطق الحيّة ورسائل التحقق. والنص الذي يُحتاج إليه دائمًا خاصية مطلوبة، مثل `title` و`closeLabel` في المكوّن [حوار](../components/dialog.md). والنص الذي تحتاج إليه ميزة ما اختياري إلى أن تُفعَّل الميزة، مثل `requiredMessage` عند ضبط `required` في المكوّن [اختيار قابل للبحث](../components/combobox.md).

والنص الذي يتوقف على البيانات خاصية مكوّن قيمتها دالة يبدأ اسمها بالبادئة get وينتهي باللاحقة Label أو Message. وتتلقى الدالة البيانات وتعيد السلسلة النصية كاملة، ولا يضيف المكوّن إليها شيئًا. ويأخذ المكوّن [اختيار قابل للبحث](../components/combobox.md) الدالة `getResultsMessage` التي تتلقى عدد النتائج. والمحتوى الأساسي للمكوّن، مثل تسمية الزر، هو منفذه الافتراضي.

وعندما يغيب نص مطلوب، لا يعرض المكوّن شيئًا مكانه، ويحذف الخاصية بدل أن يكتبها فارغة. وتبقى البنية والسلوك على حالهما، ويُصدر المكوّن تحذيرًا مرة واحدة لكل خاصية غائبة أثناء التطوير. والمكوّن الذي ينسّق تاريخًا أو يرتّب نصوصًا يأخذ الإعدادات المحلية `locale` من التطبيق، وتحتاج إليها المكوّنات [تقويم](../components/calendar.md) و[اختيار تاريخ](../components/date-picker.md) و[جدول بيانات](../components/data-table.md). ودونها لا يعرض التقويم شريط الأدوات ولا أيام الأسبوع ولا الشبكة، ولا يعرض اختيار التاريخ تاريخًا منسّقًا، ويُبقي جدول البيانات صفوفه بترتيبها في المصدر، لأن الحزمة لا ترجع أبدًا إلى الإعدادات المحلية للمتصفح.

## الصفحات التالية

يضمّ جدول الواجهة البرمجية في صفحة كل مكوّن قسمًا لمحوّل Vue فيه خصائص المكوّن وأحداثه ومنافذه. وتبدأ صفحات المكوّنات بصفحة [زر](../components/button.md).
