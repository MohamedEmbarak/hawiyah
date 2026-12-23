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

export const settingsTexts = (t: Translate) => ({
  title: t('Cookie settings', 'إعدادات ملفات تعريف الارتباط'),
  description: t('Choose which cookies this service may use. You can change your choice at any time.', 'اختر ملفات تعريف الارتباط التي تستخدمها الخدمة، ويمكنك تغيير اختيارك في أي وقت.'),
  policyLabel: t('Cookie policy', 'سياسة ملفات تعريف الارتباط'),
  requiredLabel: t('Always on', 'مفعّلة دائمًا'),
  confirmLabel: t('Save my choice', 'حفظ اختياري'),
  rejectLabel: t('Reject all', 'رفض الكل'),
  acceptLabel: t('Accept all', 'قبول الكل'),
  loadingMessage: t('Saving your choice', 'جارٍ حفظ اختيارك'),
  errorMessage: t('Your choice was not saved. Try again.', 'لم يُحفظ اختيارك. حاول مرة أخرى.'),
  hideLabel: t('Hide this message', 'إخفاء الرسالة'),
  undoLabel: t('Undo', 'تراجع'),
  closeLabel: t('Close', 'إغلاق'),
  detailsLabel: t('Details: {label}', 'التفاصيل: {label}'),
  detailsOf: (id: string) => id === 'necessary' ? t('session: ends when you leave the service.', 'session: ينتهي عند مغادرتك الخدمة.') : id === 'statistics' ? t('visits: kept for 30 days.', 'visits: يُحفظ 30 يومًا.') : t('display: kept for one year.', 'display: يُحفظ سنة واحدة.'),
});
/** What the settings say after the choice: the kinds that are on. */
export const savedOf = (t: Translate, ids: readonly string[]) => {
  const names = categories(t).filter(({ id }) => ids.includes(id)).map(({ label }) => label);
  return t(`Saved. Cookies that are on: ${names.join(', ')}.`, `حُفظ اختيارك. المفعّلة الآن: ${names.join('، ')}.`);
};
/** The markup that a page of createCookiePreferences holds: one entry for each kind, and the three buttons. */
export const settingsMarkup = (t: Translate, prefix: string, { on = [] as readonly string[], details = false } = {}) => {
  const text = settingsTexts(t);
  const button = (variant: string, kind: string, label: string) => `<button type="button" class="hw-button" data-variant="${variant}" data-size="md" data-hw-save="${kind}">${label}</button>`;
  const entries = categories(t).map(({ id, label, description, required }, index) => `<li><div class="hw-field"><label class="hw-choice" for="${prefix}-${index}"><input class="hw-switch" type="checkbox" role="switch" id="${prefix}-${index}" data-hw-category="${id}"${required ? ' checked readonly aria-disabled="true"' : on.includes(id) ? ' checked' : ''} aria-describedby="${required ? `${prefix}-${index}-required ` : ''}${prefix}-${index}-hint">${label}</label><p class="hw-hint" id="${prefix}-${index}-hint">${description}</p></div>${required ? `<span class="hw-cookie-preferences-required" id="${prefix}-${index}-required">${text.requiredLabel}</span>` : ''}${details ? `<details class="hw-collapsible"><summary>${text.detailsLabel.replace('{label}', label)}</summary><div><p>${text.detailsOf(id)}</p></div></details>` : ''}</li>`).join('');
  return { list: `<ul class="hw-cookie-preferences-list" role="list">${entries}</ul>`, buttons: `<div class="hw-button-group">${button('primary', 'confirm', text.confirmLabel)}${button('secondary', 'reject', text.rejectLabel)}${button('secondary', 'accept', text.acceptLabel)}</div>` };
};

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
