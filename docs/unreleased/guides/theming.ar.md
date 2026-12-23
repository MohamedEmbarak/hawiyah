---
source:
  summary: 52b237df6add
  theme-mode-and-density: fc8f5a6a0fc3
  themes: 737dec41412c
  density: 1984a5e9d27d
  semantic-tokens: 773bd7b58794
  typography-and-fonts: 051c1f89fee0
  language-and-direction: b1d625f6f6c9
  motion-and-contrast: c813a3e52b66
---
# السمات والطباعة

يُختار مظهر هوية بالخصائص `data-hw-theme` و`data-hw-mode` و`data-hw-density` على عنصر سلف، وبخصائص CSS مخصّصة دلالية. والخطوط ملف يختار التطبيق استيراده، واتجاه القراءة خيار منفصل لا يتوقف على اللغة.

## السمة والوضع والكثافة

تنطبق كل خاصية على العنصر الذي يحملها وعلى كل ما بداخله، فيمكن للتطبيق أن يضبطها مرة واحدة على الجذر أو أن يقصرها على منطقة منه. والخصائص الثلاث مستقلة بعضها عن بعض، ومستقلة عن `lang` و`dir`.

جدول: الخصائص التي تضبط المظهر

| الخاصية | القيم | القيمة الافتراضية عند غياب الخاصية |
| --- | --- | --- |
| `data-hw-theme` | dga وhawiyah وcustom | الملف التعريفي المرجعي لهيئة الحكومة الرقمية، وهو نفسه dga. |
| `data-hw-mode` | light وdark | الوضع الفاتح (light). |
| `data-hw-density` | comfortable وcompact وmobile | الكثافة comfortable. |

وهذه القيم نفسها هي الأنواع Theme وColorMode وDensity التي تصدّرها `@hawiyah/tokens`، وتنطبق الخصائص نفسها في طرق الاستخدام الأربع كلها، لأن كل محوّل يعتمد على ورقة أنماط واحدة.

```html title="index.html"
<main data-hw-theme="dga" data-hw-mode="light" data-hw-density="comfortable"
      lang="en" dir="ltr">
  <!-- application -->
</main>
```

لا تتبع ورقة الأنماط مخطط الألوان الذي يضبطه النظام. فالتطبيق يختار الوضع، ويحفظ اختياره، ويكتبه في الخاصية. وتستخدم الأوضاع والسمات المتداخلة الدالة light-dark() من CSS وخاصية CSS المسماة color-scheme، وتدعمهما Chrome وEdge من الإصدار 123، وFirefox من الإصدار 120، وSafari من الإصدار 17.5، والإصدارات اللاحقة لها. ويتلقى المتصفح الأقدم لوحة الألوان الفاتحة وبدائل داكنة صريحة، ولا يدعم كل تركيب متداخل.

وللورق دائمًا الألوان الفاتحة للسمة. ويبيّن دليل [الطباعة على الورق](../guides/printing.md) ما يتغيّر أيضًا في الصفحة المطبوعة.

والمحدِّدات الافتراضية ذات درجة خصوصية صفرية، فيتقدّم عليها محدِّد الأصناف أو محدِّد الخصائص العادي في التطبيق دون !important.

### مثال

يضبط المثال الخصائص الثلاث على عنصر يحيط بالمكوّن [بطاقة](../components/card.md). وتظهر البطاقة بالقيمة hawiyah للسمة (لوحة الألوان Signature) في الوضع الداكن وبالكثافة compact. والعنصر المحيط هو الفرق الوحيد بينها وبين البطاقة نفسها دون هذه الخصائص.

```html live example=scoped static
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <article class="hw-card">
    <header class="hw-card-header"><h3 class="hw-card-title">طلب الخدمة SR-2041</h3></header>
    <div class="hw-card-body">
      <p class="hw-card-description">طلبك للحصول على نسخة من مستند قيد الدراسة.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-button" href="/requests/sr-2041">عرض تفاصيل الطلب</a></footer>
  </article>
</div>
```

```tsx live example=scoped
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <Card
    header={<h3 className="hw-card-title">طلب الخدمة SR-2041</h3>}
    footer={<a className="hw-button" href="/requests/sr-2041">عرض تفاصيل الطلب</a>}
  >
    <p className="hw-card-description">طلبك للحصول على نسخة من مستند قيد الدراسة.</p>
  </Card>
</div>
```

```vue live example=scoped
<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <Card>
    <template #header><h3 class="hw-card-title">طلب الخدمة SR-2041</h3></template>
    <p class="hw-card-description">طلبك للحصول على نسخة من مستند قيد الدراسة.</p>
    <template #footer><a class="hw-button" href="/requests/sr-2041">عرض تفاصيل الطلب</a></template>
  </Card>
</div>
```

```ts live example=scoped framework=angular
template: `<div data-hw-theme="hawiyah" data-hw-mode="dark" data-hw-density="compact">
  <hw-card>
    <h3 hwCardHeader class="hw-card-title">طلب الخدمة SR-2041</h3>
    <p class="hw-card-description">طلبك للحصول على نسخة من مستند قيد الدراسة.</p>
    <a hwCardFooter class="hw-button" href="/requests/sr-2041">عرض تفاصيل الطلب</a>
  </hw-card>
</div>`
```

## السمات

السمة dga هي الملف التعريفي الافتراضي، وهي مربوطة بلقطة أساس كود المنصات التي تسجّلها `@hawiyah/tokens` في الملف reference/dga-foundations.json؛ وتاريخ التصدير في ذلك الملف هو تاريخ التصدير، وليس رقم إصدار. ولونها الأساسي #1B8354. ويستخدمها الجذر الذي لا يحمل خاصية السمة، والجذر الذي يحمل data-hw-theme="dga".

أما hawiyah فتحتفظ بلوحة الألوان الأصلية Signature وبمقاييس الأساس الأصلية. وتبدأ custom من قيم dga نفسها، وهي موجودة للتطبيق الذي يوفّر قيم إعادة التعريف الخاصة به. والتطبيق الذي يريد لوحة الألوان السابقة يختار hawiyah صراحةً.

جدول: بعض القيم التي تختلف بين السمتين dga وhawiyah

| الخاصية | قيمة dga | قيمة hawiyah |
| --- | --- | --- |
| `--hw-color-primary`، الوضع الفاتح | اللون #1B8354 | اللون #006a64 |
| `--hw-color-primary`، الوضع الداكن | اللون #1B8354 | اللون #7bd4c6 |
| `--hw-color-canvas`، الوضع الفاتح | اللون #F9FAFB | اللون #f7f5ee |
| `--hw-color-canvas`، الوضع الداكن | اللون #111927 | اللون #111d1e |
| `--hw-color-focus`، الوضع الفاتح | اللون #161616 | اللون #156bcd |
| `--hw-radius-md` | القيمة 0.5rem | القيمة 0.625rem |
| `--hw-leading-normal` | 1.5 | 1.65 |
| `--hw-text-4xl` | القيمة 2.25rem | القيمة 3rem |
| `--hw-content-max` | القيمة 80rem | القيمة 78rem |
| `--hw-duration-switch` | القيمة 200ms | القيمة 180ms |
| `--hw-duration-spinner` | القيمة 1000ms | القيمة 700ms |

وهذه القيم هي قيم الملف tokens.css المنشور في `@hawiyah/tokens`. وارتفاعات عناصر التحكم مشتركة بين السمتين وتتبع الكثافة، كما يذكر القسم التالي. ولا يعيد اختيار hawiyah كل تفاصيل إصدار سابق، فالتطبيق الذي يغيّر السمة يراجع قيم إعادة التعريف الخاصة به والمسافات وحالات التركيز والتحقق في اتجاهَي القراءة كليهما.

## الكثافة

تضبط الكثافة ارتفاع عناصر التحكم والحشوة على محورها السطري، والفجوة في التخطيطات، والحشوة في خلايا الجداول. ولا تغيّر أي لوحة ألوان.

جدول: أحجام عناصر التحكم في كل كثافة بوحدة rem

| الخاصية | الكثافة comfortable | الكثافة compact | الكثافة mobile |
| --- | --- | --- | --- |
| `--hw-control-height` | 2.5 | 2 | 2.5 |
| `--hw-control-height-sm` | 2 | 1.5 | 2 |
| `--hw-control-height-lg` | 2.75 | 2.5 | 2.75 |
| `--hw-control-field-min-height` | 0 | 0 | 2.75 |
| `--hw-density-gap` | 1 | 0.75 | 1 |

عندما يكون حجم الخط في الجذر 16 px، يبلغ ارتفاع الزر الافتراضي 40 px وارتفاع الزر الكبير 44 px في الكثافتين comfortable وmobile، ويبلغان 32 px و40 px في الكثافة compact. والكثافة mobile ملف تعريفي صريح تشترك فيه المحوّلات الأربعة: فللحقول النصية ذات السطر الواحد ولعناصر الاختيار select حدّ أدنى للارتفاع قدره 44 px، ولا يختار عرضُ نافذة العرض هذه الكثافة أبدًا. ولا يُطبَّق الحد الأدنى البالغ 44 px على عناصر textarea؛ فلها حدّ أدنى خاص بها للارتفاع، ويمكن تغيير ارتفاعها. وقد تحتاج عناصر التحكم في الكثافة compact وعناصر التحكم الصغيرة إلى مسافة إضافية حولها عندما يكون اللمس وسيلة الإدخال الرئيسية.

## رموز التصميم الدلالية

تقرأ المكوّنات خصائص CSS المخصّصة الدلالية التي تبدأ أسماؤها بالبادئة --hw- لألوانها وخطوطها ومسافاتها. ولتغيير المظهر، أعد تعريف خاصية دلالية على العنصر الذي يحدّ التغيير، بدلًا من إعادة كتابة قواعد المكوّن.

جدول: مجموعات الرموز في @hawiyah/tokens

| المجموعة | الغرض |
| --- | --- |
| مجموعة color | الأسطح، والنص، والحدود، والعلامة التجارية، والتغذية الراجعة الدلالية، والتركيز، وأدوار الحالة المعطَّلة والألوان المعكوسة. |
| font وtext وweight وleading | مجموعات الخطوط، وسلّم أحجام النص، وأوزان الخط، وارتفاعات الأسطر. |
| space وradius وshadow | سلّم المسافات، والزوايا، والارتفاع البصري. |
| control وdensity | ارتفاعات عناصر التحكم، والحشوة على المحور السطري، والفجوة في التخطيطات، وكثافة خلايا الجداول. |
| duration وease | توقيت الحركة؛ وتراعي أنماط المكوّنات تقليل الحركة. |
| focus وz وcontent | حلقة التركيز، ومستويات التراكب، وعرض المحتوى. |

ولكل حالة من حالات عنصر التحكم أدوار خاصة بها، فتظهر الحالة بالمظهر نفسه في كل مكوّن، وتتميّز عن الحالة العادية في الوضعين كليهما.

جدول: أدوار حالات عنصر التحكم

| الخاصية | الغرض |
| --- | --- |
| `--hw-color-surface-hover` | خلفية عنصر التحكم أو الصف عند المرور بالمؤشر، وخلفية الحقل المخصّص للقراءة فقط. وقيمة `--hw-color-surface-muted` في الوضع الداكن هي قيمة سطح البطاقة، فلا تصلح لإظهار حالة فيه. |
| `--hw-color-primary-subtle-hover` | الدرجة نفسها للزر soft ولزر الأيقونة المضغوط وللخيار المحدَّد، وخلفيتها في الحالة العادية هي `--hw-color-primary-subtle`. |
| `--hw-color-border` و`--hw-color-on-disabled` | حدّ عنصر التحكم المعطَّل ونصه. |
| `--hw-color-danger` | حدّ عنصر التحكم غير الصالح. |
| `--hw-focus-width` و`--hw-focus-offset` | عرض حلقة التركيز وبُعدها عن عنصر التحكم، وكلاهما 2px. وتقع الحلقة داخل الحدّ عندما تتلاصق عناصر التحكم. |

تُكتب العلامة التجارية للتطبيق قيمَ إعادة تعريف للخصائص العامة --hw-color-* على عنصر يحدّها يملكه التطبيق. والمتغيرات التي تبدأ أسماؤها بالبادئة --hw-palette- داخلية في الحزمة، ولا يُعاد تعريفها.

```css title="src/agency-theme.css"
[data-hw-theme="custom"],
[data-hw-theme="custom"] [data-hw-mode] {
  --hw-color-primary: #1754a6;
  --hw-color-primary-hover: #12458b;
  --hw-color-primary-active: #103c78;
  --hw-color-primary-subtle: #eaf2ff;
  --hw-color-primary-subtle-hover: #d6e5ff;
  --hw-color-primary-text: #134585;
  --hw-color-on-primary: #fff;
}
```

ويحتاج لون العلامة التجارية إلى الألوان المرافقة له. فالأدوار hover وactive وsubtle وsubtle-hover وtext وon-primary في الشيفرة أعلاه متلازمة، ويتحقق التطبيق من تباينها وفق المتطلبات التي تنطبق على محتواه، في الوضع الفاتح وفي الوضع الداكن، لأن الحزمة لا تستطيع التحقق من لون يختاره التطبيق.

وتعيد الحزمة تعريف أدوار الألوان على كل عنصر يحمل `data-hw-theme` أو `data-hw-mode`، ولذلك يعيد المحدِّد الثاني في الشيفرة تعريف العلامة التجارية داخل وضع متداخل. وتضبط الشيفرة قيمة واحدة للوضعين؛ والتطبيق الذي له لوحة ألوان داكنة منفصلة يضيف قاعدة `[data-hw-mode="dark"]` بالقيم الداكنة داخل @media screen، فيحتفظ الورق بالقيم الفاتحة.

### المتغيرات في الشيفرة

تعيد الدالة createThemeVariables(overrides?, options?) من `@hawiyah/tokens` كائنًا بسيطًا كاملًا يضمّ متغيرات CSS العامة. ولا تحتاج إلى DOM، ويمكن تشغيلها أثناء العرض على الخادم. والخيارات افتراضيًا هي السمة dga والوضع الفاتح والكثافة comfortable، وتبدأ custom من الملف التعريفي dga. وتُتجاهل المفاتيح التي ليست أسماء متغيرات. ويُطبَّق الكائن المُعاد كائنَ أنماط، أو خاصيةَ style يولّدها العرض على الخادم. ولا يعيد المثال تعريف إلا ثلاثة أدوار؛ فتبقى الألوان المرافقة الأخرى على قيم dga، والتطبيق الذي يغيّر العلامة التجارية يضبط الأدوار السبعة في الشيفرة السابقة.

```ts title="src/theme.ts"
import { createThemeVariables } from '@hawiyah/tokens';

export const agencyVariables = createThemeVariables(
  {
    '--hw-color-primary': '#1754a6',
    '--hw-color-primary-hover': '#12458b',
    '--hw-color-on-primary': '#ffffff',
  },
  { theme: 'custom', mode: 'light', density: 'comfortable' },
);
```

وتصدّر الحزمة أيضًا البيانات التي تولّد منها هذه القيم: tokens وtokenNames للقيم والأسماء، وthemes وdensities وcssVariableNames بياناتٍ مخصّصة للقراءة فقط ومعرّفة الأنواع، والنوعين TokenName وTokenPath. وقد يغيّر الإصدار السابق للإصدار 1.0 اسم رمز في إصدار فرعي، فالتطبيق الذي يستورد الأسماء يقرأ سجل التغييرات قبل الانتقال إلى إصدار أحدث.

## الطباعة والخطوط

تسمّي الرموز مجموعتين من الخطوط. تبدأ `--hw-font-sans` بالخط IBM Plex Sans Arabic، ويليه IBM Plex Sans وNoto Sans Arabic وSegoe UI وTahoma وArial. وتبدأ `--hw-font-mono` بالخط IBM Plex Mono، ثم بعائلة اسمها Hawiyah Code Arabic، ثم SFMono-Regular وConsolas. وتبدأ المجموعتان كلتاهما بالعائلة HawiyahRiyal، ولا تضمّ إلا رمز الريال السعودي (U+20C1)، فيظهر الرمز في أي نص تكتبه هوية، وتبقى الحروف والأرقام على خطوطها. ويمتد سلّم أحجام النص من `--hw-text-xs` بقيمة 0.75rem إلى `--hw-text-7xl` بقيمة 4.5rem، وقيمة `--hw-text-md` هي 1rem، والأوزان هي `--hw-weight-regular` (400) و`--hw-weight-medium` (500) و`--hw-weight-semibold` (600) و`--hw-weight-bold` (700).

لا تجلب ورقة الأنماط أي خط للنصوص. وتحميل الخطوط قرار يعود إلى التطبيق، والملف `@hawiyah/styles/fonts.css` هو الطريقة الاختيارية لذلك. وهو ليس جزءًا من styles.css أبدًا.

```ts title="src/main.ts"
import '@hawiyah/styles/styles.css';
import '@hawiyah/styles/fonts.css'; // optional
```

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/fonts.css">
```

يعرّف الملف الخط IBM Plex Sans Arabic بالأوزان 400 و500 و600 و700، والخط IBM Plex Mono بالوزن 400. وتضبط كل قاعدة font-display: swap، فيظهر النص بالخط البديل إلى أن يكتمل تحميل الخط. ويُشار إلى ملفات الخطوط نسبةً إلى موقع ورقة الأنماط، فيُقدَّم مجلد dist من الحزمة كما هو. وملفات Plex Mono مقسّمة بحسب unicode-range، فلا تنزّل الصفحة التي فيها شيفرة لاتينية إلا الملف الأول.

لا يضمّ IBM Plex Mono حروفًا عربية. والعائلة Hawiyah Code Arabic اسم ثانٍ للملف العادي من IBM Plex Sans Arabic، مقصور على الكتل العربية، لكي تتصل حروف السلاسل النصية والتعليقات العربية داخل الشيفرة اتصالًا صحيحًا، وتبقى الشيفرة اللاتينية بعرض ثابت للحروف. ودون fonts.css لا يعرف المتصفح هذا الاسم فيتجاوزه. والملفات هي الملفات التي نشرتها IBM دون تغيير، بموجب ترخيص SIL للخطوط المفتوحة، الإصدار 1.1، وهو منفصل عن ترخيص Apache 2.0 للحزم، وتحفظ الحزمة بجانب الخطوط نص الترخيص وسجلّ منشأ يضمّ بصمات الملفات.

والتطبيق الذي يستخدم خطوطًا أخرى يعيد تعريف `--hw-font-sans` و`--hw-font-mono` على جذره، ويُبقي في المجموعة عائلة خطوط تدعم العربية.

## اللغة والاتجاه

تذكر الخاصية `lang` لغة المحتوى، وتذكر الخاصية `dir` ترتيب القراءة. وهما مستقلتان: فقد تضمّ صفحة إنجليزية منطقة من اليمين إلى اليسار، وقد تضمّ صفحة عربية منطقة من اليسار إلى اليمين. ولا تقرأ الحزم أبدًا `lang` ولا لغة المستند لتختار اتجاهًا أو نصًا، ولا تتوقف خصائص المظهر على أيّ منهما.

تستخدم ورقة الأنماط خصائص CSS المنطقية، فيتبع المكوّن الاتجاه المحسوب للعنصر الذي يقع فيه، ويسري `dir` المتداخل حتى إن لم تتغيّر اللغة. ولا تنعكس في الاتجاه من اليمين إلى اليسار إلا أيقونات السهم الأيسر والسهم الأيمن والسهم المتجه إلى الأعلى واليمين (arrow-left-01 وarrow-right-01 وarrow-left-02 وarrow-right-02 وarrow-up-right-01)، ولا يحدث ذلك إلا عندما تحمل `data-directional="true"`؛ أما أسهم الأعلى والأسفل والتبادل، والشعارات، والأعلام، وعناصر التحكم في الوسائط، فتحتفظ باتجاهها.

يضع المثال المكوّن [زر](../components/button.md) بنص عربي في منطقة من اليسار إلى اليمين. ويحتفظ النص بلغته، ويتبع التخطيط المحيط به الاتجاه.

```html live example=direction static
<div dir="ltr">
  <button class="hw-button" type="button" data-variant="primary" data-size="md">متابعة</button>
</div>
```

```tsx live example=direction
<div dir="ltr">
  <Button variant="primary">متابعة</Button>
</div>
```

```vue live example=direction
<div dir="ltr">
  <Button variant="primary">متابعة</Button>
</div>
```

```ts live example=direction framework=angular
template: `<div dir="ltr"><button hwButton variant="primary">متابعة</button></div>`
```

عند ضبط dir="auto" تستخدم ورقة الأنماط جذر @scope من CSS والمحدِّد الأصلي :dir(rtl)، فيبقى القرار للمتصفح بحسب أول حرف قوي الاتجاه. والمحرّكات التي لا تدعم @scope في CSS تطبّق الهندسة الزخرفية لحدّ اتجاهه تلقائي من اليسار إلى اليمين. والتطبيق الذي يعرف ترتيب القراءة مسبقًا يضبط `dir="rtl"` أو `dir="ltr"` صراحةً.

## الحركة والتباين

يزيل تفضيل تقليل الحركة الرسوم المتحركة والانتقالات من أنماط المكوّنات، وفي وضع الألوان القسرية (forced-colors) تبقى عناصر التحكم وحدود التحديد ظاهرة. ويُضبط توقيت الحركة برموز دلالية، مثل `--hw-duration-switch` و`--hw-ease-switch` و`--hw-ease-switch-track` و`--hw-duration-spinner`، ويمكن إعادة تعريف كل منها وحده دون تغيير المدد العامة.

كُتبت أنماط الحزمة لاستخدام يراعي WCAG، ولا تستطيع ورقة أنماط أن تثبت إمكانية الوصول في تطبيق. وبعد تغيير السمة أو الوضع أو الكثافة، يتحقق التطبيق من تباين النص، ومؤشر التركيز، والحدود التي تميّز عناصر التحكم، وحالات الخطأ، في اتجاهَي القراءة كليهما.
