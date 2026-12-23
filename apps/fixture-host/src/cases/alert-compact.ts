// alert-compact: small messages where there is little room: in a card, in a cell of a table and in a dialog, and over the
// whole width, where the button of a message stands at the end of its line.
import { alertCase, type Message } from '../shared/alerts';

export default alertCase((t, own) => {
  const close = t('Close', 'إغلاق'), small = { size: 'sm' } as const, paid = t('The fee is paid', 'سُدّدت الرسوم'), rejected = t('The file was not accepted', 'لم يُقبل الملف');
  const message: Message = { ...small, id: 'message', tone: 'danger', text: [{ text: rejected }], actions: [{ text: t('Choose another', 'اختيار ملف آخر') }], close };
  return {
    page: `<div class="hw-stack"><div class="hw-card"><div class="hw-card-body"><div class="fixture-messages" data-messages="card"></div></div></div>
      <div class="hw-table-wrap"><table class="hw-table"><caption>${t('Fees', 'الرسوم')}</caption><thead><tr><th scope="col">${t('Request', 'الطلب')}</th><th scope="col">${t('State', 'الحالة')}</th></tr></thead><tbody><tr><td><bdi>HW-1024</bdi></td><td><div class="fixture-messages" data-messages="cell"></div></td></tr></tbody></table></div>
      <dialog class="hw-dialog" id="${own('dialog')}" aria-labelledby="${own('dialog-title')}"><div class="hw-dialog-header"><h2 id="${own('dialog-title')}">${t('Send the request', 'إرسال الطلب')}</h2></div><div class="hw-dialog-body"><div class="fixture-messages" data-messages="dialog"></div></div></dialog>
      <div class="fixture-messages" data-messages="wide"></div></div>`,
    lists: {
      card: [{ ...small, id: 'card', tone: 'success', text: [{ text: paid }], close }],
      cell: [{ ...small, id: 'cell', tone: 'warning', text: [{ text: t('Pay before 12 March', 'سدّد قبل 12 مارس') }] }, { ...small, id: 'cell-close', tone: 'warning', text: [{ text: t('Pay before 12 March', 'سدّد قبل 12 مارس') }], close }],
      dialog: [{ ...message, id: 'dialog-message' }],
      wide: [message, { ...message, id: 'without-actions', actions: undefined }, { ...message, id: 'titled', title: t('Contract', 'العقد') }, { ...message, id: 'normal', size: undefined }],
    },
  };
});
