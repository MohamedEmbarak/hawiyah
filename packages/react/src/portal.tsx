'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { Breadcrumb } from './breadcrumb.js';
import type { BreadcrumbItem } from './breadcrumb.js';
import { Icon } from './icon.js';
import { PortalHeader } from './portal-header.js';
import { PortalFooter } from './portal-footer.js';
import type { PortalHeaderBaseProps, PortalNavLink } from './portal-header.js';
import type { PortalFooterContentProps, PortalFooterProps } from './portal-footer.js';
import { cx, rootLabel, text } from './shared.js';
import type { RootName } from './shared.js';

export interface SecondaryNavItem extends PortalNavLink { /** Decorative icon name from the Hawiyah icon stylesheet. */ icon?: IconName }
export type SecondaryNavProps = ComponentPropsWithRef<'nav'> & { items: readonly SecondaryNavItem[]; variant?: 'default' | 'mobile' } & RootName;
/** Ordinary page links: Tab navigates links, without tablist/menu keyboard semantics. */
export function SecondaryNav({ items, label, variant = 'default', className, ...props }: SecondaryNavProps) {
  return <nav {...props} className={cx('hw-secondary-nav', className)} aria-label={rootLabel('SecondaryNav', props, label)} data-variant={variant}><ul>{items.map((item, index) => <li key={index}><a href={item.href} aria-current={item.current ? 'page' : undefined}>{variant === 'mobile' && item.icon && <Icon name={item.icon} />}<span>{item.label}</span></a></li>)}</ul></nav>;
}
/** The header of PortalLayout takes the props of PortalHeader; the brand, its name and the texts below are those of the layout. */
export type PortalLayoutHeaderProps = Omit<PortalHeaderBaseProps, 'brand' | 'brandLabel' | 'navigationLabel' | 'menuLabel'>;
/** The footer of PortalLayout takes the props of PortalFooter; `footerLabel` of the layout names `links`. */
export type PortalLayoutFooterProps = PortalFooterContentProps;
interface PortalLayoutBaseProps extends ComponentPropsWithRef<'div'> {
  /** Application brand for the header and footer: text, artwork or both. Artwork alone is named by `brandLabel`. */
  brand: ReactNode; brandLabel?: string;
  headerProps?: PortalLayoutHeaderProps;
  mainId?: string; skipLabel?: string; menuLabel?: string; navigationLabel: string;
}
/** `secondaryLabel` names the secondary navigation and `breadcrumbLabel` the breadcrumb when they are given. `breadcrumbExpandLabel`
 * is the `expandLabel` of the breadcrumb; without it a long trail is not shortened.
 * Footer content and texts go under the PortalFooter names in `footerProps`; `footerLabel` names `footerProps.links` and is required with them. */
export type PortalLayoutProps = PortalLayoutBaseProps
  & ({ footerProps?: PortalLayoutFooterProps & { links?: undefined }; footerLabel?: string } | { footerProps?: PortalLayoutFooterProps; footerLabel: string })
  & ({ secondaryNavigation?: undefined; secondaryLabel?: string } | { secondaryNavigation?: readonly SecondaryNavItem[]; secondaryLabel: string })
  & ({ breadcrumbs?: undefined; breadcrumbLabel?: string } | { breadcrumbs?: readonly BreadcrumbItem[]; breadcrumbLabel: string }) & { breadcrumbExpandLabel?: string };
/** Complete public portal shell; application content supplies its own page heading. */
export function PortalLayout({ brand, brandLabel, headerProps, footerProps, footerLabel, secondaryNavigation, secondaryLabel, breadcrumbs, breadcrumbLabel, breadcrumbExpandLabel, mainId, skipLabel, menuLabel, navigationLabel, children, className, ...props }: PortalLayoutProps) {
  const id = useId(); const contentId = mainId ?? `${id}-main`;
  const footerLinksLabel = footerProps?.links?.length ? text('PortalLayout', 'footerLabel', footerLabel, 'footer links are given') : undefined;
  return <div {...props} className={cx('hw-portal-layout', className)}>
    <PortalHeader {...headerProps} brand={brand} brandLabel={brandLabel} mainId={contentId} skipLabel={text('PortalLayout', 'skipLabel', skipLabel)} menuLabel={text('PortalLayout', 'menuLabel', menuLabel)} navigationLabel={text('PortalLayout', 'navigationLabel', navigationLabel) as string} />
    {secondaryNavigation?.length ? <SecondaryNav items={secondaryNavigation} label={text('PortalLayout', 'secondaryLabel', secondaryLabel, 'secondary navigation items are given') as string} /> : null}
    <main id={contentId} tabIndex={-1} className="hw-portal-layout-main hw-container">
      {breadcrumbs?.length ? <Breadcrumb items={breadcrumbs} label={text('PortalLayout', 'breadcrumbLabel', breadcrumbLabel, 'breadcrumbs are given') as string} {...(breadcrumbExpandLabel ? { expandLabel: breadcrumbExpandLabel } : { visibleItems: false })} /> : null}{children}
    </main>
    <PortalFooter {...{ brand, brandLabel, ...footerProps, externalLabel: text('PortalLayout', 'externalLabel', footerProps?.externalLabel), navigationLabel: footerLinksLabel } as PortalFooterProps} />
  </div>;
}
