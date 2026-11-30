---
source:
  summary: 290c1049a68e
  the-layout-components: fcd255b26edc
  spacing-and-the-shared-options: 7fe97a013b03
  responsive-steps: 4974b9e77917
  logical-properties-and-direction: 5064e0bdafc4
  a-page-built-from-the-primitives: 80489cea26f5
  a-row-with-free-space: a0d32393629c
---
# بناء التخطيطات

ترتّب عناصر التخطيط الأساسية في هوية محتوى الصفحة بالمسافات والأعمدة ومنطقة ثانوية، وتُجمع بتضمين بعضها في بعض. ويسمّي هذا الدليل كل عنصر منها، ويبيّن كيف تعمل مسافاته وخطواته المتجاوبة واتجاهه، ويعرض صفحة مبنية من عدد منها.

## مكوّنات التخطيط

تضمّ فئة التخطيط في الملف `components.json` أربعة عشر مكوّنًا. اثنا عشر منها عناصر تخطيط أساسية تشترك في ورقة أنماط واحدة: [حاوية](../components/container.md)، و[ترتيب عمودي](../components/stack.md)، و[ترتيب أفقي](../components/inline.md)، و[شبكة](../components/grid.md)، و[أعمدة](../components/columns.md)، و[تخطيط جانبي](../components/sidebar.md)، و[توسيط](../components/center.md)، و[مساحة مرنة](../components/spacer.md)، و[نسبة العرض](../components/aspect-ratio.md)، و[قسم](../components/section.md)، و[هيكل التطبيق](../components/app-shell.md)، و[عنوان الصفحة](../components/page-header.md). أما الاثنان الآخران، [بطاقة](../components/card.md) و[فاصل](../components/divider.md)، فهما سطح وفاصل يقعان داخل التخطيط.

جدول: مكوّنات التخطيط ووظيفة كل منها

| المكوّن | وظيفته |
| --- | --- |
| [حاوية](../components/container.md) | يحدّ عرض محتوى الصفحة ويوسّطه، مع هامش جانبي على كل جانب. |
| [ترتيب عمودي](../components/stack.md) | يرتّب عناصره الأبناء في عمود واحد بمسافات ومحاذاة مشتركة. |
| [ترتيب أفقي](../components/inline.md) | يرتّب عناصره الأبناء في صف واحد بمسافات ومحاذاة مشتركة، وينقلها إلى صفوف تالية عندما يمتلئ الصف. |
| [شبكة](../components/grid.md) | يرتّب عناصره الأبناء في أعمدة متساوية العرض، إما بعدد ثابت من الأعمدة وإما بعدد الأعمدة التي يتّسع لها العرض مع حد أدنى لعرض البند. |
| [أعمدة](../components/columns.md) | يرتّب بضع كتل مختلفة المحتوى في أعمدة صريحة متساوية العرض، ويشترك مع الشبكة في قاعدة ورقة الأنماط نفسها. |
| [تخطيط جانبي](../components/sidebar.md) | يضع عمودًا ثانويًا للتنقل أو للسياق بجانب المحتوى الرئيسي، ويضع المنطقتين إحداهما فوق الأخرى في العروض الأصغر من نقطة تحوّل. |
| [توسيط](../components/center.md) | يضع عناصره الأبناء في عمود واحد ويوسّطها على المحورين، مع نص موسَّط. |
| [مساحة مرنة](../components/spacer.md) | يأخذ المساحة الحرة في حاوية flex، ويمكنه أن يحجز لنفسه مسافة دنيا. |
| [نسبة العرض](../components/aspect-ratio.md) | يحجز مساحة بنسبة ثابتة بين العرض والارتفاع لوسائط مثل صورة أو مقطع فيديو أو إطار مضمَّن. |
| [قسم](../components/section.md) | يجمع المحتوى المترابط في كتلة بحشوة متّسقة ودرجة لونية اختيارية. |
| [هيكل التطبيق](../components/app-shell.md) | ينظّم مناطق صفحة التطبيق: رابط التخطي، والترويسة، والشريط الجانبي، والمنطقة الرئيسية، والتذييل. |
| [عنوان الصفحة](../components/page-header.md) | يفتتح صفحة أو قسمًا بعنوانه، مع وصف اختياري ومسار تنقل اختياري ومجموعة إجراءات اختيارية. |
| [بطاقة](../components/card.md) | يجمع المحتوى المترابط في عنصر `article` ثابت بترويسة وتذييل اختياريين، أو في رابط أصلي واحد. |
| [فاصل](../components/divider.md) | يفصل بين مجموعتين من المحتوى بخط رفيع. |

يعرض مكوّنا الصفحة [هيكل التطبيق](../components/app-shell.md) و[عنوان الصفحة](../components/page-header.md) مناطق من صفحة كاملة، مثل رابط التخطي أو عنصر عنوان من المستوى الأول، ولذلك تعرضهما صفحتاهما داخل إطار. وتستخدم أمثلة هذا الدليل عناصر التخطيط الأساسية الأخرى.

## المسافات والخيارات المشتركة

تأخذ عناصر التخطيط الأساسية العشرة الأولى، من الحاوية إلى القسم، خيارات التخطيط نفسها. وتقرؤها ورقة الأنماط خصائصَ CSS مخصّصة على العنصر، وتكتبها المحوّلات: فمحوّلات React وVue وAngular تحوّل خصائص المكوّن والمُدخلات إلى خصائص مخصّصة على عنصر المكوّن، ويكتب ترميز طريقة JavaScript الخصائص المخصّصة نفسها في الخاصية `style`، مثل `--hw-layout-gap`. وفي React لا يأخذ هيكل التطبيق وعنوان الصفحة أي خيار من خيارات التخطيط، وفي Angular يكتب عنوان الصفحة خصائصه المخصّصة على عنصر `header` الداخلي. ويقرأ كل عنصر أساسي الخيارات التي تخصّه وحدها، ويقبل الخيارات الأخرى في React وVue دون أي أثر؛ أما في Angular فالمُدخل الذي لا يصرّح به العنصر الأساسي تفشل معه الترجمة البرمجية. ويذكر قسم الواجهة البرمجية في صفحة كل مكوّن الخيارات التي يقرؤها.

- المسافة بين العناصر الأبناء هي الفجوة. وعند غياب قيمة لها تستخدم أغلب عناصر التخطيط الأساسية رمز المسافة 4 من `@hawiyah/tokens`؛ ولا يستخدم مكوّنا المساحة المرنة وهيكل التطبيق أي فجوة. وتأخذ المكوّنات [ترتيب عمودي](../components/stack.md) و[ترتيب أفقي](../components/inline.md) و[شبكة](../components/grid.md) الخيارين `gap` و`padding`، وقيمة كل منهما رمز مسافة من 0 إلى 16 أو طول CSS.
- يأخذ المكوّنان [ترتيب عمودي](../components/stack.md) و[ترتيب أفقي](../components/inline.md) الخيار `align` للمحاذاة على المحور المتعامد، والخيار `justify` للتوزيع على المحور الرئيسي. ويمدّ الترتيب العمودي عناصره الأبناء افتراضيًا، ويوسّطها الترتيب الأفقي على المحور المتعامد.
- تنطبق خيارات العنصر الأساسي عليه وحده. وتعيد ورقة الأنماط ضبطها عند كل حدّ، فلا يرث التخطيط المتضمَّن أعمدة التخطيط المحيط به ولا حشوته.

> [!NOTE]
> لا تضيف عناصر التخطيط الأساسية العشرة في الأمثلة أي سلوك. وتأتي دلالات الصفحة من العناصر التي يكتبها التطبيق داخلها، مثل عنصر `nav` له اسم ميسّر أو عنصر `section` يسمّيه عنوانه. ويُستثنى من ذلك هيكل التطبيق وعنوان الصفحة: فهيكل التطبيق يعرض رابط التخطي ومنطقة `main` التي ينقل رابط التخطي التركيز إليها، وعنوان الصفحة يعرض عنصر `header` فيه عنصر العنوان.

## الخطوات المتجاوبة

تغيّر عناصر التخطيط الأساسية فجوتها وحشوتها وعدد أعمدتها بحسب عرض إطار العرض. والخطوات هي استعلامات الوسائط بالحد الأدنى للعرض في ورقة أنماط التخطيط ضمن `@hawiyah/styles`، ولا يقيس أي برنامج نصي الصفحة. وتنطبق الخطوة من العرض الذي يذكره الجدول لها، وإذا لم تُضبط قيمة لخطوة بقيت قيمة أقرب خطوة أصغر منها.

جدول: الخطوات المتجاوبة في ورقة أنماط التخطيط

| الخطوة | تنطبق من | وتضمّ ورقة الأنماط فيها أيضًا |
| --- | --- | --- |
| الخطوة base | كل عرض. | قيم العنصر الأساسي دون خطوة. |
| الخطوة sm | عرض 40rem | تجاور منطقتي التخطيط الجانبي الذي يحمل `data-collapse-at="sm"`. |
| الخطوة md | عرض 48rem | تجاور منطقتي التخطيط الجانبي الذي لا يحمل `data-collapse-at`، أو يحمله بالقيمة md. |
| الخطوة lg | عرض 64rem | تجاور منطقتي التخطيط الجانبي الذي يحمل `data-collapse-at="lg"`، وعمود الشريط الجانبي في هيكل تطبيق له منطقة شريط جانبي. |
| الخطوة xl | عرض 80rem | لا شيء سوى خيارات التخطيط. |

يأخذ المكوّنان [شبكة](../components/grid.md) و[أعمدة](../components/columns.md) الخيار `columns` رقمًا أو كائنًا بالخطوات `base` و`sm` و`md` و`lg` و`xl`. وتأخذ المكوّنات [ترتيب عمودي](../components/stack.md) و[ترتيب أفقي](../components/inline.md) وعناصر التخطيط الأساسية الأخرى التي تأخذ خيارات التخطيط الكائنَ نفسه للخيارين `gap` و`padding`. ويضع المكوّن [تخطيط جانبي](../components/sidebar.md) منطقتيه في عمود واحد في العروض الأصغر من نقطة التحوّل الخاصة به، والمنطقة الثانوية أولًا، ويسمّي الخيار `collapseAt` الخطوة التي تتجاور منها المنطقتان؛ وعند غيابه تكون الخطوة md. ويستخدم المكوّن [حاوية](../components/container.md) هامشًا جانبيًا أضيق في العروض الأصغر من 37.5rem.

## الخصائص المنطقية والاتجاه

يستخدم التخطيط كله خصائص CSS المنطقية على المحورين السطري والكتلي، فيتبع العنصر الأساسي اتجاه العنصر الذي يقع فيه، ولا يحتاج إلى قاعدة ثانية للعربية. ويضبط التطبيق الخاصيتين `lang` و`dir` كما يذكر [دليل البدء](getting-started.md)، وهما مستقلتان.

- يملأ المكوّن [شبكة](../components/grid.md) كل صف من بداية القراءة، فيقع البند الأول عند الحافة اليمنى في صفحة من اليمين إلى اليسار، وعند الحافة اليسرى في صفحة من اليسار إلى اليمين.
- يضع المكوّن [تخطيط جانبي](../components/sidebar.md) المنطقة الثانوية عند بداية القراءة، وينقلها الخيار `side` بالقيمة end إلى نهاية الصف. ولا يتغيّر ترتيب المصدر، فتبقى المنطقة الثانوية أول ما يُقرأ وأول ما يتلقّى التركيز.
- يُوسَّط المكوّن [حاوية](../components/container.md) بهامشين خارجيين متساويين على المحور السطري، وهامشاه الجانبيان متساويان في اتجاهَي القراءة كليهما.
- يمتد المكوّن [ترتيب عمودي](../components/stack.md) من الأعلى إلى الأسفل في اتجاهَي القراءة كليهما، وتتبع القيمتان start وend للخيار `align` اتجاه الصفحة.
- الفجوة والحشوة والعرض متماثلة في العربية والإنجليزية. والتسمية الأطول في إحدى اللغتين تنتقل إلى سطر تالٍ داخل خليتها، فاضبط عرض المنطقة الثانوية في مكوّن [تخطيط جانبي](../components/sidebar.md) بالخيار `sidebarWidth` وفق أطول تسمية في اللغتين.

## صفحة مبنية من عناصر التخطيط الأساسية

يضمّن المثال خمسة عناصر أساسية بعضها في بعض. فالحاوية تحدّ العرض وتوسّط الصفحة. والتخطيط الجانبي يضمّ التنقل أولًا والمحتوى الرئيسي ثانيًا. والترتيب العمودي يفصل بين قسمين بفجوة قدرها رمز المسافة 6، وكل قسم منطقة مسمّاة. وللشبكة داخل القسم الثاني عمود واحد، وتصبح ثلاثة أعمدة من الخطوة md.

```html live example=page static differences=container-vue-layout-attributes,sidebar-adapter-layout-attributes,stack-vue-layout-attributes,section-vue-layout-attributes,grid-vue-layout-attributes
<div class="hw-container">
  <div class="hw-sidebar">
    <nav aria-label="أقسام الطلب">
      <ul>
        <li><a href="/requests/2041/details">التفاصيل</a></li>
        <li><a href="/requests/2041/documents">المستندات</a></li>
        <li><a href="/requests/2041/history">السجل</a></li>
      </ul>
    </nav>
    <div class="hw-stack" style="--hw-layout-gap: var(--hw-space-6, 1.5rem)">
      <section class="hw-section" aria-labelledby="request-title">
        <h2 id="request-title">الطلب 2041</h2>
        <p>الطلب قيد الدراسة.</p>
      </section>
      <section class="hw-section" aria-labelledby="stages-title">
        <h2 id="stages-title">المراحل</h2>
        <div class="hw-grid" style="--hw-layout-columns: 1; --hw-layout-columns-md: 3">
          <p>قُدِّم في 4 مارس.</p>
          <p>قيد الدراسة منذ 6 مارس.</p>
          <p>يُتوقع صدور القرار خلال خمسة أيام عمل.</p>
        </div>
      </section>
    </div>
  </div>
</div>
```

```tsx live example=page
<Container>
  <Sidebar>
    <nav aria-label="أقسام الطلب">
      <ul>
        <li><a href="/requests/2041/details">التفاصيل</a></li>
        <li><a href="/requests/2041/documents">المستندات</a></li>
        <li><a href="/requests/2041/history">السجل</a></li>
      </ul>
    </nav>
    <Stack gap={6}>
      <Section aria-labelledby="request-title">
        <h2 id="request-title">الطلب 2041</h2>
        <p>الطلب قيد الدراسة.</p>
      </Section>
      <Section aria-labelledby="stages-title">
        <h2 id="stages-title">المراحل</h2>
        <Grid columns={{ base: 1, md: 3 }}>
          <p>قُدِّم في 4 مارس.</p>
          <p>قيد الدراسة منذ 6 مارس.</p>
          <p>يُتوقع صدور القرار خلال خمسة أيام عمل.</p>
        </Grid>
      </Section>
    </Stack>
  </Sidebar>
</Container>
```

```vue live example=page
<Container>
  <Sidebar>
    <nav aria-label="أقسام الطلب">
      <ul>
        <li><a href="/requests/2041/details">التفاصيل</a></li>
        <li><a href="/requests/2041/documents">المستندات</a></li>
        <li><a href="/requests/2041/history">السجل</a></li>
      </ul>
    </nav>
    <Stack :gap="6">
      <Section aria-labelledby="request-title">
        <h2 id="request-title">الطلب 2041</h2>
        <p>الطلب قيد الدراسة.</p>
      </Section>
      <Section aria-labelledby="stages-title">
        <h2 id="stages-title">المراحل</h2>
        <Grid :columns="{ base: 1, md: 3 }">
          <p>قُدِّم في 4 مارس.</p>
          <p>قيد الدراسة منذ 6 مارس.</p>
          <p>يُتوقع صدور القرار خلال خمسة أيام عمل.</p>
        </Grid>
      </Section>
    </Stack>
  </Sidebar>
</Container>
```

```ts live example=page framework=angular
template: `<hw-container>
  <hw-sidebar>
    <nav hwSidebar aria-label="أقسام الطلب">
      <ul>
        <li><a href="/requests/2041/details">التفاصيل</a></li>
        <li><a href="/requests/2041/documents">المستندات</a></li>
        <li><a href="/requests/2041/history">السجل</a></li>
      </ul>
    </nav>
    <hw-stack [gap]="6">
      <section hwSection aria-labelledby="request-title">
        <h2 id="request-title">الطلب 2041</h2>
        <p>الطلب قيد الدراسة.</p>
      </section>
      <section hwSection aria-labelledby="stages-title">
        <h2 id="stages-title">المراحل</h2>
        <hw-grid [columns]="{ base: 1, md: 3 }">
          <p>قُدِّم في 4 مارس.</p>
          <p>قيد الدراسة منذ 6 مارس.</p>
          <p>يُتوقع صدور القرار خلال خمسة أيام عمل.</p>
        </hw-grid>
      </section>
    </hw-stack>
  </hw-sidebar>
</hw-container>`
```

منطقتا التخطيط الجانبي هما التنقل والترتيب العمودي. وفي صيغة Angular يحمل التنقل الخاصية التي تعيّن المنطقة الثانوية، ويضع المكوّن [تخطيط جانبي](../components/sidebar.md) تلك المنطقة أولًا أيًّا كان ترتيب المصدر. وتتبع الخطوات عرضَ نافذة المتصفح لا عرضَ مربع المثال، فتعرض النافذة الضيقة عمودًا واحدًا والنافذة العريضة ثلاثة أعمدة.

## صف فيه مساحة حرة

يُبقي المكوّن [ترتيب أفقي](../components/inline.md) عناصره الأبناء في صف واحد، وينقلها إلى صف تالٍ عندما يمتلئ الصف. ويأخذ المكوّن [مساحة مرنة](../components/spacer.md) داخله المساحة الحرة في الصف، فيقع العنصر الابن الأخير عند نهاية الصف. وليس للمساحة المرنة محتوى، وهي عنصر زخرفي.

```html live example=row differences=spacer-vue-layout-attributes
<div class="hw-inline">
  <strong>الطلب 2041</strong>
  <div class="hw-spacer" aria-hidden="true"></div>
  <button class="hw-button" type="button" data-variant="secondary" data-size="md">سحب الطلب</button>
</div>
```

```tsx live example=row
<Inline>
  <strong>الطلب 2041</strong>
  <Spacer aria-hidden="true" />
  <Button variant="secondary">سحب الطلب</Button>
</Inline>
```

```vue live example=row
<Inline>
  <strong>الطلب 2041</strong>
  <Spacer aria-hidden="true" />
  <Button variant="secondary">سحب الطلب</Button>
</Inline>
```

```ts live example=row framework=angular
template: `<hw-inline>
  <strong>الطلب 2041</strong>
  <hw-spacer />
  <button hwButton variant="secondary">سحب الطلب</button>
</hw-inline>`
```

وفي العمود لا توجد مساحة حرة تأخذها المساحة المرنة، فيصبح [الحد الأدنى للمسافة](../components/spacer.md#minimum-space) الخاص بها مسافة عمودية بين كتلتين؛ وتقع فجوة العمود على جانبي المساحة المرنة، فتكون المسافة بين الكتلتين الحد الأدنى مضافًا إليه فجوتان. وتسرد صفحة كل مكوّن الخيارات الأخرى، مثل [العرض الممتد](../components/container.md#fluid) للحاوية، و[الحد الأدنى لعرض البند](../components/grid.md#minimum-item-width) في الشبكة، و[الجانب](../components/sidebar.md#side) في التخطيط الجانبي.
