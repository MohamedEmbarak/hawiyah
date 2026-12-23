'use client';
import { Fragment, useId, useRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { sameValue } from '@hawiyah/core';
import type { CookieCategory, HeadingLevel } from '@hawiyah/core';
import { getCookieSelection, hasText } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Collapsible } from './collapsible.js';
import { useConsentFlow } from './consent-flow.js';
import type { ConsentFlowProps } from './consent-flow.js';
import { Link } from './link.js';
import { cx, headingTag, ownText, text, useControllable } from './shared.js';
import { Switch } from './switch.js';
export type { ConsentStatus, CookieCategory } from '@hawiyah/core';

interface CookiePreferencesBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'title'> {
  categories: readonly CookieCategory[];
  /** The ids of the categories that are on. The required ones are on without being named here, and every report holds them. */
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  /** The reader pressed one of the buttons: the categories that are on from now on. */
  onSave?: (selected: string[]) => void;
  description?: ReactNode;
  /** Says beside a required category that it is always on. Required with such a category. */
  requiredLabel?: string;
  /** The button that saves the present choice. */
  confirmLabel: string;
  /** The button that leaves only the required categories on. */
  rejectLabel: string;
  /** The button that switches every category on. Not rendered without it. */
  acceptLabel?: string;
  /** The look of reject and accept, which never differ (default `secondary`: the button that saves the present choice is the main one). */
  choiceVariant?: 'primary' | 'secondary';
  /** Level of the title, 1 to 6 (default 2). */
  headingLevel?: HeadingLevel;
}
/** The region is named by its `title` heading, or by an aria-label or aria-labelledby, as inside a dialog that has the title.
 * `renderDetails` fills a Collapsible below a category, such as the list of its cookies; `getDetailsLabel` is the text that
 * opens it, a function or a string with `{label}`. A category for which one of the two is empty has none. */
export type CookiePreferencesProps = CookiePreferencesBaseProps & ConsentFlowProps
  & ({ title: ReactNode } | { title?: ReactNode; 'aria-label': string } | { title?: ReactNode; 'aria-labelledby': string })
  & ({ policyHref?: undefined; policyLabel?: string } | { policyHref?: string; policyLabel: string })
  & ({ renderDetails?: undefined; getDetailsLabel?: string | ((category: CookieCategory) => string) } | { renderDetails?: (category: CookieCategory, index: number) => ReactNode; getDetailsLabel: string | ((category: CookieCategory) => string) });
/** The kinds of cookies of a service, each with a switch. A button reports `onSave(selected)`; nothing is stored and no script
 * is blocked. Then the settings stay as they are, or `successMessage` takes their place until the reader hides it or takes the
 * choice back. */
export function CookiePreferences({ title, description, categories, selected, defaultSelected = [], onSelectedChange, onSave, requiredLabel, confirmLabel, rejectLabel, acceptLabel, choiceVariant = 'secondary', policyHref, policyLabel, headingLevel, renderDetails, getDetailsLabel, open, defaultOpen, onOpenChange, status, loadingMessage, successMessage, errorMessage, hideLabel, onUndo, undoLabel, finalFocus, children, className, ref, ...props }: CookiePreferencesProps) {
  const name = 'CookiePreferences', Heading = headingTag(headingLevel, 2), id = useId();
  const named = hasText(props['aria-label']) || hasText(props['aria-labelledby']), heading = named ? title : text(name, 'title', title);
  const [held, hold] = useControllable<readonly string[]>(selected, defaultSelected, next => onSelectedChange?.([...next]));
  const on = getCookieSelection(categories, held), before = useRef<readonly string[]>(on);
  // What the application holds may name no required category, or stand in another order: only a change of the choice is reported.
  const choose = (next: (now: string[]) => readonly string[]) => {
    let chosen: string[] = [];
    hold(ids => { const now = getCookieSelection(categories, ids); chosen = getCookieSelection(categories, next(now)); return sameValue(chosen, now) ? ids : chosen; });
    return [...chosen];
  };
  // Undo shows the switches as they were when the button was pressed.
  const flow = useConsentFlow(name, { open, defaultOpen, onOpenChange, status, loadingMessage, successMessage, errorMessage, hideLabel, onUndo, undoLabel, finalFocus, ref, stays: true, restore: () => { choose(() => before.current); } });
  const save = (next: (now: string[]) => readonly string[]) => () => { const saved = choose(now => { before.current = now; return next(now); }); onSave?.(saved); };
  const always = categories.some(category => category.required) ? text(name, 'requiredLabel', requiredLabel, 'a category is required') : undefined, accept = ownText(name, 'acceptLabel', acceptLabel);
  const details = renderDetails && text(name, 'getDetailsLabel', getDetailsLabel, 'renderDetails is given');
  return <section {...props} ref={flow.region} hidden={flow.hidden} className={cx('hw-cookie-preferences', className)} aria-labelledby={props['aria-labelledby'] ?? (heading && !named ? `${id}-title` : undefined)}>
    {hasText(heading) && <Heading id={`${id}-title`} hidden={flow.answered || undefined}>{heading}</Heading>}
    {flow.answered ? <Fragment key="answer">{flow.answer}</Fragment> : <Fragment key="question">
      {hasText(description) && <p>{description}</p>}
      {policyHref && <Link href={policyHref}>{text(name, 'policyLabel', policyLabel, 'policyHref is set')}</Link>}
      {children}
      <ul className="hw-cookie-preferences-list" role="list">{categories.map((category, index) => {
        const control = `${id}-${index}`, fixed = Boolean(category.required), word = fixed && always, label = details?.(category), content = hasText(label) ? renderDetails!(category, index) : undefined;
        return <li key={category.id}>
          <Switch id={control} label={category.label} hint={category.description} checked={on.includes(category.id)} readOnly={fixed || flow.saving} aria-describedby={word ? `${control}-required` : undefined}
            onChange={event => { const { checked } = event.currentTarget; choose(now => checked ? [...now, category.id] : now.filter(other => other !== category.id)); }} />
          {word && <span className="hw-cookie-preferences-required" id={`${control}-required`}>{word}</span>}
          {hasText(content) && <Collapsible label={label}>{content}</Collapsible>}
        </li>;
      })}</ul>
      {flow.error}
      <div className="hw-button-group">
        <Button {...flow.button('confirm', save(now => now))}>{text(name, 'confirmLabel', confirmLabel)}</Button>
        <Button variant={choiceVariant} {...flow.button('reject', save(() => []))}>{text(name, 'rejectLabel', rejectLabel)}</Button>
        {accept && <Button variant={choiceVariant} {...flow.button('accept', save(() => categories.map(category => category.id)))}>{accept}</Button>}
      </div>
    </Fragment>}
  </section>;
}
