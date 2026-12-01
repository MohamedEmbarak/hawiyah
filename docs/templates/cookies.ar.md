---
source:
  summary: 709a4b1ac0ce
  example: c397cfad7b4a
  composition: c6f367626a0a
  platforms-code-reference: 3821db8090d0
---
# تفضيلات ملفات تعريف الارتباط

قالب صفحة لتفضيلات ملفات تعريف الارتباط: ملفات ضرورية لا يمكن إيقافها، وفئات اختيارية يفعّلها القارئ أو يوقفها. ويُعرض القالب مع الاختيارات، ومع التأكيد بعد الحفظ.

## مثال

يسمّي عنوانُ الصفحة الصفحةَ، وتذكر فقرةٌ القاعدةَ: تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن يفعّلها القارئ، وتسرد سياسة ملفات تعريف الارتباط ما تضعه كل فئة. وتليها مجموعتان، لكل منهما عنصر عنوان من المستوى الثاني: ملفات تعريف الارتباط الضرورية، ثم الفئات الاختيارية. وكل فئة مفتاح تبديل له تسمية ظاهرة ووصف. وتقع الإجراءات في نهاية النموذج: حفظ التفضيلات، وقبول جميع ملفات تعريف الارتباط الاختيارية، ورفض جميع ملفات تعريف الارتباط الاختيارية، ويحمل الإجراءان الأخيران القدر نفسه من الإبراز. ويكتب التطبيق كل نص بلغة الصفحة؛ والفئات متخيَّلة، وكذلك عنوان السياسة، ولا تحفظ الصفحة شيئًا ولا تضع أي ملف تعريف ارتباط.

### الاختيارات

الصفحة كما يراها القارئ أول مرة. فملفات تعريف الارتباط الضرورية مفتاح تبديل واحد مفعّل ومعطَّل، ويذكر وصفه أن هذه الملفات لا يمكن إيقافها. ويظهر مفتاح التبديل المعطَّل باهتًا، ويخرج من ترتيب التنقل بالمفتاح Tab. ونصه الإرشادي فقرة ظاهرة مرتبطة بمفتاح التبديل، فيقرأ سببَ تعذّر تغييره القارئُ الذي لا يصل إليه بالمفتاح Tab؛ ويقدّم عنصرُ العنوان الذي يعلوه الفئةَ. والفئتان الاختياريتان غير مفعّلتين. ويذكر كل وصف ما تفعله الفئة، في فقرة بعد تسميتها مرتبطة بمفتاح التبديل.

```html live example=choices static differences=switch-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>تفضيلات ملفات تعريف الارتباط</h1><p>اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <a class="hw-link" href="/cookie-policy">سياسة ملفات تعريف الارتباط</a> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <div class="hw-field">
        <label class="hw-choice" for="choices-necessary">
          <input class="hw-switch" id="choices-necessary" type="checkbox" role="switch" checked disabled aria-describedby="choices-necessary-hint">ملفات تعريف الارتباط الضرورية
        </label>
        <p class="hw-hint" id="choices-necessary-hint">مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها.</p>
      </div>
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <div class="hw-field">
        <label class="hw-choice" for="choices-analytics">
          <input class="hw-switch" id="choices-analytics" name="analytics" type="checkbox" role="switch" aria-describedby="choices-analytics-hint">ملفات تعريف الارتباط التحليلية
        </label>
        <p class="hw-hint" id="choices-analytics-hint">تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة.</p>
      </div>
      <div class="hw-field">
        <label class="hw-choice" for="choices-preferences">
          <input class="hw-switch" id="choices-preferences" name="preferences" type="checkbox" role="switch" aria-describedby="choices-preferences-hint">ملفات تعريف الارتباط الخاصة بالتفضيلات
        </label>
        <p class="hw-hint" id="choices-preferences-hint">تحفظ إعدادات اللغة والعرض لزيارتك التالية.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">حفظ التفضيلات</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">قبول جميع ملفات تعريف الارتباط الاختيارية</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">رفض جميع ملفات تعريف الارتباط الاختيارية</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=choices
<Stack>
  <PageHeader
    title="تفضيلات ملفات تعريف الارتباط"
    description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا."
  />
  <form noValidate>
    <Stack>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <Link href="/cookie-policy">سياسة ملفات تعريف الارتباط</Link> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <Switch id="choices-necessary" label="ملفات تعريف الارتباط الضرورية" defaultChecked disabled hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <Switch id="choices-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <Switch id="choices-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <Inline>
        <Button variant="primary" type="submit">حفظ التفضيلات</Button>
        <Button variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</Button>
        <Button variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=choices
<Stack>
  <PageHeader title="تفضيلات ملفات تعريف الارتباط" description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا." />
  <form novalidate>
    <Stack>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <Link href="/cookie-policy">سياسة ملفات تعريف الارتباط</Link> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <Switch id="choices-necessary" label="ملفات تعريف الارتباط الضرورية" :default-value="true" disabled hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <Switch id="choices-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <Switch id="choices-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <Inline>
        <Button variant="primary" type="submit">حفظ التفضيلات</Button>
        <Button variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</Button>
        <Button variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=choices framework=angular
template: `<hw-stack>
  <hw-page-header title="تفضيلات ملفات تعريف الارتباط" description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا." />
  <form novalidate>
    <hw-stack>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <a hwLink href="/cookie-policy">سياسة ملفات تعريف الارتباط</a> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <hw-switch controlId="choices-necessary" label="ملفات تعريف الارتباط الضرورية" [value]="true" [disabled]="true" hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <hw-switch controlId="choices-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <hw-switch controlId="choices-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">حفظ التفضيلات</button>
        <button hwButton variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</button>
        <button hwButton variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### التأكيد بعد الحفظ

حفظ التطبيق الاختيارات. ويقع تنبيه بلون النجاح في بداية النموذج ويذكر ما حُفظ، وتعرض مفاتيح التبديل القيم المحفوظة: فملفات تعريف الارتباط الخاصة بالتفضيلات هنا مفعّلة، وملفات تعريف الارتباط التحليلية غير مفعّلة. ويحمل لون النجاح الخاصية `role="status"` افتراضيًا في محوّلات React وVue وAngular، فلا تكتبها تلك المجموعات، ويكتبها ترميز vanilla كما تعرضها المحوّلات. والتطبيق الذي يعرض التأكيد بعد أن يفعّل القارئ إجراء الحفظ يُبقي هذه المنطقة في الصفحة ويغيّر نصها، كي تعلن التقنيات المساعدة التغيير دون مقاطعة القارئ، ولا ينقل التركيز. ويبقى النموذج في الصفحة، فيستطيع القارئ تغيير الاختيارات مرة أخرى.

```html live example=saved static differences=switch-adapter-attributes,stack-vue-layout-attributes,inline-vue-layout-attributes frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>تفضيلات ملفات تعريف الارتباط</h1><p>اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <div class="hw-alert" data-tone="success" role="status">
        <div class="hw-alert-content"><strong>حُفظت تفضيلاتك لملفات تعريف الارتباط.</strong><p>ملفات تعريف الارتباط الخاصة بالتفضيلات مفعّلة، وملفات تعريف الارتباط التحليلية غير مفعّلة. ويمكنك تغيير هذه الاختيارات في هذه الصفحة في أي وقت.</p></div>
      </div>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <a class="hw-link" href="/cookie-policy">سياسة ملفات تعريف الارتباط</a> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <div class="hw-field">
        <label class="hw-choice" for="saved-necessary">
          <input class="hw-switch" id="saved-necessary" type="checkbox" role="switch" checked disabled aria-describedby="saved-necessary-hint">ملفات تعريف الارتباط الضرورية
        </label>
        <p class="hw-hint" id="saved-necessary-hint">مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها.</p>
      </div>
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <div class="hw-field">
        <label class="hw-choice" for="saved-analytics">
          <input class="hw-switch" id="saved-analytics" name="analytics" type="checkbox" role="switch" aria-describedby="saved-analytics-hint">ملفات تعريف الارتباط التحليلية
        </label>
        <p class="hw-hint" id="saved-analytics-hint">تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة.</p>
      </div>
      <div class="hw-field">
        <label class="hw-choice" for="saved-preferences">
          <input class="hw-switch" id="saved-preferences" name="preferences" type="checkbox" role="switch" checked aria-describedby="saved-preferences-hint">ملفات تعريف الارتباط الخاصة بالتفضيلات
        </label>
        <p class="hw-hint" id="saved-preferences-hint">تحفظ إعدادات اللغة والعرض لزيارتك التالية.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">حفظ التفضيلات</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">قبول جميع ملفات تعريف الارتباط الاختيارية</button>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">رفض جميع ملفات تعريف الارتباط الاختيارية</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=saved
<Stack>
  <PageHeader
    title="تفضيلات ملفات تعريف الارتباط"
    description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا."
  />
  <form noValidate>
    <Stack>
      <Alert tone="success" title="حُفظت تفضيلاتك لملفات تعريف الارتباط.">
        <p>ملفات تعريف الارتباط الخاصة بالتفضيلات مفعّلة، وملفات تعريف الارتباط التحليلية غير مفعّلة. ويمكنك تغيير هذه الاختيارات في هذه الصفحة في أي وقت.</p>
      </Alert>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <Link href="/cookie-policy">سياسة ملفات تعريف الارتباط</Link> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <Switch id="saved-necessary" label="ملفات تعريف الارتباط الضرورية" defaultChecked disabled hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <Switch id="saved-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <Switch id="saved-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" defaultChecked hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <Inline>
        <Button variant="primary" type="submit">حفظ التفضيلات</Button>
        <Button variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</Button>
        <Button variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=saved
<Stack>
  <PageHeader title="تفضيلات ملفات تعريف الارتباط" description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا." />
  <form novalidate>
    <Stack>
      <Alert tone="success" title="حُفظت تفضيلاتك لملفات تعريف الارتباط.">
        <p>ملفات تعريف الارتباط الخاصة بالتفضيلات مفعّلة، وملفات تعريف الارتباط التحليلية غير مفعّلة. ويمكنك تغيير هذه الاختيارات في هذه الصفحة في أي وقت.</p>
      </Alert>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <Link href="/cookie-policy">سياسة ملفات تعريف الارتباط</Link> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <Switch id="saved-necessary" label="ملفات تعريف الارتباط الضرورية" :default-value="true" disabled hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <Switch id="saved-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <Switch id="saved-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" :default-value="true" hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <Inline>
        <Button variant="primary" type="submit">حفظ التفضيلات</Button>
        <Button variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</Button>
        <Button variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=saved framework=angular
template: `<hw-stack>
  <hw-page-header title="تفضيلات ملفات تعريف الارتباط" description="اختر ملفات تعريف الارتباط التي يجوز لهذه الخدمة حفظها على جهازك. وتبقى ملفات تعريف الارتباط الضرورية مفعّلة دائمًا." />
  <form novalidate>
    <hw-stack>
      <hw-alert tone="success" title="حُفظت تفضيلاتك لملفات تعريف الارتباط.">
        <p>ملفات تعريف الارتباط الخاصة بالتفضيلات مفعّلة، وملفات تعريف الارتباط التحليلية غير مفعّلة. ويمكنك تغيير هذه الاختيارات في هذه الصفحة في أي وقت.</p>
      </hw-alert>
      <p>تبقى ملفات تعريف الارتباط الاختيارية غير مفعّلة إلى أن تفعّلها. وتسرد <a hwLink href="/cookie-policy">سياسة ملفات تعريف الارتباط</a> الملفات التي تتضمّنها كل فئة.</p>
      <h2>ملفات تعريف الارتباط الضرورية</h2>
      <hw-switch controlId="saved-necessary" label="ملفات تعريف الارتباط الضرورية" [value]="true" [disabled]="true" hint="مفعّلة دائمًا. تُبقيك هذه الملفات مسجَّل الدخول، وتحفظ اختياراتك لملفات تعريف الارتباط، ولا يمكن إيقافها." />
      <h2>ملفات تعريف الارتباط الاختيارية</h2>
      <hw-switch controlId="saved-analytics" label="ملفات تعريف الارتباط التحليلية" name="analytics" hint="تحصي الزيارات وتبيّن الصفحات المستخدمة، لتحسين الخدمة." />
      <hw-switch controlId="saved-preferences" label="ملفات تعريف الارتباط الخاصة بالتفضيلات" name="preferences" [value]="true" hint="تحفظ إعدادات اللغة والعرض لزيارتك التالية." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">حفظ التفضيلات</button>
        <button hwButton variant="secondary" type="button">قبول جميع ملفات تعريف الارتباط الاختيارية</button>
        <button hwButton variant="secondary" type="button">رفض جميع ملفات تعريف الارتباط الاختيارية</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يضمّ عنصر العنوان من المستوى الأول الذي فيه اسم الصفحة، ووصفًا لما يستطيع القارئ اختياره فيها.
- [الترتيب العمودي](../components/stack.md) يُبقي التأكيد والنص والمجموعتين ومفاتيح التبديل والإجراءات في عمود واحد، بمسافة واحدة بينها. ويقع العنصر `form` بين ترتيبين عموديين: يضمّ الخارجي منهما الترويسة والنموذج، ويضمّ الداخلي محتوى النموذج.
- [الرابط](../components/link.md) يقود من المقدّمة إلى سياسة ملفات تعريف الارتباط، التي يكتبها التطبيق ويملكها.
- [مفتاح التبديل](../components/switch.md) هو كل فئة. فمفتاح تبديل ملفات تعريف الارتباط الضرورية مفعّل ومعطَّل، ويذكر نصه الإرشادي أنه لا يمكن إيقافه؛ وكل فئة اختيارية مفتاح تبديل له نص إرشادي يصفها. ويحمل مفتاح التبديل قيمة فئة واحدة بوصفها قيمة منطقية، وتبقى التسمية بالصياغة نفسها سواء أكان مفتاح التبديل مفعّلًا أم غير مفعّل.
- [التنبيه](../components/alert.md) يحمل التأكيد بعد الحفظ، بلون النجاح، ويضمّ عنوانًا وفقرة تذكر الاختيارات المحفوظة.
- [الترتيب الأفقي](../components/inline.md) يضع الإجراءات الثلاثة في صف واحد، وينتقل بعضها إلى سطر جديد عندما يضيق الصف.
- [الزر](../components/button.md) هو إجراء الحفظ الأساسي والإجراءان الثانويان: قبول جميع ملفات تعريف الارتباط الاختيارية، ورفض جميع ملفات تعريف الارتباط الاختيارية. ويتولى التطبيق تنفيذ ما يترتّب على كل منها: فالإصدار 0.3.0 من هوية لا يحفظ شيئًا ولا يضع أي ملف تعريف ارتباط في هذا القالب.

[تفضيلات الخصوصية](../components/cookie-consent.md) هي المنطقة المستقلة التي تطلب من القارئ اختيارًا عند وصوله أول مرة؛ ويمكن للتطبيق أن يعالج إجراء التفضيلات فيها بفتح هذه الصفحة. ولا يتضمّن الإصدار 0.3.0 مكوّنًا لصفحة التفضيلات، فعنوانا المجموعتين عنصرا عنوان من المستوى الثاني يكتبهما التطبيق، وترتيب الأجزاء هو ترتيب الترميز: المقدّمة، ثم ملفات تعريف الارتباط الضرورية، ثم الفئات الاختيارية، ثم الإجراءات.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر قالب تفضيلات ملفات تعريف الارتباط؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات التغطية](../coverage.md) المكوّنات المستخدمة: مفتاح التبديل والزر في الصف Initial controls، والتنبيه في الصف Initial presentation، والرابط في الصف Additional content، والترتيب العمودي والترتيب الأفقي وعنوان الصفحة في الصف Layout. وتُدرج أيضًا تفضيلات الخصوصية، وهي المنطقة المرتبطة بالقالب من مسار الموافقة نفسه، في الصف Platform patterns من نطاق المكوّنات. ولا تسجّل الملاحظات تطابقًا بين هذا القالب وقالب من ملفات كود المنصات المزوَّدة.
- تُدرج [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) القالب Cookies Banner ضمن ملفات كود المنصات المزوَّدة، وتصف هوية بأنها تنفيذ مستقل لذلك المرجع.
- تربط [ملاحظات التكامل](../integrations.md) إدارة الموافقة بالمكوّن CookieConsent، وبالمكوّن Drawer للإعدادات، وبالمكوّن ToggleGroup أو Checkbox، وتترك للتطبيق تقييد تشغيل البرامج النصية، وحفظ الاختيارات وإدارة إصداراتها، وتغيير التفضيلات، والتكامل مع سياسة الخصوصية الخاصة بالتطبيق. ويجمع هذا القالب مفاتيح تبديل في صفحة، ولا يعرض حفظ الاختيارات.
- تسجّل [مراجعة قائمة التحقق](../dga-checklist-review.md) إشعارات الخصوصية والأمان معيارًا مغطّى مع حدود: فصياغة نصوص الخصوصية والإشعارات في مواضع جمع البيانات تبقى من مسؤولية التطبيق.
