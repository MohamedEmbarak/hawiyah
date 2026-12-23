// The content of the print cases. A code in Latin letters and digits marks each part, so that a test finds the part in
// the PDF of the Arabic page as well: a PDF holds Arabic text as shapes in the order of the line.
import type { FixtureContext } from '../host';
import { flatLinks, headerTexts, vanillaList } from './portal';

export const servicePage = (t: FixtureContext['t']) => ({
  verification: {
    label: t('Site information', 'معلومات الموقع'), detailsLabel: t('Show details', 'عرض التفاصيل'),
    domain: 'portal.example.test', domainLabel: t('Domain name:', 'اسم النطاق:'), domainDescription: t('Check the address in the browser.', 'تحقق من العنوان في المتصفح.'),
    httpsLabel: t('Secure connection over HTTPS', 'اتصال آمن عبر HTTPS'), httpsDescription: t('The address starts with https.', 'يبدأ العنوان بـ https.'),
  },
  area: { label: t('Service area', 'نطاق الخدمة'), items: [{ label: t('Requests', 'الطلبات'), href: '#requests', current: true }, { label: t('Documents', 'المستندات'), href: '#documents' }] },
  header: { ...headerTexts(t), brand: 'PORTAL-BRAND', mainId: 'service-main', skipLabel: t('Skip to the content', 'الانتقال إلى المحتوى'), links: flatLinks(t) },
  signIn: t('Sign in', 'تسجيل الدخول'),
  breadcrumb: { label: t('Breadcrumb', 'مسار التنقل'), items: [{ label: t('Home', 'الرئيسية'), href: '#home' }, { label: t('Services', 'الخدمات'), href: '#services' }, { label: t('Shop licence', 'رخصة محل') }] },
  page: { title: t('Renewal of a shop licence (SRV-204)', 'تجديد رخصة محل (SRV-204)'), description: t('Renew the licence before it ends. The fee depends on the area of the shop.', 'جدّد الرخصة قبل انتهائها. تعتمد الرسوم على مساحة المحل.') },
  start: t('Start the service', 'بدء الخدمة'),
  sections: {
    label: t('Sections of the service', 'أقسام الخدمة'),
    items: [{ id: 'overview', label: t('Overview', 'نظرة عامة'), href: '#overview', current: true }, { id: 'fees', label: t('Fees SIDE-NAV', 'الرسوم SIDE-NAV'), href: '#fees' }],
  },
  details: {
    title: t('Service details', 'تفاصيل الخدمة'), description: t('The renewed licence is issued in electronic form.', 'تصدر الرخصة المجددة إلكترونيًا.'),
    metadata: [{ term: t('Duration', 'المدة'), description: t('3 days DETAILS-1', '3 أيام DETAILS-1') }, { term: t('Fee', 'الرسوم'), description: t('SAR 200 to 900', 'من 200 إلى 900 ريال') }],
    requirementsLabel: t('Required documents', 'المستندات المطلوبة'), requirements: [t('The licence that ends', 'الرخصة المنتهية'), t('The rental contract', 'عقد الإيجار')],
  },
  tabs: {
    label: t('Who can apply', 'من يمكنه التقديم'), overflowLabel: t('More', 'المزيد'),
    items: [
      { value: 'owners', label: t('Owners', 'الملاك'), content: t('The owner applies with the number of the licence. TAB-OPEN', 'يقدم المالك الطلب برقم الرخصة. TAB-OPEN') },
      { value: 'agents', label: t('Agents', 'الوكلاء'), content: t('An agent attaches the authorisation. TAB-CLOSED', 'يرفق الوكيل التفويض. TAB-CLOSED') },
    ],
  },
  questions: [
    { value: 'late', title: t('What if the licence has ended?', 'ماذا لو انتهت الرخصة؟'), content: t('You can renew it for ninety days after its end. ANSWER-1', 'يمكنك تجديدها خلال تسعين يومًا من انتهائها. ANSWER-1') },
    { value: 'area', title: t('How is the area measured?', 'كيف تُقاس المساحة؟'), content: t('The area stands in the rental contract. ANSWER-2', 'المساحة مذكورة في عقد الإيجار. ANSWER-2') },
  ],
  more: { label: t('Fees by area', 'الرسوم حسب المساحة'), content: t('Up to 100 square metres: SAR 200. FEES-1', 'حتى 100 متر مربع: 200 ريال. FEES-1') },
  steps: {
    label: t('After the renewal', 'بعد التجديد'), previousLabel: t('Previous item', 'العنصر السابق'), nextLabel: t('Next item', 'العنصر التالي'), indicatorsLabel: t('Choose an item', 'اختر عنصرًا'), emptyLabel: t('No items', 'لا توجد عناصر'),
    getSlideLabel: (position: number, total: number) => t(`Item ${position} of ${total}`, `العنصر ${position} من ${total}`),
    slides: [
      { id: 'print', content: t('Print the licence and put it up. SLIDE-1', 'اطبع الرخصة وعلقها. SLIDE-1') },
      { id: 'sign', content: t('Renew the permit of the sign. SLIDE-2', 'جدّد ترخيص اللوحة. SLIDE-2') },
      { id: 'inspect', content: t('Prepare the shop for the inspection. SLIDE-3', 'جهّز المحل للزيارة. SLIDE-3') },
    ],
  },
  timeline: { label: t('Steps of the request', 'خطوات الطلب'), items: [{ id: 'sent', title: t('Request sent STEP-1', 'أُرسل الطلب STEP-1'), status: 'complete' as const }, { id: 'review', title: t('Under review STEP-2', 'قيد المراجعة STEP-2'), status: 'current' as const }] },
  notice: t('The offices are closed on national holidays. NOTICE-1', 'تُغلق المكاتب في العطل الرسمية. NOTICE-1'),
  confirmed: t('I have read the conditions CHOICE-1', 'اطلعت على الشروط CHOICE-1'),
  remarks: { label: t('Remarks', 'ملاحظات'), value: Array.from({ length: 14 }, (_, line) => t(`Line ${line + 1} of the remarks`, `السطر ${line + 1} من الملاحظات`)).join('\n').concat(' REMARKS-END') },
  copy: { text: 'SRV-204', label: t('Copy the number', 'نسخ الرقم'), copiedMessage: t('Copied', 'نُسخ'), failedMessage: t('Not copied', 'لم يُنسخ') },
  tools: { label: t('Tools of the page', 'أدوات الصفحة'), larger: t('Larger text TOOLBAR-1', 'تكبير النص TOOLBAR-1') },
  onScreen: t('Use the buttons above. SCREEN-ONLY', 'استخدم الأزرار أعلاه. SCREEN-ONLY'),
  onPaper: t('Printed from the portal. PAPER-ONLY', 'طُبعت من البوابة. PAPER-ONLY'),
  pages: {
    label: t('Pages', 'الصفحات'), previousLabel: t('Previous page', 'الصفحة السابقة'), nextLabel: t('Next page', 'الصفحة التالية'), jumpLabel: t('Page number', 'رقم الصفحة'), goLabel: t('Go', 'انتقال'),
    getPageLabel: (page: number) => t(`Page ${page}`, `الصفحة ${page}`), getGapLabel: (start: number, end: number) => t(`Pages ${start} to ${end}`, `الصفحات من ${start} إلى ${end}`),
  },
  feedback: { label: t('Was this page helpful?', 'هل كانت الصفحة مفيدة؟'), yesLabel: t('Yes', 'نعم'), noLabel: t('No', 'لا'), commentLabel: t('Comment', 'تعليق'), submitLabel: t('Send', 'إرسال'), successMessage: t('Thank you.', 'شكرًا لك.') },
  footer: {
    description: t('Services for shops and their owners. FOOTER-MAIN', 'خدمات للمحلات وملاكها. FOOTER-MAIN'), navigationLabel: t('Services', 'الخدمات'), links: [{ label: t('Licences', 'الرخص'), href: '#licences' }],
    copyright: t('Example portal, all rights reserved. LEGAL-LINE', 'بوابة تجريبية، جميع الحقوق محفوظة. LEGAL-LINE'), externalLabel: t('Opens in a new window', 'يفتح في نافذة جديدة'),
  },
  consent: { title: t('Cookie preferences', 'تفضيلات ملفات الارتباط'), description: t('Choose which cookies the portal may use. COOKIES', 'اختر الملفات التي تستخدمها البوابة. COOKIES'), acceptLabel: t('Accept', 'قبول'), rejectLabel: t('Reject', 'رفض') },
  notices: { label: t('Notices', 'التنبيهات'), messages: [{ id: 'saved', title: t('Draft saved TOAST-1', 'حُفظت المسودة TOAST-1'), message: t('You can go on later.', 'يمكنك المتابعة لاحقًا.') }] },
  dialog: { title: t('Conditions of the service', 'شروط الخدمة'), closeLabel: t('Close', 'إغلاق') },
  openDialog: t('Read the conditions', 'قراءة الشروط'),
  /** Longer than one page of paper. */
  conditions: Array.from({ length: 60 }, (_, index) => t(`Condition ${index + 1}: the shop keeps the licence where visitors see it. RULE-${index + 1}.`, `الشرط ${index + 1}: يعرض المحل الرخصة في مكان ظاهر للزوار. RULE-${index + 1}.`)),
});
export type ServicePage = ReturnType<typeof servicePage>;

/** The codes that stand on the paper of the service page, in their order, and those that do not. */
export const onPaper = ['PORTAL-BRAND', 'SRV-204', 'DETAILS-1', 'TAB-OPEN', 'ANSWER-1', 'ANSWER-2', 'FEES-1', 'SLIDE-1', 'SLIDE-2', 'SLIDE-3', 'STEP-1', 'STEP-2', 'NOTICE-1', 'CHOICE-1', 'REMARKS-END', 'PAPER-ONLY', 'LEGAL-LINE'];
export const notOnPaper = ['portal.example.test', 'SIDE-NAV', 'TAB-CLOSED', 'TOOLBAR-1', 'SCREEN-ONLY', 'FOOTER-MAIN', 'COOKIES', 'TOAST-1', 'RULE-1.'];

const icon = (name: string) => `<span class="hw-icon" data-icon="${name}" aria-hidden="true"></span>`;
const button = (label: string, attributes = '', variant = 'secondary') => `<button class="hw-button" type="button" data-variant="${variant}" data-size="md"${attributes}>${label}</button>`;

/** The service page in the documented vanilla markup. */
export const serviceMarkup = (text: ServicePage) => `
<div class="hw-portal-masthead" data-variant="sticky">
<aside class="hw-site-verification" aria-label="${text.verification.label}"><details open><summary><span>${text.verification.label}</span><span class="hw-verification-toggle">${text.verification.detailsLabel}${icon('arrow-down-01')}</span></summary><div class="hw-verification-content"><div class="hw-verification-checks">
  <section>${icon('link-04')}<div><h2>${text.verification.domainLabel} <bdi>${text.verification.domain}</bdi></h2><p>${text.verification.domainDescription}</p></div></section>
  <section>${icon('lock-password')}<div><h2>${text.verification.httpsLabel}</h2><p>${text.verification.httpsDescription}</p></div></section>
</div></div></details></aside>
<nav class="hw-secondary-nav" aria-label="${text.area.label}"><ul>${text.area.items.map((item) => `<li><a href="${item.href}"${item.current ? ' aria-current="page"' : ''}><span>${item.label}</span></a></li>`).join('')}</ul></nav>
<header class="hw-portal-header" data-hw="portal-header">
  <a class="hw-skip-link" href="#${text.header.mainId}">${text.header.skipLabel}</a>
  <a class="hw-portal-brand" href="#home">${text.header.brand}</a>
  <button class="hw-button hw-portal-menu-toggle" type="button" aria-expanded="false" aria-controls="vanilla-navigation" data-hw-portal-toggle>${icon('menu-01')}${text.header.menuLabel}</button>
  <nav id="vanilla-navigation" aria-label="${text.header.navigationLabel}" data-hw-portal-navigation><ul>${vanillaList(text.header.links)}</ul></nav>
  <div class="hw-portal-header-actions">${button(text.signIn)}</div>
</header>
</div>
<header class="hw-page-header">
  <nav class="hw-breadcrumb" aria-label="${text.breadcrumb.label}"><ol>${text.breadcrumb.items.map((item) => `<li>${item.href ? `<a href="${item.href}">${item.label}</a>` : `<span aria-current="page">${item.label}</span>`}</li>`).join('')}</ol></nav>
  <div class="hw-page-header-main"><div><h1>${text.page.title}</h1><p>${text.page.description}</p></div><div class="hw-page-header-actions">${button(text.start, '', 'primary')}</div></div>
</header>
<div class="hw-sidebar">
  <nav class="hw-side-navigation hw-navigation-drawer-nav" data-hw="side-navigation" aria-label="${text.sections.label}"><ul>${text.sections.items.map((item) => `<li data-hw-value="${item.id}"><a class="hw-navigation-drawer-row" href="${item.href}"${item.current ? ' aria-current="page"' : ''}><span class="hw-navigation-drawer-label">${item.label}</span></a></li>`).join('')}</ul></nav>
  <div class="hw-stack">
    <article class="hw-service-details">
      <header><h2>${text.details.title}</h2><p>${text.details.description}</p></header>
      <dl class="hw-description-list">${text.details.metadata.map((item) => `<div><dt>${item.term}</dt><dd>${item.description}</dd></div>`).join('')}</dl>
      <section><h3>${text.details.requirementsLabel}</h3><ul>${text.details.requirements.map((item) => `<li>${item}</li>`).join('')}</ul></section>
      <footer>${button(text.start, '', 'primary')}</footer>
    </article>
    <div class="hw-tabs" data-hw="tabs" data-hw-overflow-label="${text.tabs.overflowLabel}">
      <div class="hw-tab-list" role="tablist" aria-label="${text.tabs.label}" aria-orientation="horizontal">${text.tabs.items.map((item, index) => `<button class="hw-tab" type="button" role="tab" id="vanilla-tab-${item.value}" aria-controls="vanilla-panel-${item.value}" aria-selected="${index === 0}" data-hw-value="${item.value}">${item.label}</button>`).join('')}</div>
      ${text.tabs.items.map((item, index) => `<section class="hw-tab-panel" id="vanilla-panel-${item.value}" role="tabpanel" aria-labelledby="vanilla-tab-${item.value}"${index === 0 ? '' : ' hidden'}><p>${item.content}</p></section>`).join('')}
    </div>
    <div class="hw-accordion" data-hw="accordion">${text.questions.map((item) => `<details class="hw-accordion-item" data-hw-value="${item.value}"><summary class="hw-accordion-trigger">${item.title}</summary><div class="hw-accordion-content">${item.content}</div></details>`).join('')}</div>
    <details class="hw-collapsible"><summary>${text.more.label}</summary><div><p>${text.more.content}</p></div></details>
    <section class="hw-carousel" data-hw="carousel" data-hw-index="1" aria-label="${text.steps.label}" data-hw-slide-label="${text.steps.getSlideLabel('{position}' as never, '{total}' as never)}" data-hw-empty-label="${text.steps.emptyLabel}">
      <div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track">${text.steps.slides.map((item) => `<div class="hw-carousel-slide" data-hw-slide><p>${item.content}</p></div>`).join('')}</div></div>
      <div class="hw-carousel-controls hw-inline">
        <div class="hw-carousel-pagination" role="group" aria-label="${text.steps.indicatorsLabel}">${text.steps.slides.map((_, index) => `<button class="hw-carousel-dot" type="button" data-hw-carousel-dot="${index}"></button>`).join('')}</div>
        <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" type="button" data-hw-previous aria-label="${text.steps.previousLabel}"></button><button class="hw-button hw-carousel-arrow" type="button" data-hw-next aria-label="${text.steps.nextLabel}"></button></div>
        <span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span>
      </div>
    </section>
    <ol class="hw-timeline" aria-label="${text.timeline.label}">${text.timeline.items.map((item) => `<li class="hw-timeline-item" data-state="${item.status}"${item.status === 'current' ? ' aria-current="step"' : ''}><h3>${item.title}</h3></li>`).join('')}</ol>
    <div class="hw-alert" data-tone="info" role="status"><div class="hw-alert-content"><p>${text.notice}</p></div></div>
    <div class="hw-field"><label class="hw-choice" for="vanilla-confirmed"><input class="hw-checkbox" id="vanilla-confirmed" type="checkbox" checked>${text.confirmed}</label></div>
    <div class="hw-field"><label class="hw-label" for="vanilla-remarks">${text.remarks.label}</label><textarea class="hw-textarea" id="vanilla-remarks" rows="3">${text.remarks.value}</textarea></div>
    <div class="hw-toolbar" role="toolbar" aria-label="${text.tools.label}"><a class="hw-link" href="#larger">${text.tools.larger}</a><span class="hw-copy" data-hw="copy-button" data-hw-text="${text.copy.text}" data-hw-copied-message="${text.copy.copiedMessage}" data-hw-failed-message="${text.copy.failedMessage}">${button(text.copy.label)}<span class="hw-copy-message" role="status"></span></span></div>
    <p data-hw-print="hide">${text.onScreen}</p>
    <p data-hw-print="only">${text.onPaper}</p>
    <nav class="hw-pagination" data-hw="pagination" aria-label="${text.pages.label}" data-hw-total="4" data-hw-current="1" data-hw-page-label="${text.pages.getPageLabel('{page}' as never)}" data-hw-gap-label="${text.pages.getGapLabel('{start}' as never, '{end}' as never)}" data-hw-jump-label="${text.pages.jumpLabel}" data-hw-go-label="${text.pages.goLabel}">
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="${text.pages.previousLabel}"></button>
      <span class="hw-pagination-items" data-hw-pagination-items></span>
      <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="${text.pages.nextLabel}"></button>
    </nav>
    <div class="hw-feedback" data-hw="feedback" role="group" aria-labelledby="vanilla-question" data-hw-success-message="${text.feedback.successMessage}"><p id="vanilla-question">${text.feedback.label}</p><div class="hw-feedback-actions">${button(text.feedback.yesLabel, ' data-hw-value="yes" aria-pressed="false"')}${button(text.feedback.noLabel, ' data-hw-value="no" aria-pressed="false"')}</div><p role="status" data-hw-feedback-status></p></div>
    ${button(text.openDialog, ' data-hw-dialog-open="vanilla-conditions"')}
  </div>
</div>
<footer class="hw-portal-footer">
  <div class="hw-portal-footer-main"><div class="hw-portal-footer-brand"><p>${text.footer.description}</p></div><nav class="hw-portal-footer-group" aria-label="${text.footer.navigationLabel}"><h2>${text.footer.navigationLabel}</h2><ul class="hw-portal-footer-links">${text.footer.links.map((item) => `<li><a class="hw-link" href="${item.href}">${item.label}</a></li>`).join('')}</ul></nav></div>
  <div class="hw-portal-footer-bottom"><small>${text.footer.copyright}</small></div>
</footer>
<section class="hw-cookie-consent" data-hw="cookie-consent" aria-labelledby="vanilla-consent"><h2 id="vanilla-consent">${text.consent.title}</h2><p>${text.consent.description}</p><div class="hw-button-group">${button(text.consent.acceptLabel, ' data-hw-consent="accepted"', 'primary')}${button(text.consent.rejectLabel, ' data-hw-consent="rejected"')}</div></section>
<section class="hw-toast-region" tabindex="-1" aria-label="${text.notices.label}" data-position="block-end-inline-end"><div role="status" aria-live="polite" data-hw-live="polite">${text.notices.messages.map((item) => `<article class="hw-toast" data-hw-toast="${item.id}" data-tone="neutral"><div class="hw-toast-content"><strong>${item.title}</strong><p>${item.message}</p></div></article>`).join('')}</div></section>
<dialog class="hw-dialog" id="vanilla-conditions" data-hw="dialog" aria-labelledby="vanilla-conditions-title"><header class="hw-dialog-header"><h2 id="vanilla-conditions-title">${text.dialog.title}</h2>${button(text.dialog.closeLabel, ' data-hw-dialog-close')}</header><div class="hw-dialog-body">${text.conditions.map((item) => `<p>${item}</p>`).join('')}</div></dialog>`;

/** One hundred requests, each on a row of its own. */
export const requestTable = (t: FixtureContext['t']) => ({
  caption: t('Requests of the year', 'طلبات السنة'), emptyMessage: t('No requests', 'لا توجد طلبات'),
  columns: [{ key: 'number', label: t('Number HEAD-ROW', 'الرقم HEAD-ROW'), sortable: true }, { key: 'service', label: t('Service', 'الخدمة') }, { key: 'date', label: t('Date', 'التاريخ') }],
  rows: Array.from({ length: 100 }, (_, index) => ({ number: `REQ-${String(index + 1).padStart(3, '0')}`, service: t('Shop licence', 'رخصة محل'), date: '2026-03-12' })),
});

/** An article as an editor writes it, without classes: more than one page, with links, a picture and a table. */
export const article = (t: FixtureContext['t']) => {
  const paragraph = `<p>${t('The licence names the shop, its owner and its area. Whoever changes one of them asks for a new licence before the change takes place.', 'تذكر الرخصة اسم المحل ومالكه ومساحته. ومن يغيّر أحدها يطلب رخصة جديدة قبل حدوث التغيير.').concat(' ').repeat(3)}</p>`;
  const part = (number: number) => `<h2>${t('Part', 'الجزء')} PART-${number}</h2>${paragraph.repeat(3)}`;
  return `<h1>${t('Guide for shop owners', 'دليل ملاك المحلات')} GUIDE-1</h1>
    <p>${t('The full rules stand', 'القواعد كاملة منشورة')} <a href="https://rules.example.test/shops">${t('on the page of the rules', 'في صفحة القواعد')}</a>, <a href="https://forms.example.test/licence" target="_blank" rel="noreferrer">${t('the form', 'والنموذج')}</a> ${t('opens in a new window, and', 'يفتح في نافذة جديدة، وأيضًا')} <a href="#fees">${t('the fees', 'الرسوم')}</a> ${t('follow below.', 'في الأسفل.')}</p>
    ${[1, 2, 3].map(part).join('')}
    <figure><svg viewBox="0 0 400 120" width="400" height="120" role="img" aria-label="${t('Plan of a shop', 'مخطط محل')}"><rect x="1" y="1" width="398" height="118" fill="none" stroke="currentColor"/></svg><figcaption>${t('Plan of a shop', 'مخطط محل')} FIGURE-1</figcaption></figure>
    <h2 id="fees">${t('Fees', 'الرسوم')} PART-4</h2>
    <table><thead><tr><th>${t('Area', 'المساحة')}</th><th>${t('Fee', 'الرسوم')}</th></tr></thead><tbody>${[100, 200, 300, 400].map((area) => `<tr><td>${area}</td><td>FEE-${area}</td></tr>`).join('')}</tbody></table>`;
};
