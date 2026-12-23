// The types that several components share, compiled by shared-types.test.ts. A line under @ts-expect-error must be refused.
import type { ContentMount, HeadingLevel, HeadingLevelOption, IconName, NavigationAction, NavigationItem, NavigationLink, NavigationLinkGroup, NavigationLinkItem, NavigationSection, Option, TypeScale } from '../../src/index.js';
import { getMatchSegments, getOptionSegments, groupOptions, toneIcons } from '../../src/index.js';
import { getNextEnabledIndex, getPageEnabledIndex, getSelectAllState } from '../../src/internal.js';

type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const holds = <T extends true>(value?: T) => value;

holds<Same<HeadingLevel, 1 | 2 | 3 | 4 | 5 | 6>>();
holds<Same<HeadingLevelOption, HeadingLevel | false>>();
holds<Same<ContentMount, 'all' | 'visited' | 'active'>>();
// @ts-expect-error a level is a number from 1 to 6, and true says nothing about it
export const level: HeadingLevelOption = true;
// @ts-expect-error a size of the scale is spelled as the stylesheet knows it
export const size: TypeScale = 'heading-xl';

// An icon is a packaged name or a name of the application.
export const icons: IconName[] = ['home-01', 'own-name', toneIcons.danger];
holds<Same<typeof toneIcons.warning, 'alert-02'>>();
export const text: string = icons[0]!;

export const option: Option = { value: 'none', label: 'None of these', group: 'Other', icon: 'own-name', disabledReason: 'Closed', exclusive: true, divider: { label: 'or' } };
export const plain: Option = { value: 'a', label: 'A', divider: {} };
interface City extends Option { region: string }
export const cities: { label?: string; options: City[] }[] = groupOptions([] as readonly City[]);
export const filters: { id: string; group?: string }[] = groupOptions([{ id: '1', group: 'Region' }]).flatMap(group => group.options);
export const segments: { text: string; match: boolean }[] = [...getOptionSegments('A', 'a'), ...getMatchSegments('A', 'a')];
holds<Same<ReturnType<typeof getSelectAllState>, 'all' | 'some' | 'none'>>();

// The test of a list gets the item with its own type.
const rows: readonly { disabled?: boolean; reason?: string }[] = [];
export const next = [getNextEnabledIndex(0, 'End', rows, 'ltr', 'vertical', true, row => !row.disabled || Boolean(row.reason)), getPageEnabledIndex(0, 'PageDown', rows, 5, row => Boolean(row.reason))];

export const link: NavigationLink = { label: 'Services', href: '/services', current: true, external: false, disabled: false, icon: 'home-01', description: 'All services', badge: '3', badgeLabel: '3 new', lang: 'en' };
// Every icon of the library is an IconName, so an editor offers the packaged ones here too.
holds<Same<NavigationLink['icon'], IconName | undefined>>();
holds<Same<Extract<NavigationItem, { type: 'action' }>['icon'], IconName | undefined>>();
// @ts-expect-error a link has an address
export const nowhere: NavigationLink = { label: 'Services' };
export const node: NavigationLink<{ type: 'b' }> = { label: { type: 'b' }, href: '/', description: { type: 'b' } };
export const column: NavigationLinkGroup = { label: 'About', links: [link] };
export const nodes: NavigationLinkGroup<{ type: 'b' }> = { links: [node] };

export const entries: readonly NavigationItem[] = [
  { id: 'home', label: 'Home', href: '/', external: false, description: 'Start', lang: 'en' },
  { type: 'link', id: 'services', label: 'Services', expanded: true, badge: '2', children: [{ id: 'permits', label: 'Permits', href: '/permits' }, { type: 'action', id: 'new', label: 'New request' }] },
  { type: 'section', id: 'account', label: 'Account', children: [{ type: 'action', id: 'leave', label: 'Sign out', icon: 'own-name', description: 'Ends the visit', badge: '1', badgeLabel: '1 open', disabled: true }] },
  { type: 'section', id: 'rest', children: [] },
];
// @ts-expect-error a section holds its entries in children, as a group does
export const section: NavigationItem = { type: 'section', id: 'account', label: 'Account' };
// @ts-expect-error an action leads nowhere
export const action: NavigationItem = { type: 'action', id: 'leave', label: 'Sign out', href: '/leave' };
/** The type tells the entries apart, and one name leads to the entries inside. */
export const kinds = entries.map(entry => entry.type === 'section' ? entry.children.length : entry.type === 'action' ? entry.label : entry.href ?? entry.children?.length);
// A list of links alone, and the parts of the union by their names. An adapter puts its own content into the entries.
export const links: readonly NavigationLinkItem[] = [{ id: 'services', label: 'Services', description: 'All of them', children: [{ id: 'permits', label: 'Permits', href: '/permits', current: true }] }];
export const parts: [NavigationSection, NavigationAction] = [{ type: 'section', id: 'account', children: links }, { type: 'action', id: 'leave', label: 'Sign out', description: 'Ends the visit' }];
export const own: readonly NavigationItem<{ content?: { type: 'b' } }>[] = [{ id: 'home', label: 'Home', href: '/', content: { type: 'b' } }];
// @ts-expect-error the description of an entry is text unless the adapter says otherwise
export const wrong: NavigationItem = { id: 'home', label: 'Home', href: '/', description: { type: 'b' } };
