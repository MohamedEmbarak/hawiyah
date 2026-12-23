'use client';
import { useId } from 'react';
import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { getMatchSegments } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { cx, headingTag, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

/** A short fact about an entry, such as its date or the size of a document. */
export interface ResultListDetail {
  /** What the value is, before it. */
  label?: string;
  value: string;
  /** Machine-readable ISO value of a printed date. */
  dateTime?: string;
}
export interface ResultListItem {
  id: string;
  title: ReactNode;
  /** The page of the entry. The title is its only link; without an address it is text. */
  href?: string;
  description?: ReactNode;
  /** The kind of the entry, as a badge before its details. */
  category?: string;
  metadata?: readonly ResultListDetail[];
  /** A picture at the end of the entry. One with an empty `alt` is decoration, and hidden where a list has little room. */
  image?: { src: string; alt: string };
  /** The kind of a document, before its title. An entry with a picture shows none. */
  icon?: IconName;
}
export interface ResultListSection { id: string; title: ReactNode; items: readonly ResultListItem[] }
interface ResultListOptions extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The list, or with `sections` the element around them. */
  ref?: Ref<HTMLElement>;
  /** Level of the titles of the entries, 1 to 6 (default 3). With `sections` it is that of the sections, and the entries stand one below. */
  headingLevel?: HeadingLevel;
  /** `compact` prints the title and the details only. */
  variant?: 'default' | 'compact';
  /** The words of a search, marked wherever they stand in a title or a description that is a string. */
  query?: string;
  /** Further content of an entry, after its description. */
  renderItem?: (item: ResultListItem, index: number) => ReactNode;
  /** Buttons and links of an entry, below its details. Each needs a name that says which entry it is for. */
  renderActions?: (item: ResultListItem, index: number) => ReactNode;
}
/** One list of entries, or lists by section. A single list needs a name, for example that of the heading above it. */
export type ResultListProps = ResultListOptions & (
  | { items: readonly ResultListItem[]; sections?: undefined } & RootName
  | { sections: readonly ResultListSection[]; items?: undefined; label?: string });

/** Results of a search, news or documents. The application sorts, searches and prints the dates; the component marks the words. */
export function ResultList({ items, sections, label, headingLevel, variant, query, renderItem, renderActions, className, ref, ...props }: ResultListProps) {
  const generated = useId(), full = variant !== 'compact';
  const marked = (content: ReactNode) => typeof content === 'string' && hasText(query)
    ? getMatchSegments(content, query!).map((part, index) => part.match ? <mark key={index} className="hw-result-match">{part.text}</mark> : part.text) : content;
  const entries = (list: readonly ResultListItem[], Title: 'h2') => list.map((item, index) => {
    const { href, category, metadata = [], image, icon } = item, title = marked(item.title), actions = renderActions?.(item, index);
    return <li key={item.id} className="hw-result">
      {full && icon && !image && <span className="hw-result-icon" aria-hidden="true"><Icon name={icon} /></span>}
      <div className="hw-result-body">
        <Title className="hw-result-title">{href === undefined ? title : <a className="hw-link" href={href}>{title}</a>}</Title>
        {full && item.description && <p className="hw-result-description">{marked(item.description)}</p>}
        {renderItem?.(item, index)}
        {(category || metadata.length > 0) && <ul className="hw-result-metadata" role="list">
          {category && <li><span className="hw-badge" data-tone="neutral">{category}</span></li>}
          {metadata.map((detail, at) => <li key={at}>{detail.label && <><span className="hw-result-label">{detail.label}</span>{' '}</>}<bdi>{detail.dateTime ? <time dateTime={detail.dateTime}>{detail.value}</time> : detail.value}</bdi></li>)}
        </ul>}
        {actions && <div className="hw-result-actions">{actions}</div>}
      </div>
      {full && image && <img className="hw-result-image" loading="lazy" src={image.src} alt={image.alt} />}
    </li>;
  });
  if (!sections) return <ul role="list" {...props} ref={ref as Ref<HTMLUListElement>} className={cx('hw-result-list', className)} data-variant={variant} aria-label={rootLabel('ResultList', props, label)}>{entries(items, headingTag(headingLevel, 3))}</ul>;
  const Heading = headingTag(headingLevel, 3), named = hasText(label) || hasText(props['aria-label']) || hasText(props['aria-labelledby']);
  return <div role={named ? 'group' : undefined} {...props} ref={ref as Ref<HTMLDivElement>} className={cx('hw-result-sections', className)} aria-label={props['aria-label'] ?? label}>{sections.map((section, index) => {
    const title = `${props.id ?? generated}-section-${index + 1}`;
    return section.items.length > 0 && <section key={section.id} className="hw-result-section" aria-labelledby={title}>
      <Heading className="hw-result-section-title" id={title}>{section.title}</Heading>
      <ul className="hw-result-list" role="list" data-variant={variant}>{entries(section.items, headingTag(headingLevel, 3, 1))}</ul>
    </section>;
  })}</div>;
}
