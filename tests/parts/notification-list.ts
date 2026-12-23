import type { Fixture } from './support';

export default {
  vanilla: `<section class="hw-notification-list" aria-labelledby="notices"><h2 id="notices">Notices</h2><ul><li data-state="unread"><h3><a class="hw-link" href="/a">Request 1</a></h3><span class="hw-badge" data-tone="info">New</span></li></ul></section>`,
  react: ({ NotificationList }, h) => [h(NotificationList, { label: 'Notices', emptyMessage: 'None', unreadLabel: 'New', items: [{ id: 'a', title: 'Request 1', href: '/a' }] })],
  vue: ({ NotificationList }, h) => [h(NotificationList, { label: 'Notices', emptyMessage: 'None', unreadLabel: 'New', items: [{ id: 'a', title: 'Request 1', href: '/a' }] })],
  angular: `<hw-notification-list label="Notices" emptyMessage="None" unreadLabel="New" [items]="[{id: 'a', title: 'Request 1', href: '/a'}]" />`,
} satisfies Fixture;
