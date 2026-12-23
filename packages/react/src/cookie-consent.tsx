'use client';
import { Fragment, useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { hasText } from '@hawiyah/core/internal';
import type { ConsentChoice, HeadingLevel } from '@hawiyah/core';
import { Button } from './button.js';
import { useConsentFlow } from './consent-flow.js';
import type { ConsentFlowProps } from './consent-flow.js';
import { cx, headingTag, text } from './shared.js';
import { Link } from './link.js';
export type { ConsentChoice, ConsentStatus } from '@hawiyah/core';

interface CookieConsentBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> { title: ReactNode; description: ReactNode; onConsent?: (choice: ConsentChoice) => void; acceptLabel: string; rejectLabel: string; /** The look of both choices, which never differ (default `primary`). */ choiceVariant?: 'primary' | 'secondary'; /** `top`: a band over the whole width at the top of the page, which covers nothing. `banner`: fixed at the bottom of the window. */ variant?: 'top' | 'banner'; /** Level of the title, 1 to 6 (default 2). */ headingLevel?: HeadingLevel }
/** `policyLabel` is the text of the policy link rendered with `policyHref`; `preferencesLabel` is the text of the button rendered with `onPreferences`. */
export type CookieConsentProps = CookieConsentBaseProps & ConsentFlowProps & ({ policyHref?: undefined; policyLabel?: string } | { policyHref?: string; policyLabel: string }) & ({ onPreferences?: undefined; preferencesLabel?: string } | { onPreferences?: () => void; preferencesLabel: string });
/** Accept or Reject reports `onConsent(choice)`; nothing is stored. Then the region closes, or it shows `successMessage` until
 * the reader hides it or takes the choice back. The application places the focus after it closes, or names it with `finalFocus`. */
export function CookieConsent({ title, description, open, defaultOpen, onOpenChange, onConsent, acceptLabel, rejectLabel, policyHref, policyLabel, onPreferences, preferencesLabel, choiceVariant = 'primary', variant, headingLevel, status, loadingMessage, successMessage, errorMessage, hideLabel, onUndo, undoLabel, finalFocus, children, className, ref, ...props }: CookieConsentProps) {
  const Heading = headingTag(headingLevel, 2);
  const id = useId(); const heading = text('CookieConsent', 'title', title);
  const flow = useConsentFlow('CookieConsent', { open, defaultOpen, onOpenChange, status, loadingMessage, successMessage, errorMessage, hideLabel, onUndo, undoLabel, finalFocus, ref });
  return <section {...props} ref={flow.region} hidden={flow.hidden} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} className={cx('hw-cookie-consent', className)} aria-labelledby={props['aria-labelledby'] ?? (heading && !hasText(props['aria-label']) ? `${id}-title` : undefined)}>
    {heading && <Heading id={`${id}-title`} hidden={flow.answered || undefined}>{heading}</Heading>}
    {/* The keys keep the elements apart: a button of the question never becomes one of the answer, with the focus on it. */}
    {flow.answered ? <Fragment key="answer">{flow.answer}</Fragment> : <Fragment key="question">
      {hasText(description) ? <p>{description}</p> : text('CookieConsent', 'description', description)}
      {policyHref && <Link href={policyHref}>{text('CookieConsent', 'policyLabel', policyLabel, 'policyHref is set')}</Link>}
      {children}
      {flow.error}
      <div className="hw-button-group">
        <Button variant={choiceVariant} {...flow.button('accept', () => onConsent?.('accepted'))}>{text('CookieConsent', 'acceptLabel', acceptLabel)}</Button>
        <Button variant={choiceVariant} {...flow.button('reject', () => onConsent?.('rejected'))}>{text('CookieConsent', 'rejectLabel', rejectLabel)}</Button>
        {/* Quieter than the choices, so that it does not look like a third answer. */}
        {onPreferences && <Button variant={choiceVariant === 'primary' ? 'secondary' : 'ghost'} {...flow.other(onPreferences)}>{text('CookieConsent', 'preferencesLabel', preferencesLabel, 'onPreferences is given')}</Button>}
      </div>
    </Fragment>}
  </section>;
}
