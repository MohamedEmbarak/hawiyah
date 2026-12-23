---
source:
  summary: 19203031ece8
  example: eb66e2378967
  variants-and-states: 3558cac4fce9
  api: d19a8fa1050a
  accessibility: b2379fe0cee1
  rtl-and-localisation: b641aa0edb75
  platforms-code-reference: 98629843943a
---
# رفع ملف

يعرض مكوّن رفع الملف عنصر إدخال ملف أصليًا داخل حقل، مع تسمية ظاهرة، ومع نص إرشادي ورسالة خطأ عندما يوفّرهما التطبيق. ولا يتيح إلا اختيار ملفات محلية؛ فالنقل والتحقق في الخادم والتقدّم من مسؤولية التطبيق، ويعرض FileUploadList حالة كل ملف كما يبلّغ عنها التطبيق.

## مثال

للحقل تسمية ظاهرة تبيّن المستند المطلوب. ويذكر النص الإرشادي الأنواع المقبولة والحد الأقصى للحجم، ويرتبط بعنصر الإدخال. واختيار الملف لا يرسله.

```html live example=basic static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="basic-document" id="basic-document-label">المستند الداعم</label>
  <input class="hw-input" id="basic-document" name="document" type="file" accept=".pdf,.jpg,.png" aria-describedby="basic-document-hint">
  <p class="hw-hint" id="basic-document-hint">أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت.</p>
</div>
```

```tsx live example=basic
<FileUpload label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />
```

```vue live example=basic
<FileUpload label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />
```

```ts live example=basic framework=angular
template: `<hw-file-upload label="المستند الداعم" name="document" accept=".pdf,.jpg,.png" hint="أرفق ملفًا بصيغة PDF أو JPG أو PNG لا يزيد حجمه على 2 ميغابايت." />`
```

## الأشكال والحالات

### حقل مطلوب

يعرض الحقل المطلوب علامة واحدة بعد تسميته، ويحتفظ بالخاصية الأصلية `required`، فيطبّق المتصفح تحققه الخاص من قيود الإدخال عند الإرسال.

```html live example=required static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="required-document" id="required-document-label">وثيقة إثبات الهوية<span class="hw-required-marker" aria-hidden="true"> *</span></label>
  <input class="hw-input" id="required-document" name="identity" type="file" required>
</div>
```

```tsx live example=required
<FileUpload label="وثيقة إثبات الهوية" name="identity" required />
```

```vue live example=required
<FileUpload label="وثيقة إثبات الهوية" name="identity" required />
```

```ts live example=required framework=angular
template: `<hw-file-upload label="وثيقة إثبات الهوية" name="identity" [required]="true" />`
```

### حقل فيه خطأ

يظهر الخطأ في فقرة بعد عنصر الإدخال، ويحمل عنصر الإدخال الخاصية `aria-invalid="true"`، وتصفه الرسالة. وتذكر الرسالة ما الخطأ وكيف يُصحَّح.

```html live example=error static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="error-document" id="error-document-label">المستند الداعم</label>
  <input class="hw-input" id="error-document" name="document" type="file" aria-invalid="true" aria-describedby="error-document-error">
  <p class="hw-error" id="error-document-error">أرفق المستند الداعم قبل تقديم الطلب.</p>
</div>
```

```tsx live example=error
<FileUpload label="المستند الداعم" name="document" error="أرفق المستند الداعم قبل تقديم الطلب." />
```

```vue live example=error
<FileUpload label="المستند الداعم" name="document" error="أرفق المستند الداعم قبل تقديم الطلب." />
```

```ts live example=error framework=angular
template: `<hw-file-upload label="المستند الداعم" name="document" error="أرفق المستند الداعم قبل تقديم الطلب." />`
```

### حقل معطَّل

يستخدم الحقل المعطَّل الخاصية الأصلية `disabled`.

```html live example=disabled static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="disabled-document" id="disabled-document-label">المستند الداعم</label>
  <input class="hw-input" id="disabled-document" name="document" type="file" disabled>
</div>
```

```tsx live example=disabled
<FileUpload label="المستند الداعم" name="document" disabled />
```

```vue live example=disabled
<FileUpload label="المستند الداعم" name="document" disabled />
```

```ts live example=disabled framework=angular
template: `<hw-file-upload label="المستند الداعم" name="document" [disabled]="true" />`
```

### قائمة الملفات

يعرض FileUploadList صفًّا واحدًا لكل ملف يمرّره التطبيق: الاسم والحالة. ويُخفى بصريًا نص الحالة في الصف المحدَّد أو المكتمل الذي ليس له `message`، ويعرض الصف المكتمل علامة صح بدلًا منه؛ ويبقى ذلك النص متاحًا للتقنيات المساعدة. وتبقى `message` ونص الحالة في صف الخطأ وتقدّم الملف الجاري رفعه ظاهرةً تحت الاسم. وللصف الذي حالته الرفع الجاري شريط تقدّم أيضًا، له اسم ميسّر خاص به. وتوضع القائمة بعد عنصر الإدخال داخل الحقل. ولا ترفع القائمة الملفات ولا تزيلها. ويتولّى التطبيق الملفات، ويحدّث حالتها، ويزيل الملف عندما تطلب القائمة ذلك؛ ويحدّث أيضًا الملفات المحدَّدة لديه وقائمة الملفات الأصلية في عنصر الإدخال عندما تدخل تلك الملفات في إرسال النموذج، لأن إزالة الصف لا تزيل الملف من عنصر الإدخال.

لا يوجد الزر إلا ما دام التطبيق يعالجه. فللصف زر إزالة ما دامت `onRemove` مُمرَّرة في React، وما دام المستمع المقابل لها مربوطًا في Vue (ويُكتب @remove)، وما دام `(removed)` مربوطًا في Angular. وللملف الذي تعذّر رفعه زر يبدأ رفعه من جديد بالقاعدة نفسها: `onRetry` في React، و@retry في Vue، و`(retried)` في Angular. ويبلّغ كل منها عن معرّف الملف. ولا تفعل معالجات الأمثلة شيئًا: يكتب التطبيق المعالج الذي يزيل الملف أو يرسله من جديد.

للملف الحقول `id` و`name` و`status`، وقيمة `status` هي `selected` أو `uploading` أو `complete` أو `error`. وله اختياريًا الحقل `message` الذي يحلّ محلّ نص الحالة، والحقل `size` الذي يكتبه التطبيق مع وحدته، والحقل `href` الذي يجعل الاسم رابطًا إلى الملف المحفوظ، والحقل `progress`، وهو رقم من 0 إلى 100 للملف الجاري رفعه، والحقل `removable`، وتُكتب قيمته false لترك صف واحد دون زر إزالة. وتسمّي `label` القائمة. ونصوص الحالات هي `selectedLabel` و`uploadingLabel` و`completeLabel` و`errorLabel`، ولا يلزم كل منها إلا ما دام لملف دون `message` تلك الحالة. وترسم ورقة الأنماط زر الإزالة أيقونةَ إلغاء، وتخفي نصه `removeLabel`، فتسمّيه `getRemoveLabel`. وفي `getRemoveLabel` و`getRetryLabel` و`getProgressLabel` يحلّ اسم الملف محلّ `{name}` في السلسلة النصية، وتتلقّاه الدالة. وليس في المكوّن نص مدمج.

```html live example=list static differences=file-upload-adapter-labelledby
<div class="hw-field hw-upload">
  <label class="hw-label" for="list-documents" id="list-documents-label">المستندات الداعمة</label>
  <input class="hw-input" id="list-documents" name="documents" type="file" multiple>
  <div class="hw-file-upload-list" data-hw="file-upload-list">
    <ul class="hw-upload-list" role="list" aria-label="الملفات المختارة" tabindex="-1">
      <li class="hw-upload-item" data-hw-file="a" data-status="complete"><span class="hw-upload-name"><bdi>بطاقة الهوية.pdf</bdi></span><span class="hw-upload-status">تم الإرسال</span><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="إزالة بطاقة الهوية.pdf">إزالة</button></li>
      <li class="hw-upload-item" data-hw-file="b" data-status="selected"><span class="hw-upload-name"><bdi>إثبات العنوان.pdf</bdi></span><span class="hw-upload-status">جاهز للإرسال</span><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="إزالة إثبات العنوان.pdf">إزالة</button></li>
      <li class="hw-upload-item" data-hw-file="c" data-status="error" data-message="true"><span class="hw-upload-name"><bdi>الصورة الشخصية.jpg</bdi></span><span class="hw-upload-status">حجم الملف أكبر من 2 ميغابايت.</span><button type="button" class="hw-button hw-upload-retry" data-variant="ghost" data-size="sm" data-hw-retry aria-label="إعادة إرسال الصورة الشخصية.jpg">إعادة المحاولة</button><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove aria-label="إزالة الصورة الشخصية.jpg">إزالة</button></li>
    </ul>
  </div>
</div>
```

```tsx live example=list
<FileUpload label="المستندات الداعمة" name="documents" multiple>
  <FileUploadList
    label="الملفات المختارة"
    files={[
      { id: 'a', name: 'بطاقة الهوية.pdf', status: 'complete' },
      { id: 'b', name: 'إثبات العنوان.pdf', status: 'selected' },
      { id: 'c', name: 'الصورة الشخصية.jpg', status: 'error', message: 'حجم الملف أكبر من 2 ميغابايت.' },
    ]}
    selectedLabel="جاهز للإرسال"
    completeLabel="تم الإرسال"
    removeLabel="إزالة"
    getRemoveLabel="إزالة {name}"
    retryLabel="إعادة المحاولة"
    getRetryLabel="إعادة إرسال {name}"
    onRemove={() => undefined}
    onRetry={() => undefined}
  />
</FileUpload>
```

```vue live example=list
<FileUpload label="المستندات الداعمة" name="documents" multiple>
  <FileUploadList
    label="الملفات المختارة"
    :files="[
      { id: 'a', name: 'بطاقة الهوية.pdf', status: 'complete' },
      { id: 'b', name: 'إثبات العنوان.pdf', status: 'selected' },
      { id: 'c', name: 'الصورة الشخصية.jpg', status: 'error', message: 'حجم الملف أكبر من 2 ميغابايت.' },
    ]"
    selected-label="جاهز للإرسال"
    complete-label="تم الإرسال"
    remove-label="إزالة"
    get-remove-label="إزالة {name}"
    retry-label="إعادة المحاولة"
    get-retry-label="إعادة إرسال {name}"
    @remove="() => undefined"
    @retry="() => undefined"
  />
</FileUpload>
```

```ts live example=list framework=angular
import { Component } from '@angular/core';
import { HwFileUploadComponent, HwFileUploadListComponent } from '@hawiyah/angular';

@Component({
  selector: 'app-list-example',
  imports: [HwFileUploadComponent, HwFileUploadListComponent],
  template: `<hw-file-upload label="المستندات الداعمة" name="documents" [multiple]="true">
    <hw-file-upload-list
      label="الملفات المختارة"
      [files]="files"
      selectedLabel="جاهز للإرسال"
      completeLabel="تم الإرسال"
      removeLabel="إزالة"
      getRemoveLabel="إزالة {name}"
      retryLabel="إعادة المحاولة"
      getRetryLabel="إعادة إرسال {name}"
      (removed)="null"
      (retried)="null"
    />
  </hw-file-upload>`,
})
export class ListExample {
  files = [
    { id: 'a', name: 'بطاقة الهوية.pdf', status: 'complete' as const },
    { id: 'b', name: 'إثبات العنوان.pdf', status: 'selected' as const },
    { id: 'c', name: 'الصورة الشخصية.jpg', status: 'error' as const, message: 'حجم الملف أكبر من 2 ميغابايت.' },
  ];
}
```

## الواجهة البرمجية

### JavaScript

جدول: خيارات createFileUpload وcreateFileUploadList

| الخيار | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `onFilesChange` | `(files: File[]) => void` | `false` | — |
| `createFileUploadList label` | `string` | `false` | — |
| `createFileUploadList onRemove` | `(id: string) => void` | `false` | — |
| `createFileUploadList onRetry` | `(id: string) => void` | `false` | — |

الحقل ترميز: اكتب عنصرًا بالصنفين `hw-field` و`hw-upload` يضمّ عنصر `label` بالصنف `hw-label` تشير خاصيته `for` إلى عنصر الإدخال، وعنصر `input` أصليًا يحمل `type="file"`، وعند الحاجة فقرةً بالصنف `hw-hint` أو `hw-error` بعد عنصر الإدخال. واربط الفقرة بعنصر الإدخال عبر الخاصية `aria-describedby`؛ فلا يربطهما أي برنامج نصي. وتهيّئ الخصائص الأصلية `accept` و`multiple` و`name` و`form` و`required` و`disabled` عنصر الإدخال. وللحقل غير الصالح اكتب الخاصية `aria-invalid="true"` على عنصر الإدخال مع رسالة `hw-error` الظاهرة.

تبلّغ الدالة `createFileUpload` عن التحديد في حقل كهذا. وتأخذ العنصر الذي يضمّ عنصر الإدخال جذرًا لها، وتجده الدالة `enhance()` بالخاصية `data-hw="file-upload"`، وتستدعي `onFilesChange` مع الملفات مصفوفةً في كل مرة تتغيّر فيها؛ وتبلّغ إعادة ضبط النموذج التي تُفرغ عنصر الإدخال عن مصفوفة فارغة مرة واحدة. ويُرجع المتحكم `files` و`focus()` و`destroy()`.

تهيّئ الدالة `createFileUploadList` قائمةً تكتبها الصفحة، كما في مثال html لقائمة الملفات. والجذر عنصر بالصنف `hw-file-upload-list` وبالخاصية `data-hw="file-upload-list"`، ويضمّ عنصر `ul` بالصنف `hw-upload-list`. ويحمل كل عنصر `li` معرّف ملفه في `data-hw-file` وحالته في `data-status`، ويحمل الخاصية `data-message` عندما يكون نصه رسالة. ويكتب التطبيق الصفوف بكل ما فيها من نص، ويغيّرها. ويستدعي الزر الذي يحمل `data-hw-remove` الخيار `onRemove`، ويستدعي الزر الذي يحمل `data-hw-retry` الخيار `onRetry`، مع معرّف الملف؛ ولا يغيّر أي منهما الصف. ويسمّي الخيار `label` القائمة عندما لا يسمّيها الترميز. وتُنهي `destroy()` التهيئة.

### React

جدول: خصائص FileUpload وFileUploadList

| الخاصية | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- |
| `onFilesChange` | `(files: File[]) => void` | `false` | — |
| `children` | `ReactNode` | `false` | — |
| `label` | `ReactNode` | `false` | — |
| `hint` | `ReactNode` | `false` | — |
| `error` | `ReactNode` | `false` | — |
| `FileUploadList files` | `readonly FileUploadItem[]` | `true` | — |
| `FileUploadList selectedLabel` | `string` | `false` | — |
| `FileUploadList uploadingLabel` | `string` | `false` | — |
| `FileUploadList completeLabel` | `string` | `false` | — |
| `FileUploadList errorLabel` | `string` | `false` | — |
| `FileUploadList getProgressLabel` | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList disabled` | `boolean` | `false` | — |
| `FileUploadList aria-label` | `string` | `false` | — |
| `FileUploadList aria-labelledby` | `string` | `false` | — |
| `FileUploadList label` | `string` | `false` | — |
| `FileUploadList onRemove` | `(id: string) => void` | `false` | — |
| `FileUploadList removeLabel` | `string` | `false` | — |
| `FileUploadList getRemoveLabel` | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList onRetry` | `(id: string) => void` | `false` | — |
| `FileUploadList retryLabel` | `string` | `false` | — |
| `FileUploadList getRetryLabel` | `string \| ((name: string) => string)` | `false` | — |

يقبل FileUpload أيضًا خصائص عنصر الإدخال الأصلي، ومنها `name` و`accept` و`multiple` و`required` و`disabled` و`onChange` و`ref`، وتصل إلى عنصر إدخال الملف. وتتلقّى `onFilesChange` الملفات المحدَّدة مصفوفةً في كل مرة يتغيّر فيها التحديد، وتبلّغ إعادة الضبط الأصلية للنموذج عن مصفوفة فارغة مرة واحدة إذا كان المكوّن يحتفظ بملفات. وتُعرض `children` بعد عنصر الإدخال وقبل النص الإرشادي؛ فمرّر فيها `FileUploadList` لسرد الملفات. والتسمية والنص الإرشادي والخطأ محتوى React قابل للعرض؛ ويُعرض النص الإرشادي والخطأ فقرتين بعد عنصر الإدخال ويرتبطان به، وتضبط الخاصية `error` غير الفارغة `aria-invalid`. ويعرض الحقل المطلوب ذو التسمية الظاهرة علامة واحدة.

يأخذ FileUploadList الخاصية المطلوبة `files`، والخاصية `label` التي تسمّي القائمة، والخاصية `disabled` التي تعطّل أزرارها. وتتلقّى `onRemove` و`onRetry` معرّف الملف؛ ويزيل التطبيق الملف أو يرسله من جديد. ولكل منهما زرّه: تحتاج `onRemove` إلى `removeLabel` و`getRemoveLabel`، وتحتاج `onRetry` إلى `retryLabel` و`getRetryLabel`. وتلزم `getProgressLabel` ما دام هناك ملف جارٍ رفعه. ويمكن كتابة نصوص الحالات والأزرار مرة واحدة لكل المكوّنات في `HawiyahProvider`؛ أما `label` و`getProgressLabel` فتُكتبان هنا.

### Vue

جدول: خصائص FileUpload وFileUploadList وأحداثهما ومنافذهما

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `label` | prop | `string` | `false` | — |
| `hint` | prop | `string` | `false` | — |
| `error` | prop | `string` | `false` | — |
| `required` | prop | `boolean` | `false` | — |
| `update:files` | event | `(files: File[]) => void` | `false` | — |
| `default` | slot | — | `false` | — |
| `FileUploadList files` | prop | `readonly FileUploadItem[]` | `true` | — |
| `FileUploadList label` | prop | `string` | `false` | — |
| `FileUploadList selectedLabel` | prop | `string` | `false` | — |
| `FileUploadList uploadingLabel` | prop | `string` | `false` | — |
| `FileUploadList completeLabel` | prop | `string` | `false` | — |
| `FileUploadList errorLabel` | prop | `string` | `false` | — |
| `FileUploadList removeLabel` | prop | `string` | `false` | — |
| `FileUploadList retryLabel` | prop | `string` | `false` | — |
| `FileUploadList getRemoveLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList getRetryLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList getProgressLabel` | prop | `string \| ((name: string) => string)` | `false` | — |
| `FileUploadList disabled` | prop | `boolean` | `false` | `false` |
| `FileUploadList onRemove` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |
| `FileUploadList onRetry` | prop | `((id: string) => void) \| ((id: string) => void)[]` | `false` | — |

يُرسل FileUpload الحدث `update:files` مع الملفات المحدَّدة في كل مرة يتغيّر فيها التحديد، ولا تبلّغ إعادة الضبط الأصلية عن مصفوفة فارغة إلا إذا كانت هناك ملفات محدَّدة. وتصل خصائص HTML الأخرى، مثل `name` و`accept` و`multiple` و`disabled`، إلى عنصر إدخال الملف الأصلي. ويُعرض المنفذ `default` بعد عنصر الإدخال وقبل النص الإرشادي؛ فضع فيه `FileUploadList`. والخصائص `label` و`hint` و`error` سلاسل نصية؛ ويُعرض النص الإرشادي والخطأ فقرتين بعد عنصر الإدخال ويرتبطان به، وتضبط الخاصية `error` غير الفارغة `aria-invalid`. ويسرد الجدول المنفذ `default` لأن الإصدار المنشور يقرؤه؛ ولا يعرّف التصريح نوع أي منفذ.

يأخذ FileUploadList الخاصية المطلوبة `files`، والخاصية `label` التي تسمّي القائمة، والخاصية `disabled` التي تعطّل أزرارها. ويتلقّى المستمعان `onRemove` و`onRetry` (ويُكتبان @remove و@retry في القالب) معرّف الملف؛ ويزيل التطبيق الملف أو يرسله من جديد. ولكل منهما زرّه: يحتاج `onRemove` إلى `removeLabel` و`getRemoveLabel`، ويحتاج `onRetry` إلى `retryLabel` و`getRetryLabel`. وتلزم `getProgressLabel` ما دام هناك ملف جارٍ رفعه. ويمكن كتابة نصوص الحالات والأزرار مرة واحدة لكل المكوّنات في `createHawiyah` أو في `HawiyahProvider`؛ أما `label` و`getProgressLabel` فتُكتبان هنا.

### Angular

جدول: مُدخلات hw-file-upload وhw-file-upload-list ومخرجاتهما ومحتواهما

| الاسم | الفئة | النوع | مطلوب | القيمة الافتراضية |
| --- | --- | --- | --- | --- |
| `controlId` | input | `string \| null \| undefined` | `false` | — |
| `label` | input | `string` | `false` | `''` |
| `hint` | input | `string` | `false` | `''` |
| `error` | input | `string` | `false` | `''` |
| `aria-label` | input | `string \| null` | `false` | `null` |
| `aria-labelledby` | input | `string \| null` | `false` | `null` |
| `aria-describedby` | input | `string \| null` | `false` | `null` |
| `aria-invalid` | input | `boolean` | `false` | `false` |
| `required` | input | `boolean` | `false` | — |
| `disabled` | input | `boolean` | `false` | — |
| `name` | input | `string` | `false` | `''` |
| `form` | input | `string \| null` | `false` | `null` |
| `value` | input | `readonly File[]` | `false` | `[]` |
| `accept` | input | `string` | `false` | `''` |
| `multiple` | input | `boolean` | `false` | `false` |
| `capture` | input | `'user' \| 'environment' \| ''` | `false` | `''` |
| `valueChange` | output | `File[]` | `false` | — |
| `focused` | output | `FocusEvent` | `false` | — |
| `blurred` | output | `FocusEvent` | `false` | — |
| `*` | content | — | `false` | — |
| `hw-file-upload-list aria-label` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list aria-labelledby` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list aria-describedby` | input | `string \| null` | `false` | `null` |
| `hw-file-upload-list label` | input | `string` | `false` | `''` |
| `hw-file-upload-list files` | input | `readonly HwFileUploadItem[]` | `true` | — |
| `hw-file-upload-list selectedLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list uploadingLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list completeLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list errorLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list removeLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list getRemoveLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list retryLabel` | input | `string` | `false` | `''` |
| `hw-file-upload-list getRetryLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list getProgressLabel` | input | `string \| ((name: string) => string)` | `false` | — |
| `hw-file-upload-list disabled` | input | `boolean` | `false` | `false` |
| `hw-file-upload-list removed` | output | `string` | `false` | — |
| `hw-file-upload-list retried` | output | `string` | `false` | — |

يعرض `HwFileUploadComponent` (`hw-file-upload`) الحقل والتسمية وعنصر إدخال الملف الأصلي والمحتوى المُسقَط والنص الإرشادي والخطأ. ويُرسل المُخرج `valueChange` الملفات المحدَّدة مصفوفةً، ويعمل المكوّن أيضًا عنصرَ تحكم في النموذج عبر موصّل القيمة الخاص به. ولا تسمح المتصفحات لبرنامج نصي بملء عنصر إدخال الملف، فيستطيع النموذج مسح التحديد ولا يستطيع ملأه، وتُفرغ إعادة الضبط الأصلية التحديد وتُرسل مصفوفة فارغة مرة واحدة إذا كان المكوّن يحتفظ بملفات. ولا تُكتب الخاصية `accept` على عنصر الإدخال دون قيمة. ويُسقَط محتوى العنصر بعد عنصر الإدخال؛ فضع فيه `hw-file-upload-list`. ويحتاج الحقل إلى `label`، أو إلى `aria-label` أو `aria-labelledby` مكتوبة على `hw-file-upload`، أو إلى تسمية عنصر `hw-field` يحيط به؛ وتُمرَّر هذه الخصائص إلى عنصر الإدخال وتُزال من العنصر المضيف. ويضبط `controlId` معرّف عنصر الإدخال.

يأخذ `HwFileUploadListComponent` (`hw-file-upload-list`) المُدخل المطلوب `files`، والمُدخل `label` الذي يسمّي القائمة، والمُدخل `disabled` الذي يعطّل أزرارها. ويُرسل المُخرجان `removed` و`retried` معرّف الملف؛ ويزيل التطبيق الملف أو يرسله من جديد. ولكل مُخرج مربوط زرّه: يحتاج `removed` إلى `removeLabel` و`getRemoveLabel`، ويحتاج `retried` إلى `retryLabel` و`getRetryLabel`. ويلزم `getProgressLabel` ما دام هناك ملف جارٍ رفعه. ويمكن كتابة نصوص الحالات والأزرار مرة واحدة لكل المكوّنات في `provideHawiyah`؛ أما `label` و`getProgressLabel` فيُكتبان هنا.

## إمكانية الوصول

عنصر إدخال الملف عنصر أصلي، فيوفّر المتصفح دوره وسلوك التركيز عليه ونافذة اختيار الملفات واسم الملف المختار. والتسمية عنصر `label` أصلي تشير خاصيته `for` إلى عنصر الإدخال، فيكون نص التسمية هو الاسم الميسّر، ويفتح النقر عليها نافذة الاختيار. ويرتبط النص الإرشادي والخطأ بعنصر الإدخال وصفًا له.

جدول: التفاعل من لوحة المفاتيح مع المكوّن: رفع ملف

| المفتاح | الإجراء |
| --- | --- |
| <kbd>Tab</kbd> | ينقل التركيز إلى عنصر إدخال الملف، ثم إلى الرابط أو الزر التالي في القائمة أو إلى عنصر التحكم التالي في الصفحة. |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | ينقل التركيز إلى الرابط أو الزر السابق في القائمة أو إلى عنصر التحكم السابق في الصفحة. |
| <kbd>Enter</kbd>، <kbd>Space</kbd> | يفتح نافذة اختيار الملفات في المتصفح عندما يكون التركيز على عنصر إدخال الملف، ويفعّل زر القائمة عندما يكون التركيز عليه. |

- لا يزيد اختيار الملف على تحديده. وتُعلن القائمة الملف مرة واحدة عندما تتغيّر حالته أو رسالته، مع اسمه ونص الحالة، في منطقة تحمل `role="status"`. ولا يُعلن تقدّم الرفع.
- شريط التقدّم للملف الجاري رفعه عنصر `progress` أصلي تسمّيه `getProgressLabel`، وتسمّي `getRemoveLabel` زر الإزالة، وتسمّي `getRetryLabel` زر إعادة المحاولة، فيذكر كل منها ملفه.
- أزرار الصف عناصر `button` أصلية تحمل `type="button"`. وعندما يختفي زر لأن التطبيق غيّر القائمة، ينتقل التركيز إلى الزر نفسه في الملف التالي، وإلا ففي الملف السابق، وإلا فإلى القائمة، حتى عندما يأتي التغيير بعد النقر بمدة.
- تُضبط الخاصية `aria-invalid="true"` عندما يمرّر التطبيق قيمة غير فارغة لـ`error`، وبعد إرسال رفضه المتصفح بسبب هذا الحقل، إلى أن يصبح الحقل صالحًا أو يُعاد ضبط النموذج. ولا يفحص مكوّن رفع الملف نوع الملف ولا حجمه؛ فالخاصية `accept` توجيه لنافذة اختيار الملفات في المتصفح، ويتحقق التطبيق من الملف.
- تُخفى علامة الحقل المطلوب عن التقنيات المساعدة؛ وتعبّر الخاصية الأصلية `required` عن أن الحقل مطلوب.
- عنصر الإدخال المعطَّل لا يقبل التركيز ولا يفتح نافذة الاختيار. ولا تصل `disabled` الخاصة بـFileUpload إلى القائمة: تتبع أزرار القائمة `disabled` الخاصة بـFileUploadList، وتتبع في الترميز الخاصية الأصلية `disabled` لكل زر.

## الاتجاه والتوطين

ليس في مكوّن رفع الملف نص مدمج: يكتب التطبيق التسمية والنص الإرشادي والخطأ وكلمات الحالة ونصوص الأزرار وأسماء القائمة وشريط التقدّم والأزرار بلغة الصفحة. أما نص زر الاختيار والنص الذي يعرضه المتصفح عندما لا يُختار أي ملف أو تُختار عدة ملفات فهما من المتصفح نفسه، ويتبعان لغة المتصفح؛ واسم الملف المختار هو اسم ملف المستخدم. ويرث العنصر لغة الصفحة واتجاهها، وتستخدم الأنماط المضمّنة في الحزم خصائص CSS المنطقية، فتتبع التسمية والفقرات وكل صف من القائمة اتجاه القراءة.

- اسم الملف بيانات، ويحتفظ بنظام كتابته. وتقع الحالة في سطر مستقل تحت الاسم. ويقع الاسم في عنصر `bdi`، فيحتفظ الاسم المكتوب بنظام الكتابة الآخر باتجاهه، وتبقى علامات الترقيم فيه في مواضعها.

## مرجع كود المنصات

هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد. يذكر هذا القسم مصادر ربط مكوّن رفع الملف بكود المنصات؛ وتسرد لوحة الأدلة بعده أدلة التحقق التي يسجّلها components.json والبنود التي ما زالت مفتوحة.

### المصادر

- تُدرج [ملاحظات التغطية](../coverage.md) مكوّن رفع الملف ضمن عناصر التحكم الأولى، وتُدرج نوع الإدخال file اختيارًا لملفات محلية، عبر FileUpload أو FileDropzone.
- تصف [ملاحظات حالات رفع الملفات](../file-upload-states.md) حالة كل ملف في القائمة وتقدّمه وإزالته، وتذكر أن هذا العرض لا يغيّر نافذة الاختيار الأصلية.
