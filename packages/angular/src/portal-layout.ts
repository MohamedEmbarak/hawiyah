import { Component, Input } from '@angular/core';
import type { HeadingLevel } from '@hawiyah/core';
import { hasExternalLink } from '@hawiyah/core/internal';
import { HwPortalFooterComponent } from './portal-footer';
import { HwPortalHeaderComponent } from './portal-header';
import type { HwPortalFooterGroup, HwPortalFooterLink } from './portal-footer';
import type { HwPortalNavItem } from './portal-header';
import { HwBreadcrumbComponent } from './breadcrumb';
import type { HwBreadcrumbItem } from './breadcrumb';
import { injectId } from './ids';
import { HwTexts } from './text';
import { HwSecondaryNavComponent } from './secondary-nav';
import type { HwSecondaryNavItem } from './secondary-nav';

/** The header of hw-portal-layout: inputs of hw-portal-header. The notice and the actions are projected content; an
 * application that binds the open state of the menu composes hw-portal-header itself. */
export interface HwPortalLayoutHeaderProps { homeHref?: string; links?: readonly HwPortalNavItem[]; navigationId?: string; headingLevel?: HeadingLevel }
/** The footer of hw-portal-layout: inputs of hw-portal-footer. `footerLabel` of the layout names `links`; the support,
 * partners and further content are projected. */
export interface HwPortalLayoutFooterProps {
  brand?: string; brandLabel?: string; description?: string; copyright?: string;
  links?: readonly HwPortalFooterLink[]; groups?: readonly HwPortalFooterGroup[];
  legalLinks?: readonly HwPortalFooterLink[]; legalLinksLabel?: string; supportLabel?: string;
  /** Words of its own after the external links of the footer, in place of those of the layout. */
  externalLabel?: string; headingLevel?: HeadingLevel;
}
@Component({selector: 'hw-portal-layout', exportAs: 'hwPortalLayout', standalone: true, imports: [HwPortalHeaderComponent, HwPortalFooterComponent, HwBreadcrumbComponent, HwSecondaryNavComponent], template: `
  <div class="hw-portal-layout" [attr.dir]="dir || null">
    <hw-portal-header [brand]="brand" [brandLabel]="brandLabel" [homeHref]="header.homeHref ?? '/'" [links]="header.links ?? []" [headingLevel]="header.headingLevel ?? 2" [mainId]="mainId" [navigationId]="header.navigationId ?? navigationId" [skipLabel]="texts.need('skipLabel', skipLabel) ?? ''" [menuLabel]="texts.need('menuLabel', menuLabel) ?? ''" [navigationLabel]="navigationLabel" [externalLabel]="external(externalLabel, header.links)"><ng-content select="[hwPortalNotice]" ngProjectAs="[hwPortalNotice]" /><ng-content select="[hwBrand]" ngProjectAs="[hwBrand]" /><ng-content select="[hwPortalActions]" /></hw-portal-header>
    @if (secondaryNavigation.length) {<hw-secondary-nav [items]="secondaryNavigation" [label]="texts.need('secondaryLabel', secondaryLabel, 'secondaryNavigation items are given') ?? ''" [externalLabel]="external(externalLabel, secondaryNavigation)" />}
    <main [id]="mainId" tabindex="-1" class="hw-portal-layout-main hw-container">@if (breadcrumbs.length) {<hw-breadcrumb [items]="breadcrumbs" [label]="texts.need('breadcrumbLabel', breadcrumbLabel, 'breadcrumbs are given') ?? ''" />}<ng-content /></main>
    <hw-portal-footer [brand]="footer.brand ?? brand" [brandLabel]="footer.brandLabel ?? brandLabel" [description]="footer.description ?? ''" [copyright]="footer.copyright ?? ''" [links]="footer.links ?? []" [navigationLabel]="footer.links?.length ? texts.need('footerLabel', footerLabel, 'footer links are given') ?? '' : ''" [groups]="footer.groups ?? []" [legalLinks]="footer.legalLinks ?? []" [legalLinksLabel]="footer.legalLinksLabel ?? ''" [supportLabel]="footer.supportLabel ?? ''" [externalLabel]="external(footer.externalLabel || externalLabel, footer.links, footer.groups, footer.legalLinks)" [headingLevel]="footer.headingLevel ?? 2"><ng-content select="[hwFooterBrand]" ngProjectAs="[hwFooterBrand]" /><ng-content select="[hwFooterSupport]" ngProjectAs="[hwFooterSupport]" /><ng-content select="[hwFooterPartners]" ngProjectAs="[hwFooterPartners]" /><ng-content select="[hwPortalFooter]" /></hw-portal-footer>
  </div>`})
export class HwPortalLayoutComponent {
  /** Plain brand text for the header and the footer. Optional: projected [hwBrand] artwork can stand alone in the header, and brandLabel then names it.
   * Angular projects a node once, so the footer takes its own copy of the artwork as [hwFooterBrand] content; brandLabel names that copy too. */
  @Input() brand = ''; @Input() brandLabel = '';
  @Input() headerProps: HwPortalLayoutHeaderProps = {};
  @Input() footerProps: HwPortalLayoutFooterProps = {};
  /** Rendered only when supplied; the language is an ordinary lang attribute that the application sets on the host. */
  @Input() dir?: 'rtl' | 'ltr';
  @Input() mainId = injectId('hw-portal-main');
  @Input() secondaryNavigation: readonly HwSecondaryNavItem[] = []; @Input() breadcrumbs: readonly HwBreadcrumbItem[] = [];
  @Input() skipLabel = ''; @Input() menuLabel = ''; @Input({required: true}) navigationLabel = '';
  /** Required when secondaryNavigation, breadcrumbs or links in footerProps are given, in that order. */
  @Input() secondaryLabel = ''; @Input() breadcrumbLabel = ''; @Input() footerLabel = '';
  /** Words after a link of another site in header, secondary navigation and footer, for a screen reader, such as "(opens in a new
   * tab)". Required when one of them has such a link. */
  @Input() externalLabel = '';
  protected readonly texts = new HwTexts('hw-portal-layout');
  protected readonly navigationId = injectId('hw-portal-navigation');
  protected get header(): HwPortalLayoutHeaderProps { return this.headerProps ?? {}; }
  protected get footer(): HwPortalLayoutFooterProps { return this.footerProps ?? {}; }
  /** The words for the external links of a part, asked for under the name of the layout. */
  protected external(words: string, ...lists: Parameters<typeof hasExternalLink>[0][]): string { return lists.some(hasExternalLink) && this.texts.need('externalLabel', words, 'a link is external') || ''; }
}
