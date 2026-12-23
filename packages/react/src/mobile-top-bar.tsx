'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { Icon } from './icon.js';
import { cx, headingTag, text } from './shared.js';

export interface MobileTopBarProps extends Omit<ComponentPropsWithRef<'header'>, 'title'> {
  title: ReactNode; subtitle?: ReactNode; variant?: 'main' | 'internal';
  headingLevel?: HeadingLevel;
  /** Takes the place of the back control. */
  leading?: ReactNode;
  actions?: ReactNode;
  /** Where the back link leads. It works without a script, so it wins over `onBack`; a router takes its click through `bindLinkNavigation`. */
  backHref?: string;
  /** A back button for a step that has no address of its own. What it does is the application's: the bar never moves the history. */
  onBack?: () => void;
  /** Name of the back link or button. Needed with `backHref` and with `onBack`. */
  backLabel?: string;
  /** Prints `backLabel` beside the arrow. */
  showBackLabel?: boolean;
}
type BackProps = Pick<MobileTopBarProps, 'backHref' | 'onBack' | 'backLabel' | 'showBackLabel'>;
function Back({ backHref, onBack, backLabel, showBackLabel }: BackProps) {
  const name = text('MobileTopBar', 'backLabel', backLabel, backHref ? 'backHref is given' : 'onBack is given');
  const control = { className: 'hw-mobile-top-bar-back', 'aria-label': showBackLabel ? undefined : name };
  const content = <><Icon name="arrow-left-01" />{showBackLabel && name && <span className="hw-mobile-top-bar-back-label">{name}</span>}</>;
  return backHref ? <a {...control} href={backHref}>{content}</a> : <button {...control} type="button" onClick={() => onBack?.()}>{content}</button>;
}
/** Page chrome in normal flow. The application owns navigation and action behavior. */
export function MobileTopBar({ title, subtitle, variant, headingLevel, backHref, onBack, backLabel, showBackLabel, leading, actions, children, className, ...props }: MobileTopBarProps) {
  const Heading = headingTag(headingLevel, 1);
  return <header {...props} className={cx('hw-mobile-top-bar', className)} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']}>
    {(leading || backHref || onBack) && <div className="hw-mobile-top-bar-leading">{leading || <Back backHref={backHref} onBack={onBack} backLabel={backLabel} showBackLabel={showBackLabel} />}</div>}
    <div className="hw-mobile-top-bar-copy"><Heading className="hw-mobile-top-bar-title">{title}</Heading>{subtitle && <p className="hw-mobile-top-bar-subtitle">{subtitle}</p>}</div>
    {actions && <div className="hw-mobile-top-bar-actions">{actions}</div>}{children}
  </header>;
}
