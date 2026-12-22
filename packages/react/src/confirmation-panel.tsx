'use client';
import { useId, useImperativeHandle, useRef } from 'react';
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import { confirmationIcons, hasText } from '@hawiyah/core/internal';
import type { ConfirmationTone } from '@hawiyah/core';
import { CopyButton } from './copy-button.js';
import { cx, text } from './shared.js';

export type { ConfirmationTone } from '@hawiyah/core';
export interface ConfirmationPanelHandle {
  /** Focuses the heading, so that the outcome is read first. Call it after navigation or after the panel replaced the form. */
  focus(): void;
  /** The root section; null before mount. */
  readonly element: HTMLElement | null;
}
interface ConfirmationPanelBaseProps extends Omit<ComponentPropsWithoutRef<'section'>, 'title'> {
  /** The outcome in words: heading of the panel and name of its region. */
  title: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  description?: ReactNode;
  tone?: ConfirmationTone;
  /** Links or buttons that lead on, such as "My requests". */
  actions?: ReactNode;
  ref?: Ref<ConfirmationPanelHandle>;
}
/** `referenceLabel` and `reference` are used together. `copyLabel`, `copiedMessage` and `failedMessage` together add a button that copies the reference. */
export type ConfirmationPanelProps = ConfirmationPanelBaseProps
  & ({ referenceLabel?: undefined; reference?: undefined } | { referenceLabel: string; reference: string })
  & ({ copyLabel?: undefined; copiedMessage?: undefined; failedMessage?: undefined } | { copyLabel: string; copiedMessage: string; failedMessage: string });

/** The outcome of a submission, its reference and what happens next (`children`). The panel never takes focus by itself; the ref carries `focus()`. */
export function ConfirmationPanel({ title, headingLevel = 1, description, tone = 'success', referenceLabel, reference, copyLabel, copiedMessage, failedMessage, actions, children, className, ref, ...props }: ConfirmationPanelProps) {
  const generated = useId();
  const titleId = `${props.id ?? generated}-title`;
  const root = useRef<HTMLElement>(null), headingNode = useRef<HTMLHeadingElement>(null);
  useImperativeHandle(ref, () => ({ focus: () => headingNode.current?.focus(), get element() { return root.current; } }), []);
  const heading = text('ConfirmationPanel', 'title', title);
  const Heading = `h${headingLevel}` as 'h1';
  const label = hasText(reference) ? text('ConfirmationPanel', 'referenceLabel', referenceLabel, 'reference is given') : undefined;
  const value = hasText(referenceLabel) ? text('ConfirmationPanel', 'reference', reference, 'referenceLabel is given') : reference;
  // Without a reference there is no copy button, so its texts are not needed.
  const copyable = hasText(value) && hasText(copyLabel);
  const copied = copyable ? text('ConfirmationPanel', 'copiedMessage', copiedMessage, 'copyLabel is given') : undefined;
  const failed = copyable ? text('ConfirmationPanel', 'failedMessage', failedMessage, 'copyLabel is given') : undefined;
  return <section {...props} ref={root} className={cx('hw-confirmation', className)} data-tone={tone} aria-labelledby={props['aria-labelledby'] ?? (heading && !hasText(props['aria-label']) ? titleId : undefined)}>
    <span className="hw-confirmation-icon"><span className="hw-icon" data-icon={confirmationIcons[tone]} aria-hidden="true" /></span>
    {heading && <Heading ref={headingNode} className="hw-confirmation-title" id={titleId} tabIndex={-1}>{heading}</Heading>}
    {hasText(description) && <p className="hw-confirmation-description">{description}</p>}
    {hasText(value) && <p className="hw-confirmation-reference">{label && <><span>{label}</span>{' '}</>}<bdi className="hw-confirmation-reference-value">{value}</bdi>{copied && failed && <CopyButton text={value!} label={copyLabel!} copiedMessage={copied} failedMessage={failed} />}</p>}
    {hasText(children) && <div className="hw-confirmation-content">{children}</div>}
    {hasText(actions) && <div className="hw-confirmation-actions">{actions}</div>}
  </section>;
}
