// Compiled by page-structure.test.ts with the Angular compiler; no test imports it.
// Accepted holds the names of 1.0 and compiles; each line of Rejected uses one renamed or removed name and does not.
import { Component } from '@angular/core';
import { HwCalendarComponent, HwDatePickerComponent, HwDescriptionListComponent, HwDialogComponent, HwDrawerComponent, HwEmptyStateComponent, HwLinkDirective, HwNotificationListComponent, HwPageHeaderComponent, HwPinInputComponent, HwPortalLayoutComponent, HwStepperComponent, HwTabComponent, HwTabsComponent, HwTimelineComponent, HwToastRegionComponent, HwTreeViewComponent } from '@hawiyah/angular';
import type { HeadingLevel, HwCarouselSlide, HwDataTableColumn, HwDataTableRow, HwDescriptionItem, HwNotificationItem, HwPortalFooterLink, HwPortalLayoutFooterProps, HwPortalLayoutHeaderProps, HwPortalNavItem, HwPortalNavLink, HwSecondaryNavItem, HwStepItem, HwToastMessage } from '@hawiyah/angular';

const imports = [HwCalendarComponent, HwDatePickerComponent, HwDescriptionListComponent, HwDialogComponent, HwDrawerComponent, HwEmptyStateComponent, HwLinkDirective, HwNotificationListComponent, HwPageHeaderComponent, HwPinInputComponent, HwPortalLayoutComponent, HwStepperComponent, HwTabComponent, HwTabsComponent, HwTimelineComponent, HwToastRegionComponent, HwTreeViewComponent];
const month = 'locale="en-GB" previousLabel="Previous" nextLabel="Next"';
const picker = `${month} calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" rangeLabel="Range" calendarLabel="Choose" openLabel="Open" closeLabel="Close" unsupportedMessage="Not shown" invalidMessage="Not a date"`;
const layout = 'brand="Portal" skipLabel="Skip" menuLabel="Menu" navigationLabel="Main"';

@Component({ selector: 'app-accepted', standalone: true, imports, template: `
<hw-portal-layout ${layout} [headerProps]="header" [footerProps]="footer" footerLabel="Footer" [secondaryNavigation]="secondary" secondaryLabel="Section" [breadcrumbs]="[{label: 'Home'}]" breadcrumbLabel="Path" mainId="content" />
<hw-page-header title="Services" [headingLevel]="2"><button type="button" hwPageHeaderActions>New</button></hw-page-header><hw-empty-state title="None" [headingLevel]="level" />
<hw-description-list [items]="facts" [itemTemplate]="fact" /><ng-template #fact let-item let-index="index">{{ index }} {{ item.description }}</ng-template>
<hw-timeline label="History" [items]="[]" [headingLevel]="4" [itemTemplate]="fact" />
<hw-notification-list label="Inbox" emptyMessage="None" unreadLabel="Unread" [items]="notices" [headingLevel]="3" [itemTemplate]="fact" (markedRead)="seen($event)" />
<hw-dialog title="Edit" closeLabel="Close" description="About" (closed)="seen($event)" /><hw-drawer title="Edit" closeLabel="Close" description="About" (closed)="seen($event)" />
<hw-pin-input label="Code" (completed)="seen($event)" /><hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="steps" />
<hw-calendar label="Date" ${month} dir="rtl" [headingLevel]="4" /><hw-date-picker label="Date" ${picker} dir="rtl" [headingLevel]="3" />
<hw-tabs label="Details" overflowLabel="More" dir="rtl" /><hw-tree-view label="Sections" dir="rtl" [items]="[]" [getExpandLabel]="name" [getCollapseLabel]="name" />
<hw-toast-region label="Messages" [messages]="toasts" [getDismissLabel]="message" />` })
export class Accepted {
  level: HeadingLevel = 6; link: HwPortalNavLink = { label: 'Home', href: '/' }; branch: HwPortalNavItem = { ...this.link, groups: [{ label: 'People', links: [this.link] }] }; external: HwPortalFooterLink = { ...this.link, external: true };
  header: HwPortalLayoutHeaderProps = { homeHref: '/en', links: [this.branch], navigationId: 'main-links', headingLevel: 3 }; footer: HwPortalLayoutFooterProps = { externalLabel: 'new window', copyright: '2026', links: [this.external], legalLinks: [this.link], legalLinksLabel: 'Legal' };
  secondary: HwSecondaryNavItem[] = [{ label: 'A', href: '/a', icon: 'home-06' }]; facts: HwDescriptionItem[] = [{ term: 'Fee', description: 'No fee' }]; notices: HwNotificationItem[] = []; toasts: HwToastMessage[] = [];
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
<hw-portal-layout ${layout} [footerProps]="footer" [externalLabel]="'new window'" />
<hw-portal-layout ${layout} [footerProps]="{}" />
<hw-portal-layout ${layout} />
<hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="[{value: 'a', label: 'A', status: 'completed'}]" />
<hw-stepper label="Progress" completeLabel="Complete" upcomingLabel="Upcoming" [items]="[{value: 'a', label: 'A', status: 'active'}]" />
<a hwLink href="/a" variant="subtle">A</a>
<hw-calendar label="Date" ${month} [direction]="'rtl'" />
<hw-date-picker label="Date" ${picker} [direction]="'rtl'" />
<hw-tabs label="Details" overflowLabel="More" [direction]="'rtl'" />
<hw-tree-view label="Sections" [direction]="'rtl'" [items]="[]" [getExpandLabel]="name" [getCollapseLabel]="name" />` })
export class Rejected { footer: HwPortalLayoutFooterProps = { externalLabel: 'new window' }; name = (node: { label: string }) => node.label; }
