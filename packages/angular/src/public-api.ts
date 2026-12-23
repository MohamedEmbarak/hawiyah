// The public names of @hawiyah/angular: components, directives, the types of their items and values, and the two
// contracts HW_FIELD and HwIdSource. Every name is listed, never `export *`: a base class, a template or a helper
// stays internal. A name added here stays for the whole major version. tests/public-surface.txt records the list.
export type { CalendarSystem, Direction, HeadingLevel, LayoutProps, Option, Orientation, Responsive } from '@hawiyah/core';
export { HwIdSource } from './ids';

export { HW_FIELD, HwCheckboxComponent, HwComboboxComponent, HwFieldComponent, HwFileUploadComponent, HwSelectComponent, HwSwitchComponent, HwTextareaComponent, HwTextFieldComponent } from './forms';
export type { HwFieldContext } from './forms';
export { HwCalendarComponent, HwDatePickerComponent, HwFileDropzoneComponent, HwInputEndDirective, HwInputGroupComponent, HwInputStartDirective, HwMultiSelectComponent, HwNumberFieldComponent, HwPasswordFieldComponent, HwPinInputComponent, HwRangeSliderComponent, HwRatingComponent, HwRatingDisplayComponent, HwSearchFieldComponent, HwSliderComponent, HwTagInputComponent } from './advanced-controls';
export { HwRadioGroupComponent } from './radio-group';
export { HwCheckboxGroupComponent } from './checkbox-group';
export { HwDateFieldsComponent } from './date-fields';
export { HwIdentifierFieldComponent } from './identifier-field';
export type { IdentifierFormat, IdentifierFormatRule } from './identifier-field';
export { HwFileUploadListComponent } from './file-upload-list';
export type { HwFileUploadItem } from './file-upload-list';
export { HwErrorSummaryComponent } from './error-summary';
export type { HwErrorSummaryItem } from './error-summary';

export { HwButtonDirective, HwCardComponent, HwBadgeComponent, HwAlertComponent, HwAccordionComponent, HwAccordionMotionDirective, HwTableComponent, HwProgressComponent, HwSkeletonComponent, HwSpinnerComponent, HwAvatarComponent, HwDividerComponent, HwEmptyStateComponent } from './presentation';
export type { HwAccordionItem, HwTableColumn, HwTableRow } from './presentation';
export { HwAvatarGroupComponent, HwButtonGroupComponent, HwChipComponent, HwCookieConsentComponent, HwDataTableComponent, HwDescriptionListComponent, HwFeedbackComponent, HwIconButtonComponent, HwLinkDirective, HwMeterComponent, HwNotificationListComponent, HwPortalFooterComponent, HwPortalHeaderComponent, HwServiceCardComponent, HwServiceDetailsComponent, HwStatComponent, HwTimelineComponent } from './content';
export type { HwAvatarItem, HwConsentChoice, HwDataTableColumn, HwDataTableRow, HwDescriptionItem, HwFeedbackValue, HwNotificationItem, HwPortalFooterGroup, HwPortalFooterLink, HwPortalNavItem, HwPortalNavLink, HwTimelineItem } from './content';
export { HwCopyButtonComponent } from './copy-button';
export type { CopyResult, CopyStatus } from './copy-button';
export { HwSiteVerificationComponent } from './site-verification';
export { HwSummaryCardComponent, HwSummaryListComponent } from './summary-list';
export type { HwSummaryListAction, HwSummaryListActionEvent, HwSummaryListItem } from './summary-list';
export { HwConfirmationPanelComponent } from './confirmation-panel';
export type { ConfirmationTone } from './confirmation-panel';
export { HwStepProgressComponent } from './step-progress';

export { HwBreadcrumbComponent, HwPaginationComponent, HwStepperComponent, HwTabComponent, HwTabsComponent } from './navigation';
export type { HwBreadcrumbItem, HwStepItem } from './navigation';
export { HwNavigationDrawerComponent } from './navigation-drawer';
export type { HwNavigationDrawerItem } from './navigation-drawer';
export { HwSideNavigationComponent } from './side-navigation';
export type { HwSideNavigationItem } from './side-navigation';
export { HwContentNavigationComponent } from './content-navigation';
export type { HwContentNavigationItem } from './content-navigation';
export { HwMobileTopBarComponent } from './mobile-top-bar';
export { HwPortalLayoutComponent, HwSecondaryNavComponent } from './portal';
export type { HwPortalLayoutFooterProps, HwPortalLayoutHeaderProps, HwSecondaryNavItem } from './portal';
export { HwFilterGroupComponent, HwFilterPanelComponent, HwAppliedFiltersComponent } from './filter-panel';
export type { HwAppliedFilterItem } from './filter-panel';
export { HwResultsViewComponent } from './results-view';
export type { HwResultsStatus } from './results-view';

export { HwDialogComponent, HwTooltipComponent, HwTooltipTriggerDirective } from './overlays';
export { HwCarouselComponent, HwCollapsibleComponent, HwDrawerComponent, HwMenuComponent, HwMenuTriggerDirective, HwPopoverComponent, HwPopoverTriggerDirective, HwToastRegionComponent, HwToggleGroupComponent, HwTreeViewComponent } from './interactions';
export type { HwCarouselSlide, HwMenuItem, HwToastMessage, HwTreeNode } from './interactions';

export { HwAppShellComponent, HwAspectRatioComponent, HwCenterComponent, HwColumnsComponent, HwContainerComponent, HwGridComponent, HwInlineComponent, HwPageHeaderComponent, HwSectionComponent, HwSidebarComponent, HwSpacerComponent, HwStackComponent } from './layouts';
