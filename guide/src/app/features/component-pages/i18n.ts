import headings from '../../i18n/evidence-headings.json';
import { Texts } from '../../i18n/text';

/** Texts of the evidence panel. The evidence itself is English text of components.json and CHANGELOG.md. */
export interface EvidenceTexts {
  /** The two headings; also read by build step 20 (src/app/i18n/evidence-headings.json). */
  readonly evidence: string;
  readonly open: string;
  /** Adapter names, as the framework tabs name them. */
  readonly adapters: Readonly<Record<string, string>>;
  readonly list: (items: readonly string[]) => string;
  readonly built: (adapters: string) => string;
  readonly verified: (adapters: string) => string;
  readonly noneVerified: string;
  readonly entriesIntro: string;
  readonly noEvidence: (name: string) => string;
  /** The labels of the fields of an evidence entry, one field per line. */
  readonly fields: Readonly<Record<'adapter' | 'kind' | 'scope' | 'tests' | 'result' | 'date' | 'command' | 'source', string>>;
  /** The line of the kinds of evidence that some built adapters have and others do not. */
  readonly gapsIntro: string;
  /** Between two items of a line: a semicolon in the page's language. */
  readonly separator: string;
  readonly notesIntro: string;
  /** keyboard: the list ends with the item of keyboardUnchecked. */
  readonly openIntro: (version: string, keyboard: boolean) => string;
  readonly noOpen: (name: string, version: string) => string;
  /** The open item of a component whose keyboard outcomes keyboard-exceptions.json leaves unchecked. */
  readonly keyboardUnchecked: string;
  readonly defect: (version: string) => string;
  readonly difference: string;
  /** Before the id of a documented difference shown under the Known defects entry it cites. */
  readonly differenceOf: string;
}

const ADAPTERS = { vanilla: 'JavaScript', react: 'React', vue: 'Vue', angular: 'Angular' };

export const evidenceTexts: Texts<EvidenceTexts> = {
  en: {
    ...headings.en,
    adapters: ADAPTERS,
    list: (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`),
    built: (adapters) => `Built in ${adapters}.`,
    verified: (adapters) => `Recorded as verified in components.json: ${adapters}.`,
    noneVerified: 'No adapter is recorded as verified in components.json.',
    entriesIntro: 'The tests that components.json records, with their scope, result and date:',
    noEvidence: (name) => `No verification evidence is recorded for ${name} in components.json.`,
    fields: { adapter: 'Adapter', kind: 'Kind', scope: 'Scope', tests: 'Tests', result: 'Result', date: 'Date', command: 'Command', source: 'Source' },
    gapsIntro: 'Kinds of evidence that components.json records for some adapters and not for others, with the adapters that have none:',
    separator: '; ',
    notesIntro: 'Notes recorded in components.json:',
    openIntro: (version, keyboard) => (keyboard
      ? `Each entry of Known defects in ${version} in CHANGELOG.md that names this component, each documented difference of the equivalence check, and the keyboard behaviour that the checks of the guide do not verify yet:`
      : `Each entry of Known defects in ${version} in CHANGELOG.md that names this component, and each documented difference of the equivalence check:`),
    noOpen: (name, version) => `No entry of Known defects in ${version} in CHANGELOG.md and no documented difference of the equivalence check names ${name}.`,
    keyboardUnchecked: 'The keyboard behaviour in the keyboard table of this page is documented from the READMEs of the installed packages and is not yet verified by the keyboard checks of the guide.',
    defect: (version) => `CHANGELOG.md, Known defects in ${version}`,
    difference: 'documented difference',
    differenceOf: 'Documented difference of the equivalence check',
  },
  ar: {
    ...headings.ar,
    adapters: ADAPTERS,
    // Arabic repeats و before each further name.
    list: (items) => [items[0] ?? '', ...items.slice(1).map((item) => ` و${item}`)].join(''),
    built: (adapters) => `المكوّن مبني في المحوّلات: ${adapters}.`,
    verified: (adapters) => `المحوّلات المسجّلة بوصفها متحقَّقًا منها في components.json: ${adapters}.`,
    noneVerified: 'لا يسجّل components.json أي محوّل بوصفه متحقَّقًا منه.',
    entriesIntro: 'الاختبارات التي يسجّلها components.json، مع نطاقها ونتيجتها وتاريخها:',
    noEvidence: (name) => `لا يسجّل components.json أي دليل تحقق للمكوّن: ${name}.`,
    fields: { adapter: 'المحوّل', kind: 'الفئة', scope: 'النطاق', tests: 'الاختبارات', result: 'النتيجة', date: 'التاريخ', command: 'الأمر', source: 'المصدر' },
    gapsIntro: 'فئات الأدلة التي يسجّلها components.json لبعض المحوّلات دون غيرها، مع المحوّلات التي لا دليل لها منها:',
    separator: '؛ ',
    notesIntro: 'الملاحظات المسجّلة في components.json:',
    openIntro: (version, keyboard) => (keyboard
      ? `كل بند من العيوب المعروفة في الإصدار ${version} في CHANGELOG.md يذكر هذا المكوّن، وكل اختلاف موثّق في فحص التكافؤ، وسلوك لوحة المفاتيح الذي لم تتحقق منه فحوص الدليل بعد:`
      : `كل بند من العيوب المعروفة في الإصدار ${version} في CHANGELOG.md يذكر هذا المكوّن، وكل اختلاف موثّق في فحص التكافؤ:`),
    noOpen: (name, version) => `لا بند مفتوحًا للمكوّن: ${name}، فلا يذكره أي بند من العيوب المعروفة في الإصدار ${version} في CHANGELOG.md، ولا أي اختلاف موثّق في فحص التكافؤ.`,
    keyboardUnchecked: 'سلوك لوحة المفاتيح في جدول التفاعل من لوحة المفاتيح في هذه الصفحة موثّق من ملفات README للحزم المثبّتة، ولم تتحقق منه فحوص لوحة المفاتيح في الدليل بعد.',
    defect: (version) => `CHANGELOG.md، العيوب المعروفة في الإصدار ${version}`,
    difference: 'اختلاف موثّق',
    differenceOf: 'اختلاف موثّق في فحص التكافؤ',
  },
};

export interface ComponentPageTexts {
  /** Name of the content navigation of a reference view. */
  readonly onThisPage: string;
  /** Link from a brief view to its reference view. */
  readonly fullReference: string;
  /** Name of the side navigation, title of the navigation drawer and text of its button. */
  readonly sideNavLabel: string;
  /** Name of the drawer's close button. */
  readonly close: string;
  /** Document title of a brief view. */
  readonly briefTitle: (name: string) => string;
  /** Document title of a reference view. */
  readonly referenceTitle: (name: string) => string;
  /** Meta description of a reference view, distinct from the brief view's summary sentence. */
  readonly referenceDescription: (name: string) => string;
}

export const componentPageTexts: Texts<ComponentPageTexts> = {
  en: {
    onThisPage: 'On this page',
    fullReference: 'Full reference',
    sideNavLabel: 'Component pages',
    close: 'Close',
    briefTitle: (name) => `${name} · Hawiyah`,
    referenceTitle: (name) => `${name} reference · Hawiyah`,
    referenceDescription: (name) => `API reference of ${name} for the four Hawiyah adapters: JavaScript, React, Vue and Angular.`,
  },
  ar: {
    onThisPage: 'في هذه الصفحة',
    fullReference: 'المرجع الكامل',
    sideNavLabel: 'صفحات المكوّنات',
    close: 'إغلاق',
    briefTitle: (name) => `${name} · هوية`,
    referenceTitle: (name) => `مرجع المكوّن: ${name} · هوية`,
    referenceDescription: (name) => `المرجع البرمجي لمكوّن ${name} في محوّلات هوية الأربعة: JavaScript وReact وVue وAngular.`,
  },
};
