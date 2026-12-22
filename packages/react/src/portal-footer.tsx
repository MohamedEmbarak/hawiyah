'use client';
import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, text, useBrandCheck } from './shared.js';
import type { PortalNavLink } from './portal-header.js';
import { Link } from './link.js';

export interface PortalFooterLink extends PortalNavLink { external?: boolean }
export interface PortalFooterGroup { title: string; links: readonly PortalFooterLink[] }
export interface PortalFooterBaseProps extends ComponentPropsWithRef<'footer'> {
  /** Application brand line: text, artwork or both. Artwork alone takes its accessible name from `brandLabel`. */
  brand?: ReactNode; brandLabel?: string; description?: ReactNode; copyright?: ReactNode;
  groups?: readonly PortalFooterGroup[]; partners?: ReactNode;
  /** Screen-reader text added to links marked external. */
  externalLabel?: string;
  /** Level of the headings of the link lists and of the support section, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
}
/** Each list or section is named by its own text: `navigationLabel` for `links`, `legalLinksLabel` for `legalLinks`, `supportLabel` for `support`. */
export type PortalFooterProps = PortalFooterContentProps & ({ links?: undefined; navigationLabel?: string } | { links?: readonly PortalFooterLink[]; navigationLabel: string });
/** Footer content without the name of the `links` list, for components that supply it under another name. */
export type PortalFooterContentProps = PortalFooterBaseProps & { links?: readonly PortalFooterLink[] }
  & ({ legalLinks?: undefined; legalLinksLabel?: string } | { legalLinks?: readonly PortalFooterLink[]; legalLinksLabel: string })
  & ({ support?: undefined; supportLabel?: string } | { support?: ReactNode; supportLabel: string });
export function PortalFooter({ brand, brandLabel, description, links, navigationLabel, copyright, groups = [], legalLinks = [], legalLinksLabel, support, supportLabel, partners, externalLabel, headingLevel, children, className, ...props }: PortalFooterProps) {
  const Heading = headingTag(headingLevel, 2);
  const copy = { navigation: links?.length ? text('PortalFooter', 'navigationLabel', navigationLabel, 'links are given') : undefined, legal: legalLinks.length ? text('PortalFooter', 'legalLinksLabel', legalLinksLabel, 'legalLinks are given') : undefined, support: support ? text('PortalFooter', 'supportLabel', supportLabel, 'support content is given') : undefined, external: text('PortalFooter', 'externalLabel', externalLabel) };
  const brandRef = useBrandCheck('PortalFooter', brandLabel); const brandName = brandLabel?.trim() ? brandLabel : undefined;
  const linkList = (items: readonly PortalFooterLink[]) => <ul className="hw-portal-footer-links">{items.map((item, index) => <li key={index}><Link href={item.href} external={item.external}>{item.label}{item.external && <><span className="hw-portal-footer-external hw-icon" data-icon="link-square-02" data-size="sm" aria-hidden="true" />{copy.external && <span className="hw-sr-only"> {copy.external}</span>}</>}</Link></li>)}</ul>;
  return <footer {...props} className={cx('hw-portal-footer', className)}>
    <div className="hw-portal-footer-main">
      {(brand || description) && <div className="hw-portal-footer-brand">{brand && <div ref={brandRef as Ref<HTMLDivElement>} className="hw-portal-footer-brand-marks" role={brandName ? 'group' : undefined} aria-label={brandName}>{brand}</div>}{description && <p>{description}</p>}</div>}
      {!!links?.length && <nav className="hw-portal-footer-group" aria-label={copy.navigation}>{copy.navigation && <Heading>{copy.navigation}</Heading>}{linkList(links)}</nav>}
      {groups.map((group, index) => group.links.length > 0 && <nav className="hw-portal-footer-group" aria-label={group.title} key={index}><Heading>{group.title}</Heading>{linkList(group.links)}</nav>)}
      {support && <section className="hw-portal-footer-support" aria-label={copy.support}>{copy.support && <Heading>{copy.support}</Heading>}<div className="hw-portal-footer-support-content">{support}</div></section>}
      {children && <div className="hw-portal-footer-extra">{children}</div>}
    </div>
    {(copyright || legalLinks.length > 0 || partners) && <div className="hw-portal-footer-bottom">{copyright && <small>{copyright}</small>}{legalLinks.length > 0 && <nav className="hw-portal-footer-legal" aria-label={copy.legal}>{linkList(legalLinks)}</nav>}{partners && <div className="hw-portal-footer-partners">{partners}</div>}</div>}
  </footer>;
}
