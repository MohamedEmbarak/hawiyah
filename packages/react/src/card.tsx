'use client';
import { createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentPropsWithRef, MouseEvent, ReactNode, RefObject } from 'react';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { checkCard, createCardDetails, getCardControl, hasText } from '@hawiyah/core/internal';
import type { CardDetails } from '@hawiyah/core/internal';
import { FeaturedIcon } from './featured-icon.js';
import type { FeaturedIconProps } from './featured-icon.js';
import { cssValue, cx, headingTag, text, useControllable, useControlRef, useLinkRef, useRootRef } from './shared.js';

/** What the parts of a card know of the card around them. `base` starts the ids. */
interface CardContextValue { base: string; titleId: string; disabled?: boolean; /** Id of the text that says why. */ reason?: string; nameTitle: (id: string | undefined) => void; link: (present: boolean) => void }
const CardContext = createContext<CardContextValue | undefined>(undefined);
const InCardTitle = createContext(false);

export interface CardRootProps extends ComponentPropsWithRef<'article'> {
  variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost';
  /** Where the picture stands, `top` without it. With `start` the rest of the card stands in `div.hw-card-content`. */
  mediaPlacement?: 'top' | 'bottom' | 'start';
  /** Gives the card the look of one that cannot be used, and its CardLink that state. */
  disabled?: boolean;
}
/** The bare card: it holds the parts that the application puts in it. Its title has the id `{id}-title`. */
export function CardRoot(props: CardRootProps) {
  const generated = useId();
  return <CardFrame {...props} base={props.id ?? `hw-card-${generated}`} />;
}
/** The `focus()` of a card goes to its link or to its button; without either it is the native one of the card. */
const focusCard = (root: HTMLElement, options?: FocusOptions) => {
  const control = getCardControl(root); if (control === root) HTMLElement.prototype.focus.call(root, options); else control?.focus(options);
};
/** `action` says that the card writes its link itself. */
export function CardFrame({ base, action = false, reason, variant, mediaPlacement, disabled, className, onClick, ref, ...props }: CardRootProps & { base: string; action?: boolean; reason?: string }) {
  const [named, nameTitle] = useState<string>(), [linked, link] = useState(false), titleId = named ?? `${base}-title`, [, assign] = useRootRef(ref, focusCard);
  return <CardContext.Provider value={useMemo(() => ({ base, titleId, disabled, reason, nameTitle, link }), [base, titleId, disabled, reason])}>
    <article {...props} ref={assign} className={cx('hw-card', (action || linked) && 'hw-card-action', className)} data-variant={variant ?? (props as Record<string, unknown>)['data-variant'] as string} data-media-placement={mediaPlacement} data-disabled={disabled || undefined} onClick={event => {
      if (disabled) { event.preventDefault(); event.stopPropagation(); return; }
      onClick?.(event);
    }} />
  </CardContext.Provider>;
}
export interface CardMediaProps extends ComponentPropsWithRef<'div'> { /** A CSS ratio, such as `16/9`. The picture or the video fills the place. */ ratio?: string }
/** The picture of a card. It is content: its image has an alternative text, empty when it only decorates. */
export function CardMedia({ ratio, className, style, ref, ...props }: CardMediaProps) {
  const [element, assign] = useControlRef(ref);
  useEffect(() => { cssValue('--hw-card-media-ratio', ratio ?? '').ref(element.current); }, [element, ratio]);
  return <div {...props} ref={assign} className={cx('hw-card-media', className)} style={{ ...cssValue('--hw-card-media-ratio', ratio ?? '').style, ...style }} />;
}
export interface CardHeaderProps extends ComponentPropsWithRef<'header'> { /** At most two icon buttons, or one menu, at the end of the title. */ actions?: ReactNode }
export function CardHeader({ actions, className, children, ...props }: CardHeaderProps) {
  return <header {...props} className={cx('hw-card-header', className)} data-orientation="vertical" data-actions={actions ? 'true' : undefined}>{children}{actions && <div className="hw-card-actions">{actions}</div>}</header>;
}
export interface CardTitleProps extends ComponentPropsWithRef<'h3'> { /** Level of the title, 1 to 6 (default 3). */ headingLevel?: HeadingLevel }
/** The title of a card. Its id is the one that CardLink reads; an `id` given here wins. */
export function CardTitle({ headingLevel, id, className, children, ...props }: CardTitleProps) {
  const card = useContext(CardContext), nameTitle = card?.nameTitle, Heading = headingTag(headingLevel, 3);
  useLayoutEffect(() => { if (!id || !nameTitle) return; nameTitle(id); return () => nameTitle(undefined); }, [id, nameTitle]);
  return <Heading {...props} id={id ?? card?.titleId} className={cx('hw-card-title', className)}><InCardTitle.Provider value={true}>{children}</InCardTitle.Provider></Heading>;
}
export function CardDescription({ className, ...props }: ComponentPropsWithRef<'div'>) { return <div {...props} className={cx('hw-card-description', className)} />; }
export function CardBody({ className, ...props }: ComponentPropsWithRef<'div'>) { return <div {...props} className={cx('hw-card-body', className)} />; }
export function CardFooter({ className, ...props }: ComponentPropsWithRef<'footer'>) { return <footer {...props} className={cx('hw-card-footer', className)} />; }
export interface CardIconProps extends Omit<FeaturedIconProps, 'size' | 'shape'> { /** 40, 48 or 56px; `lg`, which is 48px, without it. */ size?: 'md' | 'lg' | 'xl' }
/** The featured icon of a card, above its title. It is decoration: the title says what the card is. */
export function CardIcon({ size = 'lg', tone = 'primary', iconStyle = 'light', className, ...props }: CardIconProps) {
  return <FeaturedIcon {...props} size={size} tone={tone} iconStyle={iconStyle} className={cx('hw-card-icon', className)} />;
}
export interface CardLinkProps extends ComponentPropsWithRef<'a'> { /** A link is disabled with its card, too. */ disabled?: boolean }
/** The anchor of a card. While it is disabled it takes the focus only with a reason that can be read. */
export function CardAnchor({ disabled, href, role, tabIndex, onClick, onAuxClick, ref, ...props }: CardLinkProps) {
  const card = useContext(CardContext), unavailable = disabled || card?.disabled, reason = unavailable ? card?.reason : undefined;
  const guard = (listener?: (event: MouseEvent<HTMLAnchorElement>) => void) => (event: MouseEvent<HTMLAnchorElement>) => { if (unavailable) { event.preventDefault(); event.stopPropagation(); } else listener?.(event); };
  return <a aria-describedby={reason} {...props} ref={useLinkRef(ref)} href={unavailable ? undefined : href} role={unavailable ? 'link' : role} aria-disabled={unavailable || undefined} tabIndex={unavailable ? reason ? 0 : -1 : tabIndex} onClick={guard(onClick)} onAuxClick={guard(onAuxClick)} />;
}
/** The one link of a card, whose area is the whole card. In CardTitle it is the title; elsewhere it is a button that is read
 * with the title. */
export function CardLink({ id, className, ...props }: CardLinkProps) {
  const card = useContext(CardContext), link = card?.link, title = useContext(InCardTitle), own = id ?? (title || !card ? undefined : `${card.base}-action`);
  useLayoutEffect(() => { if (!link) return; link(true); return () => link(false); }, [link]);
  return <CardAnchor data-variant={title ? undefined : 'secondary'} {...props} id={own} aria-labelledby={props['aria-labelledby'] ?? (title || !card || props['aria-label'] ? undefined : `${own} ${card.titleId}`)} className={cx(!title && 'hw-button', 'hw-card-link', className)} />;
}

export interface CardProps extends Omit<CardRootProps, 'title'> {
  /** A picture or a video that reaches the edges of the card; as a CardMedia it can have a `ratio`. */
  media?: ReactNode;
  /** The name of a packaged icon, above the title. For another size, tone or style write a CardIcon in `header`. */
  icon?: IconName;
  title?: ReactNode;
  /** Level of the title, 1 to 6 (default 3). */
  headingLevel?: HeadingLevel;
  description?: ReactNode;
  header?: ReactNode;
  /** At most two icon buttons, or one menu, at the end of the title. */
  actions?: ReactNode;
  footer?: ReactNode;
  /** Makes the card one link: a button in the foot with `actionLabel`, else the title. The whole card is its target; the
   * other controls in it stay usable. */
  href?: string;
  target?: string;
  rel?: string;
  /** Text of the button that leads to `href`. It is read with the title. */
  actionLabel?: string;
  /** Why the card is disabled. It stands below the description. */
  disabledReason?: ReactNode;
  /** The part of the card that opens, with its button before it. A card with `href` does not open. */
  details?: ReactNode;
  /** Text of the button while the details are closed; required with `details`. */
  expandLabel?: string;
  /** Text of the button while the details are open; required with `details`. */
  collapseLabel?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}
export function Card({ media, icon, title, headingLevel, description, header, actions, children, footer, href, target, rel, actionLabel, disabled, disabledReason, details, expandLabel, collapseLabel, expanded, defaultExpanded = false, onExpandedChange, ...props }: CardProps) {
  const generated = useId(), base = props.id ?? `hw-card-${generated}`, titleId = `${base}-title`, button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const linked = href !== undefined, titled = hasText(title), opens = hasText(details) && !linked, reason = disabled && hasText(disabledReason) ? `${base}-reason` : undefined;
  const stacked = Boolean(titled || icon || description || actions || reason), action = linked && hasText(actionLabel);
  checkCard('Card', { href: linked, named: titled || action || hasText(props['aria-label']) || hasText(props['aria-labelledby']), details: hasText(details) });
  // A link without a text of its own is named by what the card says.
  const speaking = linked && !titled && !action ? `${base}-${stacked || header ? 'header' : 'body'}` : undefined;
  // Both texts are asked for at once. Without them there is no button, and the part is open.
  const more = opens ? text('Card', 'expandLabel', expandLabel, 'details are given') : undefined, less = opens ? text('Card', 'collapseLabel', collapseLabel, 'details are given') : undefined;
  const label = more && less ? open ? less : more : undefined;
  const picture = hasText(media) && (isValidElement(media) && media.type === CardMedia ? media : <div className="hw-card-media">{media}</div>), placement = props.mediaPlacement;
  const link = { href, target, rel };
  const content = <>
    {(stacked || header) && <header className="hw-card-header" id={speaking} data-orientation={stacked ? 'vertical' : undefined} data-actions={actions ? 'true' : undefined}>
      {icon && <CardIcon icon={icon} />}
      {titled && <CardTitle headingLevel={headingLevel}>{linked && !action ? <CardAnchor {...link} className="hw-card-link">{title}</CardAnchor> : title}</CardTitle>}
      {description && <CardDescription>{description}</CardDescription>}
      {reason && <p className="hw-card-reason" id={reason}>{disabledReason}</p>}
      {header}
      {actions && <div className="hw-card-actions">{actions}</div>}
    </header>}
    {(hasText(children) || !(picture || stacked || opens || action)) && <div className="hw-card-body" id={stacked || header ? undefined : speaking}>{children}</div>}
    {label && <div className="hw-card-expand"><button ref={button} type="button" className="hw-button" id={`${base}-expand`} data-variant="link" data-size="sm" aria-expanded={open} aria-controls={`${base}-details`} aria-labelledby={titled ? `${base}-expand ${titleId}` : undefined} aria-describedby={reason} aria-disabled={disabled || undefined} onClick={() => { if (!disabled) setOpen(held => !held); }}>{label}</button></div>}
    {opens && (label ? <DetailsRegion id={`${base}-details`} open={open} disabled={Boolean(disabled)} button={button} onFound={() => setOpen(true)}>{details}</DetailsRegion> : <div className="hw-card-details" id={`${base}-details`}>{details}</div>)}
    {(action || footer) && <footer className="hw-card-footer">{action && <CardAnchor {...link} className="hw-button hw-card-link" id={`${base}-action`} data-variant="secondary" aria-labelledby={titled ? `${base}-action ${titleId}` : undefined}>{actionLabel}</CardAnchor>}{footer}</footer>}
  </>;
  return <CardFrame {...props} base={base} action={linked} reason={reason} disabled={disabled}>
    {placement !== 'bottom' && picture}
    {picture && placement === 'start' ? <div className="hw-card-content">{content}</div> : content}
    {speaking && <CardAnchor {...link} className="hw-card-link" aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] ? undefined : speaking)} />}
    {placement === 'bottom' && picture}
  </CardFrame>;
}
/** After mount the state of the region belongs to core, which keeps it on the page while it closes. */
function DetailsRegion({ id, open, disabled, button, onFound, children }: { id: string; open: boolean; disabled: boolean; button: RefObject<HTMLButtonElement | null>; onFound: () => void; children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null), details = useRef<CardDetails | undefined>(undefined), latest = useRef(onFound), [closed] = useState(!open);
  latest.current = onFound;
  useLayoutEffect(() => {
    const current = details.current = createCardDetails(button.current!, region.current!, () => latest.current());
    return () => { current.destroy(); details.current = undefined; };
  }, [button]);
  // After every render: an application can refuse what the search of the browser has opened.
  useLayoutEffect(() => { details.current?.set(open, disabled); });
  return <div ref={region} className="hw-card-details" id={id} hidden={closed}>{children}</div>;
}
