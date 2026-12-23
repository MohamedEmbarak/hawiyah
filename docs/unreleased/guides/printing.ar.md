---
source:
  summary: 8012b190c154
  what-paper-shows: 8318b658d3e0
  deciding-for-one-element: 59939043cd71
  a-print-button: 4dbfc0331ef4
  the-page-of-a-confirmation: fbcd02cad392
  sources: af725c467c51
---
# الطباعة على الورق

يمكن أن تُطبع الصفحة المبنية بهوية على الورق كما هي، لأن في ورقة الأنماط قواعد للطباعة. ويبيّن هذا الدليل ما تحذفه هذه القواعد وما تفتحه وما تُبقيه، وكيف تقرر الصفحة غير ذلك لعنصر واحد، وكيف تحصل صفحة التأكيد على زر الطباعة.

## ما يظهر على الورق

هذه القواعد جزء من styles.css، وتنطبق في طرق الاستخدام الأربع كلها. ويأخذ الورق الألوان الفاتحة للسمة، حتى عندما تكون الصفحة في الوضع الداكن، ولا يبقى سطح ملوّن خلف النص. ويبقى مقاس الورق وهوامشه بيد القارئ.

جدول: ما تفعله ورقة الأنماط بأجزاء الصفحة

| على الورق | الأجزاء |
| --- | --- |
| لا يُطبع: التنقل | روابط التخطي، و[مسار التنقل](../components/breadcrumb.md)، و[التنقل الثانوي](../components/secondary-nav.md)، و[التنقل الجانبي](../components/side-navigation.md)، و[درج التنقل](../components/navigation-drawer.md)، و[الترويسة العلوية للجوال](../components/mobile-top-bar.md)، و[ترقيم الصفحات](../components/pagination.md). |
| لا يُطبع: ما يسأل القارئ أو يخبره أو يغطي الصفحة | [شريط التحقق من الموقع](../components/site-verification.md)، و[تفضيلات الخصوصية](../components/cookie-consent.md)، و[إشعارات فورية](../components/toast-region.md)، و[تقييم الصفحة](../components/feedback.md)، و[لوحة التصفية](../components/filter-panel.md)، والقوائم واللوحات المنبثقة المفتوحة، وشريط الأدوات، وكل زر. |
| يُطبع مختصرًا | [ترويسة المنصة](../components/portal-header.md) بعلامتها وحدها، و[تذييل المنصة](../components/portal-footer.md) بسطره القانوني وحده. |
| يُطبع كاملًا | الأسئلة المغلقة في [أقسام قابلة للطي](../components/accordion.md)، و[قسم قابل للطي](../components/collapsible.md) مغلق، وكل شرائح [عارض شرائح](../components/carousel.md)، وكل جدول أو حقل نص أو منطقة أخرى لها تمرير على الشاشة. |
| يتغيّر موضعه | تقف الترويسة المثبّتة في أعلى الصفحة الأولى وحدها، ويأتي العمود الجانبي بعد العمود الرئيسي. |
| يُطبع بلونه | الأيقونات والشارات، وقيمة شريط التقدم أو المقياس، وعلامات الخطوات والخط الزمني، والخيارات المحدَّدة في النموذج. |

وتُطبع من [تبويبات](../components/tabs.md) اللوحة المفتوحة. ويُطبع كل [حوار](../components/dialog.md) مفتوح، وكل [لوحة جانبية](../components/drawer.md) مفتوحة، دون بقية الصفحة وبالطول الكامل، لأنهما يغطيان كل ما سواهما. ولا تبدأ صفحة جديدة داخل بطاقة أو صف جدول أو صورة، ولا بين عنوان وما يليه، ويتكرر رأس الجدول في كل صفحة. وفي النص الذي يحمل الصنف `hw-prose` يُطبع عنوان الوجهة بعد كل رابط تبدأ وجهته بـ http.

## القرار لعنصر واحد

تعمل الخاصية `data-hw-print` على أي عنصر، في طرق الاستخدام الأربع كلها.

جدول: قيم data-hw-print

| الخاصية | الغرض |
| --- | --- |
| `data-hw-print="hide"` | لا يُطبع العنصر. |
| `data-hw-print="only"` | يُطبع العنصر ولا يظهر على الشاشة، لجملة لا يحتاج إليها إلا قارئ الورق. |
| `data-hw-print="show"` | يُطبع جزء تحذفه ورقة الأنماط، مثل تنقل جانبي يقوم مقام جدول المحتويات. ويبقى الزر الذي بداخل هذا الجزء محذوفًا. |

```html title="opening-hours.html"
<p data-hw-print="hide">Choose a branch to see its opening hours.</p>
<p data-hw-print="only">The current opening hours are on www.example.gov.sa.</p>
```

واللون الذي يضبطه التطبيق بنفسه يبقى كما هو على الورق. ولذلك يُكتب اللون الداكن للعلامة التجارية في الدالة light-dark()، التي تعطي اللون الأول على الورق، أو في قاعدة داخل @media screen.

```css title="src/agency-theme.css"
[data-hw-theme="custom"],
[data-hw-theme="custom"] [data-hw-mode] {
  --hw-color-primary: light-dark(#1754a6, #7fb2f0);
  --hw-color-on-primary: light-dark(#ffffff, #0b1f3a);
}
```

وتوضع المتغيرات التي تعيدها الدالة createThemeVariables في الخاصية `style`، فتنطبق على الورق كما هي. ومتغيرات القيمة system أزواج من هذا النوع، فهي فاتحة على الورق. ويبيّن دليل [السمات والطباعة](../guides/theming.md) كيف يكتب التطبيق السمة في ورقة أنماطه بدلًا من ذلك.

## زر الطباعة

زر الطباعة هو [زر](../components/button.md) يستدعي الدالة print في المتصفح، وليس له مكوّن خاص. ويحتاج الزر إلى برنامج نصي، فيظهر عندما يبدأ هذا البرنامج: فلا يكون في صفحة الخادم دون برنامجها النصي زر لا يفعل شيئًا. ولا يُطبع هذا الزر، مثل كل زر آخر.

والدالة أدناه واحدة في طرق الاستخدام الأربع، وهي صالحة في JavaScript وفي TypeScript. وتطبع ورقة الأنماط السؤال المغلق مفتوحًا بالعنصر الزائف ::details-content، ولا يعرفه Chrome وEdge قبل الإصدار 131، ولا Safari قبل الإصدار 18.4، ولا Firefox قبل الإصدار 143. وفي هذه المتصفحات تفتح الدالة الأسئلة أثناء طباعة الصفحة. أما القارئ الذي يطبع من قائمة متصفح كهذا، فيحصل عليها كما هي على الشاشة.

```js title="print-page.js"
export function printPage() {
  if (!CSS.supports('selector(::details-content)')) {
    const closed = [...document.querySelectorAll('.hw-accordion-item:not([open]), .hw-collapsible:not([open])')];
    const printing = new AbortController();
    // The components take no notice, so the page is afterwards as it was before.
    addEventListener('toggle', event => event.stopImmediatePropagation(), { capture: true, signal: printing.signal });
    closed.forEach(details => details.setAttribute('open', ''));
    addEventListener('afterprint', () => {
      closed.forEach(details => details.removeAttribute('open'));
      setTimeout(() => printing.abort());
    }, { once: true });
  }
  window.print();
}
```

```html title="confirmation.html"
<button class="hw-button" type="button" data-variant="secondary" data-size="md" id="print" hidden>Print</button>
<script type="module" src="/scripts/print-button.js"></script>
```

```js title="scripts/print-button.js"
import { printPage } from './print-page.js';

const button = document.getElementById('print');
button.addEventListener('click', printPage);
button.hidden = false;
```

```tsx title="src/PrintButton.tsx"
import { useEffect, useState } from 'react';
import { Button } from '@hawiyah/react';
import { printPage } from './print-page';

export function PrintButton() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && <Button variant="secondary" onClick={printPage}>Print</Button>;
}
```

```vue title="src/PrintButton.vue"
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Button } from '@hawiyah/vue';
import { printPage } from './print-page';

const ready = ref(false);
onMounted(() => { ready.value = true; });
</script>

<template>
  <Button v-if="ready" variant="secondary" @click="printPage">Print</Button>
</template>
```

```ts title="src/app/print-button.ts"
import { afterNextRender, Component, signal } from '@angular/core';
import { HwButtonDirective } from '@hawiyah/angular';
import { printPage } from './print-page';

@Component({
  selector: 'app-print-button',
  imports: [HwButtonDirective],
  template: `@if (ready()) {<button hwButton variant="secondary" (click)="print()">Print</button>}`,
})
export class PrintButton {
  protected readonly ready = signal(false);
  protected readonly print = printPage;
  constructor() { afterNextRender(() => this.ready.set(true)); }
}
```

## صفحة التأكيد

يُحتفظ بالتأكيد المطبوع إيصالًا، ولذلك يذكر ما تتركه الشاشة للمتصفح: تاريخ الطلب وعنوان الصفحة. وتطبع [لوحة تأكيد الطلب](../components/confirmation-panel.md) عنوانها ورقم المرجع والخطوات التالية، وتحذف زر النسخ والإجراءات.

```html title="confirmation.html"
<section class="hw-confirmation" data-tone="success" aria-labelledby="sent-title">
  <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
  <h1 class="hw-confirmation-title" id="sent-title" tabindex="-1">Request sent</h1>
  <p class="hw-confirmation-reference"><span>Request number</span> <bdi class="hw-confirmation-reference-value">HW-2026-004512</bdi></p>
  <div class="hw-confirmation-content">
    <p>Sent on <time datetime="2026-03-12">12 March 2026</time>.</p>
    <p data-hw-print="only">The state of the request is on www.example.gov.sa/requests.</p>
  </div>
</section>
```

وفي React وVue وAngular تكون الفقرتان محتوى المكوّن. والتاريخ هو الذي سجّله الخادم، لا يوم طباعة الصفحة.

## المصادر

تُفحص عبارات هذا الدليل في متصفح على تأكيد، وعلى صفحة خدمة، وعلى جدول من مئة صف، وعلى مقال، بالعربية وبالإنجليزية، ومن الوضع الفاتح ومن الوضع الداكن. وتأتي ملفات PDF من Chromium، ويعرض Firefox وWebKit القواعد نفسها في محاكاة الطباعة الخاصة بالاختبارات. ولم يُفحص شيء على ورق طابعة.
