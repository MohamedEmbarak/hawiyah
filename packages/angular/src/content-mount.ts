import { Directive, inject, TemplateRef, ViewContainerRef } from '@angular/core';
import type { DoCheck, EmbeddedViewRef, OnDestroy, OnInit } from '@angular/core';
import type { ContentMount } from '@hawiyah/core';
import { holdsContent, warnInDevelopment, type ContentHistory } from '@hawiyah/core/internal';

/** What a content template receives: `let-close="close"`. */
export interface HwOverlayContentContext {
  /** Closes the overlay. The application has decided, so it is not asked again. */
  close: () => void;
}
/** Which content of an overlay is there: the overlay says what happens to it, and its templates follow.
 * Internal: not exported from public-api.ts. */
export class OverlayContent {
  private readonly templates = new Set<HwOverlayContentDirective>();
  private history: ContentHistory = 'new';
  constructor(private readonly overlay: {readonly mount: ContentMount; readonly open: boolean}, private readonly name: () => string, readonly close: () => void) {}
  get present(): boolean { return holdsContent(this.overlay.mount, this.overlay.open, this.history); }
  add(template: HwOverlayContentDirective): () => void { this.templates.add(template); return () => this.templates.delete(template); }
  /** The overlay opens. Its content is rendered by the time this returns, so that the focus finds its target. */
  opened(): void {
    this.history = 'shown';
    if (this.overlay.mount !== 'all' && !this.templates.size) warnInDevelopment(`${this.name()}\u0000mount`, `Hawiyah: "mount" of ${this.name()} works on a template, such as <ng-template hwDialogContent>. Angular renders every other content from the start.`);
    for (const template of this.templates) template.follow(true);
  }
  /** The movement of closing has ended. */
  left(): void { this.history = 'left'; for (const template of this.templates) template.follow(); }
}
/** A template that an overlay renders when its `mount` says so. Internal: not exported from public-api.ts. */
@Directive()
export abstract class HwOverlayContentDirective implements OnInit, DoCheck, OnDestroy {
  protected abstract readonly content: OverlayContent;
  private readonly container = inject(ViewContainerRef); private readonly template = inject<TemplateRef<HwOverlayContentContext>>(TemplateRef);
  private view?: EmbeddedViewRef<HwOverlayContentContext>; private forget?: () => void;
  ngOnInit(): void { this.forget = this.content.add(this); }
  /** The overlay around the template has its inputs by now, and Angular renders a new view in the same pass. */
  ngDoCheck(): void { this.follow(); }
  ngOnDestroy(): void { this.forget?.(); }
  /** @internal */
  follow(now = false): void {
    if (!this.content.present) { this.container.clear(); this.view = undefined; return; }
    if (this.view) return;
    this.view = this.container.createEmbeddedView(this.template, {close: this.content.close});
    if (now) this.view.detectChanges();
  }
}
