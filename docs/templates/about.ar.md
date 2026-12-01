---
source:
  summary: fd3ca6c26c9c
  example: 1cb7d4102845
  composition: 72b54236f3cc
  platforms-code-reference: 41106339f023
---
# عن البوابة

يذكر قالب صفحة «عن البوابة» الغرض من البوابة، ومبادئها، والجهة المسؤولة عنها، وروابط إلى صفحات ذات صلة. ويوفّر التطبيق كل نص، وكل وجهة رابط، واسم الجهة.

## مثال

للصفحة منطقة `main` واحدة، وعنصر `h1` يسمّي الصفحة. ويقع كلٌّ من الغرض والمبادئ والجهة والصفحات ذات الصلة في قسم له عنصر عنوان من المستوى الثاني، فتسرد التقنيات المساعدة الأقسام مناطقَ مسمّاة، ويبقى تسلسل العناوين متصلًا. ويأخذ كل قسم اسمه من عنصر العنوان من المستوى الثاني الذي تشير إليه خاصيته `aria-labelledby`. والجهة في المثال متخيَّلة.

والغرض فقرة واحدة قصيرة. والمبادئ قائمة يذكر كل بند فيها التزامًا واحدًا في جملة تامة. وتقع بيانات الجهة في قائمة وصفية، وتقع الروابط إلى الصفحات ذات الصلة (التواصل، وخريطة الموقع، والمشاركة) في قائمة تسمّي نصوصُ روابطها وجهاتِها.

```html live example=page static differences=container-vue-layout-attributes,stack-vue-layout-attributes,section-vue-layout-attributes,page-header-angular-actions-region frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>عن البوابة</h1><p>الغرض من البوابة، وطريقة إدارتها، والجهة المسؤولة عنها.</p></div>
        </div>
      </header>
      <section class="hw-section" aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">الغرض</h2>
        <p>تجمع البوابة خدمات الجهة في مكان واحد، ليتمكّن المستفيد من الوصول إلى الخدمة ومعرفة متطلباتها وإتمامها دون الحاجة إلى زيارة أي مكتب.</p>
      </section>
      <section class="hw-section" aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">المبادئ</h2>
        <ul>
          <li>تذكر كل صفحة الغرض منها في عنوانها.</li>
          <li>تبيّن كل خدمة متطلباتها قبل أن تطلب أي معلومات.</li>
          <li>تتوفر البوابة باللغتين العربية والإنجليزية، وتُعرض كل لغة باتجاه القراءة الخاص بها.</li>
          <li>يمكن الوصول إلى كل إجراء وإتمامه باستخدام لوحة المفاتيح.</li>
        </ul>
      </section>
      <section class="hw-section" aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">الجهة المسؤولة</h2>
        <dl class="hw-description-list">
          <div><dt>الجهة</dt><dd>هيئة الخدمات التجريبية</dd></div>
          <div><dt>الوحدة</dt><dd>مكتب إدارة البوابة</dd></div>
          <div><dt>آخر مراجعة</dt><dd>يناير 2026</dd></div>
        </dl>
      </section>
      <section class="hw-section" aria-labelledby="about-related-title">
        <h2 id="about-related-title">صفحات ذات صلة</h2>
        <ul>
          <li><a class="hw-link" href="/contact">تواصل مع الجهة</a></li>
          <li><a class="hw-link" href="/sitemap">تصفّح خريطة الموقع</a></li>
          <li><a class="hw-link" href="/participation">شارك في الاستشارات وقدّم أفكارك</a></li>
        </ul>
      </section>
    </div>
  </div>
</main>
```

```tsx live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="عن البوابة" description="الغرض من البوابة، وطريقة إدارتها، والجهة المسؤولة عنها." />
      <Section aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">الغرض</h2>
        <p>تجمع البوابة خدمات الجهة في مكان واحد، ليتمكّن المستفيد من الوصول إلى الخدمة ومعرفة متطلباتها وإتمامها دون الحاجة إلى زيارة أي مكتب.</p>
      </Section>
      <Section aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">المبادئ</h2>
        <ul>
          <li>تذكر كل صفحة الغرض منها في عنوانها.</li>
          <li>تبيّن كل خدمة متطلباتها قبل أن تطلب أي معلومات.</li>
          <li>تتوفر البوابة باللغتين العربية والإنجليزية، وتُعرض كل لغة باتجاه القراءة الخاص بها.</li>
          <li>يمكن الوصول إلى كل إجراء وإتمامه باستخدام لوحة المفاتيح.</li>
        </ul>
      </Section>
      <Section aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">الجهة المسؤولة</h2>
        <DescriptionList
          items={[
            { term: 'الجهة', description: 'هيئة الخدمات التجريبية' },
            { term: 'الوحدة', description: 'مكتب إدارة البوابة' },
            { term: 'آخر مراجعة', description: 'يناير 2026' },
          ]}
        />
      </Section>
      <Section aria-labelledby="about-related-title">
        <h2 id="about-related-title">صفحات ذات صلة</h2>
        <ul>
          <li><Link href="/contact">تواصل مع الجهة</Link></li>
          <li><Link href="/sitemap">تصفّح خريطة الموقع</Link></li>
          <li><Link href="/participation">شارك في الاستشارات وقدّم أفكارك</Link></li>
        </ul>
      </Section>
    </Stack>
  </Container>
</main>
```

```vue live example=page
<main>
  <Container>
    <Stack>
      <PageHeader title="عن البوابة" description="الغرض من البوابة، وطريقة إدارتها، والجهة المسؤولة عنها." />
      <Section aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">الغرض</h2>
        <p>تجمع البوابة خدمات الجهة في مكان واحد، ليتمكّن المستفيد من الوصول إلى الخدمة ومعرفة متطلباتها وإتمامها دون الحاجة إلى زيارة أي مكتب.</p>
      </Section>
      <Section aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">المبادئ</h2>
        <ul>
          <li>تذكر كل صفحة الغرض منها في عنوانها.</li>
          <li>تبيّن كل خدمة متطلباتها قبل أن تطلب أي معلومات.</li>
          <li>تتوفر البوابة باللغتين العربية والإنجليزية، وتُعرض كل لغة باتجاه القراءة الخاص بها.</li>
          <li>يمكن الوصول إلى كل إجراء وإتمامه باستخدام لوحة المفاتيح.</li>
        </ul>
      </Section>
      <Section aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">الجهة المسؤولة</h2>
        <DescriptionList
          :items="[
            { term: 'الجهة', description: 'هيئة الخدمات التجريبية' },
            { term: 'الوحدة', description: 'مكتب إدارة البوابة' },
            { term: 'آخر مراجعة', description: 'يناير 2026' },
          ]"
        />
      </Section>
      <Section aria-labelledby="about-related-title">
        <h2 id="about-related-title">صفحات ذات صلة</h2>
        <ul>
          <li><Link href="/contact">تواصل مع الجهة</Link></li>
          <li><Link href="/sitemap">تصفّح خريطة الموقع</Link></li>
          <li><Link href="/participation">شارك في الاستشارات وقدّم أفكارك</Link></li>
        </ul>
      </Section>
    </Stack>
  </Container>
</main>
```

```ts live example=page framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="عن البوابة" description="الغرض من البوابة، وطريقة إدارتها، والجهة المسؤولة عنها." />
      <section hwSection aria-labelledby="about-purpose-title">
        <h2 id="about-purpose-title">الغرض</h2>
        <p>تجمع البوابة خدمات الجهة في مكان واحد، ليتمكّن المستفيد من الوصول إلى الخدمة ومعرفة متطلباتها وإتمامها دون الحاجة إلى زيارة أي مكتب.</p>
      </section>
      <section hwSection aria-labelledby="about-principles-title">
        <h2 id="about-principles-title">المبادئ</h2>
        <ul>
          <li>تذكر كل صفحة الغرض منها في عنوانها.</li>
          <li>تبيّن كل خدمة متطلباتها قبل أن تطلب أي معلومات.</li>
          <li>تتوفر البوابة باللغتين العربية والإنجليزية، وتُعرض كل لغة باتجاه القراءة الخاص بها.</li>
          <li>يمكن الوصول إلى كل إجراء وإتمامه باستخدام لوحة المفاتيح.</li>
        </ul>
      </section>
      <section hwSection aria-labelledby="about-entity-title">
        <h2 id="about-entity-title">الجهة المسؤولة</h2>
        <hw-description-list
          [items]="[
            { term: 'الجهة', description: 'هيئة الخدمات التجريبية' },
            { term: 'الوحدة', description: 'مكتب إدارة البوابة' },
            { term: 'آخر مراجعة', description: 'يناير 2026' },
          ]"
        />
      </section>
      <section hwSection aria-labelledby="about-related-title">
        <h2 id="about-related-title">صفحات ذات صلة</h2>
        <ul>
          <li><a hwLink href="/contact">تواصل مع الجهة</a></li>
          <li><a hwLink href="/sitemap">تصفّح خريطة الموقع</a></li>
          <li><a hwLink href="/participation">شارك في الاستشارات وقدّم أفكارك</a></li>
        </ul>
      </section>
    </hw-stack>
  </hw-container>
</main>`
```

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة بالعنصر `h1`، ويذكر ما تضمّه الصفحة.
- [القسم](../components/section.md) يجمع كل موضوع من مواضيع الصفحة، ويسمّيه العنصر `h2` الذي تشير إليه خاصيته `aria-labelledby`.
- [القائمة الوصفية](../components/description-list.md) تعرض بيانات الجهة مصطلحاتٍ وأوصافًا.
- [الرابط](../components/link.md) يقود إلى صفحة ذات صلة، ويسمّي نصُّه وجهتَه.
- [الحاوية](../components/container.md) تحدّ عرض محتوى الصفحة.
- [الترتيب العمودي](../components/stack.md) يضع عنوان الصفحة والأقسام في عمود واحد.

لا يتضمّن الإصدار 0.3.0 مكوّنًا لقائمة المبادئ ولا لبيان الغرض، ويكتبهما القالب بالعناصر الأصلية `p` و`ul` و`li`. وللصفحة حالة واحدة، تُعرض في السكون: فلا تضمّ أي عنصر تحكم يغيّر استخدامُه الصفحة.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات مرجع هيئة الحكومة الرقمية](../dga-reference.md) قالب About The Entity ضمن ملفات كود المنصات المزوَّدة، وتسجّل أن هوية تنفيذ مستقل لتلك الملفات. ولا تسجّل الملاحظات محتوى ذلك القالب، ولا تطابقًا بينه وبين هذا القالب.
- يسجّل [جرد المصادر](../dga-source-inventory.md) ملف قالب About The Entity، وحجمه، وبصمته، وتاريخ تصديره، وملفات قالبَي صفحة التواصل وخريطة الموقع، وهما الصفحتان اللتان تقود إليهما الروابط ذات الصلة.
- تُدرج [ملاحظات المشاركة](../dga-participation.md) مواضيع صفحة المشاركة، وتسجّل أن التطبيق يوفّر وجهات إجراءاتها.
