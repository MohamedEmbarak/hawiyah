// The inside of a link as pieces of a component template: a component in their place would put an element between the
// link and its text. The arguments are template expressions. Internal: not exported from public-api.ts.

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read. */
export function hiddenWordsTemplate(words: string): string { return `@if (${words}; as words) {<span class="hw-sr-only"> {{ words }}</span>}`; }
/** What an external link carries: a new tab, which cannot reach back to this page. */
export function externalTemplate(external: string): string { return `[attr.target]="${external} ? '_blank' : null" [attr.rel]="${external} ? 'noopener noreferrer' : null"`; }
/** The icon of an entry. The component imports HwIconComponent. */
export function linkIconTemplate(link: string): string { return `@if (${link}.icon; as icon) {<hw-icon [name]="icon" />}`; }
/** The inside of a link of a navigation, the same in the header, the row of a section and the lists of pages: `icon` and
 * `label` (pieces of template), badge with its words, and last the words for a new tab. With words of its own the badge itself
 * is not read. `marked` is an expression: while it holds, the badge stands on the corner of the icon already. */
export function linkContentTemplate(link: string, icon: string, label: string, externalLabel = '', marked = ''): string {
  return `${icon}${label}@if (${link}.badge; as badge) {${marked ? `@if (!${marked}) {` : ''}<span class="hw-badge hw-navigation-badge" data-size="sm" [attr.aria-hidden]="${link}.badgeLabel ? 'true' : null">{{ badge }}</span>${marked ? '}' : ''}${hiddenWordsTemplate(`${link}.badgeLabel`)}}${externalLabel ? hiddenWordsTemplate(externalLabel) : ''}`;
}
