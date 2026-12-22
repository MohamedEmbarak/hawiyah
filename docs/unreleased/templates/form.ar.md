---
source:
  summary: f6971181fab5
  example: 3ee83d1088e3
  composition: cf155f7eb3be
  platforms-code-reference: e608ed3ff86e
---
# نموذج طلب خدمة

قالب نموذج لطلب خدمة: ترويسة صفحة، ونموذج يضمّ حقولًا نصية وقائمة اختيار ومجموعة أزرار اختيار وحقلًا لاختيار التاريخ وحقلًا لرفع ملف. ويميّز القالب الحقول المطلوبة، وفيه ملخّص للأخطاء على مستوى النموذج وزرّا التقديم والإلغاء، ويُعرض في حالة السكون ومع أخطاء التحقق.

## مثال

تسمّي ترويسة الصفحة الخدمة، ويليها النموذج في عمود واحد. وتذكر جملة في بداية النموذج أن علامة النجمة تميّز الحقل المطلوب. ويحمل كل عنصر تحكم تسمية ظاهرة، وتقع الإجراءات في نهاية النموذج: التقديم أولًا، ثم الإلغاء بعده. ويكتب التطبيق كل نص وتسمية ورسالة بلغة الصفحة، والقيم في المثالين متخيَّلة.

### النموذج في حالة السكون

لا يحمل أي حقل رسالة. ولا يحمل قيمة ثابتة إلا تاريخ الموعد، كي لا يعتمد المثال على تاريخ اليوم، وتبقى الحقول الأخرى فارغة. وتعرض الحقول المطلوبة علامة واحدة بعد تسميتها، وتحتفظ بالخاصية الأصلية `required`. ويُحدَّد خيار واحد من خيارات طريقة الاستلام، فتحمل المجموعة قيمة دائمًا. ويحمل النموذج الخاصية novalidate، فيتولى التطبيق التحقق ويكتب الرسائل بنفسه؛ ومن دونها يعرض المتصفح رسائله الخاصة.

```html live example=rest static differences=text-field-adapter-attributes,select-adapter-attributes,file-upload-adapter-labelledby,radio-group-adapter-attributes,date-picker-adapter-markup,stack-vue-layout-attributes,inline-vue-layout-attributes,date-picker-value-order,date-picker-adapter-height frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>طلب خدمة</h1><p>أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <div class="hw-field">
        <label class="hw-label" for="rest-name" id="rest-name-label">الاسم الكامل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="rest-name" name="full-name" autocomplete="name" required aria-describedby="rest-name-hint">
        <p class="hw-hint" id="rest-name-hint">اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="rest-email" id="rest-email-label">البريد الإلكتروني<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="rest-email" name="email" type="email" autocomplete="email" required>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="rest-mobile" id="rest-mobile-label">رقم الجوال</label>
        <input class="hw-input" id="rest-mobile" name="mobile" type="tel" autocomplete="tel">
      </div>
      <div class="hw-field">
        <label class="hw-label" for="rest-type" id="rest-type-label">نوع الطلب<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="rest-type" name="type" required>
          <option value="">اختر النوع</option>
          <option value="new">طلب جديد</option>
          <option value="renewal">تجديد</option>
          <option value="replacement">استبدال</option>
        </select>
      </div>
      <fieldset class="hw-field hw-radio-group" id="rest-delivery" data-hw="radio-group" data-orientation="vertical">
        <legend class="hw-label">كيف تفضّل استلام القرار؟</legend>
        <div class="hw-choice-list">
          <label class="hw-choice" for="rest-delivery-0"><input class="hw-radio" id="rest-delivery-0" name="delivery" type="radio" value="post" checked>عبر البريد</label>
          <label class="hw-choice" for="rest-delivery-1"><input class="hw-radio" id="rest-delivery-1" name="delivery" type="radio" value="email">عبر البريد الإلكتروني</label>
          <label class="hw-choice" for="rest-delivery-2"><input class="hw-radio" id="rest-delivery-2" name="delivery" type="radio" value="office">الاستلام حضوريًا</label>
        </div>
      </fieldset>
      <div class="hw-date-picker" data-hw="date-picker" data-hw-locale="ar" data-hw-previous-label="الشهر السابق" data-hw-next-label="الشهر التالي" data-hw-calendar-system-label="نظام التقويم" data-hw-gregorian-label="ميلادي" data-hw-hijri-label="هجري (أم القرى)" data-hw-range-label="النطاق المدعوم" data-hw-invalid-message="أدخل التاريخ بالصيغة YYYY-MM-DD." data-hw-unsupported-message="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى.">
        <label class="hw-label" for="rest-date">تاريخ الموعد المفضّل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <div class="hw-date-picker-control"><input class="hw-input" id="rest-date" type="text" placeholder="سنة-شهر-يوم" data-hw-date-input name="appointment" value="2026-03-12" required aria-describedby="rest-date-hint">
        <button type="button" data-hw-date-trigger aria-label="فتح التقويم">التقويم</button></div>
        <p class="hw-hint" id="rest-date-hint">استخدم الصيغة YYYY-MM-DD.</p>
        <dialog class="hw-dialog" data-hw-date-dialog aria-label="اختر تاريخ الموعد">
          <header class="hw-dialog-header"><h2>اختر تاريخ الموعد</h2><button class="hw-button" data-variant="ghost" type="button" data-hw-date-close>إغلاق</button></header>
          <div class="hw-dialog-body"><div class="hw-calendar" data-hw-date-calendar></div></div>
        </dialog>
      </div>
      <div class="hw-field hw-upload">
        <label class="hw-label" for="rest-document" id="rest-document-label">المستند الداعم<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="rest-document" name="document" type="file" accept=".pdf,.jpg,.png" required aria-describedby="rest-document-hint">
        <p class="hw-hint" id="rest-document-hint">أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">تقديم الطلب</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">إلغاء</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=rest
<Stack>
  <PageHeader
    title="طلب خدمة"
    description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله."
  />
  <form noValidate>
    <Stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="rest-name" label="الاسم الكامل" name="full-name" autoComplete="name" required hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />
      <TextField id="rest-email" label="البريد الإلكتروني" name="email" type="email" autoComplete="email" required />
      <TextField id="rest-mobile" label="رقم الجوال" name="mobile" type="tel" autoComplete="tel" />
      <Select
        id="rest-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        required
        options={[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]}
      />
      <RadioGroup
        id="rest-delivery"
        label="كيف تفضّل استلام القرار؟"
        name="delivery"
        defaultValue="post"
        options={[
          { value: 'post', label: 'عبر البريد' },
          { value: 'email', label: 'عبر البريد الإلكتروني' },
          { value: 'office', label: 'الاستلام حضوريًا' },
        ]}
      />
      <DatePicker id="rest-date" name="appointment" defaultValue="2026-03-12" required locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." placeholder="سنة-شهر-يوم" calendarLabel="اختر تاريخ الموعد" openLabel="فتح التقويم" closeLabel="إغلاق" previousLabel="الشهر السابق" nextLabel="الشهر التالي" calendarSystemLabel="نظام التقويم" gregorianLabel="ميلادي" hijriLabel="هجري (أم القرى)" rangeLabel="النطاق المدعوم" invalidMessage="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupportedMessage="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <FileUpload id="rest-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" required hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />
      <Inline>
        <Button variant="primary" type="submit">تقديم الطلب</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=rest
<Stack>
  <PageHeader title="طلب خدمة" description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله." />
  <form novalidate>
    <Stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="rest-name" label="الاسم الكامل" name="full-name" autocomplete="name" required hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />
      <TextField id="rest-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" required />
      <TextField id="rest-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" />
      <Select
        id="rest-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        required
        :options="[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]"
      />
      <RadioGroup
        id="rest-delivery"
        label="كيف تفضّل استلام القرار؟"
        name="delivery"
        default-value="post"
        :options="[
          { value: 'post', label: 'عبر البريد' },
          { value: 'email', label: 'عبر البريد الإلكتروني' },
          { value: 'office', label: 'الاستلام حضوريًا' },
        ]"
      />
      <DatePicker id="rest-date" name="appointment" default-value="2026-03-12" required locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." placeholder="سنة-شهر-يوم" calendar-label="اختر تاريخ الموعد" open-label="فتح التقويم" close-label="إغلاق" previous-label="الشهر السابق" next-label="الشهر التالي" calendar-system-label="نظام التقويم" gregorian-label="ميلادي" hijri-label="هجري (أم القرى)" range-label="النطاق المدعوم" invalid-message="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupported-message="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <FileUpload id="rest-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" required hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />
      <Inline>
        <Button variant="primary" type="submit">تقديم الطلب</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=rest framework=angular
template: `<hw-stack>
  <hw-page-header title="طلب خدمة" description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله." />
  <form novalidate>
    <hw-stack>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <hw-text-field controlId="rest-name" label="الاسم الكامل" name="full-name" autocomplete="name" [required]="true" hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." />
      <hw-text-field controlId="rest-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" [required]="true" />
      <hw-text-field controlId="rest-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" />
      <hw-select
        controlId="rest-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        [required]="true"
        [options]="[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]"
      />
      <hw-radio-group controlId="rest-delivery" label="كيف تفضّل استلام القرار؟" name="delivery" value="post" [options]="[
        { value: 'post', label: 'عبر البريد' },
        { value: 'email', label: 'عبر البريد الإلكتروني' },
        { value: 'office', label: 'الاستلام حضوريًا' },
      ]" />
      <hw-date-picker controlId="rest-date" name="appointment" value="2026-03-12" [required]="true" locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." placeholder="سنة-شهر-يوم" calendarLabel="اختر تاريخ الموعد" openLabel="فتح التقويم" closeLabel="إغلاق" previousLabel="الشهر السابق" nextLabel="الشهر التالي" calendarSystemLabel="نظام التقويم" gregorianLabel="ميلادي" hijriLabel="هجري (أم القرى)" rangeLabel="النطاق المدعوم" invalidMessage="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupportedMessage="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <hw-file-upload controlId="rest-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" [required]="true" hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">تقديم الطلب</button>
        <button hwButton variant="secondary" type="button">إلغاء</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### النموذج مع أخطاء التحقق

تحقّق التطبيق من الطلب المُرسَل. ويقع [ملخّص الأخطاء](../components/error-summary.md) في بداية النموذج، قبل جملة الحقول المطلوبة، ويسرد كل مشكلة رابطًا يقود إلى حقلها. ويعرض كل حقل فيه مشكلة رسالته في فقرة بعد عنصر التحكم، ويميّز عنصر التحكم بالخاصية `aria-invalid="true"`، ويصفه بالرسالة. وينتقل التركيز إلى الملخّص عندما تظهر أخطاؤه بعد الإرسال، فيقرأ قارئ الشاشة عنوانه أولًا. وفي هذا المثال أُوقفت الخاصية `autoFocus` في [ملخّص الأخطاء](../components/error-summary.md)، لأن الأخطاء جزء من الصفحة منذ البداية. وعندما يُعيد القارئ الإرسال وتبقى أخطاء، ينقل التطبيق التركيز إلى الملخّص مرة أخرى. والترميز ثابت: لا يتضمّن برنامجًا نصيًا ولا يتحقق من القيم.

```html live example=errors static differences=text-field-adapter-attributes,select-adapter-attributes,file-upload-adapter-labelledby,radio-group-adapter-attributes,date-picker-adapter-markup,stack-vue-layout-attributes,inline-vue-layout-attributes,date-picker-value-order,date-picker-adapter-height frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>طلب خدمة</h1><p>أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <div class="hw-error-summary" id="errors-summary" role="group" tabindex="-1" aria-labelledby="errors-summary-title" data-hw="error-summary" data-hw-auto-focus="false">
        <h2 class="hw-error-summary-title" id="errors-summary-title">لم يُقدَّم الطلب.</h2>
        <p>صحّح ما يلي، ثم قدّم الطلب مرة أخرى.</p>
        <ul class="hw-error-summary-list">
          <li><a class="hw-link" href="#errors-name">أدخل اسمك الكامل.</a></li>
          <li><a class="hw-link" href="#errors-email">أدخل البريد الإلكتروني بالصيغة name@example.com.</a></li>
          <li><a class="hw-link" href="#errors-type">اختر نوع الطلب.</a></li>
          <li><a class="hw-link" href="#errors-date">اختر يوم عمل للموعد.</a></li>
          <li><a class="hw-link" href="#errors-document">أرفق المستند الداعم قبل تقديم الطلب.</a></li>
        </ul>
      </div>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <div class="hw-field">
        <label class="hw-label" for="errors-name" id="errors-name-label">الاسم الكامل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-name" name="full-name" autocomplete="name" required aria-invalid="true" aria-describedby="errors-name-hint errors-name-error">
        <p class="hw-hint" id="errors-name-hint">اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية.</p>
        <p class="hw-error" id="errors-name-error">أدخل اسمك الكامل.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-email" id="errors-email-label">البريد الإلكتروني<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-email" name="email" type="email" autocomplete="email" value="applicant.example.com" required aria-invalid="true" aria-describedby="errors-email-error">
        <p class="hw-error" id="errors-email-error">أدخل البريد الإلكتروني بالصيغة name@example.com.</p>
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-mobile" id="errors-mobile-label">رقم الجوال</label>
        <input class="hw-input" id="errors-mobile" name="mobile" type="tel" autocomplete="tel" value="0500000000">
      </div>
      <div class="hw-field">
        <label class="hw-label" for="errors-type" id="errors-type-label">نوع الطلب<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <select class="hw-select" id="errors-type" name="type" required aria-invalid="true" aria-describedby="errors-type-error">
          <option value="">اختر النوع</option>
          <option value="new">طلب جديد</option>
          <option value="renewal">تجديد</option>
          <option value="replacement">استبدال</option>
        </select>
        <p class="hw-error" id="errors-type-error">اختر نوع الطلب.</p>
      </div>
      <fieldset class="hw-field hw-radio-group" id="errors-delivery" data-hw="radio-group" data-orientation="vertical">
        <legend class="hw-label">كيف تفضّل استلام القرار؟</legend>
        <div class="hw-choice-list">
          <label class="hw-choice" for="errors-delivery-0"><input class="hw-radio" id="errors-delivery-0" name="delivery" type="radio" value="post" checked>عبر البريد</label>
          <label class="hw-choice" for="errors-delivery-1"><input class="hw-radio" id="errors-delivery-1" name="delivery" type="radio" value="email">عبر البريد الإلكتروني</label>
          <label class="hw-choice" for="errors-delivery-2"><input class="hw-radio" id="errors-delivery-2" name="delivery" type="radio" value="office">الاستلام حضوريًا</label>
        </div>
      </fieldset>
      <div class="hw-date-picker" data-hw="date-picker" data-hw-locale="ar" data-hw-previous-label="الشهر السابق" data-hw-next-label="الشهر التالي" data-hw-calendar-system-label="نظام التقويم" data-hw-gregorian-label="ميلادي" data-hw-hijri-label="هجري (أم القرى)" data-hw-range-label="النطاق المدعوم" data-hw-invalid-message="أدخل التاريخ بالصيغة YYYY-MM-DD." data-hw-unsupported-message="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى.">
        <label class="hw-label" for="errors-date">تاريخ الموعد المفضّل<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <div class="hw-date-picker-control"><input class="hw-input" id="errors-date" type="text" placeholder="سنة-شهر-يوم" data-hw-date-input name="appointment" value="2026-03-14" required aria-invalid="true" aria-describedby="errors-date-hint errors-date-error">
        <button type="button" data-hw-date-trigger aria-label="فتح التقويم">التقويم</button></div>
        <p class="hw-hint" id="errors-date-hint">استخدم الصيغة YYYY-MM-DD.</p>
        <p class="hw-error" id="errors-date-error">اختر يوم عمل للموعد.</p>
        <dialog class="hw-dialog" data-hw-date-dialog aria-label="اختر تاريخ الموعد">
          <header class="hw-dialog-header"><h2>اختر تاريخ الموعد</h2><button class="hw-button" data-variant="ghost" type="button" data-hw-date-close>إغلاق</button></header>
          <div class="hw-dialog-body"><div class="hw-calendar" data-hw-date-calendar></div></div>
        </dialog>
      </div>
      <div class="hw-field hw-upload">
        <label class="hw-label" for="errors-document" id="errors-document-label">المستند الداعم<span class="hw-required-marker" aria-hidden="true"> *</span></label>
        <input class="hw-input" id="errors-document" name="document" type="file" accept=".pdf,.jpg,.png" required aria-invalid="true" aria-describedby="errors-document-hint errors-document-error">
        <p class="hw-hint" id="errors-document-hint">أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت.</p>
        <p class="hw-error" id="errors-document-error">أرفق المستند الداعم قبل تقديم الطلب.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">تقديم الطلب</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">إلغاء</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=errors
<Stack>
  <PageHeader
    title="طلب خدمة"
    description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله."
  />
  <form noValidate>
    <Stack>
      <ErrorSummary
        id="errors-summary"
        title="لم يُقدَّم الطلب."
        autoFocus={false}
        items={[
          { fieldId: 'errors-name', message: 'أدخل اسمك الكامل.' },
          { fieldId: 'errors-email', message: 'أدخل البريد الإلكتروني بالصيغة name@example.com.' },
          { fieldId: 'errors-type', message: 'اختر نوع الطلب.' },
          { fieldId: 'errors-date', message: 'اختر يوم عمل للموعد.' },
          { fieldId: 'errors-document', message: 'أرفق المستند الداعم قبل تقديم الطلب.' },
        ]}
      >
        <p>صحّح ما يلي، ثم قدّم الطلب مرة أخرى.</p>
      </ErrorSummary>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="errors-name" label="الاسم الكامل" name="full-name" autoComplete="name" required hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." error="أدخل اسمك الكامل." />
      <TextField id="errors-email" label="البريد الإلكتروني" name="email" type="email" autoComplete="email" defaultValue="applicant.example.com" required error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <TextField id="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autoComplete="tel" defaultValue="0500000000" />
      <Select
        id="errors-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        required
        error="اختر نوع الطلب."
        options={[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]}
      />
      <RadioGroup
        id="errors-delivery"
        label="كيف تفضّل استلام القرار؟"
        name="delivery"
        defaultValue="post"
        options={[
          { value: 'post', label: 'عبر البريد' },
          { value: 'email', label: 'عبر البريد الإلكتروني' },
          { value: 'office', label: 'الاستلام حضوريًا' },
        ]}
      />
      <DatePicker id="errors-date" name="appointment" defaultValue="2026-03-14" required locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." error="اختر يوم عمل للموعد." placeholder="سنة-شهر-يوم" calendarLabel="اختر تاريخ الموعد" openLabel="فتح التقويم" closeLabel="إغلاق" previousLabel="الشهر السابق" nextLabel="الشهر التالي" calendarSystemLabel="نظام التقويم" gregorianLabel="ميلادي" hijriLabel="هجري (أم القرى)" rangeLabel="النطاق المدعوم" invalidMessage="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupportedMessage="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <FileUpload id="errors-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" required hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." error="أرفق المستند الداعم قبل تقديم الطلب." />
      <Inline>
        <Button variant="primary" type="submit">تقديم الطلب</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=errors
<Stack>
  <PageHeader title="طلب خدمة" description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله." />
  <form novalidate>
    <Stack>
      <ErrorSummary
        id="errors-summary"
        title="لم يُقدَّم الطلب."
        :auto-focus="false"
        :items="[
          { fieldId: 'errors-name', message: 'أدخل اسمك الكامل.' },
          { fieldId: 'errors-email', message: 'أدخل البريد الإلكتروني بالصيغة name@example.com.' },
          { fieldId: 'errors-type', message: 'اختر نوع الطلب.' },
          { fieldId: 'errors-date', message: 'اختر يوم عمل للموعد.' },
          { fieldId: 'errors-document', message: 'أرفق المستند الداعم قبل تقديم الطلب.' },
        ]"
      >
        <p>صحّح ما يلي، ثم قدّم الطلب مرة أخرى.</p>
      </ErrorSummary>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <TextField id="errors-name" label="الاسم الكامل" name="full-name" autocomplete="name" required hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." error="أدخل اسمك الكامل." />
      <TextField id="errors-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" default-value="applicant.example.com" required error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <TextField id="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" default-value="0500000000" />
      <Select
        id="errors-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        required
        error="اختر نوع الطلب."
        :options="[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]"
      />
      <RadioGroup
        id="errors-delivery"
        label="كيف تفضّل استلام القرار؟"
        name="delivery"
        default-value="post"
        :options="[
          { value: 'post', label: 'عبر البريد' },
          { value: 'email', label: 'عبر البريد الإلكتروني' },
          { value: 'office', label: 'الاستلام حضوريًا' },
        ]"
      />
      <DatePicker id="errors-date" name="appointment" default-value="2026-03-14" required locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." error="اختر يوم عمل للموعد." placeholder="سنة-شهر-يوم" calendar-label="اختر تاريخ الموعد" open-label="فتح التقويم" close-label="إغلاق" previous-label="الشهر السابق" next-label="الشهر التالي" calendar-system-label="نظام التقويم" gregorian-label="ميلادي" hijri-label="هجري (أم القرى)" range-label="النطاق المدعوم" invalid-message="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupported-message="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <FileUpload id="errors-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" required hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." error="أرفق المستند الداعم قبل تقديم الطلب." />
      <Inline>
        <Button variant="primary" type="submit">تقديم الطلب</Button>
        <Button variant="secondary" type="button">إلغاء</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=errors framework=angular
template: `<hw-stack>
  <hw-page-header title="طلب خدمة" description="أكمل النموذج لتقديم طلب خدمة. ويمكنك مراجعة الطلب قبل إرساله." />
  <form novalidate>
    <hw-stack>
      <hw-error-summary
        id="errors-summary"
        title="لم يُقدَّم الطلب."
        [autoFocus]="false"
        [items]="[
          { fieldId: 'errors-name', message: 'أدخل اسمك الكامل.' },
          { fieldId: 'errors-email', message: 'أدخل البريد الإلكتروني بالصيغة name@example.com.' },
          { fieldId: 'errors-type', message: 'اختر نوع الطلب.' },
          { fieldId: 'errors-date', message: 'اختر يوم عمل للموعد.' },
          { fieldId: 'errors-document', message: 'أرفق المستند الداعم قبل تقديم الطلب.' },
        ]"
      >
        <p>صحّح ما يلي، ثم قدّم الطلب مرة أخرى.</p>
      </hw-error-summary>
      <p>الحقول المميّزة بعلامة النجمة (*) مطلوبة.</p>
      <hw-text-field controlId="errors-name" label="الاسم الكامل" name="full-name" autocomplete="name" [required]="true" hint="اكتب الاسم كما هو مدوَّن في وثيقة إثبات الهوية." error="أدخل اسمك الكامل." />
      <hw-text-field controlId="errors-email" label="البريد الإلكتروني" name="email" type="email" autocomplete="email" value="applicant.example.com" [required]="true" error="أدخل البريد الإلكتروني بالصيغة name@example.com." />
      <hw-text-field controlId="errors-mobile" label="رقم الجوال" name="mobile" type="tel" autocomplete="tel" value="0500000000" />
      <hw-select
        controlId="errors-type"
        label="نوع الطلب"
        name="type"
        placeholder="اختر النوع"
        [required]="true"
        error="اختر نوع الطلب."
        [options]="[
          { value: 'new', label: 'طلب جديد' },
          { value: 'renewal', label: 'تجديد' },
          { value: 'replacement', label: 'استبدال' },
        ]"
      />
      <hw-radio-group controlId="errors-delivery" label="كيف تفضّل استلام القرار؟" name="delivery" value="post" [options]="[
        { value: 'post', label: 'عبر البريد' },
        { value: 'email', label: 'عبر البريد الإلكتروني' },
        { value: 'office', label: 'الاستلام حضوريًا' },
      ]" />
      <hw-date-picker controlId="errors-date" name="appointment" value="2026-03-14" [required]="true" locale="ar" label="تاريخ الموعد المفضّل" hint="استخدم الصيغة YYYY-MM-DD." error="اختر يوم عمل للموعد." placeholder="سنة-شهر-يوم" calendarLabel="اختر تاريخ الموعد" openLabel="فتح التقويم" closeLabel="إغلاق" previousLabel="الشهر السابق" nextLabel="الشهر التالي" calendarSystemLabel="نظام التقويم" gregorianLabel="ميلادي" hijriLabel="هجري (أم القرى)" rangeLabel="النطاق المدعوم" invalidMessage="أدخل التاريخ بالصيغة YYYY-MM-DD." unsupportedMessage="يقع هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى." />
      <hw-file-upload controlId="errors-document" label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" [required]="true" hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." error="أرفق المستند الداعم قبل تقديم الطلب." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">تقديم الطلب</button>
        <button hwButton variant="secondary" type="button">إلغاء</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يسمّي الخدمة ويذكر ما يستطيع القارئ فعله في الصفحة. والعنوان هو العنصر `h1` في الصفحة.
- [الترتيب العمودي](../components/stack.md) يُبقي جملة الحقول المطلوبة والحقول والإجراءات في عمود واحد، بمسافة واحدة بينها. ويقع العنصر `form` بين ترتيبين عموديين: يضمّ الخارجي منهما الترويسة والنموذج، ويضمّ الداخلي جملة الحقول المطلوبة والحقول والإجراءات.
- [ملخّص الأخطاء](../components/error-summary.md) يسرد ما منع تقديم الطلب. ويكتب التطبيق عنوانه وجملة واحدة وقائمة المشكلات، ويُفرغ القائمة عندما لا يبقى خطأ. ويُظهر كل رابط حقله مع تسميته، وينقل التركيز إلى عنصر التحكم.
- [الإدخال النصي](../components/text-field.md) يجمع الاسم والبريد الإلكتروني ورقم الجوال. ويعرض الحقل المطلوب علامته، ويظهر الخطأ بعد عنصر التحكم.
- [قائمة الاختيار](../components/select.md) تجمع نوع الطلب؛ ويدعو خيارها الأول الفارغ القارئَ إلى الاختيار، وهو القيمة التي يرفضها المتصفح عندما يكون الحقل مطلوبًا.
- [مجموعة أزرار الاختيار](../components/radio-group.md) تجمع طريقة الاستلام من قائمة قصيرة تبقى ظاهرة، وعنوانها هو السؤال. ولا تُميَّز المجموعة بأنها مطلوبة، ويحدّد التطبيق خيارًا واحدًا مسبقًا كي تحمل المجموعة قيمة دائمًا.
- [اختيار التاريخ](../components/date-picker.md) يجمع تاريخ الموعد المفضّل تاريخًا بصيغة ISO. ويحمل الحقل قيمة ثابتة في المثالين، كي لا يعتمد المثال على تاريخ اليوم.
- [رفع الملف](../components/file-upload.md) يختار المستند الداعم. ولا يرسل الملف؛ فالنقل والتحقق في الخادم من مسؤولية التطبيق.
- [الترتيب الأفقي](../components/inline.md) يضع الإجراءين في صف واحد، وينتقل أحدهما إلى سطر جديد عندما يضيق الصف.
- [الزر](../components/button.md) هو إجراء التقديم الأساسي وإجراء الإلغاء الثانوي. ويتولى التطبيق تنفيذ ما يترتّب على إجراء الإلغاء.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تربط [ملاحظات التغطية](../coverage.md) أنواع الإدخال الأصلية بالمكوّنات، ومنها ربط إدخال الملف بالمكوّن FileUpload أو FileDropzone، وإدخال التاريخ بالمكوّن DatePicker، وعنصر التقديم بالمكوّن Button من النوع submit. ولا تسجّل الملاحظات تطابقًا بين هذا القالب وقالب من ملفات كود المنصات المزوَّدة.
- تصف [ملاحظات التحقق من الإدخال](../input-validation-colors.md) الخطأ الصريح الذي يكتبه التطبيق فيميّز الحقل بأنه غير صالح، وتذكر أن التطبيق يقرّر متى يعرضه، وعلى ذلك تقوم حالة الخطأ في المجموعة الثانية.
- تذكر [ملاحظات التخطيط](../layout.md) أن التخطيط تتولاه CSS؛ ولا يقيس القالب نافذة العرض ببرنامج نصي.
