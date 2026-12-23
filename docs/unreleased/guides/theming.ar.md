---
source:
  summary: 52b237df6add
  theme-mode-and-density: b0f56f2c5ca4
  light-and-dark-mode: de3953fbdad8
  themes: 737dec41412c
  density: 4e9c61d40d5f
  semantic-tokens: 26513e9a1cdc
  typography-and-fonts: 051c1f89fee0
  language-and-direction: 8c6dd67f7432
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
| `data-hw-mode` | light وdark وsystem | الوضع الفاتح (light). |
| `data-hw-density` | comfortable وcompact وmobile وauto | الكثافة comfortable. |

وهذه القيم نفسها هي الأنواع Theme وColorMode وDensity التي تصدّرها `@hawiyah/tokens`، وتنطبق الخصائص نفسها في طرق الاستخدام الأربع كلها، لأن كل محوّل يعتمد على ورقة أنماط واحدة. ويكتبها التطبيق الجديد على عنصره الجذر بالكثافة auto، فتأخذ عناصر التحكم على الهاتف أحجام الهواتف، كما يذكر قسم [الكثافة](#density).

```html title="index.html"
<html lang="en" dir="ltr" data-hw-theme="dga" data-hw-mode="light" data-hw-density="auto">
  <!-- application -->
</html>
```

تستخدم الأوضاع والسمات المتداخلة الدالة light-dark() من CSS وخاصية CSS المسماة color-scheme، وتدعمهما Chrome وEdge من الإصدار 123، وFirefox من الإصدار 120، وSafari من الإصدار 17.5، والإصدارات اللاحقة لها. ويتلقى المتصفح الأقدم لوحة الألوان الفاتحة وبدائل داكنة صريحة، ولا يدعم كل تركيب متداخل.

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

## الوضع الفاتح والوضع الداكن

الوضع فاتح على كل جهاز ما لم يكتب التطبيق وضعًا آخر، فلا تصبح الصفحة داكنة من تلقاء نفسها قبل أن يتحقق أحد من مظهرها في الوضع الداكن. أما القيمة system فهي الوضع الفاتح أو الوضع الداكن كما يطلب الجهاز. ولا تحتاج إلى برنامج نصي، ويتغيّر الوضع والصفحة مفتوحة عندما يتغيّر إعداد الجهاز.

ويحتفظ جزء الصفحة بالوضع المكتوب عليه، مثل خريطة بالوضع الفاتح في صفحة داكنة. ويحدّد هذا الجزء لون خلفيته ولون نصه، لأن لون النص الذي يرثه حُسب خارجه. وللورق دائمًا الألوان الفاتحة للسمة، ويبيّن دليل [الطباعة على الورق](../guides/printing.md) ما يتغيّر أيضًا في الصفحة المطبوعة.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-mode="system" data-hw-density="auto">
  <body>
    <main>…</main>
    <figure class="map" data-hw-mode="light">…</figure>
  </body>
</html>
```

```css title="src/map.css"
.map {
  background: var(--hw-color-surface);
  color: var(--hw-color-text);
}
```

### اختيار القارئ

يمكن للتطبيق أن يعرض على القارئ ثلاثة خيارات: الوضع الفاتح، والوضع الداكن، ووضع الجهاز. ولا تحفظ الحزم هذا الاختيار، بل يحفظه التطبيق. وإذا حفظه في ملف تعريف ارتباط، استطاع الخادم أن يقرأه وأن يكتب الخاصية في الصفحة.

أما الصفحة التي لا يكتبها خادم، فتأخذ الاختيار من برنامج نصي صغير. وهذا البرنامج ملف مستقل في رأس الصفحة، دون defer. فيعرف المتصفح الوضع قبل أن يرسم الصفحة، وتسمح بالملف [سياسة المحتوى](../guides/content-policy.md) التي ترفض البرامج النصية المكتوبة داخل الصفحة.

```html title="index.html"
<head>
  <meta charset="utf-8">
  <title>Services</title>
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" data-mode="light">
  <meta name="theme-color" content="#1f2a37" media="(prefers-color-scheme: dark)" data-mode="dark">
  <script src="/colour-mode.js"></script>
  <link rel="stylesheet" href="/styles.css">
</head>
```

```js title="public/colour-mode.js"
function showMode(mode) {
  document.documentElement.dataset.hwMode = mode;
  // The bar of the browser has the colour of the mode, or of the device.
  for (const bar of document.querySelectorAll('meta[name="theme-color"]')) {
    const own = bar.dataset.mode;
    bar.media = mode === 'system' ? `(prefers-color-scheme: ${own})` : own === mode ? 'all' : 'not all';
  }
}

function chooseMode(mode) {
  document.cookie = `colour-mode=${mode}; path=/; max-age=31536000; samesite=lax`;
  showMode(mode);
}

const chosen = /(?:^|; )colour-mode=(light|dark|system)/.exec(document.cookie)?.[1];
if (chosen) showMode(chosen);
```

ويستدعي عنصر التحكم في التطبيق الدالة chooseMode() بالقيمة light أو dark أو system. ويعطي عنصرا meta بالاسم theme-color شريطَ المتصفح على الهاتف لون الصفحة، وهو `--hw-color-surface` في السمة dga لكل وضع.

### الصور والخرائط والرسوم البيانية

يُكتب اللون الذي يختلف في الوضع الداكن بالدالة light-dark()، كما يبيّن قسم [رموز التصميم الدلالية](#semantic-tokens) للعلامة التجارية. وللصورة التي تحتاج إلى مظهر آخر في الوضع الداكن قاعدتان: قاعدة للقيمة dark، وقاعدة للقيمة system على جهاز داكن.

```css title="src/logo.css"
@media screen {
  [data-hw-mode="dark"] .agency-logo { filter: brightness(0) invert(1); }
}
@media screen and (prefers-color-scheme: dark) {
  [data-hw-mode="system"] .agency-logo { filter: brightness(0) invert(1); }
}
```

والبرنامج النصي الذي يرسم بألوان خاصة به، مثل خريطة أو رسم بياني، يقرأ الخاصية، ويسأل المتصفح عن وضع الجهاز عندما تكون القيمة system. والدالة drawChart في الشيفرة هي دالة التطبيق.

```js title="src/chart.js"
const device = matchMedia('(prefers-color-scheme: dark)');

export function isDark() {
  const mode = document.documentElement.dataset.hwMode;
  return mode === 'dark' || (mode === 'system' && device.matches);
}

device.addEventListener('change', drawChart);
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

عندما يكون حجم الخط في الجذر 16 px، يبلغ ارتفاع الزر الافتراضي 40 px وارتفاع الزر الكبير 44 px في الكثافتين comfortable وmobile، ويبلغان 32 px و40 px في الكثافة compact. وفي الكثافة mobile يكون للحقول النصية ذات السطر الواحد ولعناصر الاختيار select حدّ أدنى للارتفاع قدره 44 px، ويبلغ عرض [مفتاح التبديل](../components/switch.md) 52 px وارتفاعه 32 px بدلًا من 44 px و26 px. ولا يُطبَّق الحد الأدنى البالغ 44 px على عناصر textarea؛ فلها حدّ أدنى خاص بها للارتفاع، ويمكن تغيير ارتفاعها. وقد تحتاج عناصر التحكم في الكثافة compact وعناصر التحكم الصغيرة إلى مسافة إضافية حولها عندما يكون اللمس وسيلة الإدخال الرئيسية.

### أحجام الهواتف

في الكثافة auto يختار المتصفح الأحجام. فلعناصر التحكم أحجام الكثافة comfortable، ولها أحجام الكثافة mobile عندما يكون الإصبع وسيلة التأشير الرئيسية أو يقلّ عرض نافذة العرض عن 640 px. ولا يحتاج هذا الاختيار إلى برنامج نصي: فالصفحة الآتية من الخادم تظهر بالأحجام الصحيحة من أول عرض لها، وتتغيّر الأحجام عندما يتغيّر عرض نافذة العرض أو تُوصَل فأرة بجهاز لوحي.

وعلى الهاتف تجعل الكثافة auto أيضًا حجم النص في كل حقل 16 px على الأقل، لأن Safari على iOS يكبّر الصفحة عندما ينتقل القارئ إلى حقل نصه أصغر من ذلك. أما الكثافات الأخرى فتُبقي حجم النص في الحقول كما هو.

ويحتفظ جزء الصفحة الذي له كثافة خاصة به بتلك الكثافة على كل شاشة. ففي الشيفرة التالية تبقى عناصر التحكم في الجدول بالكثافة compact على الهاتف أيضًا.

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
  <body>
    <form class="hw-stack">…</form>
    <section data-hw-density="compact">
      <table class="hw-table">…</table>
    </section>
  </body>
</html>
```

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
| `--hw-focus-width` و`--hw-focus-offset` | عرض حلقة التركيز وبُعدها عن عنصر التحكم، وكلاهما 2px. وإذا تلاصقت عناصر التحكم وقعت الحلقة داخل حدّ العنصر. |

تُكتب العلامة التجارية للتطبيق قيمَ إعادة تعريف للخصائص العامة --hw-color-* على عنصر يحدّها يملكه التطبيق. والمتغيرات التي تبدأ أسماؤها بالبادئة --hw-palette- داخلية في الحزمة، ولا يُعاد تعريفها.

```css title="src/agency-theme.css"
[data-hw-theme="custom"],
[data-hw-theme="custom"] [data-hw-mode] {
  --hw-color-primary: light-dark(#1754a6, #8ab4f0);
  --hw-color-primary-hover: light-dark(#12458b, #a9c8f5);
  --hw-color-primary-active: light-dark(#103c78, #c4d9f8);
  --hw-color-primary-subtle: light-dark(#eaf2ff, #1c3557);
  --hw-color-primary-subtle-hover: light-dark(#d6e5ff, #234169);
  --hw-color-primary-text: light-dark(#134585, #8ab4f0);
  --hw-color-on-primary: light-dark(#ffffff, #10202f);
}
```

ويحتاج لون العلامة التجارية إلى الألوان المرافقة له. فالأدوار hover وactive وsubtle وsubtle-hover وtext وon-primary في الشيفرة أعلاه متلازمة، ويتحقق التطبيق من تباينها وفق المتطلبات التي تنطبق على محتواه، في الوضع الفاتح وفي الوضع الداكن، لأن الحزمة لا تستطيع التحقق من لون يختاره التطبيق.

وتعيد الحزمة تعريف أدوار الألوان على كل عنصر يحمل `data-hw-theme` أو `data-hw-mode`، ولذلك يعيد المحدِّد الثاني في الشيفرة تعريف العلامة التجارية داخل وضع متداخل. واللون الأول في كل زوج للوضع الفاتح وللورق، واللون الثاني للوضع الداكن، ويأخذ المتصفح لون أقرب وضع، حتى عندما يختار الجهاز هذا الوضع. والتطبيق الذي يخدم أيضًا متصفحات لا تعرف light-dark() يكتب اللون الفاتح وحده أولًا، ثم يكتب الأزواج في قاعدة @supports تسأل عن هذه الدالة.

### المتغيرات في الشيفرة

تعيد الدالة createThemeVariables(overrides?, options?) من `@hawiyah/tokens` كائنًا بسيطًا كاملًا يضمّ متغيرات CSS العامة. ولا تحتاج إلى DOM، ويمكن تشغيلها أثناء العرض على الخادم. والخيارات افتراضيًا هي السمة dga والوضع الفاتح والكثافة comfortable، وتبدأ custom من الملف التعريفي dga. ولا تقبل الدالة الكثافة auto: فالكائن الواحد لا يتسع لأحجام شاشتين، ولذلك تُطلق الدالة خطأً يذكر اسم الخاصية. وتعطي القيمة system للوضع قيمًا بالدالة light-dark()، تتبع خاصية CSS المسماة color-scheme في العنصر، ولذلك يحمل العنصر أيضًا `data-hw-mode="system"`. وتُتجاهل المفاتيح التي ليست أسماء متغيرات. ويُطبَّق الكائن المُعاد كائنَ أنماط، أو خاصيةَ style يولّدها العرض على الخادم. ولا يعيد المثال تعريف إلا ثلاثة أدوار؛ فتبقى الألوان المرافقة الأخرى على قيم dga، والتطبيق الذي يغيّر العلامة التجارية يضبط الأدوار السبعة في الشيفرة السابقة.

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

تستخدم ورقة الأنماط خصائص CSS المنطقية، فيتبع المكوّن الاتجاه المحسوب للعنصر الذي يقع فيه، ويسري `dir` المتداخل حتى إن لم تتغيّر اللغة. ولا تنعكس الأيقونة في الاتجاه من اليمين إلى اليسار إلا عندما تحمل الخاصية `data-directional="true"`. ففي React وVue وAngular يكتب المكوّن [أيقونة](../components/icon.md) هذه الخاصية لخمسة من أسهم الحزم، وهي المتجهة إلى اليسار وإلى اليمين وإلى أعلى اليمين (arrow-left-01 وarrow-left-02 وarrow-right-01 وarrow-right-02 وarrow-up-right-01)، أما في HTML فيكتبها الترميز. ويحملها أيضًا كل سهم يضيفه التطبيق للدلالة على التقدّم أو الرجوع. أما أسهم الأعلى والأسفل والتبادل، وأيقونات اتجاه النص، والشعارات، والأعلام، وعناصر التحكم في الوسائط، فتحتفظ باتجاهها ولا تحمل هذه الخاصية.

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
