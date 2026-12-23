'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasText } from '@hawiyah/core/internal';
import type { ConsentChoice, HeadingLevel } from '@hawiyah/core';
import { Button } from './button.js';
import { cx, headingTag, text, useControllable } from './shared.js';
import { Link } from './link.js';
export type { ConsentChoice } from '@hawiyah/core';

interface CookieConsentBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> { title: ReactNode; description: ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; onConsent?: (choice: ConsentChoice) => void; acceptLabel: string; rejectLabel: string; variant?: 'banner'; /** Level of the title, 1 to 6 (default 2). */ headingLevel?: HeadingLevel }
/** `policyLabel` is the text of the policy link rendered with `policyHref`; `preferencesLabel` is the text of the button rendered with `onPreferences`. */
export type CookieConsentProps = CookieConsentBaseProps & ({ policyHref?: undefined; policyLabel?: string } | { policyHref?: string; policyLabel: string }) & ({ onPreferences?: undefined; preferencesLabel?: string } | { onPreferences?: () => void; preferencesLabel: string });
/** Accept or Reject reports `onConsent(choice)` and closes; nothing is stored. The application places focus after it closes. */
export function CookieConsent({ title, description, open: openProp, defaultOpen = true, onOpenChange, onConsent, acceptLabel, rejectLabel, policyHref, policyLabel, onPreferences, preferencesLabel, variant, headingLevel, children, className, ...props }: CookieConsentProps) {
  const Heading = headingTag(headingLevel, 2);
  const id = useId(); const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange); const heading = text('CookieConsent', 'title', title);
  const choose = (choice: ConsentChoice) => { onConsent?.(choice); setOpen(false); };
  return <section {...props} hidden={!open} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} className={cx('hw-cookie-consent', className)} aria-labelledby={props['aria-labelledby'] ?? (heading && !hasText(props['aria-label']) ? `${id}-title` : undefined)}>{heading && <Heading id={`${id}-title`}>{heading}</Heading>}{hasText(description) ? <p>{description}</p> : text('CookieConsent', 'description', description)}{policyHref && <Link href={policyHref}>{text('CookieConsent', 'policyLabel', policyLabel, 'policyHref is set')}</Link>}{children}<div className="hw-button-group"><Button onClick={() => choose('accepted')}>{text('CookieConsent', 'acceptLabel', acceptLabel)}</Button><Button variant="secondary" onClick={() => choose('rejected')}>{text('CookieConsent', 'rejectLabel', rejectLabel)}</Button>{onPreferences && <Button variant="ghost" onClick={onPreferences}>{text('CookieConsent', 'preferencesLabel', preferencesLabel, 'onPreferences is given')}</Button>}</div></section>;
}
