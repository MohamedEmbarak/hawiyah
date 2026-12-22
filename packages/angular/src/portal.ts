import { Component, Input } from '@angular/core';
import { HwPortalFooterComponent, HwPortalHeaderComponent } from './content';
import type { HwPortalFooterGroup, HwPortalFooterLink, HwPortalNavItem, HwPortalNavLink } from './content';
import type { HeadingLevel } from '@hawiyah/core';
import { HwBreadcrumbComponent } from './navigation';
import type { HwBreadcrumbItem } from './navigation';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwNamedRoot } from './root-name';

export interface HwSecondaryNavItem extends HwPortalNavLink { icon?: string }
@Component({selector: 'hw-secondary-nav', standalone: true, template: `<nav class="hw-secondary-nav" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-variant]="variant"><ul>@for (item of items; track $index) {<li><a [href]="item.href" [attr.aria-current]="item.current ? 'page' : null">@if (variant === 'mobile' && item.icon) {<span class="hw-icon" [attr.data-icon]="item.icon" aria-hidden="true"></span>}<span>{{ item.label }}</span></a></li>}</ul></nav>`})
export class HwSecondaryNavComponent extends HwNamedRoot { @Input() variant: 'default' | 'mobile' = 'default'; @Input() items: readonly HwSecondaryNavItem[] = []; protected readonly texts = new HwTexts('hw-secondary-nav'); }
/** The header of hw-portal-layout: inputs of hw-portal-header. The notice and the actions are projected content; an
 * application that binds the open state of the menu composes hw-portal-header itself. */
export interface HwPortalLayoutHeaderProps { homeHref?: string; links?: readonly HwPortalNavItem[]; navigationId?: string; headingLevel?: HeadingLevel }
/** The footer of hw-portal-layout: inputs of hw-portal-footer. `footerLabel` of the layout names `links`; the support,
 * partners and further content are projected. */
export interface HwPortalLayoutFooterProps {
  brand?: string; brandLabel?: string; description?: string; copyright?: string;
  links?: readonly HwPortalFooterLink[]; groups?: readonly HwPortalFooterGroup[];
  legalLinks?: readonly HwPortalFooterLink[]; legalLinksLabel?: string; supportLabel?: string;
  /** Screen-reader text appended to links marked external. */
  externalLabel: string; headingLevel?: HeadingLevel;
}
@Component({selector: 'hw-portal-layout', standalone: true, imports: [HwPortalHeaderComponent, HwPortalFooterComponent, HwBreadcrumbComponent, HwSecondaryNavComponent], template: `
  <div class="hw-portal-layout" [attr.dir]="dir || null">
    <hw-portal-header [brand]="brand" [brandLabel]="brandLabel" [homeHref]="header.homeHref ?? '/'" [links]="header.links ?? []" [headingLevel]="header.headingLevel ?? 2" [mainId]="mainId" [navigationId]="header.navigationId ?? navigationId" [skipLabel]="skipLabel" [menuLabel]="menuLabel" [navigationLabel]="navigationLabel"><ng-content select="[hwPortalNotice]" ngProjectAs="[hwPortalNotice]" /><ng-content select="[hwBrand]" ngProjectAs="[hwBrand]" /><ng-content select="[hwPortalActions]" /></hw-portal-header>
    @if (secondaryNavigation.length) {<hw-secondary-nav [items]="secondaryNavigation" [label]="texts.need('secondaryLabel', secondaryLabel, 'secondaryNavigation items are given') ?? ''" />}
    <main [id]="mainId" tabindex="-1" class="hw-portal-layout-main hw-container">@if (breadcrumbs.length) {<hw-breadcrumb [items]="breadcrumbs" [label]="texts.need('breadcrumbLabel', breadcrumbLabel, 'breadcrumbs are given') ?? ''" />}<ng-content /></main>
    <hw-portal-footer [brand]="footer.brand ?? brand" [brandLabel]="footer.brandLabel ?? brandLabel" [description]="footer.description ?? ''" [copyright]="footer.copyright ?? ''" [links]="footer.links ?? []" [navigationLabel]="footer.links?.length ? texts.need('footerLabel', footerLabel, 'footer links are given') ?? '' : ''" [groups]="footer.groups ?? []" [legalLinks]="footer.legalLinks ?? []" [legalLinksLabel]="footer.legalLinksLabel ?? ''" [supportLabel]="footer.supportLabel ?? ''" [externalLabel]="footer.externalLabel ?? ''" [headingLevel]="footer.headingLevel ?? 2"><ng-content select="[hwFooterBrand]" ngProjectAs="[hwFooterBrand]" /><ng-content select="[hwFooterSupport]" ngProjectAs="[hwFooterSupport]" /><ng-content select="[hwFooterPartners]" ngProjectAs="[hwFooterPartners]" /><ng-content select="[hwPortalFooter]" /></hw-portal-footer>
  </div>`})
export class HwPortalLayoutComponent {
  /** Plain brand text for the header and the footer. Optional: projected [hwBrand] artwork can stand alone in the header, and brandLabel then names it.
   * Angular projects a node once, so the footer takes its own copy of the artwork as [hwFooterBrand] content; brandLabel names that copy too. */
  @Input() brand = ''; @Input() brandLabel = '';
  @Input() headerProps: HwPortalLayoutHeaderProps = {};
  @Input({required: true}) footerProps!: HwPortalLayoutFooterProps;
  /** Rendered only when supplied; the language is an ordinary lang attribute that the application sets on the host. */
  @Input() dir?: 'rtl' | 'ltr';
  @Input() mainId = injectId('hw-portal-main');
  @Input() secondaryNavigation: readonly HwSecondaryNavItem[] = []; @Input() breadcrumbs: readonly HwBreadcrumbItem[] = [];
  @Input({required: true}) skipLabel = ''; @Input({required: true}) menuLabel = ''; @Input({required: true}) navigationLabel = '';
  /** Required when secondaryNavigation, breadcrumbs or links in footerProps are given, in that order. */
  @Input() secondaryLabel = ''; @Input() breadcrumbLabel = ''; @Input() footerLabel = '';
  protected readonly texts = new HwTexts('hw-portal-layout');
  protected readonly navigationId = injectId('hw-portal-navigation');
  protected get header(): HwPortalLayoutHeaderProps { return this.headerProps ?? {}; }
  protected get footer(): Partial<HwPortalLayoutFooterProps> { return this.footerProps ?? {}; }
}
