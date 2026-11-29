import compliance from '../../i18n/compliance.json';
import { Texts } from '../../i18n/text';

/** The seven package names without scope, in the order of the packages section. */
export type PackageKey = 'tokens' | 'styles' | 'core' | 'vanilla' | 'react' | 'vue' | 'angular';

/** One entry of the questions section; code and package names in the answer stand between backticks. */
export interface Question {
  readonly q: string;
  readonly a: string;
}

/** Landing strings (landing.textKeys). Pane texts follow the pane's language, all others the page language. */
export interface LandingTexts {
  readonly documentTitle: string;
  /** Meta description and og:description of the landing, with the number of catalogued components. */
  readonly description: (n: number) => string;
  readonly lead: {
    /** The statement: the phrases joined with spaces (h1 text, accessible name, JSON-LD description). */
    readonly statement: string;
    /** The statement in its meaningful line breaks; each name stays inside one phrase. */
    readonly phrases: readonly string[];
    /** The subheadline, with the number of catalogued components. */
    readonly body: (n: number) => string;
    /** The one primary action of the first screen, to the getting started guide. */
    readonly primary: string;
    readonly commandLabel: string;
    readonly version: (v: string) => string;
    readonly renderedBy: string;
    /** The text link of the notes to the compliance section. */
    readonly complianceLink: string;
    /** Group label of the framework selector of the lead. */
    readonly frameworkLabel: string;
    /** Visible text and accessible name of the button while the commands rotate. */
    readonly pause: string;
    readonly pauseLabel: string;
    /** Visible text and accessible name of the button while the rotation is paused. */
    readonly resume: string;
    readonly resumeLabel: string;
    /** Title of the list of all commands shown without JavaScript. */
    readonly allCommands: string;
  };
  readonly code: { readonly terminal: string };
  readonly duo: {
    readonly heading: string;
    readonly controlsHeading: string;
    readonly controlsHint: string;
    readonly target: string;
    readonly containerA: string;
    readonly containerB: string;
    readonly language: string;
    readonly direction: string;
    readonly rtl: string;
    readonly ltr: string;
    readonly mode: string;
    readonly light: string;
    readonly dark: string;
    readonly density: string;
    readonly comfortable: string;
    readonly compact: string;
    readonly reset: string;
    readonly resetDone: string;
    readonly announce: (c: string, l: string, d: string, m: string, n: string) => string;
  };
  readonly pane: {
    readonly tabsLabel: string;
    readonly details: string;
    readonly summary: string;
    readonly name: string;
    readonly sampleName: string;
    readonly date: string;
    readonly otherGregorian: (date: string) => string;
    readonly otherHijri: (date: string) => string;
    readonly noDate: string;
    readonly continue: string;
    readonly edit: string;
    readonly calendarLabel: string;
    readonly openLabel: string;
    readonly closeLabel: string;
    readonly previousLabel: string;
    readonly nextLabel: string;
    readonly calendarSystemLabel: string;
    readonly gregorianLabel: string;
    readonly hijriLabel: string;
    readonly rangeLabel: string;
    readonly invalidMessage: string;
    readonly unsupportedMessage: string;
  };
  readonly install: {
    readonly heading: string;
    readonly framework: string;
    readonly manager: string;
    readonly step1: string;
    readonly step2: string;
    /** The sentence around the attribute name data-hw-theme (shown as code, never at the end of the sentence). */
    readonly themeNote: { readonly before: string; readonly after: string };
    readonly bundlerNote: string;
    readonly step3: string;
    readonly resultTitle: string;
    readonly renderedBy: string;
    readonly step4: string;
    readonly toComponents: string;
    readonly toEditor: string;
  };
  readonly packages: {
    readonly heading: string;
    readonly intro: (v: string, n: number) => string;
    readonly npmLink: string;
    readonly descriptions: Readonly<Record<PackageKey, string>>;
  };
  readonly compliance: {
    readonly heading: string;
    readonly statement: string;
    readonly evidence: string;
    readonly alignment: string;
    readonly coverage: string;
    readonly validation: string;
    readonly dga: string;
  };
  readonly questions: {
    readonly heading: string;
    readonly items: (pin: string) => readonly Question[];
  };
}

/** The lead statements: the first sentence of the English compliance sentence and the first clause of the Arabic one, never reworded. */
const EN_LEAD = `${compliance.en.split('. ')[0]}.`;
const AR_LEAD = `${compliance.ar.split('،')[0]}.`;

/** The statement in phrases that break only between each other: words 0-5, 6-9 and 10 on, in both languages. */
function phrasesOf(statement: string): readonly string[] {
  const words = statement.split(' ');
  return [words.slice(0, 6), words.slice(6, 10), words.slice(10)].map((part) => part.join(' '));
}

const EN_PHRASES = phrasesOf(EN_LEAD);
const AR_PHRASES = phrasesOf(AR_LEAD);

export const landingTexts: Texts<LandingTexts> = {
  en: {
    documentTitle: `Hawiyah · UI components ${EN_PHRASES.slice(1).join(' ').slice(0, -1)}`,
    description: (n) =>
      `${EN_LEAD.slice(0, -1)}, with ${n} components for JavaScript, React, Vue and Angular in Arabic and English.`,
    lead: {
      statement: EN_PHRASES.join(' '),
      phrases: EN_PHRASES,
      body: (n) =>
        `It provides ${n} components for JavaScript, React, Vue and Angular, in Arabic and English. Language, direction, colour mode and density are independent attributes of each container.`,
      primary: 'Get started',
      commandLabel: 'Install command for the selected framework and package manager',
      version: (v) => `Version ${v}, Apache License 2.0.`,
      renderedBy: 'This page is rendered with',
      complianceLink: 'Compliance evidence',
      frameworkLabel: 'Framework of the install command',
      pause: 'Pause',
      pauseLabel: 'Pause the rotation of the install commands',
      resume: 'Resume',
      resumeLabel: 'Resume the rotation of the install commands',
      allCommands: 'Install command for each framework',
    },
    code: { terminal: 'Terminal' },
    duo: {
      heading: 'The same composition in two containers',
      controlsHeading: 'Change one container',
      controlsHint: 'Each container carries its own attributes.',
      target: 'Container',
      containerA: 'Container A',
      containerB: 'Container B',
      language: 'Language',
      direction: 'Direction',
      rtl: 'Right to left',
      ltr: 'Left to right',
      mode: 'Colour mode',
      light: 'Light',
      dark: 'Dark',
      density: 'Density',
      comfortable: 'Comfortable',
      compact: 'Compact',
      reset: 'Reset both containers',
      resetDone: 'Both containers are back to their starting attributes.',
      announce: (c, l, d, m, n) => `${c}: ${l}, ${d}, ${m}, ${n}`,
    },
    pane: {
      tabsLabel: 'Appointment request',
      details: 'Details',
      summary: 'Summary',
      name: 'Full name',
      sampleName: 'Sara Ahmed',
      date: 'Appointment date',
      otherGregorian: (date) => `Gregorian: ${date}`,
      otherHijri: (date) => `Umm al-Qura: ${date}`,
      noDate: 'No date selected',
      continue: 'Continue',
      edit: 'Edit',
      calendarLabel: 'Choose a date',
      openLabel: 'Open the calendar',
      closeLabel: 'Close the calendar',
      previousLabel: 'Previous month',
      nextLabel: 'Next month',
      calendarSystemLabel: 'Calendar system',
      gregorianLabel: 'Gregorian',
      hijriLabel: 'Umm al-Qura',
      rangeLabel: 'Supported range',
      invalidMessage: 'Enter a valid date.',
      unsupportedMessage: 'This date is outside the supported range.',
    },
    install: {
      heading: 'Install',
      framework: 'Framework',
      manager: 'Package manager',
      step1: 'Install the styles package and one adapter.',
      step2: 'Load the stylesheet once.',
      themeNote: { before: 'The attribute', after: 'applies the theme to the element that carries it and to everything inside it.' },
      bundlerNote: 'The JavaScript path assumes a bundler, such as Vite, that resolves package imports.',
      step3: 'Render a first component.',
      resultTitle: 'Result',
      renderedBy: 'Rendered on this page by',
      step4: 'Continue with the component pages and the editor.',
      toComponents: 'Component pages',
      toEditor: 'Open this example in the editor',
    },
    packages: {
      heading: 'Seven packages',
      intro: (v, n) =>
        `All seven packages share one version, currently ${v}, a pre-1.0 release. The catalogue lists ${n} components across four adapters.`,
      npmLink: 'Packages on npm',
      descriptions: {
        tokens: 'Design values and semantic theme variables',
        styles: 'Component styles, layout helpers and an optional reset',
        core: 'Framework-independent behaviour and formatting helpers',
        vanilla: 'Controllers that add behaviour to semantic HTML, with cleanup',
        react: 'React components',
        vue: 'Vue components',
        angular: 'Angular components',
      },
    },
    compliance: {
      heading: 'Compliance',
      statement: compliance.en,
      evidence: 'Compliance is documented requirement by requirement, with test evidence and open items.',
      alignment: 'Alignment with the Platforms Code',
      coverage: 'Coverage',
      validation: 'Validation and test evidence',
      dga: 'The DGA Platforms Code',
    },
    questions: {
      heading: 'Questions',
      items: (pin) => [
        {
          q: 'Is Hawiyah a DGA product?',
          a: `No. ${compliance.en} Compliance is documented requirement by requirement, with test evidence and open items.`,
        },
        {
          q: 'Which frameworks does Hawiyah support?',
          a: 'Plain JavaScript through `@hawiyah/styles` and `@hawiyah/vanilla`, and adapters for React, Vue and Angular. All four are built on the same tokens, styles and behaviour helpers.',
        },
        {
          q: 'Is the API stable?',
          a: `The seven packages share one version, currently ${pin}. It is a pre-1.0 release, so a minor version may still change APIs.`,
        },
        {
          q: 'Do the components include their own text?',
          a: 'No. The application supplies every label, message and accessible name, and the locale used for formatting.',
        },
        {
          q: 'How are Arabic and right-to-left layouts handled?',
          a: 'Set `lang` and `dir` on the application container. Direction is independent of language, and the styles use logical CSS, so the same components serve both directions.',
        },
        {
          q: 'Does Hawiyah support the Umm al-Qura calendar?',
          a: 'Calendar and DatePicker support the Gregorian and Umm al-Qura calendars with ISO date values. The supported Hijri range is 1343-01-01 to 1500-12-30 AH (1924-08-01 to 2077-11-16). Conversion outside it fails explicitly.',
        },
        {
          q: 'Are the reset and the fonts included automatically?',
          a: 'No. `styles.css` includes the tokens. `reset.css` and `fonts.css` are separate, opt-in imports.',
        },
        { q: 'Under which licence is Hawiyah published?', a: 'The Apache License 2.0.' },
      ],
    },
  },
  ar: {
    documentTitle: `هوية · ${AR_LEAD.split(' ').slice(1, 8).join(' ')}`,
    description: (n) =>
      `${AR_LEAD.slice(0, -1)}، تضم ${n} مكوّنًا لـ JavaScript وReact وVue وAngular بالعربية والإنجليزية.`,
    lead: {
      statement: AR_PHRASES.join(' '),
      phrases: AR_PHRASES,
      body: (n) =>
        `تضم ${n} مكوّنًا لـ JavaScript وReact وVue وAngular باللغتين العربية والإنجليزية، واللغة والاتجاه ووضع الألوان والكثافة فيها خصائص مستقلة تُضبط لكل حاوية.`,
      primary: 'ابدأ الاستخدام',
      commandLabel: 'أمر التثبيت لإطار العمل ومدير الحزم المحدَّدَين',
      version: (v) => `الإصدار ${v}، بموجب ترخيص Apache 2.0.`,
      renderedBy: 'هذه الصفحة معروضة باستخدام',
      complianceLink: 'أدلة الامتثال',
      frameworkLabel: 'إطار العمل لأمر التثبيت',
      pause: 'إيقاف مؤقت',
      pauseLabel: 'إيقاف مؤقت لتبديل أوامر التثبيت',
      resume: 'استئناف',
      resumeLabel: 'استئناف تبديل أوامر التثبيت',
      allCommands: 'أمر التثبيت لكل إطار عمل',
    },
    code: { terminal: 'الطرفية' },
    duo: {
      heading: 'التكوين نفسه في حاويتين',
      controlsHeading: 'تعديل إحدى الحاويتين',
      controlsHint: 'تحمل كل حاوية خصائصها الخاصة.',
      target: 'الحاوية',
      containerA: 'الحاوية أ',
      containerB: 'الحاوية ب',
      language: 'اللغة',
      direction: 'الاتجاه',
      rtl: 'من اليمين إلى اليسار',
      ltr: 'من اليسار إلى اليمين',
      mode: 'وضع الألوان',
      light: 'فاتح',
      dark: 'داكن',
      density: 'الكثافة',
      comfortable: 'مريحة',
      compact: 'مضغوطة',
      reset: 'إعادة ضبط الحاويتين',
      resetDone: 'عادت الحاويتان إلى خصائصهما الأولى.',
      announce: (c, l, d, m, n) => `${c}: ${l}، ${d}، ${m}، ${n}`,
    },
    pane: {
      tabsLabel: 'طلب موعد',
      details: 'البيانات',
      summary: 'الملخص',
      name: 'الاسم الكامل',
      sampleName: 'سارة أحمد',
      date: 'تاريخ الموعد',
      otherGregorian: (date) => `بالتقويم الميلادي: ${date}`,
      otherHijri: (date) => `بتقويم أم القرى: ${date}`,
      noDate: 'لم يُحدَّد تاريخ',
      continue: 'متابعة',
      edit: 'تعديل',
      calendarLabel: 'اختيار تاريخ',
      openLabel: 'فتح التقويم',
      closeLabel: 'إغلاق التقويم',
      previousLabel: 'الشهر السابق',
      nextLabel: 'الشهر التالي',
      calendarSystemLabel: 'نظام التقويم',
      gregorianLabel: 'ميلادي',
      hijriLabel: 'أم القرى',
      rangeLabel: 'النطاق المدعوم',
      invalidMessage: 'أدخل تاريخًا صحيحًا.',
      unsupportedMessage: 'هذا التاريخ خارج النطاق المدعوم.',
    },
    install: {
      heading: 'التثبيت',
      framework: 'إطار العمل',
      manager: 'مدير الحزم',
      step1: 'ثبّت حزمة الأنماط وحزمة محوّل واحد.',
      step2: 'حمّل ورقة الأنماط مرة واحدة.',
      themeNote: { before: 'تُطبِّق الخاصية', after: 'السمةَ على العنصر الذي يحملها وعلى كل ما بداخله.' },
      bundlerNote: 'يفترض مسار JavaScript استخدام أداة تجميع، مثل Vite، تحلّ استيراد الحزم.',
      step3: 'اعرض أول مكوّن.',
      resultTitle: 'النتيجة',
      renderedBy: 'معروض في هذه الصفحة باستخدام',
      step4: 'تابع إلى صفحات المكوّنات والمحرر.',
      toComponents: 'صفحات المكوّنات',
      toEditor: 'فتح هذا المثال في المحرر',
    },
    packages: {
      heading: 'سبع حزم',
      intro: (v, n) =>
        `تشترك الحزم السبع في رقم إصدار واحد، وهو حاليًا ${v}، وهو إصدار سابق للإصدار 1.0. ويضم الفهرس ${n} مكوّنًا في أربعة محوّلات.`,
      npmLink: 'الحزم على npm',
      descriptions: {
        tokens: 'قيم التصميم والمتغيرات الدلالية للسمة',
        styles: 'أنماط المكوّنات وأدوات التخطيط وملف إعادة ضبط اختياري',
        core: 'سلوك مشترك مستقل عن الأطر وأدوات للتنسيق',
        vanilla: 'متحكمات تضيف السلوك إلى HTML الدلالي مع إمكانية الإزالة',
        react: 'مكوّنات React',
        vue: 'مكوّنات Vue',
        angular: 'مكوّنات Angular',
      },
    },
    compliance: {
      heading: 'الامتثال',
      statement: compliance.ar,
      evidence: 'يُوثَّق الامتثال لكل متطلب على حدة، مع أدلة الاختبار والبنود المفتوحة.',
      alignment: 'المواءمة مع كود المنصات',
      coverage: 'التغطية',
      validation: 'التحقق وأدلة الاختبار',
      dga: 'كود المنصات لدى هيئة الحكومة الرقمية',
    },
    questions: {
      heading: 'أسئلة شائعة',
      items: (pin) => [
        {
          q: 'هل هوية منتج رسمي لهيئة الحكومة الرقمية؟',
          a: `لا. ${compliance.ar} ويُوثَّق الامتثال لكل متطلب على حدة، مع أدلة الاختبار والبنود المفتوحة.`,
        },
        {
          q: 'ما أطر العمل التي تدعمها هوية؟',
          a: 'JavaScript المجردة عبر الحزمتين `@hawiyah/styles` و`@hawiyah/vanilla`، ومحوّلات لـ React وVue وAngular، وتُبنى الأربعة على رموز التصميم والأنماط ومساعدات السلوك نفسها.',
        },
        {
          q: 'هل الواجهة البرمجية مستقرة؟',
          a: `تشترك الحزم السبع في رقم إصدار واحد، وهو حاليًا ${pin}، وهو إصدار سابق للإصدار 1.0، لذا قد يغيّر إصدار فرعي الواجهات البرمجية.`,
        },
        {
          q: 'هل تتضمن المكوّنات نصوصًا خاصة بها؟',
          a: 'لا. يوفّر التطبيق جميع التسميات والرسائل والأسماء الميسّرة، واللغة المحلية المستخدمة في التنسيق.',
        },
        {
          q: 'كيف تُدعم العربية والتخطيط من اليمين إلى اليسار؟',
          a: 'تُضبط الخاصيتان `lang` و`dir` على حاوية التطبيق، والاتجاه مستقل عن اللغة، وتستخدم الأنماط خصائص CSS المنطقية، فتخدم المكوّنات نفسها الاتجاهين.',
        },
        {
          q: 'هل تدعم هوية تقويم أم القرى؟',
          a: 'يدعم مكوّنا التقويم ومنتقي التاريخ التقويمين الميلادي وأم القرى بقيم تاريخ بصيغة ISO، والنطاق الهجري المدعوم من 1343-01-01 إلى 1500-12-30 هـ (من 1924-08-01 إلى 2077-11-16 م)، ويتوقف التحويل خارجه برسالة صريحة.',
        },
        {
          q: 'هل تُضمَّن إعادة الضبط والخطوط تلقائيًا؟',
          a: 'لا. يتضمن الملف `styles.css` رموز التصميم، أما `reset.css` و`fonts.css` فملفان اختياريان يُستوردان عند الحاجة.',
        },
        { q: 'بموجب أي ترخيص تُنشر هوية؟', a: 'بموجب ترخيص Apache 2.0.' },
      ],
    },
  },
};
