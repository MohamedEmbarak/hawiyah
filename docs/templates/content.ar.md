---
source:
  summary: aaf691afcacf
  example: 1ab5c47e9a91
  composition: 7cc30d242a15
  platforms-code-reference: cffadc47212a
---
# صفحة المحتوى

قالب صفحة المحتوى صفحة إرشادات فيها تنقل داخل الصفحة وعناوين وفقرات وقوائم وملاحظة وتاريخ آخر تحديث. ويكتب التطبيق كل نص وكل قسم.

## مثال

يسمّي عنوانُ الصفحة الصفحةَ، ويضمّ مسار التنقل. ويقع تحته التنقل داخل الصفحة، بجانب النص في نافذة العرض العريضة وفوقه في نافذة العرض الضيقة، ثم يلي النص في أقسام، يفتتح كلًّا منها عنصر عنوان من المستوى الثاني تكون قيمة خاصيته `id` هدفَ بند واحد من بنود التنقل. والقسم الأول هو القسم الحالي في حالة السكون. وتقع الملاحظة داخل القسم الذي تتعلق به، ويختم تاريخُ آخر تحديث النصَّ. ويكتب التطبيق كل نص بلغة الصفحة؛ والمحتوى والتاريخ في المثال متخيَّلان.

### الصفحة مع التنقل

يحمل التنقل الاسم «في هذه الصفحة»، وتتبع بنوده ترتيب الأقسام. ونص كل قسم فقرة أو قائمة. ويتكوّن القسم من عنوانه والعناصر التي تليه حتى العنوان التالي. والملاحظة [تنبيه](../components/alert.md) بلون التحذير، تعلنه التقنيات المساعدة بوصفه حالة. ويقع النص في عنصر `article` بالصنف `hw-prose`، الذي ينسّق العناوين والفقرات والقائمة الخالية من الأصناف داخله. وتاريخ آخر تحديث عنصر `time` أصلي تحمل خاصيته datetime التاريخ بصيغة ISO؛ وهو تاريخ آخر صيانة للمحتوى، يكتبه التطبيق، وليس تاريخ الزيارة. وتُقارَن المجموعة أيضًا بعرض 390 px، وفيه يقع التنقل فوق النص.

```html live example=page static differences=container-vue-layout-attributes,stack-vue-layout-attributes,sidebar-adapter-layout-attributes,page-header-angular-actions-region frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <nav class="hw-breadcrumb" aria-label="مسار التنقل"><ol><li><a href="/">الرئيسية</a></li><li><a href="/help">المساعدة</a></li><li><span aria-current="page">التحضير لتقديم طلب</span></li></ol></nav>
        <div class="hw-page-header-main">
          <div><h1>التحضير لتقديم طلب</h1><p>ما تحتاج إلى تجهيزه قبل أن تبدأ طلبًا في بوابة المثال.</p></div>
        </div>
      </header>
      <div class="hw-sidebar">
        <nav class="hw-content-nav" data-hw="content-navigation" data-sticky="true" aria-label="في هذه الصفحة">
          <h2 class="hw-content-nav-heading">في هذه الصفحة</h2>
          <ul class="hw-content-nav-list"><li><a class="hw-content-nav-link" href="#content-start" data-hw-section="content-start"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">قبل أن تبدأ</span></a></li><li><a class="hw-content-nav-link" href="#content-documents" data-hw-section="content-documents"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">المستندات</span></a></li><li><a class="hw-content-nav-link" href="#content-review" data-hw-section="content-review"><span class="hw-content-nav-marker" aria-hidden="true"></span><span class="hw-content-nav-label">بعد تقديم الطلب</span></a></li></ul>
        </nav>
        <article class="hw-prose">
          <h2 id="content-start">قبل أن تبدأ</h2>
          <p>يستغرق إكمال الطلب نحو عشر دقائق. ويمكنك مغادرة الطلب والعودة إليه، لأن كل إجابة تُحفَظ عند الانتقال إلى الخطوة التالية.</p>
          <p>جهّز ما يلي:</p>
          <ul>
            <li>بيانات التواصل الخاصة بك</li>
            <li>الرقم المرجعي لطلب سابق، إن وُجد</li>
            <li>المستندات المذكورة في القسم التالي</li>
          </ul>
          <h2 id="content-documents">المستندات</h2>
          <p>أرفق كل مستند ملفًا بصيغة PDF. ولا يزيد حجم الملف على 5 ميغابايت.</p>
          <div class="hw-alert" data-tone="warning" role="status">
            <div class="hw-alert-content"><strong>تحقّق من الصيغة.</strong><p>لا يُقبَل الملف بصيغة أخرى، ولا يمكن تقديم الطلب حتى يُستبدَل.</p></div>
          </div>
          <h2 id="content-review">بعد تقديم الطلب</h2>
          <p>يُراجَع الطلب بحسب ترتيب وروده. وتُرسَل النتيجة إلى عنوان البريد الإلكتروني الذي ذكرته في الطلب.</p>
          <p>آخر تحديث: <time datetime="2026-09-15">15 سبتمبر 2026</time></p>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=page
<main>
  <Container>
    <Stack>
      <PageHeader
        title="التحضير لتقديم طلب"
        description="ما تحتاج إلى تجهيزه قبل أن تبدأ طلبًا في بوابة المثال."
        breadcrumb={
          <Breadcrumb
            label="مسار التنقل"
            items={[
              { label: 'الرئيسية', href: '/' },
              { label: 'المساعدة', href: '/help' },
              { label: 'التحضير لتقديم طلب' },
            ]}
          />
        }
      />
      <Sidebar>
        <ContentNavigation
          label="في هذه الصفحة"
          sticky
          items={[
            { id: 'content-start', label: 'قبل أن تبدأ' },
            { id: 'content-documents', label: 'المستندات' },
            { id: 'content-review', label: 'بعد تقديم الطلب' },
          ]}
        />
        <article className="hw-prose">
          <h2 id="content-start">قبل أن تبدأ</h2>
          <p>يستغرق إكمال الطلب نحو عشر دقائق. ويمكنك مغادرة الطلب والعودة إليه، لأن كل إجابة تُحفَظ عند الانتقال إلى الخطوة التالية.</p>
          <p>جهّز ما يلي:</p>
          <ul>
            <li>بيانات التواصل الخاصة بك</li>
            <li>الرقم المرجعي لطلب سابق، إن وُجد</li>
            <li>المستندات المذكورة في القسم التالي</li>
          </ul>
          <h2 id="content-documents">المستندات</h2>
          <p>أرفق كل مستند ملفًا بصيغة PDF. ولا يزيد حجم الملف على 5 ميغابايت.</p>
          <Alert tone="warning" title="تحقّق من الصيغة.">
            <p>لا يُقبَل الملف بصيغة أخرى، ولا يمكن تقديم الطلب حتى يُستبدَل.</p>
          </Alert>
          <h2 id="content-review">بعد تقديم الطلب</h2>
          <p>يُراجَع الطلب بحسب ترتيب وروده. وتُرسَل النتيجة إلى عنوان البريد الإلكتروني الذي ذكرته في الطلب.</p>
          <p>آخر تحديث: <time dateTime="2026-09-15">15 سبتمبر 2026</time></p>
        </article>
      </Sidebar>
    </Stack>
  </Container>
</main>
```

```vue live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="التحضير لتقديم طلب" description="ما تحتاج إلى تجهيزه قبل أن تبدأ طلبًا في بوابة المثال.">
        <template #breadcrumb>
          <Breadcrumb
            label="مسار التنقل"
            :items="[
              { label: 'الرئيسية', href: '/' },
              { label: 'المساعدة', href: '/help' },
              { label: 'التحضير لتقديم طلب' },
            ]"
          />
        </template>
      </PageHeader>
      <Sidebar>
        <ContentNavigation
          label="في هذه الصفحة"
          sticky
          :items="[
            { id: 'content-start', label: 'قبل أن تبدأ' },
            { id: 'content-documents', label: 'المستندات' },
            { id: 'content-review', label: 'بعد تقديم الطلب' },
          ]"
        />
        <article class="hw-prose">
          <h2 id="content-start">قبل أن تبدأ</h2>
          <p>يستغرق إكمال الطلب نحو عشر دقائق. ويمكنك مغادرة الطلب والعودة إليه، لأن كل إجابة تُحفَظ عند الانتقال إلى الخطوة التالية.</p>
          <p>جهّز ما يلي:</p>
          <ul>
            <li>بيانات التواصل الخاصة بك</li>
            <li>الرقم المرجعي لطلب سابق، إن وُجد</li>
            <li>المستندات المذكورة في القسم التالي</li>
          </ul>
          <h2 id="content-documents">المستندات</h2>
          <p>أرفق كل مستند ملفًا بصيغة PDF. ولا يزيد حجم الملف على 5 ميغابايت.</p>
          <Alert tone="warning" title="تحقّق من الصيغة.">
            <p>لا يُقبَل الملف بصيغة أخرى، ولا يمكن تقديم الطلب حتى يُستبدَل.</p>
          </Alert>
          <h2 id="content-review">بعد تقديم الطلب</h2>
          <p>يُراجَع الطلب بحسب ترتيب وروده. وتُرسَل النتيجة إلى عنوان البريد الإلكتروني الذي ذكرته في الطلب.</p>
          <p>آخر تحديث: <time datetime="2026-09-15">15 سبتمبر 2026</time></p>
        </article>
      </Sidebar>
    </Stack>
  </Container>
</main>
```

```ts live example=page framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="التحضير لتقديم طلب" description="ما تحتاج إلى تجهيزه قبل أن تبدأ طلبًا في بوابة المثال.">
        <hw-breadcrumb
          hwBreadcrumb
          label="مسار التنقل"
          [items]="[
            { label: 'الرئيسية', href: '/' },
            { label: 'المساعدة', href: '/help' },
            { label: 'التحضير لتقديم طلب' },
          ]"
        />
      </hw-page-header>
      <hw-sidebar>
        <hw-content-navigation
          hwSidebar
          label="في هذه الصفحة"
          [sticky]="true"
          [items]="[
            { id: 'content-start', label: 'قبل أن تبدأ' },
            { id: 'content-documents', label: 'المستندات' },
            { id: 'content-review', label: 'بعد تقديم الطلب' },
          ]"
        />
        <article class="hw-prose">
          <h2 id="content-start">قبل أن تبدأ</h2>
          <p>يستغرق إكمال الطلب نحو عشر دقائق. ويمكنك مغادرة الطلب والعودة إليه، لأن كل إجابة تُحفَظ عند الانتقال إلى الخطوة التالية.</p>
          <p>جهّز ما يلي:</p>
          <ul>
            <li>بيانات التواصل الخاصة بك</li>
            <li>الرقم المرجعي لطلب سابق، إن وُجد</li>
            <li>المستندات المذكورة في القسم التالي</li>
          </ul>
          <h2 id="content-documents">المستندات</h2>
          <p>أرفق كل مستند ملفًا بصيغة PDF. ولا يزيد حجم الملف على 5 ميغابايت.</p>
          <hw-alert tone="warning" title="تحقّق من الصيغة.">
            <p>لا يُقبَل الملف بصيغة أخرى، ولا يمكن تقديم الطلب حتى يُستبدَل.</p>
          </hw-alert>
          <h2 id="content-review">بعد تقديم الطلب</h2>
          <p>يُراجَع الطلب بحسب ترتيب وروده. وتُرسَل النتيجة إلى عنوان البريد الإلكتروني الذي ذكرته في الطلب.</p>
          <p>آخر تحديث: <time datetime="2026-09-15">15 سبتمبر 2026</time></p>
        </article>
      </hw-sidebar>
    </hw-stack>
  </hw-container>
</main>`
```

## المكوّنات المستخدمة

يتألف القالب من المكوّنات الآتية، ولكل منها صفحته.

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة بعنصر `h1`، ويضمّ وصفها ومسار التنقل.
- [مسار التنقل](../components/breadcrumb.md) يسمّي الصفحات التي تعلو صفحة المحتوى، ويميّزها بأنها الصفحة الحالية.
- [التنقل داخل الصفحة](../components/content-navigation.md) يسرد أقسام الصفحة، ويميّز القسم الحالي، وينتقل بالتمرير إلى القسم الذي يختاره القارئ.
- [التخطيط الجانبي](../components/sidebar.md) يضع التنقل بجانب النص، ويضعهما في عمود واحد في نافذة العرض الضيقة، والتنقل أولًا.
- [التنبيه](../components/alert.md) يعرض الملاحظة داخل القسم الذي تتعلق به.
- [الحاوية](../components/container.md) تحدّ عرض محتوى الصفحة.
- [الترتيب العمودي](../components/stack.md) يضع عنوان الصفحة والمحتوى في عمود واحد.

لا يتضمّن الإصدار 0.3.0 مكوّنًا للنص نفسه. فالعناوين والفقرات والقائمة وتاريخ آخر تحديث هي العناصر الأصلية `h2` و`p` و`ul` و`li` و`time`، ويضبط الصنف `hw-prose` من ورقة الأنماط طباعة النص الطويل داخل العنصر `article`. ولا يضع القالب تقييم الصفحة بعد تاريخ آخر تحديث؛ إذ لا تسجّل ملاحظات ملفات كود المنصات المزوَّدة جزءًا للتقييم في صفحة المحتوى، والتطبيق الذي يسأل القارئ هل كانت الصفحة مفيدة يضيف [تقييم الصفحة](../components/feedback.md) ويتولى معالجة إجابته. ولا تضبط المجموعة `scrollRoot` في [التنقل داخل الصفحة](../components/content-navigation.md)، فيتتبّع التنقل تمرير النافذة؛ ولا يُمرَّر ناتج المجموعة، فيعرض القسم الأول بوصفه القسم الحالي. ويبقى [التنقل داخل الصفحة](../components/content-navigation.md) مثبَّتًا في الشاشات العريضة عند ضبط `sticky`، فيظل ظاهرًا أثناء تمرير الصفحة الطويلة.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) صفحة المحتوى بين صفحات ملفات كود المنصات المزوَّدة، وتسجّل أن تاريخ الصفحة يدلّ على حداثة محتواها، وأنه تاريخ صيانة المحتوى وليس التاريخ الحالي في كل عرض، ويسجّل [جرد المصادر](../dga-source-inventory.md) ملف قالب صفحة المحتوى بحجمه وبصمته وتاريخ تصديره. وتذكر الملاحظات أن الملفات تصدير لتاريخ لقطة محدّد، وأن المكوّنات المضمَّنة في القوالب لا تثبت تغطية شاملة للمكوّنات.
- تصف [ملاحظات التنقل داخل الصفحة](../nic-content-navigation.md) التنقل داخل الصفحة، وعلامته على القسم الحالي، وتكييفات المصدر، وتسجّل أن الأقسام ومعرّفاتها والتوجيه تبقى من مسؤولية التطبيق.
- تُدرج [ملاحظات التغطية](../coverage.md) التنقل داخل الصفحة في الصف Additional interaction، ومسار التنقل في الصف Initial interaction/navigation، والتنبيه في الصف Initial presentation، وعنوان الصفحة والحاوية والترتيب العمودي والتخطيط الجانبي في الصف Layout. وتذكر الملاحظات أن لسلوك القوالب بوابة أدلة مستقلة في سجل المرجع وفي خارطة الطريق.
