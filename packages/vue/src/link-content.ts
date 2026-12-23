import { h } from 'vue';
import type { VNode } from 'vue';

/** Words for a screen reader after a text. The space keeps the two apart in the name that is read. */
export const hiddenWords = (words: string | undefined): VNode | undefined => words ? h('span', { class: 'hw-sr-only' }, ` ${words}`) : undefined;
/** What an external link carries: a new tab, which cannot reach back to this page. */
export const externalAttributes = (external?: boolean) => external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
