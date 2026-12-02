// Every text of the guide, in Arabic and English. Code, package names and file
// names stay in Latin script inside backticks; the page renders them as code.

export type Lang = 'ar' | 'en';
export type Framework = 'vanilla' | 'react' | 'vue' | 'angular';

export const FRAMEWORKS: readonly Framework[] = ['vanilla', 'react', 'vue', 'angular'];
export const FRAMEWORK_NAME: Record<Framework, string> = {
  vanilla: 'JavaScript',
  react: 'React',
  vue: 'Vue',
  angular: 'Angular',
};

export const REPO = 'https://github.com/MohamedEmbarak/hawiyah';
export const BLOB = `${REPO}/blob/main/`;

/** A document of the repository in the reader's language (Arabic files end in .ar.md). */
export const docHref = (path: string, lang: Lang) => `${BLOB}${lang === 'ar' ? path.replace(/\.md$/, '.ar.md') : path}`;

const t = {
  ar: {
    title: 'هوية · مكتبة مكوّنات مبنية للامتثال لكود المنصات',
    description: 'دليل مختصر لمكتبة هوية: ثبّت الحزم، واستورد الأنماط، وجرّب أي مكوّن في محرر حي بـ JavaScript وReact وVue وAngular.',
    attribution: 'تم التطوير بواسطة فريق التطوير في قطاع المنصات الوطنية - مركز المعلومات الوطني',
    skip: 'تخطَّ إلى المحرر',
    brand: 'هوية',
    menu: 'القائمة',
    navigation: 'التنقل الرئيسي',
    navStart: 'ابدأ',
    navEditor: 'المحرر',
    navDocs: 'التوثيق على GitHub',
    switchLang: 'English',
    switchLangLabel: 'Read the guide in English',
    version: (v: string) => `الإصدار ${v}`,

    heading: 'ابدأ بهوية في خمس خطوات',
    lead: 'هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية. كل خطوة أدناه تضبط المحرر المجاور.',
    stepLabel: (n: number) => `الخطوة ${n}`,
    showInEditor: 'اعرضها في المحرر',

    s1: 'ثبّت الحزم',
    s1Body: 'يحتاج كل إطار إلى حزمتين: ورقة الأنماط `@hawiyah/styles` ومحوّل الإطار. اختر إطارك، وسيعرض المحرر كل مثال بهذا الإطار.',
    s1Framework: 'إطار العمل',
    s1Requires: {
      vanilla: 'لا متطلبات أخرى.',
      react: 'يتطلب React 19 وReact DOM 19.',
      vue: 'يتطلب Vue 3.5 أو إصدارًا أحدث من 3.x.',
      angular: 'يتطلب Angular 22 وRxJS 7.8 أو إصدارًا أحدث من 7.x.',
    } as Record<Framework, string>,
    commandLabel: 'أمر التثبيت',

    s2: 'استورد ورقة الأنماط مرة واحدة',
    s2Body: 'استورد `@hawiyah/styles/styles.css` مرة واحدة في مدخل التطبيق. ملف الخطوط `fonts.css` وملف إعادة الضبط `reset.css` اختياريان. يعرض المحرر هذا الملف في تبويبه الثاني.',

    s3: 'استخدم مكوّنًا',
    s3Body: (n: number) => `اختر أيًّا من ${n} مكوّنًا من القائمة أعلى المحرر، ثم مثالًا من أمثلته. عدّل الشيفرة وستتحدّث المعاينة أثناء الكتابة، ثم انسخها إلى مشروعك.`,
    s3Current: 'المكوّن الحالي:',
    s3Docs: 'توثيقه الكامل على GitHub',

    s4: 'حدّد اللغة والاتجاه',
    s4Body: 'تحدّد الخاصية `lang` لغة المحتوى، وتحدّد الخاصية `dir` اتجاه القراءة، وهما مستقلتان. لا تحتوي الحزم أي نص مدمج: يكتب التطبيق كل كلمة. اقلب الاتجاه وراقب كل عنصر ينتقل إلى موضعه المقابل.',
    s4Action: 'اقلب الاتجاه',

    s5: 'الوضع والكثافة والسمة',
    s5Body: 'السمة الافتراضية هي سمة DGA بلوحتها الرئيسية في الوضع الفاتح. الوضع الداكن والكثافة خاصيتان تُكتبان على أي حاوية، والسمة قابلة للتخصيص بالخاصية `data-hw-theme` ومتغيرات CSS الدلالية.',
    s5Action: 'جرّب الوضع الداكن',
    s5ActionLight: 'عُد إلى الوضع الفاتح',
    s5Theming: 'دليل السمات والتخصيص',

    docsHeading: 'التوثيق الكامل على GitHub',
    docsBody: 'هذا الدليل مختصر عمدًا. المرجع الكامل لكل مكوّن، بواجهاته البرمجية ولوحة المفاتيح وإمكانية الوصول، في ملفات Markdown بالمستودع.',
    guides: {
      'getting-started': 'البدء',
      vanilla: 'JavaScript دون إطار عمل',
      react: 'React',
      vue: 'Vue',
      angular: 'محوّل Angular',
      theming: 'السمات والطباعة',
      accessibility: 'إمكانية الوصول',
      alignment: 'المواءمة مع كود المنصات',
    } as Record<string, string>,
    allComponents: 'كل صفحات المكوّنات',
    changelog: 'سجل التغييرات والعيوب المعروفة',
    compliance: 'هوية مكتبة مكوّنات واجهات مبنية للامتثال لكود المنصات الصادر عن هيئة الحكومة الرقمية، وليست منتجًا رسميًا للهيئة، ولا تحمل أي شهادة اعتماد.',
    license: (v: string) => `الإصدار ${v}، بموجب ترخيص Apache 2.0.`,
    external: '(يفتح في GitHub)',

    editor: 'المحرر الحي',
    component: 'المكوّن',
    example: 'المثال',
    framework: 'الإطار',
    language: 'اللغة',
    direction: 'الاتجاه',
    mode: 'الوضع',
    density: 'الكثافة',
    previous: 'المكوّن السابق',
    next: 'المكوّن التالي',
    docs: 'التوثيق',
    docsLabel: (name: string) => `توثيق ${name} على GitHub`,
    langAr: 'العربية',
    langEn: 'English',
    rtl: 'RTL',
    ltr: 'LTR',
    rtlLabel: 'من اليمين إلى اليسار',
    ltrLabel: 'من اليسار إلى اليمين',
    light: 'فاتح',
    dark: 'داكن',
    comfortable: 'مريحة',
    compact: 'مضغوطة',
    mobile: 'جوال',
    theme: 'السمة: DGA، قابلة للتخصيص',
    themeLabel: 'السمة الافتراضية DGA، وهي قابلة للتخصيص: دليل السمات على GitHub',
    preview: 'المعاينة',
    previewTitle: (name: string, example: string) => `معاينة ${name}: ${example}`,
    code: 'الشيفرة',
    files: 'ملفات المثال',
    setup: 'ملف الإعداد، للقراءة فقط',
    copy: 'نسخ',
    copied: 'نُسخ',
    copyLabel: (file: string) => `نسخ ${file}`,
    copyFailed: 'تعذّر النسخ. حدّد الشيفرة وانسخها يدويًا.',
    reset: 'استعادة',
    resetLabel: 'استعادة الشيفرة الأصلية للمثال',
    edited: 'معدَّل',
    running: 'جارٍ التشغيل',
    ready: 'جاهز',
    compilerLoading: 'جارٍ تحميل المترجم',
    failed: 'تعذّر تشغيل المثال',
    failedShort: 'خطأ',
    line: (n: number) => `السطر ${n}`,
    loading: 'جارٍ التحميل',
    loadFailed: 'تعذّر تحميل أمثلة المكوّن. تحقّق من الاتصال ثم أعد المحاولة.',
    retry: 'أعد المحاولة',
    noscript: 'يحتاج المحرر الحي إلى JavaScript. التوثيق الكامل متاح على GitHub.',
  },
  en: {
    title: 'Hawiyah · A component library built to comply with the DGA Platforms Code',
    description: 'A short guide to Hawiyah: install the packages, import the styles, and try any component in a live editor in JavaScript, React, Vue and Angular.',
    attribution: 'Developed by the Development Team in the National Platforms Sector — National Information Center',
    skip: 'Skip to the editor',
    brand: 'Hawiyah',
    menu: 'Menu',
    navigation: 'Main navigation',
    navStart: 'Get started',
    navEditor: 'Editor',
    navDocs: 'Docs on GitHub',
    switchLang: 'العربية',
    switchLangLabel: 'اقرأ الدليل بالعربية',
    version: (v: string) => `Version ${v}`,

    heading: 'Start with Hawiyah in five steps',
    lead: 'Hawiyah is a UI component library built to comply with the DGA Platforms Code. Each step below sets up the editor beside it.',
    stepLabel: (n: number) => `Step ${n}`,
    showInEditor: 'Show it in the editor',

    s1: 'Install the packages',
    s1Body: 'Each framework needs two packages: the stylesheet `@hawiyah/styles` and one adapter. Choose your framework; the editor shows every example in that framework.',
    s1Framework: 'Framework',
    s1Requires: {
      vanilla: 'Nothing else is required.',
      react: 'Requires React 19 and React DOM 19.',
      vue: 'Requires Vue 3.5 or a later 3.x release.',
      angular: 'Requires Angular 22 and RxJS 7.8 or a later 7.x release.',
    } as Record<Framework, string>,
    commandLabel: 'Install command',

    s2: 'Import the stylesheet once',
    s2Body: 'Import `@hawiyah/styles/styles.css` once, at the entry point of the application. The fonts file `fonts.css` and the reset `reset.css` are optional. The editor shows this file in its second tab.',

    s3: 'Use a component',
    s3Body: (n: number) => `Pick any of the ${n} components from the list at the top of the editor, then one of its examples. Edit the code and the preview updates as you type; then copy it into your project.`,
    s3Current: 'Current component:',
    s3Docs: 'its full documentation on GitHub',

    s4: 'Set the language and direction',
    s4Body: '`lang` sets the language of the content and `dir` the reading direction; the two are independent. The packages hold no built-in text: the application writes every word. Flip the direction and watch each element move to its mirrored place.',
    s4Action: 'Flip the direction',

    s5: 'Mode, density and theme',
    s5Body: 'The default theme is DGA, with its main palette in light mode. Dark mode and density are attributes written on any container, and the theme can be customized with `data-hw-theme` and semantic CSS variables.',
    s5Action: 'Try dark mode',
    s5ActionLight: 'Back to light mode',
    s5Theming: 'Theming and customization guide',

    docsHeading: 'Full documentation on GitHub',
    docsBody: 'This guide is short on purpose. The full reference of every component, with its APIs, keyboard and accessibility, is in the Markdown files of the repository.',
    guides: {
      'getting-started': 'Getting started',
      vanilla: 'JavaScript without a framework',
      react: 'React',
      vue: 'Vue',
      angular: 'Angular',
      theming: 'Themes and typography',
      accessibility: 'Accessibility',
      alignment: 'DGA alignment',
    } as Record<string, string>,
    allComponents: 'All component pages',
    changelog: 'Changelog and known defects',
    compliance: 'Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification.',
    license: (v: string) => `Version ${v}, Apache License 2.0.`,
    external: '(opens on GitHub)',

    editor: 'Live editor',
    component: 'Component',
    example: 'Example',
    framework: 'Framework',
    language: 'Language',
    direction: 'Direction',
    mode: 'Mode',
    density: 'Density',
    previous: 'Previous component',
    next: 'Next component',
    docs: 'Docs',
    docsLabel: (name: string) => `${name} documentation on GitHub`,
    langAr: 'العربية',
    langEn: 'English',
    rtl: 'RTL',
    ltr: 'LTR',
    rtlLabel: 'Right to left',
    ltrLabel: 'Left to right',
    light: 'Light',
    dark: 'Dark',
    comfortable: 'Comfortable',
    compact: 'Compact',
    mobile: 'Mobile',
    theme: 'Theme: DGA, customizable',
    themeLabel: 'The default theme is DGA, and it can be customized: theming guide on GitHub',
    preview: 'Preview',
    previewTitle: (name: string, example: string) => `Preview of ${name}: ${example}`,
    code: 'Code',
    files: 'Files of the example',
    setup: 'Setup file, read only',
    copy: 'Copy',
    copied: 'Copied',
    copyLabel: (file: string) => `Copy ${file}`,
    copyFailed: 'Copy failed. Select the code and copy it manually.',
    reset: 'Reset',
    resetLabel: 'Restore the original code of the example',
    edited: 'Edited',
    running: 'Running',
    ready: 'Ready',
    compilerLoading: 'Loading the compiler',
    failed: 'The example could not run',
    failedShort: 'Error',
    line: (n: number) => `Line ${n}`,
    loading: 'Loading',
    loadFailed: 'The examples of this component could not be loaded. Check the connection and try again.',
    retry: 'Try again',
    noscript: 'The live editor needs JavaScript. The full documentation is on GitHub.',
  },
};

export type Texts = (typeof t)['en'];
export const texts = (lang: Lang): Texts => t[lang] as Texts;

/** Escapes text and turns `code` spans into <code> elements (with dir=ltr). */
export function rich(text: string): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return escaped.replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
}

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
