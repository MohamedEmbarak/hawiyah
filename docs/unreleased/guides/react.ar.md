---
source:
  summary: 6e22e5ba40c7
  peers-and-imports: 4a27da1f3f5f
  stylesheet: d55670ef8f57
  text-from-the-application: 28feae0acf62
  example: 6f27497a14eb
  controlled-and-uncontrolled-props: ec6e9afd2754
  events: e08d2715928c
  refs: fef7fe2211e9
  server-rendering: 8b02e7e758bc
  further-reading: 723577264b43
---
# React

محوّل React هو الحزمة `@hawiyah/react`. ويعرض عناصر أصلية تملكها React، ويأخذ كل نص من التطبيق، ويحتاج إلى استيراد ورقة الأنماط من `@hawiyah/styles` مرة واحدة.

## الاعتماديات النظيرة والاستيراد

تعلن `@hawiyah/react` عن React 19 وReact DOM 19 اعتمادياتٍ نظيرة، فيوفّرهما التطبيق. ويعتمد المحوّل على `@hawiyah/core` بالإصدار نفسه؛ ولا تثبّت `@hawiyah/core` مباشرة إلا عندما تستورد شيفرة التطبيق دواله المساعدة، مثل دوال تنسيق التاريخ.

والمكوّنات صادرات مسمّاة من نقطة دخول الحزمة، ولا يُستورد شيء ضمنيًا. ولا تعلن الحزمة عن آثار جانبية، فيجوز لأداة التجميع أن تحذف الصادرات التي لا يستخدمها التطبيق. وقد يستورد مكوّنٌ مكوّناتٍ أخرى من الحزمة، فيُبقي استيراد مكوّن واحد مكوّناتٍ أخرى أيضًا. وتُصدَّر أنواع خصائص المكوّنات بجانب المكوّنات، مثل `ButtonProps` و`TextFieldProps`، وتأتي الأنواع `Option` و`Direction` و`Orientation` من `@hawiyah/core` عبر نقطة الدخول نفسها.

```tsx title="src/Application.tsx"
import { Button, TextField } from '@hawiyah/react';
import type { ButtonProps, Option } from '@hawiyah/react';
```

وتملك React كل العناصر التي تعرضها المكوّنات. ولا يركّب المحوّل أي متحكم vanilla في شجرة React، فليست `enhance()` من `@hawiyah/vanilla` جزءًا من تطبيق React.

## ورقة الأنماط

تُستورد ورقة الأنماط مرة واحدة، عند نقطة دخول التطبيق. ولا يستوردها المحوّل أبدًا، لأن الأنماط لا تُحمَّل ضمنيًا أبدًا. وإعادة الضبط ملف منفصل، ويبقى استيرادها اختياريًا.

```tsx title="src/main.tsx"
import '@hawiyah/styles/styles.css';
// Optional, only when the application wants the reset:
import '@hawiyah/styles/reset.css';
```

واللغة والاتجاه خاصيتان يضبطهما التطبيق، وهما مستقلتان. ولا يقرأ أي مكوّن الخاصية `lang` ولا لغة المستند ولا لغة المتصفح، ولا يقرأ المحوّل الخاصية `dir` إلا من DOM. والسمة ووضع الألوان والكثافة هي الخصائص `data-hw-theme` و`data-hw-mode` و`data-hw-density` على عنصر سلف. وتكتب الصفحة الجديدة الكثافة auto على عنصرها الجذر، ولها على الهاتف أحجام الهواتف، كما يذكر دليل [السمات والطباعة](../guides/theming.md#sizes-for-phones).

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <div id="root"></div>
  </body>
</html>
```

وتكتب المنطقة التي بلغة أخرى لغتها واتجاهها، ويمكن أن تكون لها سمة خاصة بها.

```tsx title="src/Region.tsx"
export function Region({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" lang="ar" data-hw-theme="dga">
      {children}
    </div>
  );
}
```

## النصوص من التطبيق

لا تحتوي الحزمة على نصوص مدمجة ولا ترجمات. وكل كلمة يضعها المكوّن على عناصره، مثل الأسماء الميسّرة وتسميات عناصر التحكم الداخلية والعناوين ورسائل التحقق، هي خاصية مكوّن، أما المحتوى الأساسي، مثل تسمية الزر، فهو العناصر الأبناء أو البيانات.

والنص الذي يحتاج إليه المكوّن دائمًا مطلوبٌ في الأنواع، فيكون غيابه خطأً في الأنواع. فالمكوّن [حوار](../components/dialog.md) يتطلب `title` و`closeLabel`، والمكوّن [اختيار قابل للبحث](../components/combobox.md) يتطلب `emptyMessage` و`getResultsMessage`. والنص الذي تحتاج إليه ميزة ما مطلوبٌ عبر نوع اتحاد على خاصية تلك الميزة: فالخاصية `requiredMessage` في [اختيار قابل للبحث](../components/combobox.md) مطلوبة مع `required`، والخاصية `closeLabel` مطلوبة مع `onDismiss` في [تنبيه](../components/alert.md). والنص الذي يتوقف على البيانات دالةٌ يبدأ اسمها بالبادئة get وينتهي باللاحقة Label أو Message، تتلقى البيانات وتعيد السلسلة النصية كاملة، ولا يضيف المكوّن إليها كلمات، كما تفعل `getResultsMessage` في [اختيار قابل للبحث](../components/combobox.md) مع عدد النتائج.

```tsx title="src/CitySelect.tsx"
import { useState } from 'react';
import { Combobox } from '@hawiyah/react';

export function CitySelect() {
  const [city, setCity] = useState('');
  return (
    <Combobox
      label="City"
      options={[{ value: 'riyadh', label: 'Riyadh' }]}
      value={city}
      onValueChange={setCity}
      emptyMessage="No matching cities"
      getResultsMessage={count => `Results: ${count}`}
    />
  );
}
```

وعندما يغيب نص مطلوب أو يكون فارغًا أثناء التشغيل، لا يعرض المكوّن شيئًا مكانه، فلا عقدة نصية ولا خاصية فارغة، ويكتب تحذيرًا مرة واحدة لكل مكوّن ولكل خاصية في سجل رسائل المتصفح أو الخادم (console)، مسبوقًا بالبادئة "Hawiyah:". ولا يُكتب التحذير إلا في بُنى التطوير. ويظل القيد الذي تغيب رسالته يمنع إرسال النموذج.

والمكوّن الذي ينسّق تاريخًا أو يرتّب نصوصًا يأخذ من التطبيق الإعدادات المحلية، وهي وسم لغة واحد بصيغة BCP 47. وينطبق ذلك على [تقويم](../components/calendar.md) و[اختيار تاريخ](../components/date-picker.md) و[جدول بيانات](../components/data-table.md)، وفيها `locale` مطلوبة. وإغفالها خطأ في الأنواع، ولا يختار المحوّل إعدادات محلية من عنده، ولا يستدعي أي دالة تدويل بقيمة افتراضية.

## مثال

المثال [إدخال نصي](../components/text-field.md) بتسمية ظاهرة ونص إرشادي. والتسمية والنص الإرشادي خاصيتان تحملان نصًا، ويعرض الحقل عنصر الإدخال الأصلي الذي تصفه التسمية والنص الإرشادي.

```html live example=field differences=text-field-adapter-attributes
<div class="hw-field">
  <label class="hw-label" for="field-name" id="field-name-label">الاسم الكامل</label>
  <input class="hw-input" id="field-name" name="full-name" autocomplete="name" aria-describedby="field-name-hint">
  <p class="hw-hint" id="field-name-hint">اكتب الاسم كما يرد في وثيقة الهوية.</p>
</div>
```

```tsx live example=field
<TextField label="الاسم الكامل" name="full-name" autoComplete="name" hint="اكتب الاسم كما يرد في وثيقة الهوية." />
```

```vue live example=field
<TextField label="الاسم الكامل" name="full-name" autocomplete="name" hint="اكتب الاسم كما يرد في وثيقة الهوية." />
```

```ts live example=field framework=angular
template: `<hw-text-field label="الاسم الكامل" name="full-name" autocomplete="name" hint="اكتب الاسم كما يرد في وثيقة الهوية." />`
```

والنص الإرشادي عنصر `p` بعد عنصر التحكم، وعنصر التحكم مرتبط به. والتسمية والنص الإرشادي ورسالة الخطأ محتوى React، فتقبل العناصر كما تقبل السلاسل النصية؛ ويُعرض النص الإرشادي ورسالة الخطأ فقرتين، فلا يقبلان إلا محتوى الصياغة (phrasing content).

## خصائص المكوّن المتحكَّم فيه وغير المتحكَّم فيه

تتبع المكوّنات التي يمكن لخاصية أن تتحكم فيها قاعدة واحدة. فالخاصية التي تحمل اسم القيمة تجعل المكوّن متحكَّمًا فيه، والخاصية التي تحمل الاسم نفسه مسبوقًا بالبادئة default تضبط القيمة الأولى للمكوّن غير المتحكَّم فيه. ويُبلَّغ عن التغيير عبر معالج يبدأ اسمه بالبادئة on وينتهي باللاحقة Change. والأزواج هي `value` و`defaultValue` و`onValueChange` في [تبويبات](../components/tabs.md)؛ و`open` و`defaultOpen` و`onOpenChange` في [حوار](../components/dialog.md)؛ و`page` و`defaultPage` و`onPageChange` في [ترقيم الصفحات](../components/pagination.md)؛ و`visible` و`defaultVisible` و`onVisibleChange` في [كلمة المرور](../components/password-field.md). والمكوّن الذي تكون خاصية قيمته `undefined` غير متحكَّم فيه. وتحتفظ بعض المكوّنات، مثل [رفع ملف](../components/file-upload.md)، بحالة وتُبلغ عنها عبر معالج دون خاصية تتحكم فيها.

```tsx title="src/Sections.tsx"
import { useState } from 'react';
import { Tabs } from '@hawiyah/react';
import type { TabItem } from '@hawiyah/react';

export function Sections({ items }: { items: readonly TabItem[] }) {
  const [section, setSection] = useState('details');
  return (
    <Tabs
      label="Application sections"
      overflowLabel="More sections"
      items={items}
      value={section}
      onValueChange={setSection}
    />
  );
}
```

ودون `value` و`onValueChange`، يحتفظ المكوّن [تبويبات](../components/tabs.md) نفسه بتحديده، بدءًا من `defaultValue` أو من أول تبويب متاح. ويُستدعى المعالج بالقيمة الجديدة مرة واحدة لكل تغيير، ولا يُستدعى عندما تبقى القيمة نفسها. ويعرض المكوّن المتحكَّم فيه قيمة التطبيق: فعندما يتجاهل التطبيق استدعاءً، يعرض المكوّن خاصيته من جديد.

وتتبع عناصر التحكم الأصلية React. فالمكوّنات [إدخال نصي](../components/text-field.md) و[مساحة نصية](../components/textarea.md) و[قائمة اختيار](../components/select.md) و[مربع اختيار](../components/checkbox.md) و[خيار واحد](../components/radio.md) و[مفتاح تبديل](../components/switch.md) تأخذ الخصائص الأصلية للقيمة أو لحالة التحديد، متحكَّمًا فيها أو غير متحكَّم فيها، وحدث التغيير الأصلي، كما تفعل العناصر الأصلية. أما عناصر التحكم المركّبة، مثل [اختيار قابل للبحث](../components/combobox.md) مع `onValueChange`، و[كلمة المرور](../components/password-field.md) مع `onVisibleChange`، و[رفع ملف](../components/file-upload.md) مع `onFilesChange`، فتُبلغ عن تغييراتها عبر هذه المعالجات.

وتتبع إعادة الضبط الأصلية للنموذج التقسيم نفسه. فيعود عنصر التحكم الأصلي غير المتحكَّم فيه إلى قيمته الافتراضية أو إلى حالة تحديده الافتراضية. ويحتفظ عنصر التحكم الأصلي المتحكَّم فيه بقيمة التطبيق أو بحالة التحديد التي يضبطها التطبيق ويعرضها. ويحتفظ عنصر التحكم المركّب بهدف إعادة الضبط، وهو قيمته الافتراضية أو القيمة الفارغة إن لم تكن له قيمة افتراضية، ويعرضه ويرسله، ويستدعي معالجه مرة واحدة عندما تتغير القيمة، ولو كان متحكَّمًا فيه؛ وعنصر التحكم المركّب المتحكَّم فيه الذي يتجاهل تطبيقه الاستدعاء يعرض قيمة التطبيق ويرسلها من جديد. ويُخفي المكوّن [كلمة المرور](../components/password-field.md) القيمة دائمًا عند إعادة الضبط، ويستدعي `onVisibleChange(false)` عندما تكون ظاهرة.

## الأحداث

تُقبل خصائص الأحداث الأصلية للعنصر الذي يعرضه المكوّن، مثل معالجات النقر والتركيز والضغط على مفتاح، وتُمرَّر إلى عنصره الأصلي الرئيسي. ويُبلغ عنصر التحكم المركّب عن تغييراته عبر معالجه الخاص بدلًا من معالج التغيير الأصلي. ويُذكر لكل مكوّن ترتيب معالج التطبيق وعمل المكوّن: فالخاصية `trigger` في [حوار](../components/dialog.md)، مثلًا، تمرّر معالج النقر الخاص بها، وتنفّذ المعالج الأصلي أولًا، ولا يُفتح مربع الحوار عندما يمنع ذلك المعالج الإجراء الافتراضي.

والأحداث التي يعرّفها المكوّن خصائص بأسلوب React، مثل `onOpenChange` في [حوار](../components/dialog.md) و`onFilesChange` في [رفع ملف](../components/file-upload.md)؛ وتسرد صفحات المكوّنات الأحداث الأخرى. وتتلقى المعالجات التي ينتهي اسمها باللاحقة Change القيمة الجديدة، وتتلقى المعالجات الأخرى معرّفًا أو بيانات أو لا شيء؛ ولا يتلقى أيٌّ منها كائن حدث. ويفصل المكوّن [اختيار قابل للبحث](../components/combobox.md) بين اثنين منها: فالمعالج `onQueryChange` يتلقى النص المكتوب فقط، والمعالج `onValueChange` يتلقى القيمة المثبَّتة، ويتلقى الخيار وسيطًا ثانيًا.

ويزيل التطبيق ما يطلب المكوّن إزالته. فالمكوّن [تنبيه](../components/alert.md) مع `onDismiss` يعرض زر إغلاق ولا يُخفي نفسه أبدًا، فيزيل التطبيق التنبيه وينقل التركيز إلى العنصر الذي تتعلق به الرسالة أو إلى عنوان المنطقة المحيطة، ولا يتركه على عنصر `body` أبدًا.

## المراجع

تمرّر React 19 المرجع (ref) خاصيةً من خصائص المكوّن، وتقبله المكوّنات دون غلاف. ويصل المرجع وخصائص HTML الأصلية الأخرى إلى العنصر الأصلي الرئيسي للمكوّن. وفي عناصر التحكم في النماذج، هذا العنصر هو عنصر الإدخال وليس تسميته: فالمكوّنات `TextField` و`Textarea` و`Select` و`Checkbox` و`Radio` و`Switch` و`Combobox` و`FileUpload` تمرّر المرجع إلى عناصر الإدخال الفعلية. ويوسّع `ButtonProps` و`TextFieldProps` الخصائص الأصلية لعنصريهما مع المرجع.

```tsx title="src/FocusField.tsx"
import { useRef } from 'react';
import { Button, TextField } from '@hawiyah/react';

export function FocusField() {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <TextField ref={input} label="Full name" name="full-name" />
      <Button onClick={() => input.current?.focus()}>Edit name</Button>
    </>
  );
}
```

ويكتب المكوّن `Button` النوع `button` ما لم يُكتب نوع آخر، فلا يُرسل الزر الموجود داخل نموذج ذلك النموذج؛ ويكتب التطبيق `type="submit"` لزر الإرسال.

## العرض على الخادم

لا يحتاج استيراد الحزمة وعرض مكوّناتها على الخادم إلى متغيرات المتصفح العامة. وتستورد اختبارات الحزمة الحزمةَ وتعرض المكوّنات على الخادم دون DOM. وتستخدم الروابط بين التسميات والنصوص الإرشادية ورسائل الخطأ وعناصر التحكم خطّاف المعرّفات في React، فتتطابق المعرّفات بين الترميز المعروض على الخادم والصفحة بعد الإماهة (hydration).

وتعتمد بعض المكوّنات على المتصفح في وقت لاحق، ويسمّي ملف README الخاص بالحزمة هذه الحالات. فالمكوّن [حوار](../components/dialog.md) يُعرض مغلقًا على الخادم، ومربع الحوار المفتوح افتراضيًا يصير مشروطًا بعد الإماهة. وعند عرض [تقويم](../components/calendar.md) على الخادم، يعطي التطبيق قيمة أولية ثابتة للخاصية `month` أو `defaultMonth` أو `value`، كي لا يتوقف العرض على التاريخ الحالي. وتُعرض روابط [التنقل داخل الصفحة](../components/content-navigation.md) وروابط التخطي في [هيكل التطبيق](../components/app-shell.md) و[ترويسة المنصة](../components/portal-header.md) و[هيكل البوابة](../components/portal-layout.md) روابطَ بمعرّف الجزء على الخادم وفي أول عرض على العميل، وتُعدَّل بعد التركيب. ولا يصل [زر النسخ](../components/copy-button.md) إلى الحافظة إلا استجابةً لتفعيل، ولا يصل إليها أبدًا أثناء العرض أو التركيب أو الإماهة.

## للاستزادة

تذكر صفحات المكوّنات خصائص كل مكوّن في جدول React من قسم الواجهة البرمجية. وتعرض صفحة [البدء](./getting-started.md) ورقة الأنماط وخاصيتي اللغة والاتجاه لطرق الاستخدام الأربع، وصفحة [زر](../components/button.md) هي أولى صفحات المكوّنات.
