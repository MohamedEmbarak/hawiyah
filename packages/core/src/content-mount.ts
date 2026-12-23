/** When the content of a panel, a section or a dialog is rendered: `'all'` from the start, `'visited'` when it is shown for
 * the first time, after which it stays, and `'active'` only while it is shown, so its local state is lost. The element that
 * holds the content is there in every mode, because `aria-controls` names it. */
export type ContentMount = 'all' | 'visited' | 'active';

/** What has become of the content of an overlay: it was not shown yet, is shown and stays until the closing movement has ended,
 * or was shown before and is out of sight. */
export type ContentHistory = 'new' | 'shown' | 'left';
/** Whether the content of an overlay is rendered. */
export const holdsContent = (mount: ContentMount | undefined, open: boolean, history: ContentHistory): boolean =>
  open || (mount === 'active' ? history === 'shown' : mount !== 'visited' || history !== 'new');
