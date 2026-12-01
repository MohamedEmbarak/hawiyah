---
source:
  summary: 32ca9cd2d53f
  example: 52e25a049c31
  composition: 35bb2ba4538b
  platforms-code-reference: acb3937dd846
---
# المشاركة الإلكترونية

يعرض قالب المشاركة الإلكترونية ثمانية موضوعات للمشاركة في بطاقات، لكل منها وصف ورابط، ويعرض استشارة مفتوحة. ويوفّر التطبيق كل النصوص والوجهات والاستشارات.

## مثال

كل حالة أدناه هي الصفحة التي يراها القارئ في لحظة واحدة. وللصفحة منطقة `main` واحدة، وعنصر `h1` يسمّي الصفحة. وتقع الموضوعات تحت عنصر عنوان من المستوى الثاني، وكل موضوع بطاقة يظهر عنوانها في عنصر عنوان من المستوى الثالث، فيبقى تسلسل العناوين متصلًا. وللشبكة عمود واحد في نافذة العرض الضيقة، وعمودان ابتداءً من الدرجة `md`، وأربعة أعمدة ابتداءً من الدرجة `lg` في [الشبكة](../components/grid.md). والنصوص ووجهات الروابط والتواريخ في الأمثلة قيم متخيَّلة.

### الموضوعات

تسمّي كل بطاقة موضوعًا واحدًا، وتصفه في جملة واحدة، وفيها رابط إجراء واحد يدل اسمه على الموضوع، فتبقى الروابط متمايزة عندما تُقرأ في قائمة خارج سياقها. والموضوعات الثمانية هي: الاستشارات، والابتكار المشترك والأفكار، والبيانات المفتوحة، وسياسة المشاركة الإلكترونية، ووسائل التواصل الاجتماعي، والشكاوى والمقترحات، وتقارير صوت المستفيد، وإحصاءات أداء البوابة والخدمات.

```html live example=topics static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,service-card-angular-variant-icon frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>المشاركة الإلكترونية</h1><p>شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك.</p></div>
        </div>
      </header>
      <h2>موضوعات المشاركة</h2>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2; --hw-layout-columns-lg: 4">
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الاستشارات</h3></div></header>
          <div class="hw-card-body">
            <p>اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations">تصفّح الاستشارات</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الابتكار المشترك والأفكار</h3></div></header>
          <div class="hw-card-body">
            <p>اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/co-creation">شارك فكرة أو انضم إلى ابتكار مشترك</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>البيانات المفتوحة</h3></div></header>
          <div class="hw-card-body">
            <p>اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/open-data">تصفّح البيانات المفتوحة</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>سياسة المشاركة الإلكترونية</h3></div></header>
          <div class="hw-card-body">
            <p>اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/policy">اقرأ سياسة المشاركة الإلكترونية</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>وسائل التواصل الاجتماعي</h3></div></header>
          <div class="hw-card-body">
            <p>اعثر على قنوات الجهة وقواعد السلوك فيها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/social-media">اعرض قنوات التواصل الاجتماعي</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الشكاوى والمقترحات</h3></div></header>
          <div class="hw-card-body">
            <p>أرسل شكوى أو مقترحًا، وتابع معالجته.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/complaints">أرسل شكوى أو مقترحًا</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>تقارير صوت المستفيد</h3></div></header>
          <div class="hw-card-body">
            <p>اقرأ التقارير التي تلخّص آراء المستفيدين.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/voice-reports">اقرأ تقارير صوت المستفيد</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>إحصاءات أداء البوابة والخدمات</h3></div></header>
          <div class="hw-card-body">
            <p>اعرض إحصاءات استخدام البوابة وخدماتها وأدائها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/statistics">اعرض إحصاءات الأداء</a></footer>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>موضوعات المشاركة</h2>
      <Grid columns={{ base: 1, md: 2, lg: 4 }}>
        <ServiceCard title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" actionLabel="تصفّح الاستشارات" />
        <ServiceCard title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" actionLabel="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <ServiceCard title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" actionLabel="تصفّح البيانات المفتوحة" />
        <ServiceCard title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" actionLabel="اقرأ سياسة المشاركة الإلكترونية" />
        <ServiceCard title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" actionLabel="اعرض قنوات التواصل الاجتماعي" />
        <ServiceCard title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" actionLabel="أرسل شكوى أو مقترحًا" />
        <ServiceCard title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" actionLabel="اقرأ تقارير صوت المستفيد" />
        <ServiceCard title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" actionLabel="اعرض إحصاءات الأداء" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>موضوعات المشاركة</h2>
      <Grid :columns="{ base: 1, md: 2, lg: 4 }">
        <ServiceCard title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" action-label="تصفّح الاستشارات" />
        <ServiceCard title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" action-label="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <ServiceCard title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" action-label="تصفّح البيانات المفتوحة" />
        <ServiceCard title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" action-label="اقرأ سياسة المشاركة الإلكترونية" />
        <ServiceCard title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" action-label="اعرض قنوات التواصل الاجتماعي" />
        <ServiceCard title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" action-label="أرسل شكوى أو مقترحًا" />
        <ServiceCard title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" action-label="اقرأ تقارير صوت المستفيد" />
        <ServiceCard title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" action-label="اعرض إحصاءات الأداء" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=topics framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>موضوعات المشاركة</h2>
      <hw-grid [columns]="{ base: 1, md: 2, lg: 4 }">
        <hw-service-card title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" actionLabel="تصفّح الاستشارات" />
        <hw-service-card title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" actionLabel="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <hw-service-card title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" actionLabel="تصفّح البيانات المفتوحة" />
        <hw-service-card title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" actionLabel="اقرأ سياسة المشاركة الإلكترونية" />
        <hw-service-card title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" actionLabel="اعرض قنوات التواصل الاجتماعي" />
        <hw-service-card title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" actionLabel="أرسل شكوى أو مقترحًا" />
        <hw-service-card title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" actionLabel="اقرأ تقارير صوت المستفيد" />
        <hw-service-card title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" actionLabel="اعرض إحصاءات الأداء" />
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

### استشارة مفتوحة

عندما تكون استشارة مفتوحة، تسمّيها بطاقة فوق الموضوعات، وتذكر تصنيفها ووصفًا قصيرًا لها، وتعرض حالتها وتواريخها بوصفها معلومات، ويسمّي رابطُ الإجراء فيها الاستشارةَ. والتواريخ نص عادي يكتبه التطبيق، فيتحكم في التقويم والأرقام والصيغة. وتذكر البطاقة الحالة بالكلمات، لا باللون.

```html live example=consultation static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,service-card-angular-variant-icon frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>المشاركة الإلكترونية</h1><p>شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك.</p></div>
        </div>
      </header>
      <h2>استشارة مفتوحة</h2>
      <article class="hw-card hw-service-card">
        <header class="hw-card-header"><div><span class="hw-badge" data-tone="neutral">استشارة</span><h3>مسودة ميثاق الخدمة</h3></div></header>
        <div class="hw-card-body">
          <p>أبدِ ملاحظاتك على الالتزامات المقترحة لمدد الاستجابة.</p>
          <dl class="hw-description-list"><div><dt>الحالة</dt><dd>مفتوحة</dd></div><div><dt>تاريخ الفتح</dt><dd>1 ديسمبر 2026</dd></div><div><dt>تاريخ الإغلاق</dt><dd>31 يناير 2027</dd></div></dl>
        </div>
        <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations/service-charter">أبدِ ملاحظاتك على مسودة ميثاق الخدمة</a></footer>
      </article>
      <h2>موضوعات المشاركة</h2>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2; --hw-layout-columns-lg: 4">
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الاستشارات</h3></div></header>
          <div class="hw-card-body">
            <p>اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/consultations">تصفّح الاستشارات</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الابتكار المشترك والأفكار</h3></div></header>
          <div class="hw-card-body">
            <p>اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/co-creation">شارك فكرة أو انضم إلى ابتكار مشترك</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>البيانات المفتوحة</h3></div></header>
          <div class="hw-card-body">
            <p>اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/open-data">تصفّح البيانات المفتوحة</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>سياسة المشاركة الإلكترونية</h3></div></header>
          <div class="hw-card-body">
            <p>اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/policy">اقرأ سياسة المشاركة الإلكترونية</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>وسائل التواصل الاجتماعي</h3></div></header>
          <div class="hw-card-body">
            <p>اعثر على قنوات الجهة وقواعد السلوك فيها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/social-media">اعرض قنوات التواصل الاجتماعي</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>الشكاوى والمقترحات</h3></div></header>
          <div class="hw-card-body">
            <p>أرسل شكوى أو مقترحًا، وتابع معالجته.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/complaints">أرسل شكوى أو مقترحًا</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>تقارير صوت المستفيد</h3></div></header>
          <div class="hw-card-body">
            <p>اقرأ التقارير التي تلخّص آراء المستفيدين.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/voice-reports">اقرأ تقارير صوت المستفيد</a></footer>
        </article>
        <article class="hw-card hw-service-card">
          <header class="hw-card-header"><div><h3>إحصاءات أداء البوابة والخدمات</h3></div></header>
          <div class="hw-card-body">
            <p>اعرض إحصاءات استخدام البوابة وخدماتها وأدائها.</p>
          </div>
          <footer class="hw-card-footer"><a class="hw-link" href="/participation/statistics">اعرض إحصاءات الأداء</a></footer>
        </article>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=consultation
<main>
  <Container>
    <Stack>
      <PageHeader title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>استشارة مفتوحة</h2>
      <ServiceCard
        title="مسودة ميثاق الخدمة"
        category="استشارة"
        description="أبدِ ملاحظاتك على الالتزامات المقترحة لمدد الاستجابة."
        metadata={[
          { term: 'الحالة', description: 'مفتوحة' },
          { term: 'تاريخ الفتح', description: '1 ديسمبر 2026' },
          { term: 'تاريخ الإغلاق', description: '31 يناير 2027' },
        ]}
        href="/participation/consultations/service-charter"
        actionLabel="أبدِ ملاحظاتك على مسودة ميثاق الخدمة"
      />
      <h2>موضوعات المشاركة</h2>
      <Grid columns={{ base: 1, md: 2, lg: 4 }}>
        <ServiceCard title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" actionLabel="تصفّح الاستشارات" />
        <ServiceCard title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" actionLabel="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <ServiceCard title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" actionLabel="تصفّح البيانات المفتوحة" />
        <ServiceCard title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" actionLabel="اقرأ سياسة المشاركة الإلكترونية" />
        <ServiceCard title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" actionLabel="اعرض قنوات التواصل الاجتماعي" />
        <ServiceCard title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" actionLabel="أرسل شكوى أو مقترحًا" />
        <ServiceCard title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" actionLabel="اقرأ تقارير صوت المستفيد" />
        <ServiceCard title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" actionLabel="اعرض إحصاءات الأداء" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=consultation
<main>
  <Container>
    <Stack>
      <PageHeader title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>استشارة مفتوحة</h2>
      <ServiceCard
        title="مسودة ميثاق الخدمة"
        category="استشارة"
        description="أبدِ ملاحظاتك على الالتزامات المقترحة لمدد الاستجابة."
        :metadata="[
          { term: 'الحالة', description: 'مفتوحة' },
          { term: 'تاريخ الفتح', description: '1 ديسمبر 2026' },
          { term: 'تاريخ الإغلاق', description: '31 يناير 2027' },
        ]"
        href="/participation/consultations/service-charter"
        action-label="أبدِ ملاحظاتك على مسودة ميثاق الخدمة"
      />
      <h2>موضوعات المشاركة</h2>
      <Grid :columns="{ base: 1, md: 2, lg: 4 }">
        <ServiceCard title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" action-label="تصفّح الاستشارات" />
        <ServiceCard title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" action-label="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <ServiceCard title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" action-label="تصفّح البيانات المفتوحة" />
        <ServiceCard title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" action-label="اقرأ سياسة المشاركة الإلكترونية" />
        <ServiceCard title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" action-label="اعرض قنوات التواصل الاجتماعي" />
        <ServiceCard title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" action-label="أرسل شكوى أو مقترحًا" />
        <ServiceCard title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" action-label="اقرأ تقارير صوت المستفيد" />
        <ServiceCard title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" action-label="اعرض إحصاءات الأداء" />
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=consultation framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="المشاركة الإلكترونية" description="شارك في أعمال الجهة، وتابع ما تتخذه بشأن مشاركتك." />
      <h2>استشارة مفتوحة</h2>
      <hw-service-card
        title="مسودة ميثاق الخدمة"
        category="استشارة"
        description="أبدِ ملاحظاتك على الالتزامات المقترحة لمدد الاستجابة."
        [metadata]="[
          { term: 'الحالة', description: 'مفتوحة' },
          { term: 'تاريخ الفتح', description: '1 ديسمبر 2026' },
          { term: 'تاريخ الإغلاق', description: '31 يناير 2027' },
        ]"
        href="/participation/consultations/service-charter"
        actionLabel="أبدِ ملاحظاتك على مسودة ميثاق الخدمة"
      />
      <h2>موضوعات المشاركة</h2>
      <hw-grid [columns]="{ base: 1, md: 2, lg: 4 }">
        <hw-service-card title="الاستشارات" description="اطّلع على الاستشارات المفتوحة، وأرسل ملاحظاتك قبل إغلاقها." href="/participation/consultations" actionLabel="تصفّح الاستشارات" />
        <hw-service-card title="الابتكار المشترك والأفكار" description="اقترح أفكارًا، واعمل على المقترحات مع مشاركين آخرين." href="/participation/co-creation" actionLabel="شارك فكرة أو انضم إلى ابتكار مشترك" />
        <hw-service-card title="البيانات المفتوحة" description="اعثر على مجموعات البيانات التي تنشرها الجهة، وعلى شروط إعادة استخدامها." href="/participation/open-data" actionLabel="تصفّح البيانات المفتوحة" />
        <hw-service-card title="سياسة المشاركة الإلكترونية" description="اطّلع على طريقة جمع الجهة للمشاركات ومعالجتها والرد عليها." href="/participation/policy" actionLabel="اقرأ سياسة المشاركة الإلكترونية" />
        <hw-service-card title="وسائل التواصل الاجتماعي" description="اعثر على قنوات الجهة وقواعد السلوك فيها." href="/participation/social-media" actionLabel="اعرض قنوات التواصل الاجتماعي" />
        <hw-service-card title="الشكاوى والمقترحات" description="أرسل شكوى أو مقترحًا، وتابع معالجته." href="/participation/complaints" actionLabel="أرسل شكوى أو مقترحًا" />
        <hw-service-card title="تقارير صوت المستفيد" description="اقرأ التقارير التي تلخّص آراء المستفيدين." href="/participation/voice-reports" actionLabel="اقرأ تقارير صوت المستفيد" />
        <hw-service-card title="إحصاءات أداء البوابة والخدمات" description="اعرض إحصاءات استخدام البوابة وخدماتها وأدائها." href="/participation/statistics" actionLabel="اعرض إحصاءات الأداء" />
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

## المكوّنات المستخدمة

يتكوّن القالب من المكوّنات الآتية، ولكل منها صفحة توثّقه.

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة بالعنصر `h1`، ويذكر الغرض منها.
- [بطاقة الخدمة](../components/service-card.md) هي بطاقة كل موضوع، وبطاقة الاستشارة المفتوحة مع معلوماتها.
- [الشبكة](../components/grid.md) تضع بطاقات الموضوعات في أعمدة.
- [الحاوية](../components/container.md) تحدّ عرض محتوى الصفحة.
- [الترتيب العمودي](../components/stack.md) يضع أجزاء الصفحة في عمود واحد.

لا يتضمن الإصدار 0.3.0 مكوّنًا لقائمة موضوعات ولا مكوّنًا لاستشارة. ويستخدم القالب بطاقة الخدمة لكل بطاقة، وتصفها صفحتها بأنها ملخّص لخدمة واحدة، وتعرض البطاقة عنوانها في عنصر عنوان من المستوى الثالث. وحالة الاستشارة معلومة مكتوبة بالكلمات في البطاقة، والتصنيف هو التسمية القصيرة التي تعرضها البطاقة نفسها في شارة. ولا تتضمن الحزم مكوّنًا يتابع تواريخ الاستشارة ويغيّر حالتها.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات المشاركة](../dga-participation.md) موضوعات المشاركة الثمانية التي يسمّيها قالب المشاركة الإلكترونية المزوَّد، وتسجّل أن أوصاف التركيب في الدليل السابق نصوص توضيحية، وأن التكاملات في بيئة الإنتاج توفّر وجهاتها الخاصة للاستشارات ومجموعات البيانات والسياسات والتقارير والإحصاءات.
- وتسجّل الملاحظات نفسها شبكة من أربعة أعمدة على شاشات سطح المكتب للموضوعات الثمانية في الإطارات المزوَّدة، وتُبقي التكييف المتجاوب القائم بعمودين ثم بعمود واحد في نوافذ العرض الأضيق. وتذكر أن تطابق العناوين لا يُثبت التكافؤ البصري الكامل، ولا جاهزية المحتوى للإنتاج.
