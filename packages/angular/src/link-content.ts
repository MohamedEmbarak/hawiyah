// The inside of a link as pieces of a component template: a component in their place would put an element between the
// link and its text. The arguments are template expressions. Internal: not exported from public-api.ts.

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read. */
export function hiddenWordsTemplate(words: string): string { return `@if (${words}; as words) {<span class="hw-sr-only"> {{ words }}</span>}`; }
/** What an external link carries: a new tab, which cannot reach back to this page. */
export function externalTemplate(external: string): string { return `[attr.target]="${external} ? '_blank' : null" [attr.rel]="${external} ? 'noopener noreferrer' : null"`; }
