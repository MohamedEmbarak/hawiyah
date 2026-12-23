'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasExternalLink } from '@hawiyah/core/internal';
import { Breadcrumb } from './breadcrumb.js';
import type { BreadcrumbItem } from './breadcrumb.js';
import { PortalHeader } from './portal-header.js';
import { PortalFooter } from './portal-footer.js';
import type { PortalHeaderBaseProps } from './portal-header.js';
import type { PortalFooterContentProps, PortalFooterProps } from './portal-footer.js';
import { SecondaryNav } from './secondary-nav.js';
import type { SecondaryNavItem } from './secondary-nav.js';
import { cx, text } from './shared.js';

/** The header of PortalLayout takes the props of PortalHeader; the brand, its name and the texts below are those of the layout. */
export type PortalLayoutHeaderProps = Omit<PortalHeaderBaseProps, 'brand' | 'brandLabel' | 'navigationLabel' | 'menuLabel' | 'externalLabel'>;
/** The footer of PortalLayout takes the props of PortalFooter; `footerLabel` of the layout names `links`. */
export type PortalLayoutFooterProps = PortalFooterContentProps;
interface PortalLayoutBaseProps extends ComponentPropsWithRef<'div'> {
  /** Application brand for the header and footer: text, artwork or both. Artwork alone is named by `brandLabel`. */
  brand: ReactNode; brandLabel?: string;
  headerProps?: PortalLayoutHeaderProps;
  mainId?: string; skipLabel?: string; menuLabel?: string; navigationLabel: string;
  /** Words after a link of another site in header, secondary navigation and footer, for a screen reader, such as "(opens in a
   * new tab)". Required when one of them has such a link. */
  externalLabel?: string;
}
/** `secondaryLabel` names the secondary navigation and `breadcrumbLabel` the breadcrumb when they are given.
 * Footer content and texts go under the PortalFooter names in `footerProps`; `footerLabel` names `footerProps.links` and is required with them. */
export type PortalLayoutProps = PortalLayoutBaseProps
  & ({ footerProps?: PortalLayoutFooterProps & { links?: undefined }; footerLabel?: string } | { footerProps?: PortalLayoutFooterProps; footerLabel: string })
  & ({ secondaryNavigation?: undefined; secondaryLabel?: string } | { secondaryNavigation?: readonly SecondaryNavItem[]; secondaryLabel: string })
  & ({ breadcrumbs?: undefined; breadcrumbLabel?: string } | { breadcrumbs?: readonly BreadcrumbItem[]; breadcrumbLabel: string });
/** Complete public portal shell; application content supplies its own page heading. */
export function PortalLayout({ brand, brandLabel, headerProps, footerProps, footerLabel, secondaryNavigation, secondaryLabel, breadcrumbs, breadcrumbLabel, mainId, skipLabel, menuLabel, navigationLabel, externalLabel, children, className, ...props }: PortalLayoutProps) {
  const id = useId(); const contentId = mainId ?? `${id}-main`;
  /** The words for the external links of a part, asked for under the name of the layout. */
  const external = (words: string | undefined, ...lists: Parameters<typeof hasExternalLink>[0][]) => lists.some(hasExternalLink) ? text('PortalLayout', 'externalLabel', words, 'a link is external') : undefined;
  const footerLinksLabel = footerProps?.links?.length ? text('PortalLayout', 'footerLabel', footerLabel, 'footer links are given') : undefined;
  return <div {...props} className={cx('hw-portal-layout', className)}>
    <PortalHeader {...headerProps} brand={brand} brandLabel={brandLabel} mainId={contentId} skipLabel={text('PortalLayout', 'skipLabel', skipLabel)} menuLabel={text('PortalLayout', 'menuLabel', menuLabel)} navigationLabel={text('PortalLayout', 'navigationLabel', navigationLabel) as string} externalLabel={external(externalLabel, headerProps?.links)} />
    {secondaryNavigation?.length ? <SecondaryNav items={secondaryNavigation} label={text('PortalLayout', 'secondaryLabel', secondaryLabel, 'secondary navigation items are given') as string} externalLabel={external(externalLabel, secondaryNavigation)} /> : null}
    <main id={contentId} tabIndex={-1} className="hw-portal-layout-main hw-container">
      {breadcrumbs?.length ? <Breadcrumb items={breadcrumbs} label={text('PortalLayout', 'breadcrumbLabel', breadcrumbLabel, 'breadcrumbs are given') as string} /> : null}{children}
    </main>
    <PortalFooter {...{ brand, brandLabel, ...footerProps, externalLabel: external(footerProps?.externalLabel || externalLabel, footerProps?.links, footerProps?.groups, footerProps?.legalLinks), navigationLabel: footerLinksLabel } as PortalFooterProps} />
  </div>;
}
