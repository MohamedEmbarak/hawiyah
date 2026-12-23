// alert: a message in every tone and variant, with the parts it can have: a title that is a heading or none, a word for the
// tone, another icon or none, buttons; and messages that go away after a press on their close button or on an action, with
// and without a place for the focus.
import { alertCase, type Message } from '../shared/alerts';

export default alertCase((t, own) => {
  const details = { link: t('Read the details', 'اقرأ التفاصيل'), href: '#details' }, close = t('Close', 'إغلاق');
  const said: [Message['tone'], string, string][] = [
    ['neutral', t('The office is closed on Friday', 'المكتب مغلق يوم الجمعة'), t('It opens again on Sunday. ', 'يفتح من جديد يوم الأحد. ')],
    ['info', t('New opening hours from Sunday', 'مواعيد عمل جديدة ابتداءً من الأحد'), t('The office opens at 8:00. ', 'يفتح المكتب الساعة 8:00. ')],
    ['success', t('Your request was sent', 'أُرسل طلبك'), t('The answer comes within three days. ', 'يصلك الرد خلال ثلاثة أيام. ')],
    ['warning', t('Your licence ends in ten days', 'تنتهي رخصتك خلال عشرة أيام'), t('Renew it before 12 March. ', 'جددها قبل 12 مارس. ')],
    ['danger', t('Your file was not uploaded', 'لم يُرفع ملفك'), t('It is larger than 5 MB. ', 'حجمه أكبر من 5 ميجابايت. ')],
  ];
  const variants = [undefined, 'outline', 'minimal'] as const;
  const returned = [{ text: t('Request ', 'أُعيد الطلب ') }, { number: 'HW-1024' }, { text: t(' was returned', ' إليك') }], missing = [{ text: t('Add the missing page of the contract.', 'أضف الصفحة الناقصة من العقد.') }];
  const choices = [{ text: t('Send the request again', 'إعادة إرسال الطلب مرة أخرى') }, { text: t('Save it as a draft', 'حفظ الطلب ضمن المسودات') }];
  const saved = { tone: 'success', title: t('Your draft was saved', 'حُفظت مسودتك'), close } as const;
  return {
    page: `<div class="hw-stack"><div class="fixture-messages" data-messages="tones"></div><div class="fixture-messages" data-messages="parts"></div>
      <h3 id="${own('list')}">${t('Drafts', 'المسودات')}</h3><div class="fixture-messages" data-messages="closing"></div><div class="hw-field"><label class="hw-label" for="${own('search')}">${t('Search the drafts', 'البحث في المسودات')}</label><input class="hw-input" id="${own('search')}"></div></div>`,
    lists: {
      tones: said.flatMap(([tone, title, text]) => variants.map((variant): Message => ({ id: `${tone}-${variant ?? 'default'}`, tone, variant, title, text: [{ text }, details] }))),
      parts: [
        { id: 'line', tone: 'info', text: [{ text: said[1]![1] }] },
        { id: 'line-close', tone: 'info', text: [{ text: said[1]![1] }], close },
        { id: 'heading', tone: 'warning', headingLevel: 3, parts: returned, text: missing },
        { id: 'paragraph', tone: 'warning', parts: returned, text: missing },
        { id: 'word', tone: 'warning', toneLabel: t('Warning:', 'تحذير:'), title: t('The service stops at 22:00', 'تتوقف الخدمة الساعة 22:00') },
        { id: 'icon', tone: 'neutral', icon: 'calendar-03', title: said[0]![1] },
        { id: 'no-icon', tone: 'neutral', icon: false, title: said[0]![1] },
        { id: 'actions', tone: 'danger', title: t('Your request was not sent', 'لم يُرسل طلبك'), text: [{ text: t('The connection was lost. ', 'انقطع الاتصال. ') }, details], actions: choices },
        { id: 'actions-close', tone: 'danger', title: t('Your request was not sent', 'لم يُرسل طلبك'), text: [{ text: t('The connection was lost. ', 'انقطع الاتصال. ') }, details], actions: choices, close },
      ],
      closing: [
        { ...saved, id: 'now', actions: [{ text: t('Undo', 'تراجع') }], leaves: 'at once', finalFocus: '#list' },
        { ...saved, id: 'later', actions: [{ text: t('Undo', 'تراجع') }], leaves: 'later', finalFocus: '#list' },
        { ...saved, id: 'own', leaves: 'at once' },
      ],
    },
  };
});
