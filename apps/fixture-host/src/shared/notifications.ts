// Content of the notification-list cases: messages about service requests. The texts, the data and what happens to an entry
// are the application's part; the packages have none of them.
import type { FixtureContext } from '../host';

type Translate = FixtureContext['t'];

export interface Message { id: string; title: string; description?: string; href?: string; dateTime?: string; dateLabel?: string; read?: boolean }

export const notificationTexts = (t: Translate) => ({
  label: t('Notifications', 'الإشعارات'),
  emptyMessage: t('No notifications.', 'لا توجد إشعارات.'),
  unreadLabel: t('Unread', 'غير مقروء'),
  getMarkReadLabel: t('Mark as read', 'تحديد كمقروء'),
  getDismissLabel: t('Remove: {title}', 'إزالة: {title}'),
});

const message = (t: Translate, id: string, title: [string, string], description: [string, string], date: [string, string, string], more: Partial<Message> = {}): Message =>
  ({ id, title: t(...title), description: t(...description), dateTime: date[0], dateLabel: t(date[1], date[2]), ...more });

export const messages = (t: Translate): Message[] => [
  message(t, 'approved', ['Request 1042 was approved', 'اعتُمد الطلب 1042'], ['Your commercial licence is ready to download.', 'رخصتك التجارية جاهزة للتنزيل.'], ['2026-10-28T09:00:00+03:00', '28 October 2026', '28 أكتوبر 2026'], { href: '#request-1042' }),
  message(t, 'document', ['A document is missing from your request to change the activity of a commercial establishment', 'ينقص مستند في طلبك لتغيير نشاط المنشأة التجارية'], ['Upload the lease contract by 5 November, or the request is closed.', 'ارفع عقد الإيجار قبل 5 نوفمبر، وإلا أُغلق الطلب.'], ['2026-10-27T14:30:00+03:00', '27 October 2026', '27 أكتوبر 2026']),
  message(t, 'received', ['Request 1042 was received', 'استُلم الطلب 1042'], ['It is waiting for review.', 'الطلب بانتظار المراجعة.'], ['2026-10-26T10:15:00+03:00', '26 October 2026', '26 أكتوبر 2026'], { href: '#request-1042', read: true }),
  message(t, 'account', ['Your e-mail address was changed', 'غُيِّر عنوان بريدك الإلكتروني'], ['If you did not do this, contact support.', 'إن لم تغيّره أنت فتواصل مع الدعم.'], ['2026-10-20T08:00:00+03:00', '20 October 2026', '20 أكتوبر 2026'], { read: true }),
];

const dismissIcon = '<span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span>';
/** One entry as a page of vanilla writes it. */
export const entryMarkup = (t: Translate, item: Message) => {
  const text = notificationTexts(t);
  return `<li data-hw-notification-id="${item.id}" data-state="${item.read ? 'read' : 'unread'}"><h3>${item.href ? `<a class="hw-link" href="${item.href}">${item.title}</a>` : item.title}</h3>${item.read ? '' : `<span class="hw-badge" data-tone="info">${text.unreadLabel}</span>`}${item.description ? `<p>${item.description}</p>` : ''}${item.dateLabel ? `<time datetime="${item.dateTime}">${item.dateLabel}</time>` : ''}${item.read ? '' : `<div class="hw-notification-actions"><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-mark-read>${text.getMarkReadLabel}</button></div>`}<button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-dismiss aria-label="${text.getDismissLabel.replace('{title}', item.title)}">${dismissIcon}</button></li>`;
};
