---
source:
  summary: a70cd62229be
  example: 8ef38eb722b9
  composition: eb253b176a41
  platforms-code-reference: dfee9720ff23
---
# تواصل معنا

يعرض قالب التواصل قنوات التواصل الخاصة بخدمة، ونموذج رسالة فيه الاسم والبريد الإلكتروني والموضوع والرسالة ورقم جوال اختياري. ويُعرض القالب بنموذج فارغ، وبعد إرسال فيه أخطاء، وبعد إرسال الرسالة.

## مثال

تسمّي ترويسة الصفحة الصفحةَ، وتذكر ما يستطيع القارئ فعله فيها. وتليها قائمة واحدة تذكر قنوات التواصل، كي لا يضطر القارئ الذي يفضّل قناة أخرى إلى استخدام النموذج. ثم يأتي نموذج الرسالة في عمود واحد. وتذكر جملة في بداية النموذج أن علامة النجمة تميّز الحقل المطلوب. ويحمل كل عنصر تحكم تسمية ظاهرة، وتقع الإجراءات في نهاية النموذج، ويكتب التطبيق كل نص وكل رسالة بلغة الصفحة. والقنوات والقيم متخيَّلة.

### النموذج الفارغ

لا يحمل أي حقل رسالة. والاسم والبريد الإلكتروني والموضوع والرسالة حقول مطلوبة: يعرض كل منها علامة واحدة بعد تسميته، ويحتفظ بالخاصية الأصلية `required`. ورقم الجوال اختياري ولا يحمل علامة. ولحقل البريد الإلكتروني نص إرشادي يذكر الغرض من العنوان، ولحقل رقم الجوال نص إرشادي يطلب رمز الدولة، ولحقل الرسالة نص إرشادي يذكر ما يُكتب فيه. ويحمل النموذج الخاصية novalidate، فيتولى التطبيق التحقق من الرسالة المُرسَلة ويكتب الرسائل بنفسه؛ ومن دونها يعرض المتصفح رسائله الخاصة.

```html live example=empty static differences=text-field-adapter-attributes,select-adapter-attributes,textarea-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>تواصل معنا</h1><p>استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل.</p></div>
    </div>
  </header>
  <h2>قنوات التواصل</h2>
  <dl class="hw-description-list"><div><dt>الهاتف</dt><dd>011-000-0000</dd></div><div><dt>البريد الإلكتروني</dt><dd>support@example.com</dd></div><div><dt>العنوان</dt><dd>شارع المثال 1، مدينة المثال</dd></div><div><dt>ساعات العمل</dt><dd>من الأحد إلى الخميس، من 08:00 إلى 15:00</dd></div></dl>
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <div class="hw-stack">
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <div class="hw-field">
        <label class="hw-label" for="empty-name" id="empty-name-label">الاسم الكامل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="empty-name" name="full-name" autocomplete="name" required>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-email" id="empty-email-label">البريد الإلكتروني<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="empty-email" name="email" type="email" autocomplete="email" required aria-describedby="empty-email-hint">
        <p class="hw-hint" id="empty-email-hint">نرسل الرد إلى هذا العنوان.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-mobile" id="empty-mobile-label">رقم الجوال</label>
        <input class="hw-input" id="empty-mobile" name="mobile" type="tel" autocomplete="tel" aria-describedby="empty-mobile-hint">
        <p class="hw-hint" id="empty-mobile-hint">ابدأ برمز الدولة، مثل 966.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-topic" id="empty-topic-label">الموضوع<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="empty-topic" name="topic" required>
          <option value="">اختر الموضوع</option>
          <option value="question">استفسار عن خدمة</option>
          <option value="complaint">شكوى</option>
          <option value="suggestion">اقتراح</option>
          <option value="other">موضوع آخر</option>
        </select>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="empty-message" id="empty-message-label">الرسالة<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <textarea class="hw-textarea" id="empty-message" name="message" required aria-describedby="empty-message-hint"></textarea>
        <p class="hw-hint" id="empty-message-hint">صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">إرسال الرسالة</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">إلغاء</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=empty
<Stack>
  <PageHeader
    title="تواصل معنا"
    description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل."
  />
  <h2>قنوات التواصل</h2>
  <DescriptionList
    items={[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]}
  />
  <h2>أرسل رسالة</h2>
  <form noValidate>
    <Stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="empty-name" label="الاسم الكامل" name="full-name" autoComplete="name" required />
      <TextField id="empty-email" label="البريد الإلكتروني" name="email" type="email" autoComplete="email" required hint="نرسل الرد إلى هذا العنوان." />
      <TextField id="empty-mobile" label="رقم الجوال" name="mobile" type="tel" autoComplete="tel" hint="ابدأ برمز الدولة، مثل 966." />
      <Select
        id="empty-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        required
        options={[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]}
      />
      <Textarea id="empty-message" label="الرسالة" name="message" required hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." />
      <Inline>
        <Button variant="primary" type="submit">إرسال الرسالة</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=empty
<Stack>
  <PageHeader title="تواصل معنا" description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل." />
  <h2>قنوات التواصل</h2>
  <DescriptionList
    :items="[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]"
  />
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <Stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="empty-name" label="الاسم الكامل" name="full-name" autocomplete="name" required />
      <TextField id="empty-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" required hint="نرسل الرد إلى هذا العنوان." />
      <TextField id="empty-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" hint="ابدأ برمز الدولة، مثل 966." />
      <Select
        id="empty-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        required
        :options="[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]"
      />
      <Textarea id="empty-message" label="الرسالة" name="message" required hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." />
      <Inline>
        <Button variant="primary" type="submit">إرسال الرسالة</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=empty framework=angular
template: `<hw-stack>
  <hw-page-header title="تواصل معنا" description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل." />
  <h2>قنوات التواصل</h2>
  <hw-description-list
    [items]="[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]"
  />
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <hw-stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <hw-text-field controlId="empty-name" label="الاسم الكامل" name="full-name" autocomplete="name" [required]="true" />
      <hw-text-field controlId="empty-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" [required]="true" hint="نرسل الرد إلى هذا العنوان." />
      <hw-text-field controlId="empty-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" hint="ابدأ برمز الدولة، مثل 966." />
      <hw-select
        controlId="empty-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        [required]="true"
        [options]="[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]"
      />
      <hw-textarea controlId="empty-message" label="الرسالة" name="message" [required]="true" hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">إرسال الرسالة</button>
        <button hwButton variant="secondary" type="button">إلغاء</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### النموذج مع أخطاء التحقق

تحقّق التطبيق من الرسالة المُرسَلة. وملخّص الأخطاء تنبيه بلون الخطر يقع في بداية النموذج، قبل جملة الحقول المطلوبة، ويسرد كل مشكلة رابطًا يقود إلى حقلها. ويعرض كل حقل فيه مشكلة رسالته في فقرة بعد عنصر التحكم، ويميّز عنصر التحكم بالخاصية `aria-invalid="true"`، ويصفه بالرسالة. ويحمل الملخّص الخاصية `role="status"` لأن الترميز يُعرض مع الصفحة وليس حدثًا لاحقًا؛ أما التطبيق الذي يضيف الملخّص بعد الإرسال فيستخدم الدور الافتراضي للون الخطر، الذي يقاطع القارئ، وينقل التركيز إلى الملخّص. ولا يقبل التنبيه التركيز، لذلك يضيف التطبيق إلى الملخّص الخاصية `tabindex` بالقيمة -1 قبل أن ينقل التركيز إليه. وتبقى القيم التي أدخلها القارئ في الحقول. والترميز ثابت: لا يتضمّن برنامجًا نصيًا ولا يتحقق من القيم.

```html live example=errors static differences=text-field-adapter-attributes,select-adapter-attributes,textarea-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>تواصل معنا</h1><p>استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل.</p></div>
    </div>
  </header>
  <h2>قنوات التواصل</h2>
  <dl class="hw-description-list"><div><dt>الهاتف</dt><dd>011-000-0000</dd></div><div><dt>البريد الإلكتروني</dt><dd>support@example.com</dd></div><div><dt>العنوان</dt><dd>شارع المثال 1، مدينة المثال</dd></div><div><dt>ساعات العمل</dt><dd>من الأحد إلى الخميس، من 08:00 إلى 15:00</dd></div></dl>
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <div class="hw-stack">
      <div class="hw-alert" data-tone="danger" role="status">
        <div class="hw-alert-content"><strong>لم تُرسَل الرسالة.</strong><p>صحّح ما يلي، ثم أرسل الرسالة مرة أخرى.</p><ul class="hw-stack">
          <li><a class="hw-link" href="#errors-name">أدخل اسمك الكامل.</a></li>
          <li><a class="hw-link" href="#errors-email">أدخل البريد الإلكتروني بالصيغة name@example.com.</a></li>
          <li><a class="hw-link" href="#errors-topic">اختر الموضوع.</a></li>
          <li><a class="hw-link" href="#errors-message">أدخل رسالتك.</a></li>
        </ul></div>
      </div>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <div class="hw-field">
        <label class="hw-label" for="errors-name" id="errors-name-label">الاسم الكامل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-name" name="full-name" autocomplete="name" required aria-invalid="true" aria-describedby="errors-name-error">
        <p class="hw-error" id="errors-name-error">أدخل اسمك الكامل.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-email" id="errors-email-label">البريد الإلكتروني<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-email" name="email" type="email" autocomplete="email" value="applicant.example.com" required aria-invalid="true" aria-describedby="errors-email-hint errors-email-error">
        <p class="hw-hint" id="errors-email-hint">نرسل الرد إلى هذا العنوان.</p>
        <p class="hw-error" id="errors-email-error">أدخل البريد الإلكتروني بالصيغة name@example.com.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-mobile" id="errors-mobile-label">رقم الجوال</label>
        <input class="hw-input" id="errors-mobile" name="mobile" type="tel" autocomplete="tel" value="+966500000000" aria-describedby="errors-mobile-hint">
        <p class="hw-hint" id="errors-mobile-hint">ابدأ برمز الدولة، مثل 966.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-topic" id="errors-topic-label">الموضوع<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="errors-topic" name="topic" required aria-invalid="true" aria-describedby="errors-topic-error">
          <option value="">اختر الموضوع</option>
          <option value="question">استفسار عن خدمة</option>
          <option value="complaint">شكوى</option>
          <option value="suggestion">اقتراح</option>
          <option value="other">موضوع آخر</option>
        </select>
        <p class="hw-error" id="errors-topic-error">اختر الموضوع.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-message" id="errors-message-label">الرسالة<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <textarea class="hw-textarea" id="errors-message" name="message" required aria-invalid="true" aria-describedby="errors-message-hint errors-message-error"></textarea>
        <p class="hw-hint" id="errors-message-hint">صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور.</p>
        <p class="hw-error" id="errors-message-error">أدخل رسالتك.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">إرسال الرسالة</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">إلغاء</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=errors
<Stack>
  <PageHeader
    title="تواصل معنا"
    description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل."
  />
  <h2>قنوات التواصل</h2>
  <DescriptionList
    items={[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]}
  />
  <h2>أرسل رسالة</h2>
  <form noValidate>
    <Stack>
      <Alert tone="danger" role="status" title="لم تُرسَل الرسالة.">
        <p>صحّح ما يلي، ثم أرسل الرسالة مرة أخرى.</p>
        <ul className="hw-stack">
          <li><Link href="#errors-name">أدخل اسمك الكامل.</Link></li>
          <li><Link href="#errors-email">أدخل البريد الإلكتروني بالصيغة name@example.com.</Link></li>
          <li><Link href="#errors-topic">اختر الموضوع.</Link></li>
          <li><Link href="#errors-message">أدخل رسالتك.</Link></li>
        </ul>
      </Alert>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="errors-name" label="الاسم الكامل" name="full-name" autoComplete="name" required error="أدخل اسمك الكامل." />
      <TextField id="errors-email" label="البريد الإلكتروني" name="email" type="email" autoComplete="email" defaultValue="applicant.example.com" required hint="نرسل الرد إلى هذا العنوان." error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <TextField id="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autoComplete="tel" defaultValue="+966500000000" hint="ابدأ برمز الدولة، مثل 966." />
      <Select
        id="errors-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        required
        error="اختر الموضوع."
        options={[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]}
      />
      <Textarea id="errors-message" label="الرسالة" name="message" required hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." error="أدخل رسالتك." />
      <Inline>
        <Button variant="primary" type="submit">إرسال الرسالة</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=errors
<Stack>
  <PageHeader title="تواصل معنا" description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل." />
  <h2>قنوات التواصل</h2>
  <DescriptionList
    :items="[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]"
  />
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <Stack>
      <Alert tone="danger" role="status" title="لم تُرسَل الرسالة.">
        <p>صحّح ما يلي، ثم أرسل الرسالة مرة أخرى.</p>
        <ul class="hw-stack">
          <li><Link href="#errors-name">أدخل اسمك الكامل.</Link></li>
          <li><Link href="#errors-email">أدخل البريد الإلكتروني بالصيغة name@example.com.</Link></li>
          <li><Link href="#errors-topic">اختر الموضوع.</Link></li>
          <li><Link href="#errors-message">أدخل رسالتك.</Link></li>
        </ul>
      </Alert>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="errors-name" label="الاسم الكامل" name="full-name" autocomplete="name" required error="أدخل اسمك الكامل." />
      <TextField id="errors-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" default-value="applicant.example.com" required hint="نرسل الرد إلى هذا العنوان." error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <TextField id="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" default-value="+966500000000" hint="ابدأ برمز الدولة، مثل 966." />
      <Select
        id="errors-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        required
        error="اختر الموضوع."
        :options="[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]"
      />
      <Textarea id="errors-message" label="الرسالة" name="message" required hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." error="أدخل رسالتك." />
      <Inline>
        <Button variant="primary" type="submit">إرسال الرسالة</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=errors framework=angular
template: `<hw-stack>
  <hw-page-header title="تواصل معنا" description="استخدم إحدى قنوات التواصل أدناه، أو أرسل رسالة عبر النموذج. ونردّ خلال يومَي عمل." />
  <h2>قنوات التواصل</h2>
  <hw-description-list
    [items]="[
      { term: 'الهاتف', description: '011-000-0000' },
      { term: 'البريد الإلكتروني', description: 'support@example.com' },
      { term: 'العنوان', description: 'شارع المثال 1، مدينة المثال' },
      { term: 'ساعات العمل', description: 'من الأحد إلى الخميس، من 08:00 إلى 15:00' },
    ]"
  />
  <h2>أرسل رسالة</h2>
  <form novalidate>
    <hw-stack>
      <hw-alert tone="danger" role="status" title="لم تُرسَل الرسالة.">
        <p>صحّح ما يلي، ثم أرسل الرسالة مرة أخرى.</p>
        <ul class="hw-stack">
          <li><a hwLink href="#errors-name">أدخل اسمك الكامل.</a></li>
          <li><a hwLink href="#errors-email">أدخل البريد الإلكتروني بالصيغة name@example.com.</a></li>
          <li><a hwLink href="#errors-topic">اختر الموضوع.</a></li>
          <li><a hwLink href="#errors-message">أدخل رسالتك.</a></li>
        </ul>
      </hw-alert>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <hw-text-field controlId="errors-name" label="الاسم الكامل" name="full-name" autocomplete="name" [required]="true" error="أدخل اسمك الكامل." />
      <hw-text-field controlId="errors-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" value="applicant.example.com" [required]="true" hint="نرسل الرد إلى هذا العنوان." error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <hw-text-field controlId="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" value="+966500000000" hint="ابدأ برمز الدولة، مثل 966." />
      <hw-select
        controlId="errors-topic"
        label="الموضوع"
        name="topic"
        placeholder="اختر الموضوع"
        [required]="true"
        error="اختر الموضوع."
        [options]="[
          { value: 'question', label: 'استفسار عن خدمة' },
          { value: 'complaint', label: 'شكوى' },
          { value: 'suggestion', label: 'اقتراح' },
          { value: 'other', label: 'موضوع آخر' },
        ]"
      />
      <hw-textarea controlId="errors-message" label="الرسالة" name="message" [required]="true" hint="صِف موضوع رسالتك في بضع جمل، ولا تكتب أرقام هويات أو كلمات مرور." error="أدخل رسالتك." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">إرسال الرسالة</button>
        <button hwButton variant="secondary" type="button">إلغاء</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### بعد إرسال الرسالة

بعد إرسال ناجح يضع التطبيق تأكيدًا في موضع كل ما تحت العنوان، أي الوصف وقنوات التواصل والنموذج. ويذكر تنبيه بلون النجاح أن الرسالة أُرسلت، ومتى يتوقّع القارئ الرد، وتليه تفاصيل الرسالة في قائمة وصفية، كي يحتفظ القارئ بالرقم المرجعي. ويحمل التنبيه الدور الافتراضي للون النجاح `role="status"`، وينقل التطبيق التركيز إليه بعد أن يعرض الصفحة، وهذا يتطلّب الخاصية `tabindex` بالقيمة -1 لأن التنبيه لا يقبل التركيز. ويقود رابط إلى صفحة التواصل مرة أخرى، فيستطيع القارئ أن يرسل منها رسالة أخرى.

```html live example=sent static differences=stack-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>تواصل معنا</h1></div>
    </div>
  </header>
  <div class="hw-alert" data-tone="success" role="status">
    <div class="hw-alert-content"><strong>أُرسلت رسالتك.</strong><p>نردّ على العنوان الذي أدخلته خلال يومَي عمل.</p></div>
  </div>
  <h2>تفاصيل الرسالة</h2>
  <dl class="hw-description-list"><div><dt>الرقم المرجعي</dt><dd>2026-001024</dd></div><div><dt>الموضوع</dt><dd>استفسار عن خدمة</dd></div><div><dt>عنوان الرد</dt><dd>applicant@example.com</dd></div></dl>
  <p><a class="hw-link" href="/contact">إرسال رسالة أخرى</a></p>
</div>
```

```tsx live example=sent
<Stack>
  <PageHeader title="تواصل معنا" />
  <Alert tone="success" title="أُرسلت رسالتك.">
    <p>نردّ على العنوان الذي أدخلته خلال يومَي عمل.</p>
  </Alert>
  <h2>تفاصيل الرسالة</h2>
  <DescriptionList
    items={[
      { term: 'الرقم المرجعي', description: '2026-001024' },
      { term: 'الموضوع', description: 'استفسار عن خدمة' },
      { term: 'عنوان الرد', description: 'applicant@example.com' },
    ]}
  />
  <p><Link href="/contact">إرسال رسالة أخرى</Link></p>
</Stack>
```

```vue live example=sent
<Stack>
  <PageHeader title="تواصل معنا" />
  <Alert tone="success" title="أُرسلت رسالتك.">
    <p>نردّ على العنوان الذي أدخلته خلال يومَي عمل.</p>
  </Alert>
  <h2>تفاصيل الرسالة</h2>
  <DescriptionList
    :items="[
      { term: 'الرقم المرجعي', description: '2026-001024' },
      { term: 'الموضوع', description: 'استفسار عن خدمة' },
      { term: 'عنوان الرد', description: 'applicant@example.com' },
    ]"
  />
  <p><Link href="/contact">إرسال رسالة أخرى</Link></p>
</Stack>
```

```ts live example=sent framework=angular
template: `<hw-stack>
  <hw-page-header title="تواصل معنا" />
  <hw-alert tone="success" title="أُرسلت رسالتك.">
    <p>نردّ على العنوان الذي أدخلته خلال يومَي عمل.</p>
  </hw-alert>
  <h2>تفاصيل الرسالة</h2>
  <hw-description-list
    [items]="[
      { term: 'الرقم المرجعي', description: '2026-001024' },
      { term: 'الموضوع', description: 'استفسار عن خدمة' },
      { term: 'عنوان الرد', description: 'applicant@example.com' },
    ]"
  />
  <p><a hwLink href="/contact">إرسال رسالة أخرى</a></p>
</hw-stack>`
```

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة في العنصر `h1`، ويذكر ما يستطيع القارئ فعله فيها.
- [الترتيب العمودي](../components/stack.md) يُبقي الترويسة والقنوات وجملة الحقول المطلوبة والحقول والإجراءات في عمود واحد، بمسافة واحدة بينها. ويقع العنصر `form` بين ترتيبين عموديين: يضمّ الخارجي منهما الترويسة والقنوات والنموذج، ويضمّ الداخلي جملة الحقول المطلوبة والحقول والإجراءات.
- [القائمة الوصفية](../components/description-list.md) تذكر قنوات التواصل مصطلحاتٍ وأوصافًا، وتذكر تفاصيل الرسالة المُرسَلة في التأكيد. وفي React وVue يقبل الوصف أي محتوى قابل للعرض، فيمكن أن يقع فيه رابط إلى عنوان أو رقم هاتف؛ أما في Angular فتحمل البنود سلاسل نصية، والتطبيق الذي يحتاج إلى رابط يُسقط ترميزه الأصلي الخاص بعد البنود.
- [التنبيه](../components/alert.md) يحمل ملخّص الأخطاء بلون الخطر، والتأكيد بلون النجاح. ولا يتضمّن الإصدار 0.3.0 من هوية مكوّنًا لملخّص الأخطاء: فالتنبيه يضمّ عنوانًا وجملة واحدة وقائمة روابط يكتبها التطبيق.
- [الرابط](../components/link.md) هو كل بند من بنود ملخّص الأخطاء، ويقود إلى الحقل الذي فيه المشكلة؛ وهو أيضًا الرابط الذي يعود إلى صفحة التواصل بعد إرسال الرسالة.
- [الإدخال النصي](../components/text-field.md) يجمع الاسم والبريد الإلكتروني ورقم الجوال. ويعرض الحقل المطلوب علامته، ويظهر الخطأ بعد عنصر التحكم.
- [قائمة الاختيار](../components/select.md) تجمع الموضوع؛ ويدعو خيارها الأول الفارغ القارئَ إلى الاختيار، وهو القيمة التي يرفضها المتصفح عندما يكون الحقل مطلوبًا.
- [المساحة النصية](../components/textarea.md) تجمع الرسالة. ويذكر نصها الإرشادي ما يُكتب فيها، ويظهر خطؤها بعد عنصر التحكم.
- [الترتيب الأفقي](../components/inline.md) يضع الإجراءين في صف واحد، وينتقل أحدهما إلى سطر جديد عندما يضيق الصف.
- [الزر](../components/button.md) هو إجراء الإرسال الأساسي وإجراء الإلغاء الثانوي. ويتولى التطبيق تنفيذ ما يترتّب على إجراء الإلغاء.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) قالبًا للتواصل بين قوالب ملفات كود المنصات المزوَّدة، ويسجّل [جرد المصادر](../dga-source-inventory.md) ملفه. ولا تصف أيٌّ من الملاحظتين محتوى ذلك القالب، ولا تسجّل الملاحظات تطابقًا بينه وبين هذا القالب.
- تربط [ملاحظات التغطية](../coverage.md) نوع عنصر الإدخال الخاص بالبريد الإلكتروني بالمكوّن TextField بدلالة البريد الإلكتروني، ونوع عنصر الإدخال الخاص بالهاتف بالمكوّن TextField مع إرشادات رقم الهاتف، وتُدرج المكوّن Textarea بين عناصر التحكم الأولى.
- تصف [ملاحظات التحقق من الإدخال](../input-validation-colors.md) الخطأ الصريح الذي يكتبه التطبيق فيميّز الحقل بأنه غير صالح، وتذكر أن التطبيق يقرّر متى يعرضه، وعلى ذلك تقوم حالة الخطأ في المجموعة الثانية.
