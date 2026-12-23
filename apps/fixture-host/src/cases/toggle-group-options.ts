// toggle-group-options: what the segments of a ToggleGroup hold and how they are laid out. A choice of one with icons, an
// unavailable option that says why, a hint and a button that takes the answer back; several choices with a reason; icons
// alone in both variants; one column of one and of several choices; equal columns in both variants; own content from the
// fields of the application's records; a required choice in error. What the application hears stands in data-log.
import { Component } from '@angular/core';
import { HwToggleGroupComponent } from '@hawiyah/angular';
import type { IconName, Option } from '@hawiyah/core';
import { ToggleGroup } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { ToggleGroup as VueToggleGroup } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { markupRow, reactRow, vueRow } from '../shared/look';
import { recorder } from '../shared/requests';
import { toggleMarkup, toggleTemplate, type ToggleShape } from '../shared/toggle-markup';

interface Folder extends Option { title: string; count: string }

function groups({ t, adapter }: FixtureContext): (ToggleShape & { drawn?: boolean })[] {
  const at = (name: string) => `${adapter}-${name}`, icon = (name: IconName) => name;
  const list = { value: 'list', label: t('List', 'قائمة'), icon: icon('left-to-right-list-bullet') }, cards = { value: 'cards', label: t('Cards', 'بطاقات'), icon: icon('grid-view') }, map = { value: 'map', label: t('Map', 'خريطة'), icon: icon('location-01') };
  const closed = { ...map, disabled: true, disabledReason: t('The map opens in January.', 'تتاح الخريطة في يناير.') };
  const channels = [{ value: 'email', label: t('Email', 'البريد الإلكتروني') }, { value: 'sms', label: t('Text message', 'رسالة نصية') }, { value: 'post', label: t('A letter to the address in your account', 'رسالة إلى العنوان المسجل في حسابك') }];
  const folder = (value: string, title: string, count: string): Folder => ({ value, title, count, label: `${title}, ${count}` });
  const folders = [folder('new', t('New', 'جديدة'), t('3 requests', '3 طلبات')), folder('open', t('Under review', 'قيد المراجعة'), t('12 requests', '12 طلبًا')), folder('done', t('Completed', 'مكتملة'), t('40 requests', '40 طلبًا'))];
  const view = t('View', 'طريقة العرض'), notices = t('Notices', 'الإشعارات');
  return [
    { id: at('icons'), label: view, options: [list, cards, closed], value: 'cards', hint: t('Your choice is kept on this device.', 'يحفظ اختيارك على هذا الجهاز.'), clearLabel: t('Clear the view', 'مسح طريقة العرض'), clearedMessage: t('The view is cleared', 'مسحت طريقة العرض') },
    { id: at('several'), label: view, options: [list, cards, closed], multiple: true, value: ['cards'], variant: 'outline' },
    { id: at('alone'), label: view, options: [list, cards, map], value: 'cards', iconOnly: true, labelHidden: true },
    { id: at('alone-several'), label: view, options: [list, cards, map], multiple: true, value: ['list', 'map'], iconOnly: true, variant: 'outline' },
    { id: at('column'), label: notices, options: channels, value: 'sms', orientation: 'vertical' },
    { id: at('column-several'), label: notices, options: channels, multiple: true, value: ['email', 'sms'], orientation: 'vertical', variant: 'outline' },
    { id: at('full'), label: notices, options: channels, value: 'sms', fullWidth: true },
    { id: at('full-outline'), label: notices, options: channels, value: 'email', fullWidth: true, variant: 'outline' },
    { id: at('own'), label: t('Requests', 'الطلبات'), options: folders, value: 'new', drawn: true },
    { id: at('error'), label: view, options: [list, cards], required: true, error: t('Choose how the requests are shown', 'اختر طريقة عرض الطلبات'), requiredMessage: t('Choose a view', 'اختر طريقة عرض') },
  ];
}
const nameOf = ({ id }: ToggleShape) => id.slice(id.indexOf('-') + 1);

const fixture: FixtureCase = {
  vanilla(root, context) {
    const log = recorder(root);
    html(root, markupRow(groups(context).map((group) => [nameOf(group), toggleMarkup(group, group.drawn ? (item) => `<span>${(item as unknown as Folder).title}</span> <small>${(item as unknown as Folder).count}</small>` : undefined)] as const)));
    root.addEventListener('hw:change', (event) => log((event as CustomEvent<{ value: unknown }>).detail.value));
    return enhance(root);
  },
  react(root, context) {
    const log = recorder(root);
    return mountReact(root, reactRow(groups(context).map((group) => {
      const { drawn, value, ...shape } = group;
      return [nameOf(group), h(ToggleGroup<Folder>, { ...shape, defaultValue: value, onValueChange: (next: unknown) => log(next), ...(drawn ? { renderItem: ({ title, count }: Folder) => [h('span', { key: 'title' }, title), ' ', h('small', { key: 'count' }, count)] } : {}) } as never)] as const;
    })));
  },
  vue(root, context) {
    const log = recorder(root);
    return mountVue(root, { render: () => vueRow(groups(context).map((group) => {
      const { id: _id, drawn, value, ...shape } = group;
      return [nameOf(group), vh(VueToggleGroup as never, { ...shape, defaultValue: value, 'onUpdate:modelValue': (next: unknown) => log(next) }, drawn ? { item: ({ item: { title, count } }: { item: Folder }) => [vh('span', title), ' ', vh('small', count)] } : undefined)] as const;
    })) });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-toggle-group-options', standalone: true, imports: [HwToggleGroupComponent],
      template: `${markupRow(groups(context).map((group) => { const { drawn, ...shape } = group; return [nameOf(group), toggleTemplate(shape, `(valueChange)="log($event)"${drawn ? ' [itemTemplate]="own"' : ''}`)] as const; }))}<ng-template #own let-item><span>{{ item.title }}</span> <small>{{ item.count }}</small></ng-template>`,
    })
    class Fixture { log = recorder(root); }
    return mountAngular(root, Fixture);
  },
};
export default fixture;
