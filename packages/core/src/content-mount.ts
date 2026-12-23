/** When the content of a panel, a section or a dialog is rendered: `'all'` from the start, `'visited'` when it is shown for
 * the first time, after which it stays, and `'active'` only while it is shown, so its local state is lost. The element that
 * holds the content is there in every mode, because `aria-controls` names it. */
export type ContentMount = 'all' | 'visited' | 'active';
