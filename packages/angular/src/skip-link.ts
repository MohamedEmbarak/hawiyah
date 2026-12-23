import { Component, ElementRef, inject, Input } from '@angular/core';
import { bindFragmentLink, getFragmentHref } from '@hawiyah/core/internal';
import { observeHost } from './platform';
import { HwTexts } from './text';

/** A link that moves the focus to a part of the page, such as the main content or the search, and leaves the address as it is.
 * It shows only while it has the focus, so it stands first in the page; several follow each other and show one at a time. The
 * text is its content, else `skipLabel` of the provider. */
@Component({selector: 'a[hwSkipLink]', exportAs: 'hwSkipLink', standalone: true, host: {class: 'hw-skip-link', '[attr.href]': 'href'}, template: `<ng-content>{{ texts.need('skipLabel', null, 'it has no text of its own') }}</ng-content>`})
export class HwSkipLinkComponent {
  /** Id of the element that receives the focus, such as the main landmark. */
  @Input({required: true}) targetId = '';
  protected readonly texts = new HwTexts('hwSkipLink');
  private readonly host = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
  protected get href(): string | null { return this.targetId ? getFragmentHref(this.targetId) : null; }
  constructor() { observeHost(link => bindFragmentLink(link as HTMLAnchorElement)); }
  /** Moves the focus to the link, which shows it. */
  focus(options?: FocusOptions): void { this.host.focus(options); }
}
