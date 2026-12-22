'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';
import { getPortalBranchSummary } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { assignRef, cx, headingTag, text, useBrandCheck, useControllable, useFragmentLink } from './shared.js';
import { Link } from './link.js';

export interface PortalNavLink { label: ReactNode; href: string; current?: boolean }
export interface PortalNavItem extends PortalNavLink { groups?: readonly { label?: string; links: readonly PortalNavLink[] }[] }
export interface PortalHeaderBaseProps extends ComponentPropsWithRef<'header'> {
  /** Application brand: text, artwork or both. Artwork alone takes its accessible name from `brandLabel`. */
  /** `homeHref` is the brand's home link (default '/'); an empty string renders the brand as a div. */
  brand: ReactNode; homeHref?: string; brandLabel?: string;
  links?: readonly PortalNavItem[]; navigationLabel: string; menuLabel: string; navigationId?: string; actions?: ReactNode; notice?: ReactNode;
  /** The disclosure of the navigation below 48rem. */
  open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
  /** Level of the group labels in a branch of the navigation, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
}
/** With `mainId` the header renders a skip link named by `skipLabel`. */
export type PortalHeaderProps = PortalHeaderBaseProps & ({ mainId?: undefined; skipLabel?: string } | { mainId?: string; skipLabel: string });
export function PortalHeader({ brand, homeHref = '/', brandLabel, links, navigationLabel, menuLabel, navigationId, mainId, skipLabel, actions, notice, open: controlled, defaultOpen = false, onOpenChange, headingLevel, children, className, onKeyDown, onBlur, ref, ...props }: PortalHeaderProps) {
  const Heading = headingTag(headingLevel, 2);
  const copy = { navigation: text('PortalHeader', 'navigationLabel', navigationLabel), menu: text('PortalHeader', 'menuLabel', menuLabel), skip: mainId ? text('PortalHeader', 'skipLabel', skipLabel, 'mainId is set') : undefined };
  const skipLink = useFragmentLink(mainId); const brandRef = useBrandCheck('PortalHeader', brandLabel); const brandName = brandLabel?.trim() ? brandLabel : undefined;
  const id = useId(); const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const container = useRef<HTMLElement | null>(null); const pressed = useRef<HTMLElement | null>(null); const trigger = useRef<HTMLButtonElement>(null);
  const navId = navigationId ?? `${id}-navigation`;
  const [branch, setBranch] = useState<HTMLDetailsElement | null>(null);
  const closeNavigation = () => { setBranch(null); setOpen(false); };
  useEffect(() => {
    if (!open && !branch) return;
    const root = container.current;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      pressed.current = getPortalBranchSummary(event.target, root);
      if (!pressed.current && !branch?.contains(target)) setBranch(null);
      if (!root?.contains(target)) setOpen(false);
    };
    const cancel = () => { pressed.current = null; };
    root?.ownerDocument.addEventListener('pointerdown', outside); root?.ownerDocument.addEventListener('pointercancel', cancel);
    return () => { root?.ownerDocument.removeEventListener('pointerdown', outside); root?.ownerDocument.removeEventListener('pointercancel', cancel); };
  }, [open, branch]);
  const link = (item: PortalNavLink, overview = false) =>
    <Link href={item.href} className={overview ? 'hw-portal-branch-overview' : undefined} aria-current={item.current ? 'page' : undefined} onClick={closeNavigation}>{item.label}</Link>;
  return <header {...props} ref={node => { container.current = node; assignRef(ref, node); }} className={cx('hw-portal-header', className)} onKeyDown={event => {
    onKeyDown?.(event);
    pressed.current = null;
    if (event.defaultPrevented || event.key !== 'Escape') return;
    if (branch?.isConnected) {
      event.preventDefault(); event.stopPropagation(); setBranch(null);
      branch.querySelector<HTMLElement>(':scope > summary')?.focus();
    } else if (open) {
      event.preventDefault(); event.stopPropagation(); closeNavigation(); trigger.current?.focus();
    }
  }} onBlur={event => {
    onBlur?.(event);
    const target = event.relatedTarget ?? event.currentTarget.ownerDocument.activeElement;
    if (!pressed.current?.contains(target as Node | null) && !branch?.contains(target as Node | null)) setBranch(null);
    if (!event.currentTarget.contains(target as Node | null)) setOpen(false);
  }}>
    {mainId && <a ref={skipLink.ref} className="hw-skip-link" href={skipLink.href}>{copy.skip}</a>}
    {notice && <div className="hw-portal-notice">{notice}</div>}
    {homeHref ? <Link ref={brandRef as Ref<HTMLAnchorElement>} href={homeHref} className="hw-portal-brand" aria-label={brandName}>{brand}</Link> : <div ref={brandRef as Ref<HTMLDivElement>} className="hw-portal-brand" role={brandName ? 'img' : undefined} aria-label={brandName}>{brand}</div>}
    {!!links?.length && <><button ref={trigger} className="hw-button hw-portal-menu-toggle" type="button" aria-expanded={open} aria-controls={navId} onClick={() => { setBranch(null); setOpen(held => !held); }}><span className="hw-icon" data-icon={open ? 'cancel-01' : 'menu-01'} aria-hidden="true" />{copy.menu}</button>
        <nav id={navId} aria-label={copy.navigation} data-open={open}><ul>{links.map(item => {
          const groups = item.groups?.filter(group => group.links.length);
          if (!groups?.length) return <li key={item.href}>{link(item)}</li>;
          const childCurrent = groups.some(group => group.links.some(child => child.current));
          const current = item.current || childCurrent;
          return <li key={item.href}><details data-hw-portal-branch="" className="hw-portal-branch" data-current={current || undefined} open={Boolean(branch?.isConnected && branch.dataset.branchHref === item.href)} data-branch-href={item.href}>
            <summary onClick={event => {
              event.preventDefault();
              const details = event.currentTarget.parentElement as HTMLDetailsElement;
              setBranch(branch === details ? null : details);
              pressed.current = null;
            }}>{item.label}</summary>
            <div className="hw-portal-branch-panel">{link({...item, current: item.current && !childCurrent}, true)}
              {groups.map((group, i) => <section className="hw-portal-branch-group" key={i}>{group.label && <Heading>{group.label}</Heading>}
                <ul>{group.links.map(child => <li key={child.href}>{link(child)}</li>)}</ul>
              </section>)}
            </div>
          </details></li>;
        })}</ul></nav></>}
    {actions && <div className="hw-portal-header-actions">{actions}</div>}{children}
  </header>;
}
