---
source:
  summary: e8011c501eac
  what-the-two-packages-supply: b1baf391a3f7
  loading-the-stylesheet: 5f885a5eb6a4
  markup-written-by-the-application: 0ec6b84deef3
  components-with-a-controller: de63ea6bfd1f
  enhancing-and-undoing: 415c140e5e60
  one-owner-for-each-subtree: faac552601d3
  text-locale-and-warnings: cca722954e40
  sources: a148bdae39b5
---
# JavaScript دون إطار عمل

تُستخدم `@hawiyah/styles` و`@hawiyah/vanilla` في صفحات HTML المجرّدة: يكتب التطبيق الترميز الدلالي للمكوّن، وتربط `enhance()` المتحكمات بالمكوّنات التي لها متحكم. ويبيّن هذا الدليل ما توفّره كل حزمة، ومن يملك الترميز، وكيف تُلغى الترقية.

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

ودون أداة تجميع، يمكن ربط ورقة الأنماط المبنية مباشرة. وورقة الأنماط المنشورة ملف واحد مسطّح ليس فيه قاعدة استيراد، فتربطها الصفحة كما هي. والإشارة إلى الخطوط والأيقونات نسبية إلى موقع الملف، فيُقدَّم مجلد dist من `@hawiyah/styles` كما هو، ومجلد الأصول بجانب الملف.

```html title="index.html"
<link rel="stylesheet" href="/vendor/hawiyah/styles.css">
<!-- Optional, only for a new application whose base styling you own: -->
<link rel="stylesheet" href="/vendor/hawiyah/reset.css">
```

وتكفي ورقة الأنماط المربوطة لكل مكوّن يتكوّن من الترميز والأصناف فقط، وللعناصر الأصلية التي تعمل دون برنامج نصي. أما الحزمة `@hawiyah/vanilla` فوحدة ES تستورد `@hawiyah/core` باسم حزمتها، وهو اسم لا يحلّه المتصفح بنفسه، وتستورد `@hawiyah/core` بدورها @internationalized/date باسم حزمتها، فيحتاج تشغيل `enhance()` في صفحة دون أداة تجميع إلى حلّ هذين الاستيرادين بطريقة أخرى.

## الترميز الذي يكتبه التطبيق

تكتب صفحة كل مكوّن ترميزه في المقطع الأول من كل مثال حيّ، وتعرّف ورقة الأنماط أصناف ذلك الترميز وخصائصه. والترميز HTML دلالي: فالمكوّن [زر](../components/button.md) عنصر `button` أصلي بالصنف `hw-button`، والحقل عنصر `label` مرتبط بعنصر التحكم الخاص به، ويوفّر عنصر `dialog` الأصلي العرض المشروط وطبقته العليا ومعالجة المفتاح Escape عندما يُعرض بالتابع showModal.

وتعمل عدة مكوّنات دون أي برنامج نصي: الأزرار الأصلية، والحقول، وعنصر الاختيار select، وعنصر رفع الملف، وشريط التقدّم، والأقسام القابلة للطي المبنية على `details` و`summary`. وتُرقّي التبويبات، والاختيار القابل للبحث ذو القيمة الواحدة، والتلميح، وترقيم الصفحات خطّافًا صريحًا هو الخاصية `data-hw`، وكذلك تفعل المتحكمات الأخرى في الجدول أدناه. ويحمل الترميز الذي يحتاج إليه متحكمٌ الخطّافَ `data-hw` باسم المكوّن، ويُطلق المتحكم خطأً عندما يغيب عنصر مطلوب من بنيته.

## المكوّنات التي لها متحكم

تسجّل `enhance()` ثلاثة وثلاثين خطّافًا، وتصدّر `@hawiyah/vanilla` متحكمًا آخر، `createFileUploadList`، غير مسجَّل تحت خطّاف. وهذه معًا هي المكوّنات الأربعة والثلاثون التي لها متحكم. ويسمّي كل صف الخطّاف والدالة المُنشئة والصفحة التي توثّق الترميز والخيارات والتفاعل من لوحة المفاتيح.

جدول: خطّافات @hawiyah/vanilla ودوالها المُنشئة

| الخطّاف | الدالة المُنشئة | الصفحة |
| --- | --- | --- |
| `data-hw="accordion"` | `createAccordion` | [أقسام قابلة للطي](../components/accordion.md) |
| `data-hw="calendar"` | `createCalendar` | [تقويم](../components/calendar.md) |
| `data-hw="carousel"` | `createCarousel` | [عارض شرائح](../components/carousel.md) |
| `data-hw="combobox"` | `createCombobox` | [اختيار قابل للبحث](../components/combobox.md) |
| `data-hw="content-navigation"` | `createContentNavigation` | [التنقل داخل الصفحة](../components/content-navigation.md) |
| `data-hw="cookie-consent"` | `createCookieConsent` | [تفضيلات الخصوصية](../components/cookie-consent.md) |
| `data-hw="copy-button"` | `createCopyButton` | [زر النسخ](../components/copy-button.md) |
| `data-hw="data-table"` | `createDataTable` | [جدول بيانات](../components/data-table.md) |
| `data-hw="date-picker"` | `createDatePicker` | [اختيار تاريخ](../components/date-picker.md) |
| `data-hw="dialog"` | `createDialog` | [حوار](../components/dialog.md) |
| `data-hw="drawer"` | `createDrawer` | [لوحة جانبية](../components/drawer.md) |
| `data-hw="feedback"` | `createFeedback` | [تقييم الصفحة](../components/feedback.md) |
| `data-hw="file-dropzone"` | `createFileDropzone` | [إفلات الملفات](../components/file-dropzone.md) |
| `data-hw="menu"` | `createMenu` | [قائمة إجراءات](../components/menu.md) |
| `data-hw="multi-select"` | `createMultiSelect` | [اختيار متعدد](../components/multi-select.md) |
| `data-hw="navigation-drawer"` | `createNavigationDrawer` | [درج التنقل](../components/navigation-drawer.md) |
| `data-hw="pagination"` | `createPagination` | [ترقيم الصفحات](../components/pagination.md) |
| `data-hw="password-field"` | `createPasswordField` | [كلمة المرور](../components/password-field.md) |
| `data-hw="pin-input"` | `createPinInput` | [رمز التحقق](../components/pin-input.md) |
| `data-hw="popover"` | `createPopover` | [نافذة منبثقة](../components/popover.md) |
| `data-hw="portal-header"` | `createPortalHeader` | [ترويسة المنصة](../components/portal-header.md) |
| `data-hw="range-slider"` | `createRangeSlider` | [نطاق رقمي](../components/range-slider.md) |
| `data-hw="rating"` | `createRating` | [تقييم](../components/rating.md) |
| `data-hw="search-field"` | `createSearchField` | [حقل بحث](../components/search-field.md) |
| `data-hw="side-navigation"` | `createSideNavigation` | [التنقل الجانبي](../components/side-navigation.md) |
| `data-hw="skip-link"` | `createSkipLink` | [هيكل التطبيق](../components/app-shell.md) |
| `data-hw="stepper"` | `createStepper` | [خطوات](../components/stepper.md) |
| `data-hw="tabs"` | `createTabs` | [تبويبات](../components/tabs.md) |
| `data-hw="tag-input"` | `createTagInput` | [إدخال الوسوم](../components/tag-input.md) |
| `data-hw="toast-region"` | `createToastRegion` | [إشعارات فورية](../components/toast-region.md) |
| `data-hw="toggle-group"` | `createToggleGroup` | [مجموعة تبديل](../components/toggle-group.md) |
| `data-hw="tooltip"` | `createTooltip` | [تلميح](../components/tooltip.md) |
| `data-hw="tree-view"` | `createTreeView` | [عرض شجري](../components/tree-view.md) |
| لا يوجد | `createFileUploadList` | [رفع ملف](../components/file-upload.md) |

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

```ts title="src/events.ts"
const root = document.querySelector('[data-hw="accordion"]');

root?.addEventListener('hw:change', event => {
  console.info((event as CustomEvent).detail);
});
```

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

كل نص يضعه المتحكم على عنصر يُنشئه يأتي من التطبيق. ويستخدم المتحكم أول مصدر فيه نص: الترميز الذي يكتبه المطوّر، ثم خيار المتحكم الذي يحمل الاسم نفسه، ثم خاصية على جذر المتحكم صيغتها `data-hw-` يتبعها الاسم بأحرف صغيرة تفصل بين كلماته شرطات. ولا يُستبدل أبدًا الاسم الذي يكتبه المطوّر لجذر أو معلَم. وتحلّ ثلاثة خيارات محلّ الاسم المكتوب لعنصر تحكم داخلي عندما تُمرَّر صراحةً: `clearLabel` في [حقل بحث](../components/search-field.md)، و`showLabel` في [كلمة المرور](../components/password-field.md)، و`brandLabel` في [ترويسة المنصة](../components/portal-header.md). ويقابل المُدخلَ الذي هو دالة، مثل تسمية الصفحة، خاصيةُ قالب يُكتب اسمها دون الكلمة get، وتُملأ رموزها النائبة من البيانات. وتُقرأ الخصائص الأربع في الشيفرة أدناه عندما يضمّ الجذر حاوية للبنود، وتعرض صفحة [ترقيم الصفحات](../components/pagination.md) ترميزها.

```html title="index.html"
<nav data-hw="pagination" aria-label="Search results pages" data-hw-page-label="Page {page}"
  data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Go to page" data-hw-go-label="Go">…</nav>
```

والمتحكم الذي ينسّق رقمًا أو تاريخًا، أو يرتّب نصوصًا، يأخذ الإعدادات المحلية خيارًا أو في الخاصية `data-hw-locale` على جذره. ويحتاج إليها [تقويم](../components/calendar.md) و[اختيار تاريخ](../components/date-picker.md) دائمًا، ويحتاج إليها [جدول بيانات](../components/data-table.md) عندما يرتّب عمودٌ صفوفه. وعندما يغيب نص مطلوب، لا يعرض المتحكم شيئًا مكانه ولا يُطلق خطأً. وعندما تغيب الإعدادات المحلية المطلوبة، لا يُطلق خطأً أيضًا، وتُعرض الميزة دون تنسيق أو دون ترتيب: فلا يعرض التقويم شبكة الأيام، ويُبقي جدول البيانات صفوفه بترتيبها في المصدر. ويُكتب تحذير مرة واحدة لكل مكوّن ولكل مُدخل أثناء التطوير. وتُعدّ الصفحة التي لا تستخدم أداة تجميع في وضع التطوير ما لم تضبط العلم العام __HAWIYAH_DEV__ على القيمة false.

ويسرد ملف README الخاص بالحزمة `@hawiyah/vanilla` المُدخلات النصية لكل متحكم في جدول واحد.

## المصادر

تُستقى عبارات هذا الدليل من ملفات README الخاصة بالحزم `@hawiyah/styles` و`@hawiyah/vanilla` و`@hawiyah/core`، ومن التعريفات وشيفرة JavaScript المنشورة للحزمة `@hawiyah/vanilla`، ومن مدخل سجل التغييرات للإصدار 0.3.0 الذي يصف توفير التطبيق للنصوص والإعدادات المحلية. وتذكر صفحات المكوّنات المذكورة أعلاه ترميز كل مكوّن وخياراته.
