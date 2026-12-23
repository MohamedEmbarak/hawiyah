// alert-page: notices at the top of a page, before a header that stays in view: an important one with a title, a button and a
// close button, and below it the notice of a service on trial. Around them the link that skips to the content, the stamp of
// the site and the question about cookies.
import { alertCase } from '../shared/alerts';

export default alertCase((t, own) => ({
  page: `<div><a class="hw-skip-link" href="#${own('content')}">${t('Skip to the content', 'تجاوز إلى المحتوى')}</a>
    <aside class="hw-site-verification" aria-label="${t('About this site', 'عن هذا الموقع')}"><details><summary><span>${t('An official government website', 'موقع حكومي رسمي')}</span></summary></details></aside>
    <section class="hw-cookie-consent" aria-labelledby="${own('cookies')}"><h2 id="${own('cookies')}">${t('Cookies', 'ملفات تعريف الارتباط')}</h2><p>${t('Choose the optional cookies.', 'اختر ملفات تعريف الارتباط الاختيارية.')}</p><div class="hw-button-group"><button type="button" class="hw-button" data-variant="primary">${t('Accept', 'قبول')}</button><button type="button" class="hw-button" data-variant="secondary">${t('Reject', 'رفض')}</button></div></section>
    <div class="fixture-messages fixture-notices" data-messages="notices"></div>
    <header class="fixture-sticky"><div class="hw-container"><a class="hw-link" href="#home">${t('Licences', 'التراخيص')}</a></div></header>
    <div class="hw-container fixture-long" id="${own('content')}" tabindex="-1"><h3>${t('Renew a licence', 'تجديد رخصة')}</h3><p>${t('You need the number of the licence.', 'تحتاج إلى رقم الرخصة.')}</p></div></div>`,
  lists: {
    notices: [
      {
        id: 'notice', tone: 'warning', placement: 'page', title: t('The service stops on Thursday at 22:00', 'تتوقف الخدمة يوم الخميس الساعة 22:00'),
        text: [{ text: t('It opens again on Sunday. Send your request before that. ', 'تعود يوم الأحد. أرسل طلبك قبل ذلك. ') }, { link: t('Planned maintenance', 'الصيانة المجدولة'), href: '#maintenance' }],
        actions: [{ text: t('Remind me', 'ذكّرني') }], close: t('Close', 'إغلاق'), leaves: 'at once', finalFocus: '#content',
      },
      {
        id: 'trial', tone: 'neutral', placement: 'page', size: 'sm', icon: false,
        text: [{ badge: t('Beta', 'تجريبي') }, { text: t(' This service is new. ', ' هذه الخدمة جديدة. ') }, { link: t('Tell us what you think', 'شاركنا رأيك'), href: '#feedback' }],
      },
    ],
  },
}));
