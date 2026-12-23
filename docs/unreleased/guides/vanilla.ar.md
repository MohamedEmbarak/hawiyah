---
source:
  summary: 5be92c21dd03
  what-the-two-packages-supply: b1baf391a3f7
  loading-the-stylesheet: d1567df55fcf
  without-a-build-step: 2350e542f1c2
  markup-written-by-the-application: 2b18c42d3e22
  components-with-a-controller: ff619564f1dd
  enhancing-and-undoing: 2c74daaf5dc2
  one-owner-for-each-subtree: faac552601d3
  text-locale-and-warnings: a65c6dc72fe1
  sources: a148bdae39b5
---
# JavaScript دون إطار عمل

تُستخدم `@hawiyah/styles` و`@hawiyah/vanilla` في صفحات HTML المجرّدة: يكتب التطبيق الترميز، وتربط `enhance()` المتحكمات. ويبيّن هذا الدليل ما توفّره كل حزمة، وكيف تحمّل الصفحة الحزمتين بخطوة بناء أو دونها، ومن يملك الترميز، وكيف تُلغى الترقية.

## ما توفّره الحزمتان

تضمّ `@hawiyah/styles` ورقة الأنماط، وفيها يتكوّن كل مكوّن من أصناف تبدأ بالبادئة hw- ومن خصائص data على العناصر الأصلية. وتضمّ `@hawiyah/vanilla` متحكمات المكوّنات التي تحتاج إلى برنامج نصي، والدالة `enhance()` التي تعثر عليها. ولا تُسند ورقة الأنماط الأدوار، ولا تدير التركيز، ولا تحصر التركيز داخل مربعات الحوار، ولا تنفّذ التنقل من لوحة المفاتيح. وتوثّق صفحة كل مكوّن ترميزه، ومتحكمه إن كان له متحكم.

ويكتب التطبيق الترميز والنصوص واللغة والاتجاه. ولا تحتوي الحزم على نصوص مدمجة، ولا تقرأ لغة المستند أبدًا لتختار النص، كما تذكر صفحة [البدء](../guides/getting-started.md) لكل طريقة من طرق الاستخدام.

## تحميل ورقة الأنماط

عند استخدام أداة تجميع، تُستورد ورقة الأنماط مرة واحدة عند نقطة دخول التطبيق، مع `enhance()`. وإعادة الضبط ملف منفصل يختار التطبيق استيراده، ويحمّل ملف خطوط منفصل الخطوطَ التي تسمّيها رموز التصميم؛ وليس أيّ منهما جزءًا من ورقة الأنماط.

```js title="src/main.js"
import '@hawiyah/styles/styles.css';
import { enhance } from '@hawiyah/vanilla';

const release = enhance(document.querySelector('#application'));
```

وتختار الخاصية `data-hw-density` على العنصر الجذر للصفحة أحجام عناصر التحكم. وتكتب الصفحة الجديدة القيمة auto، ولها على الهاتف أحجام الهواتف، كما يذكر دليل [السمات والطباعة](../guides/theming.md#sizes-for-phones).

```html title="index.html"
<html lang="en" dir="ltr" data-hw-density="auto">
```

وورقة الأنماط المنشورة ملف واحد مسطّح ليس فيه قاعدة استيراد، فيمكن للصفحة أيضًا أن تربطها كما هي. والإشارة إلى الخطوط والأيقونات نسبية إلى موقع الملف، فيُقدَّم مجلد dist من `@hawiyah/styles` كما هو، ومجلد الأصول بجانب الملف. وتكفي ورقة الأنماط المربوطة لكل مكوّن يتكوّن من الترميز والأصناف فقط، وللعناصر الأصلية التي تعمل دون برنامج نصي.

## دون خطوة بناء

الصفحة التي لا تبنيها أداة تجميع تحمّل ملفين: ورقة أنماط واحدة، وبرنامجًا نصيًا تقليديًا واحدًا. وتضمّ ورقة الأنماط هذه قواعد ورقة الأنماط المنشورة دون تعليقاتها ومسافاتها. ويضمّ البرنامج النصي ما تصدّره `@hawiyah/vanilla`، والدوال العامة في `@hawiyah/core`، وكل ما تعتمد عليه، فلا يحمّل شيئًا آخر.

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/styles.min.css">
<script src="/vendor/hawiyah/hawiyah.min.js" data-hw-auto defer></script>
```

وعندما يحمل وسم البرنامج النصي الخاصية `data-hw-auto`، يُرقّي المستند كله عند قراءته، ثم يبدأ المكوّنات في المحتوى الذي يضيفه برنامج نصي آخر، ويحرّر المكوّنات في المحتوى الذي يُزال. ولا تحتاج الصفحة إلى برنامج نصي مضمّن، فتعمل في ظل [سياسة محتوى](../guides/content-policy.md) صارمة. والصفحة التي يتكرّر فيها الوسم مرتين تبدأ كل مكوّن مرة واحدة.

ودون هذه الخاصية لا يحدث شيء إلى أن تستدعي الصفحة البرنامج النصي عبر كائنه العام الوحيد، واسمه Hawiyah. ويضمّ الكائن صادرات الحزمتين وإصدار المكتبة. والصفحة التي تمرّر خيارات، مثل النصوص التي تتشاركها مكوّناتها، تبدأ بهذه الطريقة أيضًا.

```html title="index.html"
<script src="/vendor/hawiyah/hawiyah.min.js" defer></script>
<script src="/scripts/requests.js" defer></script>
```

```js title="scripts/requests.js"
const release = Hawiyah.enhance(document.querySelector('#application'));

document.querySelector('#updated').textContent = Hawiyah.formatCalendarDate('2026-03-12', { locale: 'en' });
```

جدول: ملفات الصفحة التي لا تمر بخطوة بناء

| الملف | الاستخدام |
| --- | --- |
| `@hawiyah/styles/styles.min.css` | كل المكوّنات ورموز التصميم. ويقع الملف في المجلد dist من حزمته، وبجانبه مجلد الأصول assets، وفيه الأيقونات والخطوط. |
| `@hawiyah/vanilla/browser/hawiyah.min.js` | المتحكمات والكائن العام. ويقع الملف في المجلد dist/browser من حزمته. |
| `@hawiyah/styles/reset.css` | اختياري: إعادة ضبط لصفحة جديدة يملك التطبيق أنماطها الأساسية. |
| `@hawiyah/styles/fonts.css` | اختياري: الخطوط التي تسمّيها رموز التصميم. |

ويضمّ كل إصدار على GitHub أرشيفًا مضغوطًا (zip) فيه هذه الملفات والتراخيص وصفحة مثال واحدة، للفريق الذي لا يستخدم npm. وقدّم الملفات من موقع الصفحة نفسه؛ فشبكة توزيع المحتوى العامة تعرف عنوان كل زائر والصفحة التي يفتحها، ويلزم كذلك أن تسمح بها سياسة محتوى الصفحة.

## الترميز الذي يكتبه التطبيق

تكتب صفحة كل مكوّن ترميزه في المقطع الأول من كل مثال حيّ، وتعرّف ورقة الأنماط أصناف ذلك الترميز وخصائصه. والترميز HTML دلالي: فالمكوّن [زر](../components/button.md) عنصر `button` أصلي بالصنف `hw-button`، والحقل عنصر `label` مرتبط بعنصر التحكم الخاص به، ويوفّر عنصر `dialog` الأصلي العرض المشروط وطبقته العليا ومعالجة المفتاح Escape عندما يُعرض بالتابع showModal.

وتعمل عدة مكوّنات دون أي برنامج نصي: الأزرار الأصلية، والحقول، وعنصر الاختيار select، وعنصر رفع الملف، وشريط التقدّم، والأقسام القابلة للطي المبنية على `details` و`summary`. وتُرقّي التبويبات، والاختيار القابل للبحث ذو القيمة الواحدة، والتلميح، وترقيم الصفحات خطّافًا صريحًا هو الخاصية `data-hw`، وكذلك تفعل المتحكمات الأخرى في الجدول أدناه. ويحمل الترميز الذي يحتاج إليه متحكمٌ الخطّافَ `data-hw` باسم المكوّن. وعندما يغيب عنصر مطلوب من بنيته، تترك `enhance()` المكوّن كما كُتب، وتُبلغ عن الخطأ، وتبدأ المكوّنات الأخرى كلها؛ أما الدالة المُنشئة التي يستدعيها التطبيق بنفسه فتُطلق الخطأ.

## المكوّنات التي لها متحكم

تبدأ `enhance()` 46 خطّافًا. ويسمّي كل صف الخطّاف، والدالة المُنشئة التي تصدّرها `@hawiyah/vanilla`، وصفحة المكوّن.

جدول: خطّافات @hawiyah/vanilla ودوالها المُنشئة

| الخطّاف | الدالة المُنشئة | الصفحة |
| --- | --- | --- |
| `data-hw="accordion"` | `createAccordion` | [أقسام قابلة للطي](../components/accordion.md) |
| `data-hw="applied-filters"` | `createAppliedFilters` | [لوحة التصفية](../components/filter-panel.md) |
| `data-hw="calendar"` | `createCalendar` | [تقويم](../components/calendar.md) |
| `data-hw="carousel"` | `createCarousel` | [عارض شرائح](../components/carousel.md) |
| `data-hw="checkbox-group"` | `createCheckboxGroup` | [مجموعة مربعات اختيار](../components/checkbox-group.md) |
| `data-hw="combobox"` | `createCombobox` | [اختيار قابل للبحث](../components/combobox.md) |
| `data-hw="content-navigation"` | `createContentNavigation` | [التنقل داخل الصفحة](../components/content-navigation.md) |
| `data-hw="cookie-consent"` | `createCookieConsent` | [تفضيلات الخصوصية](../components/cookie-consent.md) |
| `data-hw="copy-button"` | `createCopyButton` | [زر النسخ](../components/copy-button.md) |
| `data-hw="data-table"` | `createDataTable` | [جدول بيانات](../components/data-table.md) |
| `data-hw="date-fields"` | `createDateFields` | [حقول التاريخ](../components/date-fields.md) |
| `data-hw="date-picker"` | `createDatePicker` | [اختيار تاريخ](../components/date-picker.md) |
| `data-hw="dialog"` | `createDialog` | [حوار](../components/dialog.md) |
| `data-hw="drawer"` | `createDrawer` | [لوحة جانبية](../components/drawer.md) |
| `data-hw="error-summary"` | `createErrorSummary` | [ملخص الأخطاء](../components/error-summary.md) |
| `data-hw="feedback"` | `createFeedback` | [تقييم الصفحة](../components/feedback.md) |
| `data-hw="file-dropzone"` | `createFileDropzone` | [إفلات الملفات](../components/file-dropzone.md) |
| `data-hw="file-upload"` | `createFileUpload` | [رفع ملف](../components/file-upload.md) |
| `data-hw="file-upload-list"` | `createFileUploadList` | [رفع ملف](../components/file-upload.md) |
| `data-hw="filter-panel"` | `createFilterPanel` | [لوحة التصفية](../components/filter-panel.md) |
| `data-hw="identifier-field"` | `createIdentifierField` | [حقل رقم الهوية](../components/identifier-field.md) |
| `data-hw="menu"` | `createMenu` | [قائمة إجراءات](../components/menu.md) |
| `data-hw="multi-select"` | `createMultiSelect` | [اختيار متعدد](../components/multi-select.md) |
| `data-hw="navigation-drawer"` | `createNavigationDrawer` | [درج التنقل](../components/navigation-drawer.md) |
| `data-hw="number-field"` | `createNumberField` | [حقل رقمي](../components/number-field.md) |
| `data-hw="pagination"` | `createPagination` | [ترقيم الصفحات](../components/pagination.md) |
| `data-hw="password-field"` | `createPasswordField` | [كلمة المرور](../components/password-field.md) |
| `data-hw="pin-input"` | `createPinInput` | [رمز التحقق](../components/pin-input.md) |
| `data-hw="popover"` | `createPopover` | [نافذة منبثقة](../components/popover.md) |
| `data-hw="portal-header"` | `createPortalHeader` | [ترويسة المنصة](../components/portal-header.md) |
| `data-hw="radio-group"` | `createRadioGroup` | [مجموعة أزرار اختيار](../components/radio-group.md) |
| `data-hw="range-slider"` | `createRangeSlider` | [نطاق رقمي](../components/range-slider.md) |
| `data-hw="rating"` | `createRating` | [تقييم](../components/rating.md) |
| `data-hw="results-view"` | `createResultsView` | [عرض النتائج](../components/results-view.md) |
| `data-hw="search-field"` | `createSearchField` | [حقل بحث](../components/search-field.md) |
| `data-hw="side-navigation"` | `createSideNavigation` | [التنقل الجانبي](../components/side-navigation.md) |
| `data-hw="skip-link"` | `createSkipLink` | [هيكل التطبيق](../components/app-shell.md) |
| `data-hw="step-progress"` | `createStepProgress` | [تقدم الخطوات](../components/step-progress.md) |
| `data-hw="stepper"` | `createStepper` | [خطوات](../components/stepper.md) |
| `data-hw="summary-list"` | `createSummaryList` | [ملخص البيانات](../components/summary-list.md) |
| `data-hw="tabs"` | `createTabs` | [تبويبات](../components/tabs.md) |
| `data-hw="tag-input"` | `createTagInput` | [إدخال الوسوم](../components/tag-input.md) |
| `data-hw="toast-region"` | `createToastRegion` | [إشعارات فورية](../components/toast-region.md) |
| `data-hw="toggle-group"` | `createToggleGroup` | [مجموعة تبديل](../components/toggle-group.md) |
| `data-hw="tooltip"` | `createTooltip` | [تلميح](../components/tooltip.md) |
| `data-hw="tree-view"` | `createTreeView` | [عرض شجري](../components/tree-view.md) |

وليس للمكوّنات الأخرى متحكم. فهي ترميز وأصناف فقط، ويملك التطبيق حالتها ويزيل ما يغلقه القارئ منها، ومن أمثلتها: [تنبيه](../components/alert.md)، و[وسم](../components/chip.md)، و[عنصر تحميل](../components/skeleton.md)، و[قائمة إشعارات](../components/notification-list.md)، و[إحصائية](../components/stat.md)، و[خط زمني](../components/timeline.md)، و[بطاقة خدمة](../components/service-card.md). ويوثّق ملف README الخاص بالحزمة `@hawiyah/vanilla` ترميز هذه المكوّنات، ويسرد ملف README الخاص بالحزمة `@hawiyah/styles` أصناف عناصر التخطيط الأساسية.

## الترقية وإلغاؤها

تعثر `enhance()` على العناصر التي تحمل خطّاف `data-hw` مسجَّلًا داخل العنصر الذي تتلقاه، وعلى العنصر نفسه إذا طابق، وتُنشئ متحكم كل منها وتعيد دالة. وعند استدعائها دون وسيط تُرقّي المستند كله. وتلغي الدالة المُعادة الترقية، ويستدعيها التطبيق قبل أن يزيل الشجرة الفرعية.

```js title="src/page.js"
import { enhance } from '@hawiyah/vanilla';

const root = document.querySelector('#application');
const release = enhance(root);

// Before the subtree is removed or replaced:
release();
root.remove();
```

والعنصر الذي لا يمكن أن يبدأ متحكمه، مثلًا لغياب جزء مطلوب من ترميزه، يبقى كما كُتب، وتبدأ العناصر الأخرى كلها. ويُكتب الخطأ والعنصر في سجل رسائل المتصفح (console). ويغيّر الوسيط الثاني للدالة `enhance()` ذلك. ويحمل أيضًا النصوص التي تتشاركها المكوّنات، ويتيح للدالة أن تتابع صفحة يتغيّر محتواها.

جدول: خيارات enhance()

| الخيار | الاستخدام |
| --- | --- |
| الخيارات texts وlocale وcalendar | النصوص التي لها المعنى نفسه في كل مكوّن، والإعدادات المحلية، والتقويم، لكل متحكم داخل الجذر. ويسمّي قسم النصوص أدناه ترتيب المصادر. |
| الخيار onError | دالة تتلقى خطأ العنصر الذي لا يمكن أن يبدأ، وكائنًا فيه العنصر واسم خطّافه. وتتلقى أيضًا خطأ المكوّن العامل الذي لا يمكنه أن يأخذ النصوص أو الإعدادات المحلية أو التقويم من استدعاء لاحق. وتحلّ محل الرسالة في سجل رسائل المتصفح. والدالة التي تُطلق خطأً تُنهي البدء: فيُحرَّر كل شيء، وتُطلق `enhance()` الخطأ نفسه، وهو ما يناسب الاختبار. |
| الخيار observe | بالقيمة true، تبدأ أيضًا الخطّافات في المحتوى الذي يضيفه برنامج نصي إلى الجذر لاحقًا، وتُحرَّر الخطّافات في المحتوى الذي يُزال. والعنصر الذي ينتقل من موضع إلى آخر فقط يحتفظ بمتحكمه. |

والخيار observe للصفحة التي يحمّل برنامج نصي أجزاءها، مثل htmx أو Turbo أو نظام لإدارة المحتوى. وهو يتابع العناصر التي تُضاف والعناصر التي تُزال. ولا يبدأ من جديد مكوّنًا تُستبدل أجزاؤه الداخلية: استبدل العنصر الذي يحمل الخطّاف. ولا يُستخدم أبدًا في شجرة تعرضها React أو Vue أو Angular.

```js title="src/requests.js"
import { enhance } from '@hawiyah/vanilla';

enhance(document, {
  observe: true,
  onError: (error, { element, name }) => reportProblem(`${name}: ${error}`, element),
});
```

ويبدأ المكوّن من الترميز كما كتبه الخادم. والنسخة المأخوذة من صفحة تعمل مكوّناتها تضمّ أيضًا ما أضافته متحكماتها. والمكوّن الذي يبدأ من هذه النسخة يضيفه مرة ثانية، فيعرض التقويم شهره مرتين. ويحتفظ Turbo وhtmx بنسخ كهذه لزر الرجوع. والصفحة التي تستخدم أحدهما تجعل المتصفح يطلب الصفحة من الخادم بدلًا من ذلك:

```html title="index.html"
<!-- Turbo, in the head of the page -->
<meta name="turbo-cache-control" content="no-cache">

<!-- htmx, on an element of the page -->
<main hx-history="false">…</main>
```

وحيث تلزم النسخة، يستدعي التطبيق الدالة التي أعادتها `enhance()` قبل أخذ النسخة، ثم يستدعي `enhance()` من جديد بعد أخذها.

وتعيد `getController()` المتحكم الذي بدأته `enhance()` على عنصر، أو undefined. ويعطي اسم الخطّاف النتيجةَ نوعَها. وتُنهي `enhance()` هذا المتحكم، فلا يُتلفه التطبيق.

```ts title="src/tabs.ts"
import { getController } from '@hawiyah/vanilla';

const tabs = document.querySelector('#request');
if (tabs) getController(tabs, 'tabs')?.select('documents');
```

وتتشارك الاستدعاءات المتكررة للدالة `enhance()` على العناصر نفسها متحكمًا واحدًا، ولا تحرّر كل دالة مُعادة إلا تسجيلها هي. ويُتلف التحرير الأخير المتحكم. ويعيد الإتلاف الخصائص وقيم الإدخال الأصلية التي غيّرها المتحكم، ويزيل العُقد والمستمعين الذين أنشأهم، ويغلق مربعات الحوار التي فتحها. وإلى جانب المتحكمات، تسجّل `enhance()` على كل `hw-input` و`hw-textarea` و`hw-select` ما إذا كان يحمل قيمة، في الخاصية `data-hw-filled`، وتمنع تفعيل كل `hw-checkbox` و`hw-radio` و`hw-switch` مخصّص للقراءة فقط أو موسوم بأنه معطَّل بالخاصية `aria-disabled`. ويعيد تحرير هذه المراقبات القيمة التي كتبها المطوّر للخاصية أو يزيلها، ويرفع المنع.

ويمكن أيضًا إنشاء كل متحكم مباشرة بدالته المُنشئة، التي تأخذ العنصر الجذر وكائن خيارات، ما عدا `createSkipLink`، وتعيد متحكمًا. ولكل متحكم تابع للإتلاف لا يتغيّر أثره بتكرار استدعائه، ويستدعيه مالك المتحكم المباشر. ولا تحرّر الدالة التي تعيدها `enhance()` المتحكم المباشر.

```ts title="src/dialog.ts"
import { createDialog } from '@hawiyah/vanilla';

const dialog = document.querySelector<HTMLDialogElement>('#review');
if (dialog) {
  const controller = createDialog(dialog, {
    onOpenChange: open => console.info(open ? 'opened' : 'closed'),
  });
  controller.show();
  controller.close();
  controller.destroy();
}
```

وتوجد أعضاء كل متحكم وخياراته وأحداثه في صفحة مكوّنه، في جزء JavaScript من قسم الواجهة البرمجية. والمتحكم الذي يُبلغ عن تغيير يُرسل الحدث `hw:change` على جذره، وهو حدث ينتشر إلى العناصر الأعلى، وتتوقف تفاصيله على المكوّن. ولا تُرسل بعض المتحكمات أي حدث، مثل متحكم [التنقل الجانبي](../components/side-navigation.md).

ويعطي استيراد الحزمة الحدثَ نوعَه، على العنصر وعلى المستند. ويمكن أن يخدم مستمع واحد على المستند كل المكوّنات: فهدف الحدث هو جذر المكوّن الذي يُبلغ.

```ts title="src/events.ts"
import '@hawiyah/vanilla';

document.addEventListener('hw:change', event => {
  const component = event.target as HTMLElement;
  if (component.dataset.hw === 'pagination' && event.detail.page) {
    console.info(`Page ${event.detail.page}`);
  }
});
```

وتضمّ التفاصيل كل مفتاح من مفاتيح كل متحكم، وكلها اختيارية، لأن المستمع يتلقى حدث كل مكوّن. والمستمع الذي يعرف مكوّنه يسمّي نوع التفاصيل، ويحمل هذا النوع اسم المكوّن:

```ts title="src/tabs.ts"
import type { TabsChangeDetail } from '@hawiyah/vanilla';

document.querySelector('#request')?.addEventListener('hw:change', event => {
  const { value } = event.detail as TabsChangeDetail;
  console.info(`Tab ${value}`);
});
```

و`HwChangeEvent` نوع الحدث بتفاصيل معيّنة، لدالة في التطبيق تأخذ الحدث.

والمكوّن [أقسام قابلة للطي](../components/accordion.md) أدناه أحد مكوّنات الجدول. وترميزه عناصر `details` أصلية، فيُفتح كل قسم ويُغلق دون برنامج نصي، وتضيف `enhance()` المتحكم الذي يحرّك التغيير ويُبلغ عنه. والمثال نفسه مكتوب بكل طريقة من طرق الاستخدام الأربع.

```html live example=sections static
<div class="hw-accordion" data-hw="accordion">
  <details class="hw-accordion-item" data-hw-value="who">
    <summary class="hw-accordion-trigger">من يحق له تقديم الطلب</summary>
    <div class="hw-accordion-content">يحق للمتقدم، أو لمن يمثّله بموجب تفويض موقّع، تقديم الطلب.</div>
  </details>
  <details class="hw-accordion-item" data-hw-value="documents">
    <summary class="hw-accordion-trigger">المستندات المطلوبة</summary>
    <div class="hw-accordion-content">أرفق صورة من وثيقة الهوية وإثباتًا واحدًا للعنوان.</div>
  </details>
  <details class="hw-accordion-item" data-hw-value="duration">
    <summary class="hw-accordion-trigger">مدة دراسة الطلب</summary>
    <div class="hw-accordion-content">تستغرق دراسة الطلب عادةً خمسة أيام عمل من تاريخ تقديمه.</div>
  </details>
</div>
```

```tsx live example=sections
<Accordion
  items={[
    { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق للمتقدم، أو لمن يمثّله بموجب تفويض موقّع، تقديم الطلب.' },
    { value: 'documents', title: 'المستندات المطلوبة', content: 'أرفق صورة من وثيقة الهوية وإثباتًا واحدًا للعنوان.' },
    { value: 'duration', title: 'مدة دراسة الطلب', content: 'تستغرق دراسة الطلب عادةً خمسة أيام عمل من تاريخ تقديمه.' },
  ]}
/>
```

```vue live example=sections
<Accordion
  :items="[
    { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق للمتقدم، أو لمن يمثّله بموجب تفويض موقّع، تقديم الطلب.' },
    { value: 'documents', title: 'المستندات المطلوبة', content: 'أرفق صورة من وثيقة الهوية وإثباتًا واحدًا للعنوان.' },
    { value: 'duration', title: 'مدة دراسة الطلب', content: 'تستغرق دراسة الطلب عادةً خمسة أيام عمل من تاريخ تقديمه.' },
  ]"
/>
```

```ts live example=sections framework=angular
template: `<hw-accordion
  [items]="[
    { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق للمتقدم، أو لمن يمثّله بموجب تفويض موقّع، تقديم الطلب.' },
    { value: 'documents', title: 'المستندات المطلوبة', content: 'أرفق صورة من وثيقة الهوية وإثباتًا واحدًا للعنوان.' },
    { value: 'duration', title: 'مدة دراسة الطلب', content: 'تستغرق دراسة الطلب عادةً خمسة أيام عمل من تاريخ تقديمه.' },
  ]"
/>`
```

## مالك واحد لكل شجرة فرعية

يغيّر متحكم `@hawiyah/vanilla` العناصر التي يُرقّيها: فيكتب الخصائص، ويُنشئ العُقد، ويربط المستمعين. ولذلك يكون للشجرة الفرعية مالك واحد في كل وقت. وتنتج عن الحزم ثلاث قواعد.

- لا تُرقِّ أبدًا ترميزًا تعرضه React أو Vue أو Angular. فهذه الأطر تملك أشجارها وتعرض المكوّن بنفسها، ولا يُركَّب فيها متحكم vanilla. واستخدم محوّل الإطار لتلك الشجرة الفرعية.
- لا تجمع بين الترقية المباشرة والترقية التلقائية على عنصر واحد. فإما أن تُرقّي `enhance()` العنصر عبر خطّافه، وإما أن يكون له متحكم يُنشئه التطبيق ويُتلفه.
- بنية المتحكم وخياراته ثابتة ما دام نشطًا. ولاستبدالها، أتلف المتحكم أولًا، ثم غيّر الترميز ورقِّه من جديد. ويجوز أن تتغيّر خصائص التعطيل في الخيارات أثناء نشاط المتحكم.

والتطبيق الذي يزيل شجرة فرعية أو يعيد عرضها يستدعي قبل ذلك دالة التحرير التي تعيدها `enhance()`، أو تابع الإتلاف للمتحكم المباشر.

## النصوص والإعدادات المحلية والتحذيرات

كل نص يضعه المتحكم على عنصر يُنشئه يأتي من التطبيق. ويستخدم المتحكم أول مصدر فيه نص: الترميز الذي يكتبه المطوّر، ثم خيار المتحكم الذي يحمل الاسم نفسه، ثم خاصية على جذر المتحكم صيغتها `data-hw-` يتبعها الاسم بأحرف صغيرة تفصل بين كلماته شرطات، ثم النصوص التي تلقّتها `enhance()`. ولا يُستبدل أبدًا الاسم الذي يكتبه المطوّر لجذر أو معلَم. وتحلّ ثلاثة خيارات محلّ الاسم المكتوب لعنصر تحكم داخلي عندما تُمرَّر صراحةً: `clearLabel` في [حقل بحث](../components/search-field.md)، و`showLabel` في [كلمة المرور](../components/password-field.md)، و`brandLabel` في [ترويسة المنصة](../components/portal-header.md). ويقابل المُدخلَ الذي هو دالة، مثل تسمية الصفحة، خاصيةُ قالب يُكتب اسمها دون الكلمة get، وتُملأ رموزها النائبة من البيانات. وتُقرأ الخصائص الأربع في الشيفرة أدناه عندما يضمّ الجذر حاوية للبنود، وتعرض صفحة [ترقيم الصفحات](../components/pagination.md) ترميزها.

```html title="index.html"
<nav data-hw="pagination" aria-label="Search results pages" data-hw-page-label="Page {page}"
  data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Go to page" data-hw-go-label="Go">…</nav>
```

ونصوص `enhance()` هي التي لها المعنى نفسه في كل مكوّن، مثل رسالة الحقل المطلوب، فيُكتب كل منها مرة واحدة. ويقع النص الخاص بمكوّن واحد تحت components، باسم الدالة المُنشئة لذلك المكوّن دون الكلمة create. وتملأ هذه النصوص موضعًا ليس فيه نص، ولا تضيف جزءًا إلى مكوّن.

```js title="src/main.js"
import { enhance } from '@hawiyah/vanilla';

enhance(document, {
  locale: 'en-GB',
  texts: {
    getPageLabel: 'Page {page}',
    requiredMessage: 'Enter a value.',
    components: { Combobox: { requiredMessage: 'Choose an item from the list.' } },
  },
});
```

ولتغييرها أثناء عرض الصفحة، استدعِ `enhance()` على الجذر نفسه بالقيم الجديدة، ثم حرّر الاستدعاء الأول. وتبقى المتحكمات، فيبقى الحوار المفتوح مفتوحًا.

والمتحكم الذي ينسّق رقمًا أو تاريخًا، أو يرتّب نصوصًا، يأخذ الإعدادات المحلية خيارًا، أو من الخاصية `data-hw-locale` على جذره، أو من `enhance()`. ويحتاج إليها [تقويم](../components/calendar.md) و[اختيار تاريخ](../components/date-picker.md) دائمًا، ويحتاج إليها [جدول بيانات](../components/data-table.md) عندما يرتّب عمودٌ صفوفه. وعندما يغيب نص مطلوب، لا يعرض المتحكم شيئًا مكانه ولا يُطلق خطأً. وعندما تغيب الإعدادات المحلية المطلوبة، لا يُطلق خطأً أيضًا، وتُعرض الميزة دون تنسيق أو دون ترتيب: فلا يعرض التقويم شبكة الأيام، ويُبقي جدول البيانات صفوفه بترتيبها في المصدر. ويُكتب تحذير مرة واحدة لكل مكوّن ولكل مُدخل أثناء التطوير. وتُعدّ الصفحة التي لا تمر بخطوة بناء في وضع التطوير ما لم يضبط برنامج نصي يسبق البرنامج النصي للمكتبة العلمَ العام __HAWIYAH_DEV__ على القيمة false.

ويسرد ملف README الخاص بالحزمة `@hawiyah/vanilla` المُدخلات النصية لكل متحكم في جدول واحد.

## المصادر

تُستقى عبارات هذا الدليل من ملفات README الخاصة بالحزم `@hawiyah/styles` و`@hawiyah/vanilla` و`@hawiyah/core`، ومن التعريفات وشيفرة JavaScript المنشورة للحزمة `@hawiyah/vanilla`، ومن مدخل سجل التغييرات للإصدار 0.3.0 الذي يصف توفير التطبيق للنصوص والإعدادات المحلية. وتذكر صفحات المكوّنات المذكورة أعلاه ترميز كل مكوّن وخياراته.
