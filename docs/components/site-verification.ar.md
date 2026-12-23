---
source:
  summary: ba8336964b8a
  example: 8a66807e33b6
  variants-and-states: e27afa3fa17a
  api: ecad58a2c95b
  accessibility: 7228d62b007d
  rtl-and-localisation: 47a3723f70cd
  platforms-code-reference: 9aedea4ee30b
---
# شريط التحقق من الموقع

شريط التحقق من الموقع عنصر إظهار وإخفاء في أعلى الموقع، يساعد القارئ على التحقق منه: يذكر النطاق والاتصال الآمن، ويعرض رابط تسجيل الموقع إذا وفّره التطبيق. وليس في المكوّن نص خاص به، ولا يتحقق من شيء بنفسه؛ فالنصوص والقيم والرابط كلها من التطبيق.

## مثال

يضمّ سطر الملخّص تسمية المكوّن، ونصًا ثانيًا يذكر الغرض من اللوحة. وتضمّ اللوحة بيانين، لكل منهما عنوان: النطاق الذي يقارنه القارئ بالعنوان الظاهر في المتصفح، والاتصال الآمن.

يبدأ المثال مفتوحًا لتظهر اللوحة: بكتابة `defaultOpen` في React وVue، وبكتابة `open` في Angular وفي الترميز. ودون ذلك تكون اللوحة مغلقة في البداية.

ضع المكوّن فوق ترويسة الموقع، مثل [ترويسة المنصة](./portal-header.md). ويجمع بينهما الصنف `hw-portal-masthead`، كما يبيّن قسم [JavaScript](#javascript).

والمكوّن موضع لبيانات الختم الرقمي وصوره، وليس هو الختم نفسه. والنصوص والنطاق في الأمثلة قيم توضيحية؛ ويوفّر التطبيق نصوصه ونطاقه، وهو المسؤول عمّا تذكره.

```html live example=basic
<aside class="hw-site-verification" aria-label="معلومات الموقع">
  <details open>
    <summary><span>معلومات الموقع</span><span class="hw-verification-toggle">كيف تتحقق من الموقع<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>اسم النطاق: <bdi>portal.example.test</bdi></h2><p>تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية.</p></div></section>
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>اتصال آمن عبر HTTPS</h2><p>تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=basic
<SiteVerification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  defaultOpen
/>
```

```vue live example=basic
<SiteVerification
  label="معلومات الموقع"
  details-label="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domain-label="اسم النطاق:"
  domain-description="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  https-label="اتصال آمن عبر HTTPS"
  https-description="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  default-open
/>
```

```ts live example=basic framework=angular
template: `<hw-site-verification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  open
/>`
```

## الأشكال والحالات

### مغلق دون نطاق

تبقى اللوحة مغلقة حتى يفتحها القارئ. ودون `domain` لا تعرض بيان النطاق، بل بيان الاتصال الآمن وحده. وتبقى `domainLabel` و`domainDescription` مطلوبتين في هذه الحالة أيضًا.

```html live example=collapsed
<aside class="hw-site-verification" aria-label="معلومات الموقع">
  <details>
    <summary><span>معلومات الموقع</span><span class="hw-verification-toggle">كيف تتحقق من الموقع<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>اتصال آمن عبر HTTPS</h2><p>تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=collapsed
<SiteVerification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
/>
```

```vue live example=collapsed
<SiteVerification
  label="معلومات الموقع"
  details-label="كيف تتحقق من الموقع"
  domain-label="اسم النطاق:"
  domain-description="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  https-label="اتصال آمن عبر HTTPS"
  https-description="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
/>
```

```ts live example=collapsed framework=angular
template: `<hw-site-verification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
/>`
```

### رابط التسجيل

تضيف `registrationHref` رابطًا في نهاية اللوحة، مثل رابط إلى بيانات الموقع في سجل للمواقع. ونصّه هو `registrationLabel`، ويليه `registrationNumber`. ويفتح الرابط نافذة جديدة ما لم تُعطَّل `registrationExternal`. وتُخبر `externalLabel` التقنيات المساعدة بالنافذة الجديدة، ولا تظهر في الصفحة.

```html live example=registration
<aside class="hw-site-verification" aria-label="معلومات الموقع">
  <details open>
    <summary><span>معلومات الموقع</span><span class="hw-verification-toggle">كيف تتحقق من الموقع<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="link-04" aria-hidden="true"></span><div><h2>اسم النطاق: <bdi>portal.example.test</bdi></h2><p>تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية.</p></div></section>
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>اتصال آمن عبر HTTPS</h2><p>تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك.</p></div></section>
      </div>
      <p class="hw-verification-registration"><a href="https://register.example.test/sites/20410007" target="_blank" rel="noopener noreferrer">رقم تسجيل الموقع: <bdi>20410007</bdi><span class="hw-sr-only"> (يُفتح في نافذة جديدة)</span></a></p>
    </div>
  </details>
</aside>
```

```tsx live example=registration
<SiteVerification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  registrationHref="https://register.example.test/sites/20410007"
  registrationLabel="رقم تسجيل الموقع:"
  registrationNumber="20410007"
  externalLabel="(يُفتح في نافذة جديدة)"
  defaultOpen
/>
```

```vue live example=registration
<SiteVerification
  label="معلومات الموقع"
  details-label="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domain-label="اسم النطاق:"
  domain-description="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  https-label="اتصال آمن عبر HTTPS"
  https-description="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  registration-href="https://register.example.test/sites/20410007"
  registration-label="رقم تسجيل الموقع:"
  registration-number="20410007"
  external-label="(يُفتح في نافذة جديدة)"
  default-open
/>
```

```ts live example=registration framework=angular
template: `<hw-site-verification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domain="portal.example.test"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  registrationHref="https://register.example.test/sites/20410007"
  registrationLabel="رقم تسجيل الموقع:"
  registrationNumber="20410007"
  externalLabel="(يُفتح في نافذة جديدة)"
  open
/>`
```

### روابط بجانب عنصر الإظهار والإخفاء

يمكن أن يقع بجانب عنصر الإظهار والإخفاء رابطان أو زران ثانويان على الأكثر، مثل روابط أدوات إمكانية الوصول أو زر مشاركة الصفحة. ويبقى كل منهما ظاهرًا عندما تكون اللوحة مغلقة. ولا يعدّ المكوّن هذه الروابط، فلا تضع أكثر من اثنين، وضع الروابط الأخرى في ترويسة الموقع أو في تذييله.

```html live example=actions
<aside class="hw-site-verification" aria-label="معلومات الموقع">
  <details>
    <summary><span>معلومات الموقع</span><span class="hw-verification-toggle">كيف تتحقق من الموقع<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>اتصال آمن عبر HTTPS</h2><p>تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك.</p></div></section>
      </div>
    </div>
  </details>
  <div class="hw-verification-actions">
    <a class="hw-link" href="/accessibility">أدوات إمكانية الوصول</a>
    <a class="hw-link" href="/sign-language">لغة الإشارة</a>
  </div>
</aside>
```

```tsx live example=actions
<SiteVerification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  actions={
    <>
      <Link href="/accessibility">أدوات إمكانية الوصول</Link>
      <Link href="/sign-language">لغة الإشارة</Link>
    </>
  }
/>
```

```vue live example=actions
<SiteVerification
  label="معلومات الموقع"
  details-label="كيف تتحقق من الموقع"
  domain-label="اسم النطاق:"
  domain-description="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  https-label="اتصال آمن عبر HTTPS"
  https-description="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
>
  <template #actions>
    <Link href="/accessibility">أدوات إمكانية الوصول</Link>
    <Link href="/sign-language">لغة الإشارة</Link>
  </template>
</SiteVerification>
```

```ts live example=actions framework=angular
template: `<hw-site-verification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
>
  <a hwLink hwVerificationActions href="/accessibility">أدوات إمكانية الوصول</a>
  <a hwLink hwVerificationActions href="/sign-language">لغة الإشارة</a>
</hw-site-verification>`
```

### العلامة

العلامة صورة صغيرة قبل التسمية تميّز المكوّن عن بقية الصفحة. ومكانها مربع قياسه 20px، تملؤه [الأيقونة](./icon.md) بالقيمة المتوسطة للخاصية `size`، كما في المثال؛ وتضبط ورقة الأنماط قياس عنصر `img` أو `svg` الذي يوفّره التطبيق ليناسب هذا المربع. وليس في المكوّن ختم ولا علم ولا شعار خاص به، فالتطبيق هو الذي يوفّر هذه الصور.

لا تزيد الأيقونة هنا على ما تذكره التسمية، ولذلك تتجاوزها التقنيات المساعدة. وإذا كان عنصر `img` كذلك، فاجعل نصّه البديل فارغًا. أما الصورة التي تحمل معنى لا تذكره التسمية، فتحتاج إلى نص بديل يذكره.

```html live example=mark
<aside class="hw-site-verification" aria-label="معلومات الموقع">
  <details>
    <summary><span class="hw-verification-mark"><span class="hw-icon" data-icon="information-circle" data-size="md" aria-hidden="true"></span></span><span>معلومات الموقع</span><span class="hw-verification-toggle">كيف تتحقق من الموقع<span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></span></summary>
    <div class="hw-verification-content">
      <div class="hw-verification-checks">
        <section><span class="hw-icon" data-icon="lock-password" aria-hidden="true"></span><div><h2>اتصال آمن عبر HTTPS</h2><p>تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك.</p></div></section>
      </div>
    </div>
  </details>
</aside>
```

```tsx live example=mark
<SiteVerification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
  mark={<Icon name="information-circle" size="md" />}
/>
```

```vue live example=mark
<SiteVerification
  label="معلومات الموقع"
  details-label="كيف تتحقق من الموقع"
  domain-label="اسم النطاق:"
  domain-description="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  https-label="اتصال آمن عبر HTTPS"
  https-description="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
>
  <template #mark><Icon name="information-circle" size="md" /></template>
</SiteVerification>
```

```ts live example=mark framework=angular
template: `<hw-site-verification
  label="معلومات الموقع"
  detailsLabel="كيف تتحقق من الموقع"
  domainLabel="اسم النطاق:"
  domainDescription="تحقّق من أن العنوان في المتصفح يطابق هذا النطاق قبل إدخال معلوماتك الشخصية."
  httpsLabel="اتصال آمن عبر HTTPS"
  httpsDescription="تأكّد من أن العنوان يبدأ بالبادئة https قبل مشاركة معلوماتك."
>
  <hw-icon hwVerificationMark name="information-circle" size="md" />
</hw-site-verification>`
```

## الواجهة البرمجية

### JavaScript

جدول: خصائص العناصر hw-site-verification وhw-portal-masthead

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `class` | `'hw-site-verification'` | `true` | — |
| `data-variant` | `'sticky'` | `false` | — |

ليس لشريط التحقق من الموقع متحكم في JavaScript. فعنصر `details` الأصلي يفتح اللوحة ويغلقها دون برنامج نصي، ويُبلغ حدثه toggle عن التغيير. والترميز هو الواجهة البرمجية للمكوّن.

اكتب عنصر `aside` بالصنف `hw-site-verification` مع الخاصية `aria-label`، وضع فيه عنصر `details`، الذي تعبّر خاصيته `open` عن الحالة المفتوحة. ويضمّ عنصر `summary` بهذا الترتيب: عنصر `span` اختياريًا بالصنف `hw-verification-mark` للعلامة، وعنصر `span` فيه التسمية، وعنصر `span` بالصنف `hw-verification-toggle` فيه النص الثاني وأيقونة سهم من أيقونات الحزم.

واللوحة عنصر `div` بالصنف `hw-verification-content`. وفيها عنصر `div` بالصنف `hw-verification-checks` يضمّ عنصر `section` لكل بيان، فيه أيقونة وعنصر `div` للعنوان وفقرته. واكتب النطاق في عنصر `bdi`. ويضمّ عنصر `p` بالصنف `hw-verification-registration` رابط التسجيل، ويقع الرقم فيه في عنصر `bdi` أيضًا. وإذا كان الرابط يفتح نافذة جديدة، فاضبط الخاصية target على _blank والخاصية rel على noopener وnoreferrer، واذكر ذلك في نهاية نصّه في عنصر `span` بالصنف `hw-sr-only`.

ويضمّ عنصر `div` بالصنف `hw-verification-actions`، بعد عنصر `details`، الروابط التي بجانب عنصر الإظهار والإخفاء.

لجمع المكوّن مع [ترويسة المنصة](./portal-header.md)، ضعهما في عنصر `div` واحد بالصنف `hw-portal-masthead`. وليس لهذا العنصر مكوّن في React ولا في Vue ولا في Angular، فاكتبه فيها أيضًا. وتكون المسافة على جانبَي الجزأين عندئذ واحدة. وعند كتابة `data-variant="sticky"` يبقى عنصر `div` في أعلى نافذة العرض ما دام عنصره الأب ظاهرًا، فضعه في العنصر الذي يضمّ محتوى الصفحة أيضًا.

### React

جدول: خصائص SiteVerification

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `label` | `string` | `true` | — |
| `detailsLabel` | `string` | `true` | — |
| `domain` | `string` | `false` | — |
| `domainLabel` | `string` | `true` | — |
| `domainDescription` | `string` | `true` | — |
| `httpsLabel` | `string` | `true` | — |
| `httpsDescription` | `string` | `true` | — |
| `registrationHref` | `string` | `false` | — |
| `registrationLabel` | `string` | `false` | — |
| `registrationNumber` | `string` | `false` | — |
| `registrationExternal` | `boolean` | `false` | `true` |
| `externalLabel` | `string` | `false` | — |
| `open` | `boolean` | `false` | — |
| `defaultOpen` | `boolean` | `false` | `false` |
| `onOpenChange` | `(open: boolean) => void` | `false` | — |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | — |
| `mark` | `ReactNode` | `false` | — |
| `actions` | `ReactNode` | `false` | — |

عنوان البيان الأول هو `domainLabel` يليه `domain`، وفقرته هي `domainDescription`. وعنوان البيان الثاني هو `httpsLabel`، وفقرته هي `httpsDescription`، ويُعرض هذا البيان دائمًا. والخاصية `headingLevel` هي مستوى العنوانين، وقيمتها 2 ما لم تُضبط.

يشترط النوع `registrationLabel` مع `registrationHref`. وتلزم `externalLabel` ما دام الرابط يفتح نافذة جديدة. فاكتبها هنا، أو مرة واحدة لكل المكوّنات في `HawiyahProvider`. وإذا لم تُكتب في أي من الموضعين، ظهر عنها في بيئة التطوير تحذير في سجل رسائل المتصفح (console). وعندما تكون قيمة `registrationExternal` هي `false`، يُفتح الرابط في النافذة نفسها ولا يحتاج إلى `externalLabel`.

الخاصية `defaultOpen` هي الحالة الأولى للوحة تحتفظ بحالتها بنفسها. وتنقل `open` مع `onOpenChange` الحالة إلى التطبيق. فتتلقى `onOpenChange` الحالة التي يطلبها القارئ، وتتلقاها أيضًا عندما يفتح المتصفح اللوحة لأن البحث في الصفحة وجد فيها نصًا. وإذا لم يستجب التطبيق للطلب، عادت اللوحة إلى قيمة `open`.

تقع `mark` قبل التسمية، وتقع `actions` بجانب عنصر الإظهار والإخفاء. وتقع العناصر الأبناء في نهاية اللوحة، بعد رابط التسجيل. وتصل الخصائص الأخرى لعنصر `aside` إلى العنصر، وتحلّ `aria-label` محلّ `label` اسمًا له.

### Vue

جدول: خصائص SiteVerification وأحداثه ومنافذه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `true` | — |
| `detailsLabel` | prop | `string` | `true` | — |
| `domain` | prop | `string` | `false` | — |
| `domainLabel` | prop | `string` | `true` | — |
| `domainDescription` | prop | `string` | `true` | — |
| `httpsLabel` | prop | `string` | `true` | — |
| `httpsDescription` | prop | `string` | `true` | — |
| `registrationHref` | prop | `string` | `false` | — |
| `registrationLabel` | prop | `string` | `false` | — |
| `registrationNumber` | prop | `string` | `false` | — |
| `registrationExternal` | prop | `boolean` | `false` | `true` |
| `externalLabel` | prop | `string` | `false` | — |
| `open` | prop | `boolean` | `false` | — |
| `defaultOpen` | prop | `boolean` | `false` | `false` |
| `update:open` | event | `(open: boolean) => void` | `false` | — |
| `headingLevel` | prop | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `mark` | slot | — | `false` | — |
| `actions` | slot | — | `false` | — |
| `default` | slot | — | `false` | — |

عنوان البيان الأول هو `domainLabel` يليه `domain`، وفقرته هي `domainDescription`. وعنوان البيان الثاني هو `httpsLabel`، وفقرته هي `httpsDescription`، ويُعرض هذا البيان دائمًا. والخاصية `headingLevel` هي مستوى العنوانين.

تلزم `registrationLabel` مع `registrationHref`، وتلزم `externalLabel` ما دام الرابط يفتح نافذة جديدة. فاكتب `externalLabel` هنا، أو مرة واحدة لكل المكوّنات في `createHawiyah` أو في `HawiyahProvider`. ولا يشترط النوع أيًا منهما: فإذا غابت إحداهما، ظهر عنها في بيئة التطوير تحذير في سجل رسائل المتصفح (console). وعندما تكون قيمة `registrationExternal` هي `false`، يُفتح الرابط في النافذة نفسها ولا يحتاج إلى `externalLabel`.

الخاصية `defaultOpen` هي الحالة الأولى للوحة تحتفظ بحالتها بنفسها. وينقل `v-model` مع الوسيط `open` الحالة إلى التطبيق. فيحمل الحدث `update:open` الحالة التي يطلبها القارئ، ويصدر أيضًا عندما يفتح المتصفح اللوحة لأن البحث في الصفحة وجد فيها نصًا. وإذا لم يستجب التطبيق للطلب، عادت اللوحة إلى قيمة `open`.

يقع المنفذ `mark` قبل التسمية، والمنفذ `actions` بجانب عنصر الإظهار والإخفاء، والمنفذ الافتراضي في نهاية اللوحة، بعد رابط التسجيل. وتصل الخصائص التي ليست من خصائص المكوّن إلى عنصر `aside`، وتحلّ `aria-label` محلّ `label` اسمًا له.

### Angular

جدول: مُدخلات hw-site-verification ومخرجاته ومحتواه

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `label` | input | `string` | `true` | — |
| `detailsLabel` | input | `string` | `true` | — |
| `domain` | input | `string` | `false` | `''` |
| `domainLabel` | input | `string` | `true` | — |
| `domainDescription` | input | `string` | `true` | — |
| `httpsLabel` | input | `string` | `true` | — |
| `httpsDescription` | input | `string` | `true` | — |
| `registrationHref` | input | `string` | `false` | `''` |
| `registrationLabel` | input | `string` | `false` | `''` |
| `registrationNumber` | input | `string` | `false` | `''` |
| `registrationExternal` | input | `boolean` | `false` | `true` |
| `externalLabel` | input | `string` | `false` | `''` |
| `open` | input | `boolean` | `false` | `false` |
| `openChange` | output | `boolean` | `false` | — |
| `headingLevel` | input | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `false` | `2` |
| `[hwVerificationMark]` | content | — | `false` | — |
| `[hwVerificationActions]` | content | — | `false` | — |
| `*` | content | — | `false` | — |

يُطبَّق `HwSiteVerificationComponent` على `hw-site-verification`، ويعرض عنصر `aside` داخله. وعنوان البيان الأول هو `domainLabel` يليه `domain`، وفقرته هي `domainDescription`. وعنوان البيان الثاني هو `httpsLabel`، وفقرته هي `httpsDescription`، ويُعرض هذا البيان دائمًا. والمُدخل `headingLevel` هو مستوى العنوانين.

يلزم `registrationLabel` مع `registrationHref`، ويلزم `externalLabel` ما دام الرابط يفتح نافذة جديدة. فاكتب `externalLabel` هنا، أو مرة واحدة لكل المكوّنات في `provideHawiyah`. ولا يشترط المصرِّف أيًا منهما: فإذا غاب أحدهما، ظهر عنه في بيئة التطوير تحذير في سجل رسائل المتصفح (console). وعندما تكون قيمة `registrationExternal` هي `false`، يُفتح الرابط في النافذة نفسها ولا يحتاج إلى `externalLabel`.

يربط `[(open)]` حالة اللوحة، والقيمة المكتوبة مرة واحدة، مثل الخاصية `open`، هي الحالة الأولى. ويُبلغ المُخرج `openChange` عن كل تغيير يجريه القارئ، ويُبلغ أيضًا عندما يفتح المتصفح اللوحة لأن البحث في الصفحة وجد فيها نصًا. ولا يُبلغ عن تغيير يجريه التطبيق.

يقع المحتوى الذي يحمل `hwVerificationMark` قبل التسمية. ويقع المحتوى الذي يحمل `hwVerificationActions` بجانب عنصر الإظهار والإخفاء؛ فاكتب هذه الخاصية على كل رابط هناك، كما في المثال السابق. ويقع المحتوى الآخر في نهاية اللوحة، بعد رابط التسجيل. وتُعرض منطقة العلامة ومنطقة الروابط التي بجانب عنصر الإظهار والإخفاء دائمًا، وتخفيهما ورقة الأنماط ما دامتا فارغتين.

اسم عنصر `aside` هو `label` دائمًا. وإذا كُتبت `aria-label` على `hw-site-verification`، بقيت عليه ولم تصل إلى عنصر `aside`.

## إمكانية الوصول

شريط التحقق من الموقع عنصر `aside`، وهو معلَم اسمه `label`، يحيط بعنصر `details` أصلي فيه عنصر `summary`. ويُخبر المتصفح التقنيات المساعدة بحالة اللوحة، مفتوحة أو مغلقة، ويفتحها ويغلقها بالمفتاحين <kbd>Enter</kbd> و<kbd>Space</kbd> على عنصر `summary`، ويُبقي روابط اللوحة المغلقة خارج ترتيب التنقل بلوحة المفاتيح.

- اسم عنصر `summary` هو `label` يليه `detailsLabel`. ولا يتغيّر النصان عند فتح اللوحة، فاكتب في `detailsLabel` الغرض من اللوحة، لا كلمة مثل «عرض» أو «إخفاء».
- السهم مخفي عن التقنيات المساعدة. وهو يدور عند فتح اللوحة، ويدور فورًا دون انتقال عندما يطلب القارئ تقليل الحركة.
- عناوين البيانات من المستوى الثاني ما لم تضبط `headingLevel` مستوى آخر. والمستوى الثاني مناسب عندما يقع المكوّن فوق ترويسة الموقع، لأن عناوين الصفحة كلها تأتي بعده. أما داخل محتوى الصفحة، فاختر المستوى الذي يلي مستوى العنوان الواقع فوق المكوّن.
- تأتي الروابط التي بجانب عنصر الإظهار والإخفاء بعده في ترتيب التنقل بلوحة المفاتيح. وعندما يقع المكوّن فوق الترويسة، يأتي عنصر `summary` وهذه الروابط قبل رابط التخطي الذي في الترويسة.
- ينتهي اسم رابط التسجيل بنص `externalLabel`. ولا يظهر في الصفحة بجانب الرابط ما يدلّ على النافذة الجديدة.
- لا يقلّ ارتفاع عنصر `summary` عن 2.75rem. ويظهر مؤشر التركيز حول عنصر `summary` وحول الروابط عند التنقل بلوحة المفاتيح.
- عند كتابة `data-variant="sticky"` يغطّي المكوّن والترويسة المحتوى الذي يمرّ تحتهما، وتغطّي اللوحة المفتوحة جزءًا أكبر منه. فتحقّق على شاشة صغيرة من أن العنصر الذي يتلقّى التركيز يبقى ظاهرًا.
- لا يذكر المكوّن إلا ما يكتبه التطبيق. فهو لا يتحقق من النطاق ولا من الاتصال ولا من التسجيل، فلا تكتب إلا ما يصحّ عن الموقع.

## الاتجاه والتوطين

ليس في شريط التحقق من الموقع نص مدمج. فالتطبيق يكتب كل النصوص بلغة الصفحة، ولا يأخذ المكوّن إعدادات محلية. ويتبع المكوّن اتجاه الصفحة: فتبدأ العلامة والتسمية والنص الثاني من جهة بدء القراءة، وتقع الروابط التي بجانب عنصر الإظهار والإخفاء في جهة نهاية القراءة.

- قيمتا `domain` و`registrationNumber` لا تُترجمان. ويكتبهما المكوّن من اليسار إلى اليمين في عنصر `bdi`، فيبقى ترتيبهما كما هو داخل عنوان عربي أو رابط عربي.
- تقع `domainLabel` قبل النطاق، و`registrationLabel` قبل الرقم، وتفصل مسافة بين النص والقيمة. فاكتب في النص نقطتين رأسيتين أو علامة أخرى إذا احتاجت إليها اللغة.
- يلتفّ النطاق الطويل داخل اللوحة.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط شريط التحقق من الموقع بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تقارن [ملاحظات التحقق من الموقع](../site-verification.md) التنفيذ ببنية البرنامج النصي المزوَّد، وهي عنصر إظهار وإخفاء في أعلى الصفحة، فيه إرشاد عن النطاق وعن HTTPS ورابط تسجيل، وتذكر درجة الثقة في كل ربط. ولم تكن الأنماط الدقيقة للختم بين الملفات المزوَّدة، وتعذّرت قراءة الصفحات المنشورة عند كتابة الملاحظات.
- وتسجّل الملاحظات نفسها أن المكوّن ليس فيه نص خاص به، وأن التطبيق يوفّر تسمياته ونطاقه وبيانات تسجيله وصوره.
- تطلب الصفوف من 43 إلى 46 في [مراجعة قائمة التحقق](../dga-checklist-review.md) أن يكون الختم الرقمي في أعلى الصفحة، وأن يقود الرقم الذي فيه إلى سجل ذلك الرقم، وألا يزيد ما بجانبه على عنصرين ثانويين، مثل المشاركة أو أدوات إمكانية الوصول. وتقيّم المراجعة هذه الصفوف بأنها مستوفاة جزئيًا: فصحة الرقم تعتمد على الموقع، والتطابق البصري مع الختم الرقمي غير مثبت.
- تسجّل [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) أن الختم الذي في أعلى الصفحة يحلّ محلّ الختم الذي في التذييل، وأن النموذج التجريبي يجب ألا يوحي بأن موقعه مسجَّل. ولهذا السبب جاء النطاق والرقم والرابط في أمثلة هذه الصفحة قيمًا توضيحية.
- يُدرج شريط التحقق من الموقع في الصف Platform patterns من نطاق المكوّنات في [ملاحظات التغطية](../coverage.md).
