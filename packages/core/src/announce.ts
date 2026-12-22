// Says something to screen readers that nobody can see. Two hidden regions at the end of the page take the text, one that waits
// until the reader pauses and one that interrupts. They stay for as long as the page does.
import { getView, isRecent } from './browser-view.js';
import { getOpenModal, observeOpenModal } from './page-lock.js';

/** A screen reader has to know a region before it gets a text: milliseconds after it was made or moved. */
const READY = 100;
/** What comes within this time is said together. */
const JOIN = 150;
/** After this time the text goes away, so that nobody meets it while reading on. */
const SHOWN = 5000;

interface Region {
  readonly element: HTMLElement;
  waiting: string[];
  written: string[];
  writtenAt: number;
  /** The timers that write the waiting messages and that empty the region. */
  write?: number | undefined;
  empty?: number | undefined;
}
interface Announcer {
  /** Puts the regions where they are heard. Returns whether they had to move. */
  place(): boolean;
  say(message: string, urgent: boolean): void;
}
const announcers = new WeakMap<Document, Announcer>();

function createAnnouncer(document: Document, view: Window): Announcer {
  const regions = (['status', 'alert'] as const).map((role): Region => {
    const element = document.createElement('div');
    element.className = 'hw-sr-only'; element.setAttribute('role', role); element.setAttribute('data-hw-announcer', '');
    return { element, waiting: [], written: [], writtenAt: -Infinity };
  });
  const [polite, urgent] = regions as [Region, Region]; let placedAt = -Infinity;
  const now = () => view.performance.now();
  const join = (first: readonly string[], second: readonly string[]) => [...new Set([...first, ...second])];
  const later = (region: Region, delay: number) => { region.write = view.setTimeout(() => { region.write = undefined; write(region); }, delay); };
  const stop = (region: Region) => { view.clearTimeout(region.write); region.write = undefined; };

  /** What comes while a region waits is said with the first of its messages. */
  const plan = (region: Region, delay: number) => {
    if (region.write !== undefined) return;
    const wait = Math.max(delay, isRecent(view, placedAt, READY) ? placedAt + READY - now() : 0);
    if (wait > 0) later(region, wait); else write(region);
  };

  const write = (region: Region) => {
    // Meanwhile the application can have opened a dialog with its own code, which nobody reports.
    if (place()) return;
    view.clearTimeout(region.empty);
    // The same text once more is no change, so nobody would hear it. The region is emptied and gets its text in the next task.
    if (region.element.textContent) { region.element.textContent = ''; later(region, 0); return; }
    region.written = region.waiting; region.waiting = []; region.writtenAt = now();
    region.element.textContent = region.written.join(' ');
    region.empty = view.setTimeout(() => { region.element.textContent = ''; }, SHOWN);
  };

  // Outside of an open modal dialog some screen readers read nothing, so the regions stand inside the one in front.
  const place = (modal = getOpenModal(document)): boolean => {
    const parent = modal ?? document.body;
    if (!parent || regions.every(({ element }) => element.parentNode === parent && element.isConnected)) return false;
    placedAt = now();
    for (const region of regions) {
      // A text of this very moment has gone with the dialog that closed. Nobody has heard it yet.
      if (isRecent(view, region.writtenAt, JOIN)) region.waiting = join(region.written, region.waiting);
      region.writtenAt = -Infinity; view.clearTimeout(region.empty); region.element.textContent = ''; parent.append(region.element);
      stop(region); if (region.waiting.length) plan(region, READY);
    }
    return true;
  };

  observeOpenModal(document, place);
  return {
    place: () => place(),
    say(message, isUrgent) {
      place();
      const region = isUrgent ? urgent : polite;
      if (isUrgent) {
        stop(polite); polite.waiting = [];
        // Two urgent messages of one moment: the second would replace the first before anybody has heard it.
        if (!region.waiting.length && isRecent(view, region.writtenAt, JOIN)) region.waiting = region.written;
      }
      region.waiting = join(region.waiting, [message]);
      plan(region, isUrgent ? 0 : JOIN);
    },
  };
}

/** This helper has no element that leads to its document, so it asks for the one of the page, at the call and never before. */
function announcerOfPage(): Announcer | undefined {
  const document = globalThis.document as Document | undefined; const view = getView(document);
  if (!document || !view) return undefined;
  let announcer = announcers.get(document);
  if (!announcer) announcers.set(document, announcer = createAnnouncer(document, view));
  return announcer;
}

/**
 * Says `message` to screen readers, in the language of the page. A polite message, the default, waits until the reader
 * pauses, and those that come within 150 ms are said as one. An assertive one comes at once, interrupts, and drops the polite
 * ones that wait. The same text can be said again. Nothing is visible, and the text is gone after five seconds. On a server
 * nothing happens.
 *
 * It is for news that can only be heard. A message that everybody sees, or one in another language, belongs on the page.
 */
export function announce(message: string, { politeness = 'polite' }: { politeness?: 'polite' | 'assertive' } = {}): void {
  const text = String(message ?? '').trim();
  if (text) announcerOfPage()?.say(text, politeness === 'assertive');
}

/** Makes the regions of `announce` in advance. A component that will speak calls it when it mounts, so that screen readers
 * know them before the first message. Without this call the first one comes a moment later. */
export function prepareAnnouncer(): void {
  announcerOfPage()?.place();
}
