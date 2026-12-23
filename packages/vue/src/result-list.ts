import { defineComponent, h, mergeProps, useId } from 'vue';
import type { PropType } from 'vue';
import { getMatchSegments } from '@hawiyah/core';
import type { HeadingLevel, IconName } from '@hawiyah/core';
import { hasText } from '@hawiyah/core/internal';
import { Icon } from './icon.js';
import { hasContent, headingTag, optionalText, rootLabel } from './shared.js';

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
  title: string;
  /** The page of the entry. The title is its only link; without an address it is text. */
  href?: string;
  description?: string;
  /** The kind of the entry, as a badge before its details. */
  category?: string;
  metadata?: readonly ResultListDetail[];
  /** A picture at the end of the entry. One with an empty `alt` is decoration, and hidden where a list has little room. */
  image?: { src: string; alt: string };
  /** The kind of a document, before its title. An entry with a picture shows none. */
  icon?: IconName;
}
export interface ResultListSection { id: string; title: string; items: readonly ResultListItem[] }

/** Results of a search, news or documents. The application sorts, searches and prints the dates; the component marks the words.
 * The slot `item` adds content after the description of an entry. The slot `actions` takes its buttons and links; each needs a
 * name that says which entry it is for. */
export const ResultList = defineComponent({
  name: 'HwResultList', inheritAttrs: false,
  props: {
    /** One list of entries, which needs a name; or `sections`. */
    items: Array as PropType<readonly ResultListItem[]>,
    /** Lists by section, each below its title. A section without entries is left out. */
    sections: Array as PropType<readonly ResultListSection[]>,
    label: String,
    /** Level of the titles of the entries, 1 to 6. With `sections` it is that of the sections, and the entries stand one below. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
    /** `compact` prints the title and the details only. */
    variant: String as PropType<'default' | 'compact'>,
    /** The words of a search, marked wherever they stand in a title or a description. */
    query: String,
  },
  setup(props, { attrs, slots }) {
    const generated = `hw-${useId()}`;
    const marked = (content: string) => hasText(props.query) ? getMatchSegments(content, props.query!).map(({ text, match }) => match ? h('mark', { class: 'hw-result-match' }, text) : text) : content;
    const entries = (list: readonly ResultListItem[], title: string) => list.map((item, index) => {
      const { href, description, category, metadata = [], image, icon } = item, full = props.variant !== 'compact', actions = slots.actions?.({ item, index });
      return h('li', { key: item.id, class: 'hw-result' }, [
        full && icon && !image ? h('span', { class: 'hw-result-icon', 'aria-hidden': 'true' }, h(Icon, { name: icon })) : undefined,
        h('div', { class: 'hw-result-body' }, [
          h(title, { class: 'hw-result-title' }, href === undefined ? marked(item.title) : h('a', { class: 'hw-link', href }, marked(item.title))),
          full && description ? h('p', { class: 'hw-result-description' }, marked(description)) : undefined,
          slots.item?.({ item, index }),
          category || metadata.length ? h('ul', { class: 'hw-result-metadata', role: 'list' }, [
            category ? h('li', {}, h('span', { class: 'hw-badge', 'data-tone': 'neutral' }, category)) : undefined,
            metadata.map(({ label, value, dateTime }, at) => h('li', { key: at }, [...(label ? [h('span', { class: 'hw-result-label' }, label), ' '] : []), h('bdi', {}, dateTime ? h('time', { datetime: dateTime }, value) : value)])),
          ]) : undefined,
          hasContent(actions) ? h('div', { class: 'hw-result-actions' }, actions) : undefined,
        ]),
        full && image ? h('img', { class: 'hw-result-image', loading: 'lazy', src: image.src, alt: image.alt }) : undefined,
      ]);
    });
    return () => {
      const { sections, label, headingLevel, variant } = props;
      if (!sections) return h('ul', mergeProps({ role: 'list' }, attrs, { class: 'hw-result-list', 'data-variant': variant, 'aria-label': rootLabel('ResultList', label, attrs) }), entries(props.items ?? [], headingTag(headingLevel, 3)));
      const name = optionalText(attrs['aria-label'] as string | undefined) ?? optionalText(label), named = name || optionalText(attrs['aria-labelledby'] as string | undefined);
      return h('div', mergeProps({ role: named ? 'group' : undefined }, attrs, { class: 'hw-result-sections', 'aria-label': name }), sections.map((section, index) => {
        const id = `${attrs.id ?? generated}-section-${index + 1}`;
        return section.items.length ? h('section', { key: section.id, class: 'hw-result-section', 'aria-labelledby': id }, [
          h(headingTag(headingLevel, 3), { class: 'hw-result-section-title', id }, section.title),
          h('ul', { class: 'hw-result-list', role: 'list', 'data-variant': variant }, entries(section.items, headingTag(headingLevel, 3, 1))),
        ]) : undefined;
      }));
    };
  },
});
