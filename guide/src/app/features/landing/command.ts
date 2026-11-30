import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, afterRenderEffect, computed, inject, input, linkedSignal } from '@angular/core';
import { CodeBlockComponent } from '../../content/code-block';
import type { CodeRun } from '../../content/model';

interface Listing {
  readonly text: string;
  readonly lines: readonly (readonly CodeRun[])[];
}

/** The copy of the previous command that fades out above the listing. */
interface Ghost {
  readonly id: number;
  readonly item: Listing;
  /** How far the reader had scrolled the listing along the line when it changed. */
  readonly scroll: number;
}

/**
 * An install command in the packaged code block. One listing element stays in place,
 * fully opaque, and only its text changes, so a screen reader keeps its reading
 * position. When the command changes after the reader chose another framework or
 * package manager, or the lead rotation moved on, a copy of the previous listing
 * (aria-hidden, inert, never a pointer target, never selected) lies in the same grid
 * cell above it and fades out, then goes. The copy is clipped to the listing body
 * (below its title bar), so the live title bar and copy button, with any state of
 * the copy button, stay in view; and it is scrolled along the line as far as the
 * listing was, so only the text dissolves. Each change replaces the copy (keyed by
 * its id), so a quick change restarts the fade and there is never more than one
 * copy. Until the first change, and under reduced motion, no copy exists. With
 * reserve, a hidden copy of the longest command shares the cell, so a command that
 * needs a scroll bar and one that does not keep the same height.
 */
@Component({
  selector: 'guide-landing-command',
  imports: [CodeBlockComponent],
  template: `<div class="swap">@if (reserved(); as r) {<guide-code-block class="reserve" aria-hidden="true" inert [title]="title()" [text]="r.text" [lines]="r.lines" />}<guide-code-block class="cell" [title]="title()" [text]="item().text" [lines]="item().lines" />@for (g of ghosts(); track g.id) {<guide-code-block class="ghost" aria-hidden="true" inert [title]="title()" [text]="g.item.text" [lines]="g.item.lines" (animationend)="settled($event, g.id)" (animationcancel)="settled($event, g.id)" />}</div>`,
  styleUrl: './command.css',
})
export class LandingCommand {
  /** The command text. */
  readonly text = input.required<string>();
  /** The visible title of the listing ('Terminal'). */
  readonly title = input.required<string>();
  /** Whether a change of the command fades; false on first render. */
  readonly live = input(false);
  /** The longest text the listing may show; its height is reserved. */
  readonly reserve = input<string | null>(null);

  private readonly view = inject(DOCUMENT).defaultView;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly item = computed(() => listing(this.text()));
  protected readonly reserved = computed(() => {
    const text = this.reserve();
    return text ? listing(text) : null;
  });

  /**
   * The copy of the listing the command had before its last change, while it fades;
   * null on first render, while live is false, when the text did not change, under
   * reduced motion, and once the fade has ended. Derived in the same change detection
   * as the new text, so the new text is never shown alone before the copy covers it.
   */
  private readonly ghost = linkedSignal<{ readonly item: Listing; readonly live: boolean }, Ghost | null>({
    source: () => ({ item: this.item(), live: this.live() }),
    computation: (now, previous) => {
      if (!previous || !now.live || previous.source.item.text === now.item.text || !this.motionAllowed()) return null;
      return { id: (previous.value?.id ?? 0) + 1, item: previous.source.item, scroll: this.listingScroll() };
    },
  });
  protected readonly ghosts = computed(() => {
    const ghost = this.ghost();
    return ghost ? [ghost] : [];
  });

  constructor() {
    // Once a new copy is in the page, before it is painted: it shows the scroll
    // position of the listing, and its clip (--guide-ghost-top, read by command.css)
    // starts where its listing body starts.
    afterRenderEffect({
      earlyRead: () => {
        const ghost = this.ghost();
        const element = ghost ? this.host.nativeElement.querySelector<HTMLElement>('.ghost') : null;
        const scroller = element?.querySelector<HTMLElement>('pre') ?? null;
        if (!ghost || !element || !scroller) return null;
        return { element, scroller, scroll: ghost.scroll, top: scroller.getBoundingClientRect().top - element.getBoundingClientRect().top };
      },
      write: (read) => {
        const copy = read();
        if (!copy) return;
        copy.scroller.scrollLeft = copy.scroll;
        copy.element.style.setProperty('--guide-ghost-top', `${Math.max(0, copy.top)}px`);
      },
    });
  }

  /**
   * The scroll position of the listing along the line. Read while the copy is derived,
   * in the change detection that sets the new text and before the listing shows it.
   */
  private listingScroll(): number {
    return this.host.nativeElement.querySelector<HTMLElement>('.cell pre')?.scrollLeft ?? 0;
  }

  /** The fade of the copy ended (or was cancelled): the copy goes. */
  protected settled(event: Event, id: number): void {
    if (event.target !== event.currentTarget) return;
    if (this.ghost()?.id === id) this.ghost.set(null);
  }

  private motionAllowed(): boolean {
    const view = this.view;
    return !!view && typeof view.matchMedia === 'function' && view.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  }
}

function listing(text: string): Listing {
  return { text, lines: [[{ t: text }]] };
}
