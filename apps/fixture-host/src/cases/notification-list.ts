// notification-list: messages about service requests, two of them unread. The reader marks one as read or removes it; the
// application does so with its own data. The second message has a long title and no link.
import { Component, signal } from '@angular/core';
import { HwNotificationListComponent } from '@hawiyah/angular';
import { prepareRemovalFocus } from '@hawiyah/core';
import { NotificationList } from '@hawiyah/react';
import { NotificationList as VueNotificationList } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, shallowRef } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { entryMarkup, messages, notificationTexts, type Message } from '../shared/notifications';
import { recorder } from '../shared/requests';

const read = (items: readonly Message[], id: string) => items.map((item) => (item.id === id ? { ...item, read: true } : item));
const without = (items: readonly Message[], id: string) => items.filter((item) => item.id !== id);

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = notificationTexts(t), record = recorder(root);
    let items = messages(t);
    html(root, `<section class="hw-notification-list" aria-labelledby="vanilla-notifications" tabindex="-1"><h2 id="vanilla-notifications">${text.label}</h2><ul>${items.map((item) => entryMarkup(t, item)).join('')}</ul></section>`);
    const region = root.querySelector<HTMLElement>('section')!;
    const press = (event: Event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-hw-mark-read], [data-hw-dismiss]');
      if (!button) return;
      const entry = button.closest('li')!, id = entry.dataset.hwNotificationId!, reads = button.hasAttribute('data-hw-mark-read');
      const settle = prepareRemovalFocus(region, button, { item: ':scope > ul > li', control: reads ? '[data-hw-mark-read]' : '[data-hw-dismiss]', fallback: region });
      record(reads ? { read: id } : { dismiss: id });
      if (reads) { items = read(items, id); entry.dataset.state = 'read'; for (const part of entry.querySelectorAll('.hw-badge, .hw-notification-actions')) part.remove(); } else { items = without(items, id); entry.remove(); }
      if (!items.length) { const empty = document.createElement('p'); empty.textContent = text.emptyMessage; region.querySelector('ul')!.replaceWith(empty); }
      settle();
    };
    region.addEventListener('click', press);
    return () => region.removeEventListener('click', press);
  },
  react(root, { t }) {
    const record = recorder(root);
    function Fixture() {
      const [items, setItems] = useState(() => messages(t));
      return h(NotificationList, {
        ...notificationTexts(t), items,
        onRead: (id: string) => { record({ read: id }); setItems((held) => read(held, id)); },
        onDismiss: (id: string) => { record({ dismiss: id }); setItems((held) => without(held, id)); },
      });
    }
    return mountReact(root, h(Fixture));
  },
  vue(root, { t }) {
    const record = recorder(root), items = shallowRef(messages(t));
    return mountVue(root, { render: () => vh(VueNotificationList, {
      ...notificationTexts(t), items: items.value,
      onRead: (id: string) => { record({ read: id }); items.value = read(items.value, id); },
      onDismiss: (id: string) => { record({ dismiss: id }); items.value = without(items.value, id); },
    }) });
  },
  angular(root, { t }) {
    const record = recorder(root);
    @Component({
      selector: 'fixture-notification-list',
      standalone: true,
      imports: [HwNotificationListComponent],
      template: `<hw-notification-list [label]="text.label" [emptyMessage]="text.emptyMessage" [unreadLabel]="text.unreadLabel" [getMarkReadLabel]="text.getMarkReadLabel" [getDismissLabel]="text.getDismissLabel" [items]="items()" (markedRead)="read($event)" (dismissed)="dismiss($event)" />`,
    })
    class FixtureNotificationList {
      text = notificationTexts(t);
      readonly items = signal<readonly Message[]>(messages(t));
      read(id: string) { record({ read: id }); this.items.update((items) => read(items, id)); }
      dismiss(id: string) { record({ dismiss: id }); this.items.update((items) => without(items, id)); }
    }
    return mountAngular(root, FixtureNotificationList);
  },
};

export default fixture;
