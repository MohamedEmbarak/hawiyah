---
source:
  summary: c07e7db1299a
  example: 460f34ce7977
  composition: 65adc6657172
  platforms-code-reference: 241ad4fca72d
---
# خريطة الموقع

يسرد قالب خريطة الموقع صفحات البوابة في مجموعات بحسب الغرض منها، في قوائم روابط متداخلة تحت عنوان لكل مجموعة. ويوفّر التطبيق كل نص وكل وجهة رابط، ويُبقي القائمة متّسقة مع مسارات البوابة.

## مثال

في الصفحة منطقة `main` واحدة، وعنصر `h1` يسمّي الصفحة. وكل مجموعة من الصفحات [قسم](../components/section.md) يسمّيه عنصر `h2` أصلي من خلال الخاصية `aria-labelledby`، فتسرد التقنيات المساعدة المجموعات بوصفها مناطق، ويستطيع القارئ الانتقال من مجموعة إلى أخرى بالعناوين. وتحت كل عنوان عنصر `ul` أصلي يضمّ رابطًا لكل صفحة. والصفحة التي لها صفحات فرعية بندٌ يلي رابطَه عنصرُ `ul` متداخل، فتُعلن التقنيات المساعدة عدد البنود ومستوى كل قائمة. وتقع المجموعات في شبكة من عمود واحد في نافذة العرض الضيقة، ومن عمودين ابتداءً من الدرجة `md` في [الشبكة](../components/grid.md). ووجهات الروابط وأسماء الصفحات متخيَّلة.

```html live example=sitemap static differences=container-vue-layout-attributes,stack-vue-layout-attributes,grid-vue-layout-attributes,section-vue-layout-attributes frame width=390
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>خريطة الموقع</h1><p>اعثر على الصفحة بحسب الغرض منها.</p></div>
        </div>
      </header>
      <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 2">
        <section class="hw-section" aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">الخدمات</h2>
          <ul>
            <li><a class="hw-link" href="/">الرئيسية</a></li>
            <li><a class="hw-link" href="/search">البحث</a></li>
            <li><a class="hw-link" href="/services">جميع الخدمات</a></li>
            <li>
              <a class="hw-link" href="/services/residence">الإقامة</a>
              <ul>
                <li><a class="hw-link" href="/services/residence/permit">تصريح الإقامة</a></li>
                <li><a class="hw-link" href="/services/residence/renewal">تجديد التصريح</a></li>
              </ul>
            </li>
            <li>
              <a class="hw-link" href="/services/transport">النقل</a>
              <ul>
                <li><a class="hw-link" href="/services/transport/licence">رخص القيادة</a></li>
                <li><a class="hw-link" href="/services/transport/registration">تسجيل المركبات</a></li>
              </ul>
            </li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">الطلبات والمستندات</h2>
          <ul>
            <li><a class="hw-link" href="/requests">طلباتي</a></li>
            <li><a class="hw-link" href="/documents">مستنداتي</a></li>
            <li><a class="hw-link" href="/payments">المدفوعات</a></li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">المساعدة والدعم</h2>
          <ul>
            <li><a class="hw-link" href="/help/faq">الأسئلة الشائعة</a></li>
            <li><a class="hw-link" href="/help/contact">تواصل معنا</a></li>
            <li><a class="hw-link" href="/help/feedback">إرسال الملاحظات</a></li>
          </ul>
        </section>
        <section class="hw-section" aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">عن البوابة</h2>
          <ul>
            <li><a class="hw-link" href="/about">عن الجهة</a></li>
            <li><a class="hw-link" href="/privacy">سياسة الخصوصية</a></li>
            <li><a class="hw-link" href="/terms">شروط الاستخدام</a></li>
            <li><a class="hw-link" href="/cookies">تفضيلات ملفات تعريف الارتباط</a></li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=sitemap
<main>
  <Container>
    <Stack>
      <PageHeader title="خريطة الموقع" description="اعثر على الصفحة بحسب الغرض منها." />
      <Grid columns={{ base: 1, md: 2 }}>
        <Section aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">الخدمات</h2>
          <ul>
            <li><Link href="/">الرئيسية</Link></li>
            <li><Link href="/search">البحث</Link></li>
            <li><Link href="/services">جميع الخدمات</Link></li>
            <li>
              <Link href="/services/residence">الإقامة</Link>
              <ul>
                <li><Link href="/services/residence/permit">تصريح الإقامة</Link></li>
                <li><Link href="/services/residence/renewal">تجديد التصريح</Link></li>
              </ul>
            </li>
            <li>
              <Link href="/services/transport">النقل</Link>
              <ul>
                <li><Link href="/services/transport/licence">رخص القيادة</Link></li>
                <li><Link href="/services/transport/registration">تسجيل المركبات</Link></li>
              </ul>
            </li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">الطلبات والمستندات</h2>
          <ul>
            <li><Link href="/requests">طلباتي</Link></li>
            <li><Link href="/documents">مستنداتي</Link></li>
            <li><Link href="/payments">المدفوعات</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">المساعدة والدعم</h2>
          <ul>
            <li><Link href="/help/faq">الأسئلة الشائعة</Link></li>
            <li><Link href="/help/contact">تواصل معنا</Link></li>
            <li><Link href="/help/feedback">إرسال الملاحظات</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">عن البوابة</h2>
          <ul>
            <li><Link href="/about">عن الجهة</Link></li>
            <li><Link href="/privacy">سياسة الخصوصية</Link></li>
            <li><Link href="/terms">شروط الاستخدام</Link></li>
            <li><Link href="/cookies">تفضيلات ملفات تعريف الارتباط</Link></li>
          </ul>
        </Section>
      </Grid>
    </Stack>
  </Container>
</main>
```

```vue live example=sitemap
<main>
  <Container>
    <Stack>
      <PageHeader title="خريطة الموقع" description="اعثر على الصفحة بحسب الغرض منها." />
      <Grid :columns="{ base: 1, md: 2 }">
        <Section aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">الخدمات</h2>
          <ul>
            <li><Link href="/">الرئيسية</Link></li>
            <li><Link href="/search">البحث</Link></li>
            <li><Link href="/services">جميع الخدمات</Link></li>
            <li>
              <Link href="/services/residence">الإقامة</Link>
              <ul>
                <li><Link href="/services/residence/permit">تصريح الإقامة</Link></li>
                <li><Link href="/services/residence/renewal">تجديد التصريح</Link></li>
              </ul>
            </li>
            <li>
              <Link href="/services/transport">النقل</Link>
              <ul>
                <li><Link href="/services/transport/licence">رخص القيادة</Link></li>
                <li><Link href="/services/transport/registration">تسجيل المركبات</Link></li>
              </ul>
            </li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">الطلبات والمستندات</h2>
          <ul>
            <li><Link href="/requests">طلباتي</Link></li>
            <li><Link href="/documents">مستنداتي</Link></li>
            <li><Link href="/payments">المدفوعات</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">المساعدة والدعم</h2>
          <ul>
            <li><Link href="/help/faq">الأسئلة الشائعة</Link></li>
            <li><Link href="/help/contact">تواصل معنا</Link></li>
            <li><Link href="/help/feedback">إرسال الملاحظات</Link></li>
          </ul>
        </Section>
        <Section aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">عن البوابة</h2>
          <ul>
            <li><Link href="/about">عن الجهة</Link></li>
            <li><Link href="/privacy">سياسة الخصوصية</Link></li>
            <li><Link href="/terms">شروط الاستخدام</Link></li>
            <li><Link href="/cookies">تفضيلات ملفات تعريف الارتباط</Link></li>
          </ul>
        </Section>
      </Grid>
    </Stack>
  </Container>
</main>
```

```ts live example=sitemap framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="خريطة الموقع" description="اعثر على الصفحة بحسب الغرض منها." />
      <hw-grid [columns]="{ base: 1, md: 2 }">
        <section hwSection aria-labelledby="sitemap-services-title">
          <h2 id="sitemap-services-title">الخدمات</h2>
          <ul>
            <li><a hwLink href="/">الرئيسية</a></li>
            <li><a hwLink href="/search">البحث</a></li>
            <li><a hwLink href="/services">جميع الخدمات</a></li>
            <li>
              <a hwLink href="/services/residence">الإقامة</a>
              <ul>
                <li><a hwLink href="/services/residence/permit">تصريح الإقامة</a></li>
                <li><a hwLink href="/services/residence/renewal">تجديد التصريح</a></li>
              </ul>
            </li>
            <li>
              <a hwLink href="/services/transport">النقل</a>
              <ul>
                <li><a hwLink href="/services/transport/licence">رخص القيادة</a></li>
                <li><a hwLink href="/services/transport/registration">تسجيل المركبات</a></li>
              </ul>
            </li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-requests-title">
          <h2 id="sitemap-requests-title">الطلبات والمستندات</h2>
          <ul>
            <li><a hwLink href="/requests">طلباتي</a></li>
            <li><a hwLink href="/documents">مستنداتي</a></li>
            <li><a hwLink href="/payments">المدفوعات</a></li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-help-title">
          <h2 id="sitemap-help-title">المساعدة والدعم</h2>
          <ul>
            <li><a hwLink href="/help/faq">الأسئلة الشائعة</a></li>
            <li><a hwLink href="/help/contact">تواصل معنا</a></li>
            <li><a hwLink href="/help/feedback">إرسال الملاحظات</a></li>
          </ul>
        </section>
        <section hwSection aria-labelledby="sitemap-about-title">
          <h2 id="sitemap-about-title">عن البوابة</h2>
          <ul>
            <li><a hwLink href="/about">عن الجهة</a></li>
            <li><a hwLink href="/privacy">سياسة الخصوصية</a></li>
            <li><a hwLink href="/terms">شروط الاستخدام</a></li>
            <li><a hwLink href="/cookies">تفضيلات ملفات تعريف الارتباط</a></li>
          </ul>
        </section>
      </hw-grid>
    </hw-stack>
  </hw-container>
</main>`
```

## المكوّنات المستخدمة

يتألف القالب من المكوّنات الآتية، ولكل منها صفحته.

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة بعنصر `h1`، ويذكر الغرض منها.
- [القسم](../components/section.md) يضمّ مجموعة واحدة من الصفحات، ويسمّيه عنوان المجموعة.
- [الرابط](../components/link.md) هو كل صفحة في القائمة.
- [الشبكة](../components/grid.md) تضع المجموعات في أعمدة.
- [الحاوية](../components/container.md) تحدّ عرض محتوى الصفحة.
- [الترتيب العمودي](../components/stack.md) يضع عنوان الصفحة والمجموعات في عمود واحد.

لا يتضمّن الإصدار 0.3.0 مكوّنًا لقائمة روابط تكون فيها الصفحة رابطًا تليه قائمة بصفحاتها الفرعية. فمكوّنا [التنقل الثانوي](../components/secondary-nav.md) و[التنقل الجانبي](../components/side-navigation.md) يعرضان قوائم روابط، لكن كلًّا منهما يعرض معلَم تنقل، ويعرض التنقل الجانبي البند الأم ذا البنود الفرعية عنصرَ إظهار وإخفاء، لا رابطًا. ويكتب القالب القوائم بالعنصرين الأصليين `ul` و`li`، ويُبقي المجموعات والصفحات الفرعية بالترتيب الذي يوفّره التطبيق. ولا يعرض المثال ترويسة ولا تذييلًا ولا مسار تنقل، فهذه تأخذها صفحة البوابة من [هيكل البوابة](../components/portal-layout.md) و[مسار التنقل](../components/breadcrumb.md).

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر قالب خريطة الموقع؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات المرجع](../dga-reference.md) و[جرد المصادر](../dga-source-inventory.md) قالب خريطة الموقع ضمن ملفات كود المنصات المزوَّدة.
- تسجّل [مراجعة قائمة التحقق](../dga-checklist-review.md) الصفوف من 150 إلى 152 من قائمة التحقق المزوَّدة: خريطة الموقع تدعم التنقل وقابلية اكتشاف المحتوى، وتجمع البنية الرئيسية من عناصر التنقل (الترويسة، والتذييل، ومسار التنقل)، وتكون شاملة ومحدَّثة. ويملك التطبيق قائمة الصفحات، ويعرض القالب طريقة ترتيب المجموعات وروابطها. ويسرد المثال الصفحة الرئيسية وصفحة البحث، وتسجّلهما المراجعة وجهتين تبقيان قابلتين للاكتشاف.
- وتسجّل المراجعة نفسها، لمسار التنقل في الصف 129، أن التسلسل الهرمي في التطبيق المضيف يجب أن يطابق خريطة الموقع والمسارات. و[ملاحظات الروابط](../nic-links.md) هي الدليل الذي تستند إليه المراجعة في ذلك الصف.
