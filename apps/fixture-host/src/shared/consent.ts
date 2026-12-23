// Content of the cookie cases: the texts, and the server that keeps the choice. The packages have neither.
import type { CookieCategory } from '@hawiyah/core';
import type { FixtureContext } from '../host';

type Translate = FixtureContext['t'];

export const consentTexts = (t: Translate) => ({
  title: t('Cookies on this service', 'ملفات تعريف الارتباط في هذه الخدمة'),
  description: t('We use optional cookies to measure how the service is used and to improve it.', 'نستخدم ملفات تعريف ارتباط اختيارية لقياس استخدام الخدمة وتحسينها.'),
  policyLabel: t('Cookie policy', 'سياسة ملفات تعريف الارتباط'),
  acceptLabel: t('Accept all', 'قبول الكل'),
  rejectLabel: t('Reject all', 'رفض الكل'),
  preferencesLabel: t('Manage preferences', 'إدارة التفضيلات'),
  loadingMessage: t('Saving your choice', 'جارٍ حفظ اختيارك'),
  errorMessage: t('Your choice was not saved. Try again.', 'لم يُحفظ اختيارك. حاول مرة أخرى.'),
  hideLabel: t('Hide this message', 'إخفاء الرسالة'),
  undoLabel: t('Undo', 'تراجع'),
});
export const answerOf = (t: Translate, choice: string | undefined) =>
  choice === 'accepted' ? t('You accepted the optional cookies.', 'قبلت ملفات تعريف الارتباط الاختيارية.') : t('You rejected the optional cookies.', 'رفضت ملفات تعريف الارتباط الاختيارية.');

export const categories = (t: Translate): CookieCategory[] => [
  { id: 'necessary', label: t('Necessary cookies', 'ملفات تعريف الارتباط الضرورية'), description: t('They keep you signed in and protect your data. The service does not work without them.', 'تُبقي جلسة الدخول وتحمي بياناتك، ولا تعمل الخدمة من دونها.'), required: true },
  { id: 'statistics', label: t('Statistics', 'الإحصاءات'), description: t('They count visits and show which pages are used most.', 'تحصي الزيارات وتبيّن الصفحات الأكثر استخدامًا.') },
  { id: 'comfort', label: t('Settings that you chose', 'إعداداتك المختارة'), description: t('They remember the text size and the language.', 'تحفظ حجم النص واللغة.') },
];

/** The page around the component in every adapter: a link that takes the focus when the region closes, and two buttons with
 * which a test lets the server answer. The component is mounted in `place`, beside them. */
export function consentPage(root: HTMLElement, { t }: Pick<FixtureContext, 't'>) {
  root.insertAdjacentHTML('beforeend', `<div class="hw-cluster"><a class="hw-link" href="#services" data-after>${t('Services', 'الخدمات')}</a><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-answer="success">${t('The server saves it', 'الخادم يحفظ')}</button><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-answer="error">${t('The server fails', 'الخادم يتعطل')}</button></div><div></div>`);
  const key = `hw-consent-${root.closest('section')!.dataset.adapter}`;
  let answered: (status: 'success' | 'error') => void = () => {};
  for (const button of root.querySelectorAll<HTMLElement>('[data-answer]')) button.addEventListener('click', () => answered(button.dataset.answer as 'success' | 'error'));
  return {
    place: root.lastElementChild as HTMLElement,
    finalFocus: () => root.querySelector<HTMLElement>('[data-after]'),
    /** The last callback runs when the server has answered. */
    onAnswer(callback: typeof answered) { answered = callback; },
    /** What the application keeps, so that a reload does not ask again. */
    stored: () => sessionStorage.getItem(key) !== null,
    store(choice: string | null) { if (choice === null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, choice); },
  };
}
