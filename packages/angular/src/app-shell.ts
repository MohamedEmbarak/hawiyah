import { Component, ElementRef, Input, ViewChild } from '@angular/core';
import type { AfterViewInit, OnDestroy } from '@angular/core';
import type { AppShellSticky } from '@hawiyah/core';
import { observeAppShell } from '@hawiyah/core/internal';
import { bindAngularFragmentLinks } from './fragment-links';
import { HwTexts } from './text';
import { HwLayout } from './layout';

/** The frame of a page. The regions follow in the document as header, sidebar, main, aside and footer.
 *
 * [hwShellSidebar] is a side area before the content: beside it from 64rem on, above it below that. Content with
 * data-hw-hide-below="lg", such as a navigation that a drawer holds there, takes the area with it. [hwShellAside] is a second
 * one after the content: beside it from 80rem on, below it before that.
 *
 * The four regions around the main one are always rendered and the stylesheet hides an empty one: projection cannot be
 * detected. The banner and contentinfo landmarks come from what the application projects. */
@Component({selector: 'hw-app-shell', exportAs: 'hwAppShell', standalone: true, host: {class: 'hw-app-shell', '[style]': 'styles'}, template: `<a class="hw-skip-link" [attr.href]="fragment(mainId)">{{ texts.need('skipLabel', skipLabel) }}</a><div #header class="hw-app-shell-header"><ng-content select="[hwShellHeader]" /></div><div class="hw-app-shell-body"><aside #sidebar class="hw-app-shell-sidebar" [attr.aria-label]="texts.shared('sidebarLabel', sidebarLabel)"><ng-content select="[hwShellSidebar]" /></aside><main class="hw-app-shell-main" [id]="mainId" tabindex="-1"><ng-content /></main><aside #aside class="hw-app-shell-aside" [attr.aria-label]="texts.shared('asideLabel', asideLabel)"><ng-content select="[hwShellAside]" /></aside></div><div class="hw-app-shell-footer"><ng-content select="[hwShellFooter]" /></div>`})
export class HwAppShellComponent extends HwLayout implements AfterViewInit, OnDestroy {
  @Input() mainId = 'main-content';
  /** Visible text of the skip link, which is always rendered. */
  @Input() skipLabel = '';
  /** The side of the sidebar, `start` without it. The aside stands on the other one. */
  @Input() side?: 'start' | 'end';
  /** Name of the sidebar for a screen reader. Needed as soon as there is an aside as well. */
  @Input() sidebarLabel = '';
  /** Name of the aside for a screen reader. Needed with [hwShellAside]. */
  @Input() asideLabel = '';
  /** Width of the aside, 20rem without it. It takes at most 30% of the shell. */
  @Input() asideWidth?: string;
  /** What stays in view while the page scrolls: the header, the side areas (`sidebar`), or both (`all`). A side area then
   * scrolls by itself. Below 64rem and in a window lower than 30rem nothing stays. */
  @Input() sticky: AppShellSticky = 'none';
  @ViewChild('header') private header?: ElementRef<HTMLElement>;
  @ViewChild('sidebar') private sidebar?: ElementRef<HTMLElement>;
  @ViewChild('aside') private aside?: ElementRef<HTMLElement>;
  protected readonly texts = new HwTexts('hw-app-shell');
  /** The value of `sticky` that is in force, and what ends it. */
  private kept?: AppShellSticky; private end?: () => void;
  constructor() { super(); bindAngularFragmentLinks(':scope > a.hw-skip-link'); }
  protected fragment(id: string): string { return `#${encodeURIComponent(id)}`; }
  // After the attributes of the host have been written, from which the stylesheet knows what stays.
  override ngDoCheck(): void { super.ngDoCheck(); if (this.end && this.sticky !== this.kept) this.keep(); }
  ngAfterViewInit(): void {
    this.keep();
    if (!this.aside?.nativeElement.matches(':not(:empty)')) return;
    this.texts.need('asideLabel', this.asideLabel, 'content marked hwShellAside is given');
    if (this.sidebar?.nativeElement.matches(':not(:empty)')) this.texts.need('sidebarLabel', this.sidebarLabel, 'content marked hwShellAside is given as well');
  }
  ngOnDestroy(): void { this.end?.(); }
  private keep(): void { this.end?.(); this.kept = this.sticky; this.end = observeAppShell(this.sticky, this.header?.nativeElement, [this.sidebar?.nativeElement, this.aside?.nativeElement]); }
}
