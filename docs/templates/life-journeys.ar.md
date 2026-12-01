---
source:
  summary: 455348b34a0f
  example: ae7a820a0e82
  composition: 9101829d8d78
  platforms-code-reference: 0e6011c61bdf
---
# رحلات الحياة

يجمع قالب رحلات الحياة خدمات مترابطة حول هدف واحد للشخص، ويرتّبها في مراحل متتابعة. ويبدأ بنظرة عامة على الرحلة، ويمنح كل مرحلة وصفًا ورابطًا إلى خدمتها.

## مثال

يسمّي عنوانُ الصفحة الرحلةَ، ويذكر ما تشمله. وتذكر النظرة العامة المستفيدين من الرحلة وعدد مراحلها. وكل مرحلة بطاقة خدمة: يبيّن تصنيفها موضعها في الرحلة، كما في «المرحلة 1 من 4»، ويذكر وصفها ما تحققه المرحلة، ويقود رابط الإجراء فيها إلى خدمتها. وتقع المراحل في عمود واحد بالترتيب الذي يتبعه القارئ. والخدمات والبيانات كلها افتراضية.

### الرحلة

كل مرحلة بطاقة واحدة، ويُكتب موضع المرحلة في نص تصنيفها، فلا يعتمد الترتيب على التخطيط. ويحمل رابط الإجراء في كل بطاقة اسمًا يتضمّن خدمتها.

```html live example=journey differences=stack-vue-layout-attributes frame width=390
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>بدء نشاط تجاري صغير</h1><p>الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا.</p></div>
    </div>
  </header>
  <h2>نظرة عامة</h2>
  <dl class="hw-description-list"><div><dt>المستفيدون</dt><dd>الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا</dd></div><div><dt>عدد المراحل</dt><dd>4</dd></div></dl>
  <h2>مراحل الرحلة</h2>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 1 من 4</span><h3>حجز اسم تجاري</h3></div></header>
    <div class="hw-card-body">
      <p>تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/name-reservation">حجز اسم تجاري</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 2 من 4</span><h3>تسجيل النشاط التجاري</h3></div></header>
    <div class="hw-card-body">
      <p>سجّل النشاط التجاري بالاسم المحجوز.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/business-registration">تسجيل نشاط تجاري</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 3 من 4</span><h3>الحصول على تصريح مقر النشاط</h3></div></header>
    <div class="hw-card-body">
      <p>اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/premises-permit">طلب تصريح مقر النشاط</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 4 من 4</span><h3>التسجيل الضريبي</h3></div></header>
    <div class="hw-card-body">
      <p>سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/tax-registration">التسجيل الضريبي</a></footer>
  </article>
</div>
```

```tsx live example=journey
<Stack>
  <PageHeader title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <DescriptionList
    items={[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]}
  />
  <h2>مراحل الرحلة</h2>
  <ServiceCard
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    href="/services/name-reservation"
    actionLabel="حجز اسم تجاري"
  />
  <ServiceCard
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    actionLabel="تسجيل نشاط تجاري"
  />
  <ServiceCard
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    actionLabel="طلب تصريح مقر النشاط"
  />
  <ServiceCard
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    actionLabel="التسجيل الضريبي"
  />
</Stack>
```

```vue live example=journey
<Stack>
  <PageHeader title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <DescriptionList
    :items="[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]"
  />
  <h2>مراحل الرحلة</h2>
  <ServiceCard
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    href="/services/name-reservation"
    action-label="حجز اسم تجاري"
  />
  <ServiceCard
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    action-label="تسجيل نشاط تجاري"
  />
  <ServiceCard
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    action-label="طلب تصريح مقر النشاط"
  />
  <ServiceCard
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    action-label="التسجيل الضريبي"
  />
</Stack>
```

```ts live example=journey framework=angular
template: `<hw-stack>
  <hw-page-header title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <hw-description-list
    [items]="[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]"
  />
  <h2>مراحل الرحلة</h2>
  <hw-service-card
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    href="/services/name-reservation"
    actionLabel="حجز اسم تجاري"
  />
  <hw-service-card
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    actionLabel="تسجيل نشاط تجاري"
  />
  <hw-service-card
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    actionLabel="طلب تصريح مقر النشاط"
  />
  <hw-service-card
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    actionLabel="التسجيل الضريبي"
  />
</hw-stack>`
```

### مرحلة مع معلومات خدمتها

يمكن أن تذكر المرحلة معلومات عن خدمتها. وتضيف البطاقة الأولى هنا مدة الخدمة ورسومها عبر الخاصية `metadata` في [بطاقة الخدمة](../components/service-card.md)، التي تكتب هذه المعلومات قائمة وصفية في متن البطاقة. وتُكتب المراحل الأخرى كما في الحالة الأولى.

```html live example=details differences=stack-vue-layout-attributes frame width=390
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>بدء نشاط تجاري صغير</h1><p>الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا.</p></div>
    </div>
  </header>
  <h2>نظرة عامة</h2>
  <dl class="hw-description-list"><div><dt>المستفيدون</dt><dd>الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا</dd></div><div><dt>عدد المراحل</dt><dd>4</dd></div></dl>
  <h2>مراحل الرحلة</h2>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 1 من 4</span><h3>حجز اسم تجاري</h3></div></header>
    <div class="hw-card-body">
      <p>تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري.</p>
      <dl class="hw-description-list"><div><dt>المدة</dt><dd>يوم واحد</dd></div><div><dt>الرسوم</dt><dd>مجانًا</dd></div></dl>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/name-reservation">حجز اسم تجاري</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 2 من 4</span><h3>تسجيل النشاط التجاري</h3></div></header>
    <div class="hw-card-body">
      <p>سجّل النشاط التجاري بالاسم المحجوز.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/business-registration">تسجيل نشاط تجاري</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 3 من 4</span><h3>الحصول على تصريح مقر النشاط</h3></div></header>
    <div class="hw-card-body">
      <p>اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/premises-permit">طلب تصريح مقر النشاط</a></footer>
  </article>
  <article class="hw-card hw-service-card">
    <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">المرحلة 4 من 4</span><h3>التسجيل الضريبي</h3></div></header>
    <div class="hw-card-body">
      <p>سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير.</p>
    </div>
    <footer class="hw-card-footer"><a class="hw-link" href="/services/tax-registration">التسجيل الضريبي</a></footer>
  </article>
</div>
```

```tsx live example=details
<Stack>
  <PageHeader title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <DescriptionList
    items={[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]}
  />
  <h2>مراحل الرحلة</h2>
  <ServiceCard
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    metadata={[
      { term: 'المدة', description: 'يوم واحد' },
      { term: 'الرسوم', description: 'مجانًا' },
    ]}
    href="/services/name-reservation"
    actionLabel="حجز اسم تجاري"
  />
  <ServiceCard
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    actionLabel="تسجيل نشاط تجاري"
  />
  <ServiceCard
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    actionLabel="طلب تصريح مقر النشاط"
  />
  <ServiceCard
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    actionLabel="التسجيل الضريبي"
  />
</Stack>
```

```vue live example=details
<Stack>
  <PageHeader title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <DescriptionList
    :items="[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]"
  />
  <h2>مراحل الرحلة</h2>
  <ServiceCard
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    :metadata="[
      { term: 'المدة', description: 'يوم واحد' },
      { term: 'الرسوم', description: 'مجانًا' },
    ]"
    href="/services/name-reservation"
    action-label="حجز اسم تجاري"
  />
  <ServiceCard
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    action-label="تسجيل نشاط تجاري"
  />
  <ServiceCard
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    action-label="طلب تصريح مقر النشاط"
  />
  <ServiceCard
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    action-label="التسجيل الضريبي"
  />
</Stack>
```

```ts live example=details framework=angular
template: `<hw-stack>
  <hw-page-header title="بدء نشاط تجاري صغير" description="الخدمات التي تستخدمها بالترتيب عند بدء نشاط تجاري صغير بصفتك فردًا." />
  <h2>نظرة عامة</h2>
  <hw-description-list
    [items]="[
      { term: 'المستفيدون', description: 'الأفراد الذين يبدؤون نشاطًا تجاريًا صغيرًا' },
      { term: 'عدد المراحل', description: '4' },
    ]"
  />
  <h2>مراحل الرحلة</h2>
  <hw-service-card
    title="حجز اسم تجاري"
    category="المرحلة 1 من 4"
    description="تحقّق من توفّر الاسم، ثم احجزه لنشاطك التجاري."
    [metadata]="[
      { term: 'المدة', description: 'يوم واحد' },
      { term: 'الرسوم', description: 'مجانًا' },
    ]"
    href="/services/name-reservation"
    actionLabel="حجز اسم تجاري"
  />
  <hw-service-card
    title="تسجيل النشاط التجاري"
    category="المرحلة 2 من 4"
    description="سجّل النشاط التجاري بالاسم المحجوز."
    href="/services/business-registration"
    actionLabel="تسجيل نشاط تجاري"
  />
  <hw-service-card
    title="الحصول على تصريح مقر النشاط"
    category="المرحلة 3 من 4"
    description="اطلب تصريحًا للمقر الذي يمارس فيه النشاط التجاري عمله."
    href="/services/premises-permit"
    actionLabel="طلب تصريح مقر النشاط"
  />
  <hw-service-card
    title="التسجيل الضريبي"
    category="المرحلة 4 من 4"
    description="سجّل النشاط التجاري ضريبيًا ليتمكّن من إصدار الفواتير."
    href="/services/tax-registration"
    actionLabel="التسجيل الضريبي"
  />
</hw-stack>`
```

الحالتان ثابتتان. ويملك التطبيق الرحلة وخدماتها ووجهاتها؛ أما الرحلة التي يكون للقارئ فيها تقدّم، كالمراحل المكتملة، فهي صفحة أخرى ليست جزءًا من هذا القالب.

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يضمّ عنصر العنوان من المستوى الأول الذي فيه اسم الرحلة، ووصفها.
- [القائمة الوصفية](../components/description-list.md) تعرض النظرة العامة على الرحلة، أي المستفيدين منها وعدد مراحلها، في صورة مصطلحات وأوصاف.
- [بطاقة الخدمة](../components/service-card.md) هي مرحلة واحدة: يبيّن تصنيفها موضع المرحلة، ويذكر وصفها ما تحققه المرحلة، وتسرد الخاصية الاختيارية `metadata` معلومات الخدمة، ويقود رابط الإجراء فيها إلى الخدمة. ويُعرض عنوانها في عنصر عنوان من المستوى الثالث، فيحفظ عنصر العنوان من المستوى الثاني الذي يسبق المراحل ترتيبَ العناوين في الصفحة.
- [الترتيب العمودي](../components/stack.md) يضع عنوان الصفحة والنظرة العامة والمراحل في عمود واحد بفجوات متساوية بينها، بترتيب الرحلة.

يُذكر ترتيب المراحل في نص كل تصنيف، وهو ترتيب العناصر في المستند، فيمرّ مستخدم التقنيات المساعدة بالمراحل متتابعة. ولا تضع الصفحة [الخط الزمني](../components/timeline.md)، لأن بند الخط الزمني ليس فيه حقل لرابط إلى خدمة، ولأن البند في Angular يحمل نصًا فقط. ولا تضع [الخطوات](../components/stepper.md) أيضًا، لأن مكوّن الخطوات يعرض تقدّم القارئ في عملية، وهو تقدّم لا تملكه صفحة رحلة قبل بدئها.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- يُدرج [سجل المرجع](../dga-reference.md) قالب Life Journeys بين ملفات كود المنصات المزوَّدة التي فُكّ ترميزها، ويسجّل [جرد المصادر](../dga-source-inventory.md) ملف هذا القالب باسمه وحجمه وبصمته ووقت تصديره. ولا تسجّل الملاحظات وصفًا مفكوك الترميز لتخطيط هذا القالب، لذا فهذه الصفحة ترتيب للمراحل وضعته هوية، ولا تدّعي أنها تعيد إنتاج ذلك التخطيط.
- تُدرج [ملاحظات التغطية](../coverage.md) بطاقة الخدمة في الصف Platform patterns، والقائمة الوصفية في الصف Additional content، والترتيب العمودي وعنوان الصفحة في الصف Layout. وتذكر الملاحظات أن لسلوك القوالب بوابة أدلة مستقلة في سجل المرجع وفي خارطة الطريق.
- تصف [ملاحظات البطاقات](../nic-cards.md) البطاقة، وهي البنية التي تُبنى عليها بطاقة الخدمة. ولا تذكر الملاحظات بطاقة الخدمة، ولا تسجّل بطاقة الخدمة أدلة تحقق خاصة بها.
