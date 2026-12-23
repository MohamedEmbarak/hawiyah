// What Tabs add to `observeItemOverflow`: up to which width of the bar a menu takes the tabs that do not fit, and the width
// that tabs.css gives to the button of that menu.
import { observeItemOverflow } from './overflow.js';
import type { ItemOverflowObserver } from './overflow.js';

/** The row of a wider bar scrolls instead (NIC master.js 1854-2079). */
const WIDEST_MENU_BAR = 991;
const MENU_BUTTON = 72;

/**
 * Watches the bar of a tab list and says which of its tabs stand in the menu: at once, then whenever the answer changes. The
 * first tab always keeps its place. `enabled` is asked at each measurement; `refresh()` asks for one after a change that the
 * bar does not show, such as another orientation. The adapter hides the tabs, fills the menu and moves the focus.
 */
export function observeTabOverflow(bar: HTMLElement, tabs: () => readonly HTMLElement[], enabled: () => boolean, onChange: (hidden: readonly number[]) => void): ItemOverflowObserver {
  return observeItemOverflow(bar, () => enabled() && bar.getBoundingClientRect().width <= WIDEST_MENU_BAR ? tabs() : [], MENU_BUTTON, onChange);
}
