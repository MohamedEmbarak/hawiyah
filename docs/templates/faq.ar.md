---
source:
  summary: 8bc63d7abb41
  example: 77e7e97cbb87
  composition: 1da688210bf8
  platforms-code-reference: 28530589e253
---
# الأسئلة الشائعة

يعرض قالب الأسئلة الشائعة الأسئلة مجمّعة في موضوعات مع إجاباتها في أقسام قابلة للطي، وفوقها حقل بحث. ويصفّي التطبيق الأسئلة ويتولّى كل نص، وتعرض الصفحة حالة فارغة عندما لا يطابق البحثَ أي سؤال.

## مثال

كل حالة أدناه هي الصفحة التي يراها القارئ في لحظة من لحظات البحث في الأسئلة: القائمة كاملة، وعبارة بحث تطابق بعض الأسئلة، وعبارة بحث لا تطابق أي سؤال. وفي الصفحة منطقة `main` واحدة، وعنصر `h1` يسمّي الصفحة، وحقل البحث فوق الأسئلة، ليتمكّن القارئ من تغيير عبارة البحث دون مغادرة الصفحة. ويقع العدد تحت الحقل، وهو فقرة تحمل `role="status"`، تُعلنها التقنيات المساعدة عندما يغيّر التطبيق محتواها في مكانه؛ ولا يُعلَن المحتوى الموجود عند تحميل الصفحة.

### الأسئلة حسب الموضوع

كل موضوع عنصر `h2` أصلي يليه مكوّن Accordion واحد. والسؤال هو مشغِّل القسم، والإجابة محتواه، فلا يفتح القارئ إلا الإجابات التي تعنيه، وتمنح العناوينُ الصفحةَ مخطّطها. ويمكن أن تكون عدة أقسام من الموضوع نفسه مفتوحة في الوقت نفسه، كما في صفحة [Accordion](../components/accordion.md). ويعرض المثال زر البحث دون معالج؛ فإما أن يعالج التطبيق دالة الاستدعاء الخاصة بالبحث في [SearchField](../components/search-field.md)، وإما أن يضع الحقل في نموذج، كما تصف تلك الصفحة؛ وفي vanilla يعالج التطبيق النقر على الزر بنفسه.

```html live example=topics static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>الأسئلة الشائعة</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="topics-query">البحث في الأسئلة</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="topics-query" name="query" type="search" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="مسح البحث" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="بحث"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">5 أسئلة في موضوعين</p>
      <h2>الطلبات</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="who">
          <summary class="hw-accordion-trigger">من يحق له تقديم الطلب</summary>
          <div class="hw-accordion-content">يحق تقديم الطلب لمقدّم الطلب نفسه، أو لمن ينوب عنه بموجب تفويض موقَّع.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="documents">
          <summary class="hw-accordion-trigger">ما المستندات المطلوبة</summary>
          <div class="hw-accordion-content">أرفق نسخة من وثيقة إثبات الهوية ومستندًا واحدًا يثبت العنوان.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="duration">
          <summary class="hw-accordion-trigger">كم تستغرق دراسة الطلب</summary>
          <div class="hw-accordion-content">تستغرق دراسة الطلب خمسة أيام عمل من تاريخ تقديمه.</div>
        </details>
      </div>
      <h2>بياناتك</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="edit">
          <summary class="hw-accordion-trigger">كيفية تصحيح بيان مقدَّم</summary>
          <div class="hw-accordion-content">افتح الطلب من قائمة طلباتك واختر «تعديل» قبل أن تبدأ دراسته.</div>
        </details>
        <details class="hw-accordion-item" data-hw-value="retention">
          <summary class="hw-accordion-trigger">مدة الاحتفاظ بالطلب</summary>
          <div class="hw-accordion-content">يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.</div>
        </details>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" clearLabel="مسح البحث" showSearchButton searchLabel="بحث" />
      <p role="status">5 أسئلة في موضوعين</p>
      <h2>الطلبات</h2>
      <Accordion
        items={[
          { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق تقديم الطلب لمقدّم الطلب نفسه، أو لمن ينوب عنه بموجب تفويض موقَّع.' },
          { value: 'documents', title: 'ما المستندات المطلوبة', content: 'أرفق نسخة من وثيقة إثبات الهوية ومستندًا واحدًا يثبت العنوان.' },
          { value: 'duration', title: 'كم تستغرق دراسة الطلب', content: 'تستغرق دراسة الطلب خمسة أيام عمل من تاريخ تقديمه.' },
        ]}
      />
      <h2>بياناتك</h2>
      <Accordion
        items={[
          { value: 'edit', title: 'كيفية تصحيح بيان مقدَّم', content: 'افتح الطلب من قائمة طلباتك واختر «تعديل» قبل أن تبدأ دراسته.' },
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=topics
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" clear-label="مسح البحث" show-search-button search-label="بحث" />
      <p role="status">5 أسئلة في موضوعين</p>
      <h2>الطلبات</h2>
      <Accordion
        :items="[
          { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق تقديم الطلب لمقدّم الطلب نفسه، أو لمن ينوب عنه بموجب تفويض موقَّع.' },
          { value: 'documents', title: 'ما المستندات المطلوبة', content: 'أرفق نسخة من وثيقة إثبات الهوية ومستندًا واحدًا يثبت العنوان.' },
          { value: 'duration', title: 'كم تستغرق دراسة الطلب', content: 'تستغرق دراسة الطلب خمسة أيام عمل من تاريخ تقديمه.' },
        ]"
      />
      <h2>بياناتك</h2>
      <Accordion
        :items="[
          { value: 'edit', title: 'كيفية تصحيح بيان مقدَّم', content: 'افتح الطلب من قائمة طلباتك واختر «تعديل» قبل أن تبدأ دراسته.' },
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]"
      />
    </Stack>
  </Container>
</main>
```

```ts live example=topics framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="الأسئلة الشائعة" />
      <hw-search-field label="البحث في الأسئلة" name="query" clearLabel="مسح البحث" [showSearchButton]="true" searchLabel="بحث" />
      <p role="status">5 أسئلة في موضوعين</p>
      <h2>الطلبات</h2>
      <hw-accordion
        [items]="[
          { value: 'who', title: 'من يحق له تقديم الطلب', content: 'يحق تقديم الطلب لمقدّم الطلب نفسه، أو لمن ينوب عنه بموجب تفويض موقَّع.' },
          { value: 'documents', title: 'ما المستندات المطلوبة', content: 'أرفق نسخة من وثيقة إثبات الهوية ومستندًا واحدًا يثبت العنوان.' },
          { value: 'duration', title: 'كم تستغرق دراسة الطلب', content: 'تستغرق دراسة الطلب خمسة أيام عمل من تاريخ تقديمه.' },
        ]"
      />
      <h2>بياناتك</h2>
      <hw-accordion
        [items]="[
          { value: 'edit', title: 'كيفية تصحيح بيان مقدَّم', content: 'افتح الطلب من قائمة طلباتك واختر «تعديل» قبل أن تبدأ دراسته.' },
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]"
      />
    </hw-stack>
  </hw-container>
</main>`
```

### الأسئلة المطابقة

عندما تطابق عبارة البحث بعض الأسئلة، يحتفظ الحقل بالعبارة، ويذكرها العدد، ولا تبقى في الأقسام القابلة للطي إلا الأسئلة المطابقة. ولا يُعرض موضوع ليس فيه سؤال مطابق، فيغيب عنصر `h2` الخاص به أيضًا. ويقرّر التطبيق الأسئلة المطابقة ويحدّث العدد؛ ويعرض المثال نتيجة عبارة البحث «الاحتفاظ».

```html live example=filtered static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>الأسئلة الشائعة</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="filtered-query">البحث في الأسئلة</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="filtered-query" name="query" type="search" value="الاحتفاظ" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="مسح البحث" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="بحث"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">سؤال واحد للبحث عن الاحتفاظ</p>
      <h2>بياناتك</h2>
      <div class="hw-accordion" data-hw="accordion">
        <details class="hw-accordion-item" data-hw-value="retention">
          <summary class="hw-accordion-trigger">مدة الاحتفاظ بالطلب</summary>
          <div class="hw-accordion-content">يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.</div>
        </details>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=filtered
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" defaultValue="الاحتفاظ" clearLabel="مسح البحث" showSearchButton searchLabel="بحث" />
      <p role="status">سؤال واحد للبحث عن الاحتفاظ</p>
      <h2>بياناتك</h2>
      <Accordion
        items={[
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=filtered
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" default-value="الاحتفاظ" clear-label="مسح البحث" show-search-button search-label="بحث" />
      <p role="status">سؤال واحد للبحث عن الاحتفاظ</p>
      <h2>بياناتك</h2>
      <Accordion
        :items="[
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]"
      />
    </Stack>
  </Container>
</main>
```

```ts live example=filtered framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="الأسئلة الشائعة" />
      <hw-search-field label="البحث في الأسئلة" name="query" value="الاحتفاظ" clearLabel="مسح البحث" [showSearchButton]="true" searchLabel="بحث" />
      <p role="status">سؤال واحد للبحث عن الاحتفاظ</p>
      <h2>بياناتك</h2>
      <hw-accordion
        [items]="[
          { value: 'retention', title: 'مدة الاحتفاظ بالطلب', content: 'يُحتفظ بالطلب طوال المدة التي تذكرها الخدمة في صفحتها.' },
        ]"
      />
    </hw-stack>
  </hw-container>
</main>`
```

### لا يوجد سؤال مطابق

الحالة الفارغة حالة مستقلة من حالات الصفحة. ويحتفظ حقل البحث بعبارة البحث التي لم تطابق شيئًا، ليتمكّن القارئ من تصحيحها، ويذكر العدد أنه لا يوجد سؤال مطابق، وتذكر الحالة الفارغة الخطوة التالية. ولا تُعرض الموضوعات ولا أقسامها القابلة للطي؛ ويحفظ عنصر `h2` أصلي باسم «الأسئلة» تسلسل العناوين دون انقطاع، لأن عنوان [EmptyState](../components/empty-state.md) يُعرض في عنصر عنوان من المستوى الثالث. ويُعرض إجراء الحالة الفارغة دون معالج؛ فيعالجه التطبيق بمسح عبارة البحث وعرض جميع الأسئلة من جديد. ولكي يمسح الإجراء الحقل، يكون الحقل متحكَّمًا فيه كما تصف صفحة SearchField؛ ولا يضبط المثال عبارة البحث إلا قيمةً ابتدائية.

```html live example=empty static differences=container-vue-layout-attributes,stack-vue-layout-attributes,search-field-adapter-markup frame
<main>
  <div class="hw-container">
    <div class="hw-stack">
      <header class="hw-page-header">
        <div class="hw-page-header-main">
          <div><h1>الأسئلة الشائعة</h1></div>
        </div>
      </header>
      <div class="hw-field hw-search-field" data-hw="search-field">
        <label class="hw-label" for="empty-query">البحث في الأسئلة</label>
        <div class="hw-input-group">
          <div class="hw-search-control">
            <input class="hw-input" id="empty-query" name="query" type="search" value="استرداد الرسوم" data-hw-search-input>
            <button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="مسح البحث" data-hw-search-clear></button>
          </div>
          <button class="hw-button hw-search-submit" type="button" data-variant="primary" data-size="md" aria-label="بحث"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>
        </div>
      </div>
      <p role="status">0 سؤال للبحث عن استرداد الرسوم</p>
      <h2>الأسئلة</h2>
      <div class="hw-empty">
        <span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span>
        <h3>لا يوجد سؤال مطابق</h3>
        <p>لا يتضمّن أي سؤال الكلمات التي أدخلتها. تحقّق من الإملاء، أو ابحث بكلمات أقل، أو اعرض جميع الأسئلة.</p>
        <button class="hw-button" type="button" data-variant="secondary" data-size="md">عرض جميع الأسئلة</button>
      </div>
    </div>
  </div>
</main>
```

```tsx live example=empty
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" defaultValue="استرداد الرسوم" clearLabel="مسح البحث" showSearchButton searchLabel="بحث" />
      <p role="status">0 سؤال للبحث عن استرداد الرسوم</p>
      <h2>الأسئلة</h2>
      <EmptyState
        title="لا يوجد سؤال مطابق"
        description="لا يتضمّن أي سؤال الكلمات التي أدخلتها. تحقّق من الإملاء، أو ابحث بكلمات أقل، أو اعرض جميع الأسئلة."
        icon={<span className="hw-icon" data-icon="search-01" />}
        action={<Button variant="secondary">عرض جميع الأسئلة</Button>}
      />
    </Stack>
  </Container>
</main>
```

```vue live example=empty
<main>
  <Container>
    <Stack>
      <PageHeader title="الأسئلة الشائعة" />
      <SearchField label="البحث في الأسئلة" name="query" default-value="استرداد الرسوم" clear-label="مسح البحث" show-search-button search-label="بحث" />
      <p role="status">0 سؤال للبحث عن استرداد الرسوم</p>
      <h2>الأسئلة</h2>
      <EmptyState
        title="لا يوجد سؤال مطابق"
        description="لا يتضمّن أي سؤال الكلمات التي أدخلتها. تحقّق من الإملاء، أو ابحث بكلمات أقل، أو اعرض جميع الأسئلة."
      >
        <template #icon><span class="hw-icon" data-icon="search-01"></span></template>
        <template #action><Button variant="secondary">عرض جميع الأسئلة</Button></template>
      </EmptyState>
    </Stack>
  </Container>
</main>
```

```ts live example=empty framework=angular
template: `<main>
  <hw-container>
    <hw-stack>
      <hw-page-header title="الأسئلة الشائعة" />
      <hw-search-field label="البحث في الأسئلة" name="query" value="استرداد الرسوم" clearLabel="مسح البحث" [showSearchButton]="true" searchLabel="بحث" />
      <p role="status">0 سؤال للبحث عن استرداد الرسوم</p>
      <h2>الأسئلة</h2>
      <hw-empty-state
        title="لا يوجد سؤال مطابق"
        description="لا يتضمّن أي سؤال الكلمات التي أدخلتها. تحقّق من الإملاء، أو ابحث بكلمات أقل، أو اعرض جميع الأسئلة."
      >
        <span hwEmptyIcon class="hw-icon" data-icon="search-01"></span>
        <button hwButton hwEmptyAction variant="secondary">عرض جميع الأسئلة</button>
      </hw-empty-state>
    </hw-stack>
  </hw-container>
</main>`
```

## المكوّنات المستخدمة

يتألف القالب من المكوّنات الآتية، ولكل منها صفحته.

- [PageHeader](../components/page-header.md) يسمّي الصفحة بعنصر `h1`.
- [SearchField](../components/search-field.md) يحتفظ بعبارة البحث ويُبلغ عنها؛ ويصفّي التطبيق الأسئلة.
- [Accordion](../components/accordion.md) يعرض أسئلة موضوع واحد، ولكل سؤال إجابته خلف مشغِّل.
- [EmptyState](../components/empty-state.md) هو حالة البحث الذي لا يطابق أي سؤال.
- [Button](../components/button.md) هو إجراء الحالة الفارغة.
- [Container](../components/container.md) يحدّ عرض محتوى الصفحة.
- [Stack](../components/stack.md) يضع أجزاء الصفحة في عمود واحد.

لا يتضمّن الإصدار 0.3.0 مكوّنًا لقائمة أسئلة مجمّعة في موضوعات، ولا لعدد الأسئلة المطابقة، ولا لتصفية الأسئلة حسب الموضوع. ويكتب القالب عناوين الموضوعات والعدد بالعنصرين الأصليين `h2` و`p`، ولا يصفّي شيئًا: فالتطبيق يقرّر الأسئلة التي يضمّها كل مكوّن Accordion ويحدّث العدد. ولا تتضمّن الحزم مكوّنًا يُعلن تغيّر العدد.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تُدرج [ملاحظات المرجع](../dga-reference.md) الأسئلة الشائعة بين الملفات التي فُحصت من ملفات كود المنصات المزوَّدة، ويسجّل [جرد المصادر](../dga-source-inventory.md) الملف المزوَّد بحجمه وبصمته ووقت تصديره. وتذكر الملاحظات أن 2026-10-29 تاريخ التصدير وليس رقم إصدار، وأنه لا يثبت أن الملفات المزوَّدة هي أحدث الإرشادات. وهي تسجّل الملف المزوَّد دون محتواه، لذلك لا يُربط تركيب هذا القالب به.
- تربط [ملاحظات الأقسام القابلة للطي](../nic-accordion.md) المسافات والألوان وتوقيت العلامة في ورقة أنماط الأقسام القابلة للطي المزوَّدة بترميز الإظهار والإخفاء الأصلي، وتصف [ملاحظات الحركة](../accordion-motion.md) تحريك الارتفاع وسلوك تقليل الحركة.
- تصف [ملاحظات البحث](../nic-search.md) حقل البحث وإجراء المسح فيه، وتسجّل أن البحث وأحداث النموذج تبقى من مسؤولية التطبيق. وتُدرج [ملاحظات التغطية](../coverage.md) المكوّن EmptyState بين مكوّنات العرض.
