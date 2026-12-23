// Compiled by page-structure.test.ts with the Angular compiler; no test imports it.
// Accepted holds the names of 1.0 and compiles; each line of Rejected uses one renamed or removed name and does not.
import { Component } from '@angular/core';
import { HwCalendarComponent, HwComboboxComponent, HwContentNavigationComponent, HwDatePickerComponent, HwDescriptionListComponent, HwDialogComponent, HwDrawerComponent, HwEmptyStateComponent, HwFileUploadListComponent, HwInputEndDirective, HwInputGroupComponent, HwInputStartDirective, HwLinkComponent, HwMobileTopBarComponent, HwNavigationDrawerComponent, HwNotificationListComponent, HwNumberFieldComponent, HwPageHeaderComponent, HwPasswordFieldComponent, HwPinInputComponent, HwPortalLayoutComponent, HwSearchFieldComponent, HwSecondaryNavComponent, HwSelectComponent, HwSideNavigationComponent, HwSkipLinkComponent, HwStepperComponent, HwTabComponent, HwTabsComponent, HwTextareaComponent, HwTextFieldComponent, HwTimelineComponent, HwToastRegionComponent, HwTooltipComponent, HwTreeViewComponent } from '@hawiyah/angular';
import type { HeadingLevel, HwCarouselSlide, HwContentNavigationItem, HwDataTableColumn, HwDataTableRow, HwDescriptionItem, HwFileUploadItem, HwNavigationDrawerItem, HwNotificationItem, HwPortalFooterLink, HwPortalLayoutFooterProps, HwPortalLayoutHeaderProps, HwPortalNavItem, HwPortalNavLink, HwSecondaryNavItem, HwStepItem, HwToastMessage } from '@hawiyah/angular';
// @ts-expect-error [LEGACY-01] an item type carries the Hw prefix
import type { ContentNavigationItem } from '@hawiyah/angular';

const imports = [HwCalendarComponent, HwComboboxComponent, HwContentNavigationComponent, HwDatePickerComponent, HwDescriptionListComponent, HwDialogComponent, HwDrawerComponent, HwEmptyStateComponent, HwFileUploadListComponent, HwInputEndDirective, HwInputGroupComponent, HwInputStartDirective, HwLinkComponent, HwMobileTopBarComponent, HwNavigationDrawerComponent, HwNotificationListComponent, HwNumberFieldComponent, HwPageHeaderComponent, HwPasswordFieldComponent, HwPinInputComponent, HwPortalLayoutComponent, HwSearchFieldComponent, HwSecondaryNavComponent, HwSelectComponent, HwSideNavigationComponent, HwSkipLinkComponent, HwStepperComponent, HwTabComponent, HwTabsComponent, HwTextareaComponent, HwTextFieldComponent, HwTimelineComponent, HwToastRegionComponent, HwTooltipComponent, HwTreeViewComponent];
const month = 'locale="en-GB" previousLabel="Previous" nextLabel="Next"';
const picker = `${month} calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" rangeLabel="Range" calendarLabel="Choose" openLabel="Open" closeLabel="Close" unsupportedMessage="Not shown" invalidMessage="Not a date"`;
const layout = 'brand="Portal" skipLabel="Skip" menuLabel="Menu" navigationLabel="Main"';

@Component({ selector: 'app-accepted', standalone: true, imports, template: `
<hw-portal-layout ${layout} [footerProps]="{}" /><hw-portal-layout ${layout} />
<hw-portal-layout ${layout} externalLabel="new window" [headerProps]="header" [footerProps]="footer" footerLabel="Footer" [secondaryNavigation]="secondary" secondaryLabel="Section" [breadcrumbs]="[{label: 'Home'}]" breadcrumbLabel="Path" mainId="content" />
<hw-page-header title="Services" [headingLevel]="2"><button type="button" hwPageHeaderActions>New</button></hw-page-header><hw-empty-state title="None" [headingLevel]="level" />
<hw-side-navigation label="Site" [items]="pages" [(expanded)]="open" exclusive (action)="seen($event)" externalLabel="(new tab)" collapsible [(open)]="unfolded" surface="muted" [headingLevel]="3" [itemTemplate]="entry"><p hwSideNavigationHeader>Unit</p><p hwSideNavigationFooter>Help</p></hw-side-navigation><ng-template #entry let-item let-level="level" let-current="current">{{ level }} {{ current }} {{ item.id }}</ng-template>
<hw-navigation-drawer title="Menu" navigationLabel="Main" closeLabel="Close" [items]="pages" [expanded]="open" surface="muted" (action)="seen($event)" /><hw-mobile-top-bar title="Services" (backRequested)="seen('back')" backLabel="Back" showBackLabel />
<hw-secondary-nav label="Section" variant="mobile" overflow="scroll" placement="bottom" externalLabel="(new tab)" [items]="secondary" [itemTemplate]="entry" /><a hwSkipLink targetId="search">Skip to the search</a><a hwLink href="/a" icon="arrow-left-01" iconEnd="file-01" onColor external externalLabel="(new tab)">A</a>
<hw-description-list [items]="facts" [itemTemplate]="fact" /><ng-template #fact let-item let-index="index">{{ index }} {{ item.description }}</ng-template>
<hw-timeline label="History" [items]="[]" [headingLevel]="4" [itemTemplate]="fact" />
<hw-notification-list label="Inbox" emptyMessage="None" unreadLabel="Unread" [items]="notices" [headingLevel]="3" [itemTemplate]="fact" (markedRead)="seen($event)" />
<hw-dialog title="Edit" closeLabel="Close" description="About" (closed)="seen($event)" /><hw-drawer title="Edit" closeLabel="Close" description="About" (closed)="seen($event)" />
<hw-pin-input label="Code" (completed)="seen($event)" /><hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="steps" />
<hw-calendar label="Date" ${month} dir="rtl" [headingLevel]="4" /><hw-date-picker label="Date" ${picker} dir="rtl" [headingLevel]="3" />
<hw-tabs label="Details" overflowLabel="More" dir="rtl" /><hw-tree-view label="Sections" dir="rtl" [items]="[]" [getExpandLabel]="name" [getCollapseLabel]="name" />
<hw-toast-region label="Messages" [messages]="toasts" [getDismissLabel]="message" />
<hw-number-field label="Seats" [(value)]="amount" (valueChange)="counted($event)" incrementLabel="More" decrementLabel="Fewer" [min]="1" size="sm" variant="filled" /><hw-text-field label="Name" size="lg" variant="filled" /><hw-textarea label="Notes" size="sm" variant="outline" /><hw-select label="City" [options]="[]" size="lg" variant="filled" />
<hw-password-field label="Password" showLabel="Show" hideLabel="Hide" size="sm" variant="filled" /><hw-search-field label="Search" searchLabel="Search" clearLabel="Clear" size="lg" variant="filled" /><hw-combobox label="City" [options]="[]" emptyMessage="None" [getResultsMessage]="count" size="sm" variant="filled" /><hw-date-picker label="Date" ${picker} size="sm" variant="filled" />
<hw-file-upload-list label="Documents" [files]="uploads" errorLabel="Failed" (removed)="seen($event)" removeLabel="Remove" [getRemoveLabel]="seen" (retried)="seen($event)" retryLabel="Try again" [getRetryLabel]="seen" />
<hw-input-group><span hwInputStart>SAR</span><input aria-label="Amount"><span hwInputEnd>.00</span></hw-input-group><hw-tooltip content="Hint" /><hw-content-navigation label="On this page" [items]="sections" />` })
export class Accepted {
  amount: number | null = null; counted(value: number | null) { return value; } count = (count: number) => String(count); uploads: HwFileUploadItem[] = [{ id: 'a', name: 'a.pdf', size: '2 KB', href: '/a.pdf', status: 'error', message: 'Too large', removable: false }]; sections: HwContentNavigationItem[] = [{ id: 'intro', label: 'Intro' }];
  level: HeadingLevel = 6; link: HwPortalNavLink = { label: 'Home', href: '/' }; branch: HwPortalNavItem = { ...this.link, groups: [{ label: 'People', links: [this.link] }] }; external: HwPortalFooterLink = { ...this.link, external: true };
  header: HwPortalLayoutHeaderProps = { homeHref: '/en', links: [this.branch], navigationId: 'main-links', headingLevel: 3 }; footer: HwPortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [this.external], legalLinks: [this.link], legalLinksLabel: 'Legal' };
  open: string[] = ['services']; unfolded = false; pages: HwNavigationDrawerItem[] = [
    { id: 'services', label: 'Services', icon: 'grid-view', expanded: true, children: [{ id: 'permit', label: 'Permit', description: 'New', href: '/permit', current: true, badge: '3', badgeLabel: '3 open' }] },
    { type: 'section', id: 'account', label: 'Account', children: [{ type: 'action', id: 'sign-out', label: 'Sign out', disabled: false }, { id: 'law', label: 'Law', lang: 'ar', href: '/law', external: true }] },
  ];
  secondary: HwSecondaryNavItem[] = [{ label: 'A', href: '/a', icon: 'home-06', badge: '3', badgeLabel: '3 open' }, { label: 'B', href: '/b', external: true }]; facts: HwDescriptionItem[] = [{ term: 'Fee', description: 'No fee' }]; notices: HwNotificationItem[] = []; toasts: HwToastMessage[] = [];
  steps: HwStepItem[] = [{ value: 'a', label: 'A', status: 'complete' }, { value: 'b', label: 'B', status: 'current' }, { value: 'c', label: 'C', status: 'upcoming' }]; columns: HwDataTableColumn[] = [{ key: 'id', label: 'Id' }]; rows: HwDataTableRow[] = [{ id: 'a' }]; slides: HwCarouselSlide[] = [];
  name = (node: { label: string }) => node.label; message = (toast: HwToastMessage) => toast.message; seen(value: string) { return value; }
}

@Component({ selector: 'app-rejected', standalone: true, imports, template: `
<hw-page-header title="Services" [level]="2" />
<hw-empty-state title="None" [headingLevel]="7" />
<hw-portal-layout ${layout} [footerProps]="footer" [homeHref]="'/en'" />
<hw-portal-layout ${layout} [footerProps]="footer" [links]="[]" />
<hw-portal-layout ${layout} [footerProps]="footer" [footerLinks]="[]" />
<hw-portal-layout ${layout} [footerProps]="footer" [copyright]="'2026'" />
<hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="[{value: 'a', label: 'A', status: 'completed'}]" />
<hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="[{value: 'a', label: 'A', status: 'active'}]" />
<a hwLink href="/a" variant="subtle">A</a>
<hw-side-navigation label="Site" [items]="[]" [expanded]="'services'" />
<hw-secondary-nav label="Section" [items]="[]" placement="fixed" />
<hw-calendar label="Date" ${month} [direction]="'rtl'" />
<hw-date-picker label="Date" ${picker} [direction]="'rtl'" />
<hw-tabs label="Details" overflowLabel="More" [direction]="'rtl'" />
<hw-tree-view label="Sections" [direction]="'rtl'" [items]="[]" [getExpandLabel]="name" [getCollapseLabel]="name" />
<hw-number-field label="Seats" [value]="''" />
<hw-text-field label="Name" [visualVariant]="'filled'" />
<hw-textarea label="Name" [visualVariant]="'filled'" />
<hw-select label="Name" [options]="[]" [visualVariant]="'filled'" />
<hw-text-field label="Name" [size]="4" />
<hw-file-upload-list label="Documents" [files]="[]" [items]="[]" />
<hw-file-upload-list label="Documents" [files]="[]" [labels]="{}" />
<hw-file-upload-list label="Documents" [files]="[]" [removable]="true" />
<hw-file-upload-list label="Documents" />
<hw-input-group [size]="'sm'" />
<hw-tooltip [text]="'Hint'" content="Hint" />` })
export class Rejected { footer: HwPortalLayoutFooterProps = { externalLabel: 'new window' }; name = (node: { label: string }) => node.label; }
