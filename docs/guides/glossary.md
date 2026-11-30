# Arabic glossary

The Arabic terms of Hawiyah's public guide: its text sources (`guide/src/app/**/i18n.ts`,
`guide/src/app/i18n/`) and the Arabic component pages (`docs/components/*.ar.md`)
use them. A writer of an Arabic page reads this file with the authoring contract
in [docs/components/README.md](../components/README.md). New terms are proposed
in a writer's result and added here by the lead; the owner confirms the open rows
(marked "Owner to confirm") and the category labels at the pilot pause.

This file is also the source of a test: `guide/scripts/content/test/glossary.test.mjs`
reads the table of excluded forms below and fails on any of them in the guide's
Arabic text sources and Arabic pages. The rows marked frozen are the terms the API
tables and their prose need; they change only with the lead's approval.

## Terms

Table: Arabic terms of the guide

| Concept | Arabic | Notes |
| --- | --- | --- |
| colour mode | وضع الألوان؛ الوضع الفاتح، الوضع الداكن | Never نمط for a mode. |
| styles (CSS) | الأنماط | |
| style sheet | ورقة الأنماط | Everywhere, also in install steps; never ملف الأنماط, ملفات الأنماط, ملف أنماط or ملف CSS. |
| CSS class | الصنف | Followed by its name in code: بالصنف `hw-button`; never بالفئة. |
| Kind column of the Vue and Angular API tables | الفئة | The column header and its meaning, also in prose; never الصنف, which is the CSS class. |
| pattern (WAI-ARIA Authoring Practices) | نمط | Only before the name of a pattern (نمط التبويبات، نمط الأكورديون), with the reference to the practices later in the same sentence (في ممارسات التأليف الخاصة بـWAI-ARIA); never for a colour mode. |
| theme (`data-hw-theme`) | السمة | سمة never names an HTML attribute (not بالسمة `hidden`). |
| HTML attribute | الخاصية | Followed by its name in code: الخاصية `type`. Where the same sentence also names a prop or a CSS property: خاصية HTML. Never السمة, which is the theme. |
| CSS property | خاصية CSS | On its first mention in a section; الخاصية after it. |
| React or Vue prop | خاصية المكوّن، خصائص المكوّن | Under the React and Vue headings of the API section, where every name is a prop, الخاصية followed by its name. The React table header is الخاصية. |
| slot (Vue) | المنفذ، المنافذ | The Kind value `slot` stays Latin in the API table. |
| event (Vue) | الحدث، الأحداث | The Kind value `event` stays Latin. |
| emit (an event) | يُرسل الحدث | A component يُرسل الحدث `update:modelValue`; a controller يُرسل الحدث `hw:change` على الجذر. |
| output (Angular) | المُخرج، المُخرجات | The captions write مخرجات without diacritics. The Kind value `output` stays Latin. |
| Angular input | المُدخل | Plural المُدخلات. |
| content projection (Angular) | إسقاط المحتوى؛ المحتوى المُسقَط | The Kind value `content` stays Latin. |
| default value | القيمة الافتراضية | The header of the Default column. |
| required | مطلوب | The header of the Required column; مطلوبة for a feminine noun. |
| type | النوع | The header of the Type column. |
| density | الكثافة | `data-hw-density`. |
| locale | الإعدادات المحلية | The BCP 47 tag of a `locale` option or input; not اللغة, which is the language of the page. |
| direction | الاتجاه | Reading direction: اتجاه القراءة; from right to left: من اليمين إلى اليسار. |
| keyboard table caption | جدول: التفاعل من لوحة المفاتيح مع المكوّن: <labelAr> | Fixed in `KEYBOARD_TABLE` of `guide/scripts/content/config.mjs`; the headers are المفتاح and الإجراء. Owner to confirm (proposed: جدول: استخدام لوحة المفاتيح في المكوّن: <labelAr>). |
| equivalence check (step 80) | فحص التكافؤ | |
| evidence panel | لوحة الأدلة؛ أدلة التحقق، البنود المفتوحة | The two headings of the panel (`guide/src/app/i18n/evidence-headings.json`). |
| known defect | العيب المعروف، العيوب المعروفة | العيوب المعروفة في الإصدار 0.3.0 for the CHANGELOG section Known defects in 0.3.0. |
| controller | المتحكم، المتحكمات | Not وحدة تحكم (with or without shadda), which a reader also knows as the console. |
| adapter | المحوّل، المحوّلات | The npm package of an adapter is حزمة المحوّل; never مهايئ. |
| code | الشيفرة | Copy buttons and listing titles; never الكود. |
| `script` element or block | البرنامج النصي | |
| key names, in the key element `<kbd>` | Latin, as printed on the key | Tab, Shift, Ctrl, Alt, Enter, Space, Escape, Backspace, Delete, Home, End, Page Up, Page Down, F10. The four arrow keys carry no word and are named in Arabic: السهم الأيمن، السهم الأيسر، السهم العلوي، السهم السفلي (English: Right Arrow, Left Arrow, Up Arrow, Down Arrow). `KEY_NAMES` of `guide/scripts/content/config.mjs` holds the list. Owner to confirm the names of the up and down arrows (proposed: سهم الأعلى، سهم الأسفل). |
| both reading directions | في اتجاهَي القراءة كليهما | Not في كلا الاتجاهين, which reads as up and down. |
| selected | المحدَّد | |
| selects (a tab, an option) | يحدّد | |
| sets (a value, a look) | يضبط | Not يحدّد, which means selects: يضبط الشكلُ الطرازَ المرئي للزر. |
| visual family (of Button) | الطراز المرئي، الطُّرُز المرئية | Never الفئة, which is the Kind column, and never الشكل, which is the variant. Owner to confirm. |
| accessible name | الاسم الميسّر | اسم ميسّر without the article. |
| bundled runtime | بيئة التشغيل المجمّعة | حزمة names an npm package only. |
| licence | الترخيص | ترخيص Apache 2.0; never رخصة. |
| stable API | الواجهة المستقرة | Not الثابتة. |
| enabled, disabled | متاح، معطَّل | |
| activation | التفعيل | |
| disclosure element | عنصر الإظهار والإخفاء | |
| hover | المرور بالمؤشر | |
| scroll | التمرير | |
| Warning, Caution | تحذير، تنبيه | Also the log level warning: تحذير. |
| variant names | Latin, in code | `primary`, `outline`. |
| page titles and links with a component name | مرجع المكوّن: زر؛ صفحة المكوّن: زر | A form that needs no definite article on the name. |
| assistive technology | التقنيات المساعدة | Never التقنيات المساندة; المساندة remains the word for supporting actions (الإجراءات المساندة). |
| label (of a form field) | التسمية؛ تسمية ظاهرة | |
| hint (of a form field) | النص الإرشادي | Not تلميح, which is the title of the TIP alert. |
| error message (of a form field) | رسالة الخطأ؛ الخطأ | |
| placeholder (of a form field) | النص النائب | Any text that starts «نص مؤقت» is the scaffold placeholder and fails `HWC-TODO`. |
| the input (the native input element) and the field | عنصر الإدخال؛ عنصر الإدخال الأصلي، and الحقل | الحقل is the field with its label, hint and error; عنصر الإدخال is the native element; never حقل الإدخال or حقل إدخال. المُدخل remains the Angular input. |
| filled appearance, outline appearance (of a field) | المظهر المملوء، المظهر ذو الإطار | بالمظهر ذي الإطار after a preposition; never المظهر المعبّأ or مظهر الإطار. |
| read-only | للقراءة فقط؛ الحقل المخصّص للقراءة فقط | للقراءة فقط alone in a heading; after a noun المخصّص للقراءة فقط, never الذي للقراءة فقط. |
| constraint validation | التحقق من قيود الإدخال | |
| form control (Angular) | عنصر تحكم في النموذج | Not وحدة تحكم, which the table of excluded forms refuses. |
| value accessor (Angular) | موصّل القيمة | A sentence may say what it does without the term (ويعمل المكوّن أيضًا مع نماذج Angular). |
| header, body, footer (of a card or a region) | الترويسة، المتن، التذييل | As ترويسة المنصة and تذييل المنصة of `components.json`. |
| title (of a card) and heading (the element, with its level) | عنوان البطاقة؛ عنصر عنوان من المستوى الثالث | The title is shown في عنصر عنوان من المستوى الثالث; never العنوان عنوانًا من المستوى. |
| pattern outside WAI-ARIA (the row Platform patterns of `docs/coverage.md`) | The name in Latin script: الصف Platform patterns | نمط names a WAI-ARIA pattern only, and الأنماط are styles; مكوّنات المنصات is the category label, another list. |
| selects (a stylesheet selector matches) | تستهدف | تستهدف ورقة الأنماط `type="number"`; يحدّد and يضبط have their own meanings. |
| controlled, uncontrolled (a field, a selection) | متحكَّم فيه، غير متحكَّم فيه | |
| string (the value type) | سلسلة نصية، سلاسل نصية | |
| focus indicator | مؤشر التركيز | |
| reduced motion | تقليل الحركة | The name of the system setting. |
| host element (Angular) | العنصر المضيف | |
| factory function | الدالة المُنشئة | |
| item, entry (of an array option) | البند، البنود | عنصر is a DOM element on every page. |
| stacked (a description list) | متراصّة | With the gloss يقع فيها كل وصف تحت مصطلحه; never مكدّسة, which reads as piled up. |
| where (a condition), with (a prop that is given) | عندما، إذا؛ عند كتابة `href` | Never حيث, which names a place, and never ومع `href` at the start of a sentence. |
| two-way binding | ربط ثنائي الاتجاه | اربط `[(value)]` ربطًا ثنائي الاتجاه بالقيمة; ثنائي الاتجاه qualifies the binding, never the value or the selection. |
| supplied (the Platforms Code files) | المزوَّدة | ورقة أنماط كود المنصات المزوَّدة. |
| hydration | الإماهة | With (hydration) in Latin script on its first mention in a page: بعد الإماهة (hydration); the verb is written with a noun (تُجري إماهة الناتج، ويمكن إماهة الناتج). Never الترطيب, التنشيط في المتصفح or ربط الأحداث بالترميز المعروض على الخادم. Owner to confirm (alternative: الترطيب). |
| server rendering, server-rendered markup | العرض على الخادم؛ الترميز المعروض على الخادم | As tabs.ar.md; never العرض من جهة الخادم. The client side remains من جهة العميل. Owner to confirm. |
| modal, modality (of a dialog) | مشروط؛ نافذة مشروطة؛ العرض المشروط | As dialog.ar.md and date-picker.ar.md: يصبح الحوار مشروطًا; the native `dialog` supplies العرض المشروط (showModal). Never الحالة المشروطة. Owner to confirm. |
| dialog (the native element, any dialog) | مربع الحوار، مربعات الحوار | الحوار alone names the component Dialog; never الحوارات or النافذة الحوارية. Owner to confirm. |
| directive (Angular, Vue) | الموجّه، الموجّهات | As getting-started.ar.md: الموجّه `v-model`، موجّه من موجّهات نماذج Angular. A router is أداة التوجيه. Owner to confirm. |
| router (client-side) | أداة التوجيه | Never موجّه, which is the directive; navigation-drawer.ar.md still writes الموجّه for the router. Owner to confirm. |
| selector (CSS, Angular) | المحدِّد، المحدِّدات | With the kasra, which keeps it apart from المحدَّد (selected): محدِّد الأصناف، محدِّد الخصائص; (selector) in Latin script on its first mention in the Angular guide. The verb for a selector that matches stays تستهدف. Owner to confirm. |
| specificity (CSS) | درجة الخصوصية | درجة خصوصية المحدِّد؛ ذات درجة خصوصية صفرية. Owner to confirm. |
| hook (the `data-hw` attribute, a layout hook, a framework hook) | الخطّاف، الخطّافات | One word, as the English pages use one: الخطّاف `data-hw`، خطّاف للتخطيط، خطّاف المعرّفات في React، خطّاف الإزالة، خطّاف الإتلاف. Never نقطة ربط. Owner to confirm (alternative for the attribute: خاصية الربط). |
| mapping (to the Platforms Code) | الربط؛ يربط ... بـ | As the Platforms Code reference section of every component page (مصادر ربط الزر بكود المنصات، درجة الثقة في كل ربط). Never المقابلة or جدول التقابل; المطابقة reads as conformance. Owner to confirm. |
| release (a registration, a listener) | التحرير؛ يحرّر؛ دالة التحرير | A release of the packages is الإصدار (بوابة الإصدار). Owner to confirm. |
| peer dependency | الاعتمادية النظيرة، الاعتماديات النظيرة | As the table of getting-started.ar.md. Owner to confirm. |
| enhance, enhancement (vanilla) | يرقّي، الترقية | As getting-started.ar.md. The component pages write تهيّئ الدالة `createAccordion(root, options)` for the same English verb; a later pass aligns them. Owner to confirm. |
| destroy (a controller, an Angular component) | يُتلف، الإتلاف؛ تابع الإتلاف | Owner to confirm. |
| mount, unmount | التركيب؛ يُركَّب، إلغاء التركيب؛ يُلغى تركيب المكوّن | As getting-started.ar.md (لا يُركَّب متحكم vanilla في أشجارها). A sentence about mounting names the tree (في شجرة React). Owner to confirm. |
| composition, compose (of published parts) | التركيب؛ تركيب الأجزاء المنشورة؛ التراكيب | Shares its word with mount; the guide names the object (تركيب الأجزاء, تركيب متحكم في شجرة). Owner to confirm (alternative for composition: التأليف بين الأجزاء). |
| override (a token, a custom property) | إعادة التعريف؛ يعيد تعريف؛ قيم إعادة التعريف | As the heading إعادة تعريف الرموز. Never يستبدل قيمة, قيم بديلة, تجاوز or التعديلات for an override. Owner to confirm. |
| viewport | نافذة العرض | As most layout component pages; never إطار العرض (a frame is الإطار) or منفذ العرض (المنفذ is the Vue slot). columns.ar.md, grid.ar.md and inline.ar.md still write إطار العرض. Owner to confirm. |
| padding | الحشوة | As the layout component pages; never الحشو. Owner to confirm. |
| gap (of a layout) | الفجوة | As sidebar.ar.md; never المسافة الفاصلة. Owner to confirm. |
| cross axis, main axis | المحور المتقاطع، المحور الرئيسي | As center.ar.md, stack.ar.md and sidebar.ar.md; inline.ar.md still writes المحور المتعامد. Owner to confirm. |
| breakpoint | نقطة التحوّل، نقاط التحوّل | As sidebar.ar.md and portal-header.ar.md; never نقطة التوقف. Owner to confirm. |
| layout primitive, primitive | عنصر التخطيط الأساسي، عناصر التخطيط الأساسية؛ العنصر الأساسي | As the layout component pages; never مكوّنات التخطيط الأولية or العنصر الأولي. Owner to confirm. |
| design token, semantic token | رمز التصميم، رموز التصميم؛ رموز التصميم الدلالية | As getting-started.ar.md; الرموز الدلالية after a first mention, as stack.ar.md. Owner to confirm. |
| CSS custom property | خاصية CSS المخصّصة، خصائص CSS المخصّصة | Follows the frozen row CSS property; الخاصية المخصّصة after a first mention. Owner to confirm. |
| forced colours (mode) | وضع الألوان القسرية | As the component pages; (forced-colors) in Latin script where a page names the media feature. Never الألوان المفروضة. Owner to confirm. |
| fragment (of a URL), fragment link | معرّف الجزء؛ رابط بمعرّف الجزء | A bare fragment link: رابط يتكوّن من معرّف الجزء وحده. Never جزء المعرّف. Owner to confirm. |
| bubbling (event) | حدث ينتشر إلى العناصر الأعلى | Never ينتشر صعودًا. Owner to confirm. |
| ancestor (element) | عنصر سلف | العناصر الأعلى names the path of a bubbling event, not an ancestor. Owner to confirm. |
| idempotent | لا يتغيّر أثره بتكرار استدعائه | A paraphrase; no single term. Owner to confirm. |
| kebab-case | بأحرف صغيرة تفصل بين كلماته شرطات | As the component pages; PascalCase stays in Latin script. Owner to confirm. |
| value control (Hawiyah) | مكوّن التحكم بالقيمة؛ مكوّن التحكم بالقيمة من هوية | As field.ar.md; never عنصر التحكم في القيمة. عنصر التحكم alone is the native control. Owner to confirm. |
| composite control | عنصر التحكم المركّب | Owner to confirm. |
| helper (of `@hawiyah/core`) | الدالة المساعدة، الدوال المساعدة | Never الأداة المساعدة. Owner to confirm. |
| field of a class (Angular) | متغيّر في مكوّن التطبيق | Not حقل, which is the form field. Owner to confirm. |
| dismiss | الإغلاق؛ يُغلق؛ زر الإغلاق | As alert.ar.md; never الصرف. Owner to confirm. |
| compile, compilation | التصريف؛ يُصرَّف؛ المصرِّف | Not الترجمة البرمجية, which a reader takes for the translations that the packages never ship. Owner to confirm. |
| catalogue entry, evidence entry, changelog entry | بند الفهرس؛ بند الأدلة؛ المدخل، المداخل | Never قيد for a catalogue entry. Owner to confirm. |
| brand | العلامة التجارية | ألوان العلامة التجارية. العلامة alone is the brand mark of the portal header (portal-header.ar.md) or the required marker. Owner to confirm. |
| companion colours (of a brand colour) | الألوان المرافقة | Never الألوان المصاحبة. Owner to confirm. |
| profile (the dga profile, a density profile) | الملف التعريفي | الملف alone is a file: الملف التعريفي dga، ملف تعريفي صريح. Owner to confirm. |
| foundation (of the tokens) | الأساس | أساس dga؛ ملف مرجع الأساس. The Figma file keeps its name, Foundations. Owner to confirm. |
| hash (SHA-256) | البصمة، البصمات | Never قيم التجزئة. Owner to confirm. |
| oracle (of a check) | مرجع التحقق | مرجع تحقق من نوع SHA-256؛ ضابط سلبي، أي مرجع تحقق خاطئ عمدًا. Owner to confirm. |
| density values | الكثافة comfortable، الكثافة compact، الكثافة mobile | The value in Latin script, as the variant names; never الكثافة المضغوطة or كثافة الأجهزة المحمولة. Owner to confirm. |
| pinned (a version, the Umm al-Qura table) | الإصدار المقيَّد؛ الجدول المثبَّت | الإصدار المقيَّد as getting-started.ar.md; the table and the HijriDate converter المثبَّت as calendar.ar.md. Owner to confirm. |
| method, handler, ref | التابع، التوابع؛ المعالج، المعالجات؛ المرجع | (ref) in Latin script on the first mention of the React ref in a page. Owner to confirm. |
| form model (Angular) | نموذج البيانات | النموذج remains the HTML form. Owner to confirm. |
| scoped slot (Vue) | المنفذ ذو النطاق، المنافذ ذات النطاق | Follows the frozen row slot. Owner to confirm. |
| standalone (Angular component or directive) | مستقل؛ مكوّن مستقل (standalone) | As getting-started.ar.md (الموجّهات المستقلة). Owner to confirm. |
| alignment (with the Platforms Code), adaptation | المواءمة؛ التكييف، التكييفات | سجل المواءمة for docs/alignment.md; التكييف as the component pages. Owner to confirm. |
| statuses of `components.json` | مخطَّط، مبني، مُتحقَّق منه | Owner to confirm. |
| trigger (of a menu or a popover) | زر الفتح | As menu.ar.md and popover.ar.md. Owner to confirm. |
| live region | المنطقة الحيّة، المناطق الحيّة | As toast-region.ar.md. Owner to confirm. |
| bundler | أداة التجميع | As getting-started.ar.md. Owner to confirm. |
| Gregorian, Hijri | ميلادي، هجري؛ التقويم الميلادي، تقويم أم القرى | As calendar.ar.md; هـ and م after a date in a table cell. Owner to confirm. |

The rows from assistive technology to supplied are the reviewer's preferred forms
from the review of the first two Arabic pages, adopted by the owner; one reading
by a native reader corrects them in one pass where it finds otherwise.

The API terms from slot to type, the three terms for an HTML attribute, a prop
and a CSS property, and the keyboard table caption are frozen for milestone 5.

The rows from hydration to Gregorian, Hijri are the lead's harmonisation of the
eleven guides of the first wave after launch (vanilla to alignment); each names
the forms it replaces and stays open until the owner confirms it.

## Category labels

The ten categories of `components.json` name the sections of the catalogue and
the groups of the side navigation (`guide/src/app/i18n/categories.json`). Owner
to confirm.

Table: Category labels

| Category | Arabic | Notes |
| --- | --- | --- |
| Actions (`actions`) | الإجراءات | |
| Forms (`forms`) | النماذج | |
| Navigation (`navigation`) | التنقل | |
| Overlays (`overlays`) | الطبقات المتراكبة | Open; proposed alternative: النوافذ المتراكبة. |
| Disclosure (`disclosure`) | الإظهار والإخفاء | |
| Layout (`layout`) | التخطيط | |
| Feedback (`feedback`) | التغذية الراجعة | Open; proposed alternative: التنبيهات والحالة (the category holds Alert, Progress and the toasts). |
| Data display (`data-display`) | عرض البيانات | |
| Content (`content`) | المحتوى | |
| Platform components (`platforms`) | مكوّنات المنصات | |

## Proper nouns

«كود المنصات» is the proper name of the DGA Platforms Code (كود المنصات الصادر
عن هيئة الحكومة الرقمية). It keeps the word كود, although the guide writes
الشيفرة for code everywhere else: the excluded form of الكود below has the
article, which the proper name never takes. Product and package names (Hawiyah
in Latin text, `@hawiyah/react`), framework names (JavaScript, React, Vue,
Angular) and the names of files and standards (WAI-ARIA, `components.json`) stay
in Latin script.

## Excluded forms

Each form is a JavaScript regular expression, tested line by line.

Table: Forms the glossary excludes

| Excluded form | Use instead |
| --- | --- |
| `` /ملف(?:ات)? (?:ال)?أنماط\|ملف(?:ات)? CSS/ `` | ورقة الأنماط |
| `` /وحد(?:ة\|ات) (?:ال)?تحك\u0651?م/ `` | المتحكم |
| `` /^[\|][^\n]*[\|]\s*الصنف\s*[\|][^\n]*[\|]\s*$/m `` | الفئة as the Kind column header |
| `` /نمط(?!\s+(?!(?:ال)?(?:وضع\|ألوان))\S[^\n]*في ممارسات التأليف)/ `` | نمط only before the name of a pattern, with في ممارسات التأليف later in the same sentence |
| `` /(?:[وفبلك]?ال\|[وفبلك])فئة\s+`?hw-/ `` | الصنف for a CSS class (الفئة is the Kind column) |
| `` /(?:^\|[^\u0600-\u06FF])(?:[وفبلك]?ال\|[وفبلك])?صنف(?![\u0600-\u06FF])(?!\s+`)/ `` | الصنف only for a CSS class, followed by its name in code (the Kind column is الفئة) |
| `` /سمة[\u064B-\u0652]?\s+`?(?!dga\b\|custom\b\|data-hw-theme\b)[A-Za-z]/ `` | الخاصية for an HTML attribute (السمة is the theme) |
| `` /(?:^\|[^\u0600-\u06FF])(?:[وفبلك]?ال)كود/ `` | الشيفرة for code (كود المنصات is the Platforms Code) |
| `` /مهاي[ئي]/ `` | المحوّل for an adapter |
| `` /في كلا الاتجاهين/ `` | في اتجاهَي القراءة كليهما |
| `` /(?:[وفبلك]?ال\|[وفبلك])فئات? المرئية/ `` | الطراز المرئي, الطُّرُز المرئية for a visual family of Button |
| `` /رخصة/ `` | الترخيص |
| `` /تقني(?:ة\|ات) (?:ال)?مساندة/ `` | التقنيات المساعدة for assistive technology |
| `` /مظهر\s+(?:ال)?معبّ?أ/ `` | المظهر المملوء for the filled appearance |
| `` /مظهر (?:ال)?إطار/ `` | المظهر ذو الإطار for the outline appearance |
| `` /(?:الذي\|التي) للقراءة فقط/ `` | المخصّص للقراءة فقط after a noun |
| `` /حقل (?:ال)?إدخال/ `` | عنصر الإدخال for the native input, الحقل for the field |
| `` /عنوان(?:ًا\|اً?) من المستوى/ `` | في عنصر عنوان من المستوى for the heading that shows a title |
| `` /مكدّ?س/ `` | متراصّة for a stacked list |
| `` /(?<![؀-ۿ])حيث(?![؀-ۿ])/ `` | عندما or إذا for a condition |
| `` /(?:^\|[.!?؟؛:]\s+)ومع `/ `` | عند كتابة at the start of a sentence (وعند كتابة `href`) |
| `` /(?<!ربط(?:ًا\|اً?)?\s)ثنائي[ةه]? الاتجاه/ `` | ربط ثنائي الاتجاه: the binding is two-way, not the value or the selection |
