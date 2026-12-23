'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingLevel } from '@hawiyah/core';
import { cx, headingTag, ownText, text } from './shared.js';
import type { DescriptionItem } from './description-list.js';
import { DescriptionList } from './description-list.js';
import { Icon } from './icon.js';
import { Link } from './link.js';

/** One step: its content, and a title above it. */
export interface ServiceStep { id?: string; title?: ReactNode; content: ReactNode }
/** A document that the reader needs. With `href` its name is a link to the file, and `meta` says what the file is, in one
 * text such as "PDF, 240 KB". Without `href` it is a name with its description. */
export interface ServiceDocument { id?: string; label: string; href?: string; description?: ReactNode; meta?: string }

interface ServiceDetailsBaseProps extends Omit<ComponentPropsWithRef<'article'>, 'title'> {
  title: ReactNode; description?: ReactNode;
  /** The main facts of the service. */
  metadata?: readonly DescriptionItem[];
  /** The main action. It stands in the footer, or as the last part of the card of the facts. */
  action?: ReactNode;
  /** Level of the title, 1 to 6 (default 2); the headings of the parts are one level below it. */
  headingLevel?: HeadingLevel;
}
/** Each list has its heading. With `steps`, `documents`, `metadataLabel`, `contact` or `faq` the facts stand in a card beside
 * the rest: `metadataLabel` is its heading, and `contact`, `faq` and `action` follow the facts there. */
export type ServiceDetailsProps = ServiceDetailsBaseProps
  & ({ steps?: undefined; stepsLabel?: string } | { steps?: readonly (string | ServiceStep)[]; stepsLabel: string })
  & ({ requirements?: undefined; requirementsLabel?: string } | { requirements?: readonly ReactNode[]; requirementsLabel: string })
  & ({ documents?: undefined; documentsLabel?: string } | { documents?: readonly ServiceDocument[]; documentsLabel: string })
  & ({ contact?: undefined; faq?: undefined; metadataLabel?: string } | { contact?: ReactNode; faq?: ReactNode; metadataLabel: string });
export function ServiceDetails({ title, description, metadata, metadataLabel, steps, stepsLabel, requirements, requirementsLabel, documents, documentsLabel, contact, faq, action, headingLevel, children, className, ...props }: ServiceDetailsProps) {
  const generated = useId(), base = props.id ?? generated;
  const Heading = headingTag(headingLevel, 2), Inner = headingTag(headingLevel, 2, 1);
  const section = (name: string, label: string | undefined, list: ReactNode) => { const heading = text('ServiceDetails', `${name}Label`, label, `${name} are given`); return <section>{heading && <Inner>{heading}</Inner>}{list}</section>; };
  const header = <header><Heading>{title}</Heading>{description && <p>{description}</p>}</header>;
  const facts = !!metadata?.length && <DescriptionList items={metadata} />;
  const conditions = !!requirements?.length && section('requirements', requirementsLabel, <ul>{requirements.map((item, index) => <li key={index}>{item}</li>)}</ul>);
  if (!steps?.length && !documents?.length && !ownText('ServiceDetails', 'metadataLabel', metadataLabel) && !contact && !faq) return <article {...props} className={cx('hw-service-details', className)}>{header}{facts}{conditions}{children}{action && <footer>{action}</footer>}</article>;
  const described = facts || contact || faq, name = described ? text('ServiceDetails', 'metadataLabel', metadataLabel, 'the facts, contact or faq stand in a card') : metadataLabel;
  return <article {...props} className={cx('hw-service-details', className)} data-layout="columns">
    {header}
    <div className="hw-service-layout">
      <div className="hw-service-main">
        {!!steps?.length && section('steps', stepsLabel, <ol className="hw-service-steps" role="list">{steps.map((step, index) => typeof step === 'string' ? <li key={index}>{step}</li> : <li key={step.id ?? index}>{step.title && <div className="hw-service-step-title">{step.title}</div>}<div>{step.content}</div></li>)}</ol>)}
        {conditions}
        {!!documents?.length && section('documents', documentsLabel, <ul className="hw-service-documents" role="list">{documents.map((item, index) => {
          const meta = item.meta ? `${base}-document-${index + 1}` : undefined;
          return <li key={item.id ?? index}>
            {item.href ? <Link href={item.href} aria-describedby={meta}><Icon name="download-01" />{item.label}</Link> : <><Icon name="file-01" />{item.label}</>}
            {meta && <>{' '}<bdi className="hw-service-document-meta" id={meta}>{item.meta}</bdi></>}
            {item.description && <div className="hw-service-document-description">{item.description}</div>}
          </li>;
        })}</ul>)}
        {children}
      </div>
      {(described || action) && <aside className="hw-service-aside" aria-labelledby={name ? `${base}-facts` : undefined}>{name && <Inner id={`${base}-facts`}>{name}</Inner>}{facts}{contact}{faq}{action}</aside>}
    </div>
  </article>;
}
