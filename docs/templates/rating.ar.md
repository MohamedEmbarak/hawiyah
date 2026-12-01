---
source:
  summary: 1dc52bc14bc5
  example: eee814a68c14
  composition: b876d9fff1f2
  platforms-code-reference: 75ef146cbd3a
---
# تقييم الخدمة

يجمع قالب تقييم الخدمة تقييمًا للخدمة بالنجوم وتعليقًا اختياريًا، ويُعرض فارغًا، ومع خطأ في التحقق، وبعد الإرسال. ويوفّر التطبيق كل النصوص، ويقرّر ما يحفظه.

## مثال

كل حالة أدناه هي الصفحة التي يراها القارئ في لحظة واحدة. وتسمّي ترويسةُ الصفحة الصفحةَ، وتذكر ما يستطيع القارئ فعله. والتقييم مجموعة من أزرار الاختيار الأصلية لها عنوان ظاهر، فيكون للاختيار اسم نصي ويمكن الوصول إليه من لوحة المفاتيح دون برنامج نصي. ويلي التعليقُ التقييمَ، وهو اختياري، فلا يحمل علامة الحقل المطلوب. ويقع إجراء الإرسال في نهاية النموذج. ويحمل النموذج الخاصية novalidate، فيتولى التطبيق التحقق من التقييم ويكتب الرسالة بنفسه؛ ومن دونها يعرض المتصفح رسالته الخاصة. ويكتب التطبيق كل نص بلغة الصفحة، والقيم متخيَّلة.

### التقييم الفارغ

لم تُختر أي نجمة، والتعليق فارغ. والتقييم مطلوب، ويعرض علامة واحدة بعد عنوانه. ولا تشرح الصفحة العلامة في جملة: فالحقل المطلوب واحد، والتعليق الاختياري يذكر ذلك في تسميته. ويملأ اختيار نجمة كل النجوم حتى تلك النجمة، ولا تحمل المجموعة إلا قيمة واحدة في كل مرة.

```html live example=rest static differences=rating-adapter-markup,rating-angular-radio-names,textarea-adapter-attributes,stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>قيّم هذه الخدمة</h1><p>أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <fieldset class="hw-field hw-rating" data-hw="rating">
        <legend class="hw-label">كيف كانت تجربتك مع الخدمة؟<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
        <label><input type="radio" name="rest-rating" value="1" aria-label="1 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="2" aria-label="2 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="3" aria-label="3 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="4" aria-label="4 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="rest-rating" value="5" aria-label="5 من 5" required><span aria-hidden="true">★</span></label>
      </fieldset>
      <div class="hw-field">
        <label class="hw-label" for="rest-comment" id="rest-comment-label">التعليق (اختياري)</label>
        <textarea class="hw-textarea" id="rest-comment" name="comment" aria-describedby="rest-comment-hint"></textarea>
        <p class="hw-hint" id="rest-comment-hint">اذكر سبب اختيارك. ولا تكتب بيانات شخصية.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">إرسال التقييم</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=rest
<Stack>
  <PageHeader
    title="قيّم هذه الخدمة"
    description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها."
  />
  <form noValidate>
    <Stack>
      <Rating label="كيف كانت تجربتك مع الخدمة؟" name="rest-rating" required getRatingLabel={(value, max) => value + ' من ' + max} />
      <Textarea id="rest-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <Inline>
        <Button variant="primary" type="submit">إرسال التقييم</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=rest
<Stack>
  <PageHeader title="قيّم هذه الخدمة" description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها." />
  <form novalidate>
    <Stack>
      <Rating label="كيف كانت تجربتك مع الخدمة؟" name="rest-rating" required :get-rating-label="(value, max) => value + ' من ' + max" />
      <Textarea id="rest-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <Inline>
        <Button variant="primary" type="submit">إرسال التقييم</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=rest framework=angular
template: `<hw-stack>
  <hw-page-header title="قيّم هذه الخدمة" description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها." />
  <form novalidate>
    <hw-stack>
      <hw-rating label="كيف كانت تجربتك مع الخدمة؟" name="rest-rating" [required]="true" [getRatingLabel]="(value, max) => value + ' من ' + max" />
      <hw-textarea controlId="rest-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">إرسال التقييم</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### خطأ في التحقق

أرسل القارئ النموذج دون أن يختار نجمة. فيعرض التطبيق الرسالة بعد النجوم، ويميّز المجموعة بالخاصية `aria-invalid="true"`، ويصفها بالرسالة. وتذكر الرسالة ما يجب على القارئ فعله. وبعد الإرسال الذي لم ينجح ينقل التطبيق التركيز إلى مجموعة التقييم، إلى زر الاختيار الأول فيها، لأن المتصفح يُبقي التركيز على زر الإرسال عندما يحمل النموذج الخاصية novalidate. والترميز ثابت: لا يتضمّن برنامجًا نصيًا ولا يتحقق من القيم.

```html live example=errors static differences=rating-adapter-markup,rating-angular-radio-names,rating-react-error-height,textarea-adapter-attributes,stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>قيّم هذه الخدمة</h1><p>أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها.</p></div>
    </div>
  </header>
  <form novalidate>
    <div class="hw-stack">
      <fieldset class="hw-field hw-rating" data-hw="rating" aria-describedby="errors-rating-error" aria-invalid="true">
        <legend class="hw-label">كيف كانت تجربتك مع الخدمة؟<span class="hw-required-marker" aria-hidden="true"> *</span></legend>
        <label><input type="radio" name="errors-rating" value="1" aria-label="1 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="2" aria-label="2 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="3" aria-label="3 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="4" aria-label="4 من 5" required><span aria-hidden="true">★</span></label>
        <label><input type="radio" name="errors-rating" value="5" aria-label="5 من 5" required><span aria-hidden="true">★</span></label>
        <p class="hw-error" id="errors-rating-error">اختر تقييمًا من 1 إلى 5 قبل إرسال النموذج.</p>
      </fieldset>
      <div class="hw-field">
        <label class="hw-label" for="errors-comment" id="errors-comment-label">التعليق (اختياري)</label>
        <textarea class="hw-textarea" id="errors-comment" name="comment" aria-describedby="errors-comment-hint"></textarea>
        <p class="hw-hint" id="errors-comment-hint">اذكر سبب اختيارك. ولا تكتب بيانات شخصية.</p>
      </div>
      <div class="hw-inline">
        <button class="hw-button" type="submit" data-variant="primary" data-size="md">إرسال التقييم</button>
      </div>
    </div>
  </form>
</div>
```

```tsx live example=errors
<Stack>
  <PageHeader
    title="قيّم هذه الخدمة"
    description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها."
  />
  <form noValidate>
    <Stack>
      <Rating label="كيف كانت تجربتك مع الخدمة؟" name="errors-rating" required getRatingLabel={(value, max) => value + ' من ' + max} error="اختر تقييمًا من 1 إلى 5 قبل إرسال النموذج." />
      <Textarea id="errors-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <Inline>
        <Button variant="primary" type="submit">إرسال التقييم</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```vue live example=errors
<Stack>
  <PageHeader title="قيّم هذه الخدمة" description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها." />
  <form novalidate>
    <Stack>
      <Rating label="كيف كانت تجربتك مع الخدمة؟" name="errors-rating" required :get-rating-label="(value, max) => value + ' من ' + max" error="اختر تقييمًا من 1 إلى 5 قبل إرسال النموذج." />
      <Textarea id="errors-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <Inline>
        <Button variant="primary" type="submit">إرسال التقييم</Button>
      </Inline>
    </Stack>
  </form>
</Stack>
```

```ts live example=errors framework=angular
template: `<hw-stack>
  <hw-page-header title="قيّم هذه الخدمة" description="أخبرنا عن تجربتك مع الخدمة التي استخدمتها. وتساعد إجابتك فريق الخدمة على تحسينها." />
  <form novalidate>
    <hw-stack>
      <hw-rating label="كيف كانت تجربتك مع الخدمة؟" name="errors-rating" [required]="true" [getRatingLabel]="(value, max) => value + ' من ' + max" error="اختر تقييمًا من 1 إلى 5 قبل إرسال النموذج." />
      <hw-textarea controlId="errors-comment" label="التعليق (اختياري)" name="comment" hint="اذكر سبب اختيارك. ولا تكتب بيانات شخصية." />
      <hw-inline>
        <button hwButton variant="primary" type="submit">إرسال التقييم</button>
      </hw-inline>
    </hw-stack>
  </form>
</hw-stack>`
```

### التأكيد بعد الإرسال

حفظ التطبيق التقييم، ويعرض تأكيدًا في مكان النموذج. والتأكيد تنبيه بلون النجاح له عنوان وجملة واحدة، ويذكر فيه التطبيق ما يحدث بعد ذلك. ويحمل التنبيه بلون النجاح الخاصية `role="status"` افتراضيًا. ولا يُعلَن دائمًا عن منطقة حالة تظهر مع محتواها في اللحظة نفسها، لذلك ينقل التطبيق الذي يعرض التأكيد بعد الإرسال دون تحميل صفحة جديدة التركيزَ إليه أيضًا: فيضيف إلى العنصر الذي يتلقى التركيز الخاصية `tabindex` بالقيمة -1، لأن التنبيه وعنوان الصفحة لا يقبلان التركيز.

```html live example=thanks static differences=stack-vue-layout-attributes,page-header-angular-actions-region frame
<div class="hw-stack">
  <header class="hw-page-header">
    <div class="hw-page-header-main">
      <div><h1>قيّم هذه الخدمة</h1></div>
    </div>
  </header>
  <div class="hw-alert" data-tone="success" role="status">
    <div class="hw-alert-content"><strong>شكرًا لك على تقييمك.</strong><p>يطّلع فريق الخدمة على كل تقييم وتعليق عند مراجعته للخدمة.</p></div>
  </div>
  <a class="hw-link" href="/services/example">العودة إلى الخدمة</a>
</div>
```

```tsx live example=thanks
<Stack>
  <PageHeader title="قيّم هذه الخدمة" />
  <Alert tone="success" title="شكرًا لك على تقييمك.">
    <p>يطّلع فريق الخدمة على كل تقييم وتعليق عند مراجعته للخدمة.</p>
  </Alert>
  <Link href="/services/example">العودة إلى الخدمة</Link>
</Stack>
```

```vue live example=thanks
<Stack>
  <PageHeader title="قيّم هذه الخدمة" />
  <Alert tone="success" title="شكرًا لك على تقييمك.">
    <p>يطّلع فريق الخدمة على كل تقييم وتعليق عند مراجعته للخدمة.</p>
  </Alert>
  <Link href="/services/example">العودة إلى الخدمة</Link>
</Stack>
```

```ts live example=thanks framework=angular
template: `<hw-stack>
  <hw-page-header title="قيّم هذه الخدمة" />
  <hw-alert tone="success" title="شكرًا لك على تقييمك.">
    <p>يطّلع فريق الخدمة على كل تقييم وتعليق عند مراجعته للخدمة.</p>
  </hw-alert>
  <a hwLink href="/services/example">العودة إلى الخدمة</a>
</hw-stack>`
```

## المكوّنات المستخدمة

- [عنوان الصفحة](../components/page-header.md) يسمّي الصفحة ويذكر ما يستطيع القارئ فعله. والعنوان هو العنصر `h1` في الصفحة.
- [الترتيب العمودي](../components/stack.md) يُبقي الحقلين والإجراء والتأكيد في عمود واحد، بمسافة واحدة بينها. ويقع العنصر `form` بين ترتيبين عموديين: يضمّ الخارجي منهما الترويسة والنموذج، ويضمّ الداخلي الحقلين والإجراء.
- [التقييم](../components/rating.md) يجمع عددًا صحيحًا من النجوم. ويكتب التطبيق عنوان المجموعة والاسم الميسّر لكل نجمة، الذي يأخذه [التقييم](../components/rating.md) من `getRatingLabel`، ورسالة الحالة الثانية، التي يأخذها من `error`.
- [المساحة النصية](../components/textarea.md) تجمع التعليق الاختياري. ويخبر نصها الإرشادي القارئ بما يكتبه وبما يتجنّب كتابته.
- [الترتيب الأفقي](../components/inline.md) يضع إجراء الإرسال في النموذج في صف واحد.
- [الزر](../components/button.md) هو إجراء الإرسال الأساسي في النموذج. ويتولى التطبيق تنفيذ ما يترتّب عليه.
- [الرابط](../components/link.md) يقود من التأكيد إلى الخدمة، لأن الانتقال إلى صفحة أخرى رابط وليس زرًا.
- [التنبيه](../components/alert.md) يحمل التأكيد بعد الإرسال، بلون النجاح، مع عنوان وجملة واحدة.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر القالب؛ وأدلة كل مكوّن في صفحته.

### المصادر

- تربط [ملاحظات التقييم](../nic-rating.md) حجم النجمة والفجوة والألوان في ورقة أنماط كود المنصات المزوَّدة بالمكوّن Rating، وتذكر أن الملفات المزوَّدة لا تحدّد خطوات الاختيار ولا التجميع في الخادم ولا الإرسال، لذلك يُبقي Rating مجموعة أزرار اختيار أصلية، ويتولى التطبيق الإرسال.
- تصف [ملاحظات التحقق من الإدخال](../input-validation-colors.md) الخط السفلي للحقل في العناصر `input` و`textarea` و`select`، وتذكر أن التطبيق يوفّر خطأً صريحًا بعد أن يتحقق من القيم. ولا تتناول الملاحظات المكوّن Rating؛ ولا تطبّق الحالة الثانية منها إلا هذه القاعدة.
- تُدرج [ملاحظات التغطية](../coverage.md) المكوّن Rating بين عناصر التحكم الإضافية، وتربط حالة التحديد في زر الاختيار بالمكوّن Rating، وعنصر الإرسال بالمكوّن Button من النوع submit. ولا تسجّل الملاحظات تطابقًا بين هذا القالب وقالب من ملفات كود المنصات المزوَّدة. ويُدرج [سجل المرجع](../dga-reference.md) قالبًا باسم Rating Section بين الملفات المزوَّدة، ولا يسجّل الدليل أي مقارنة بين هذه الصفحة وذلك القالب.
