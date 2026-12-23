import { afterNextRender, ChangeDetectorRef, Component, ElementRef, Input, ViewChild, inject } from '@angular/core';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';
import type { HeadingLevel } from '@hawiyah/core';
import { headingTemplate } from './heading-template';
import { HwTexts, reportUnnamedBrand } from './text';
import type { HwPortalNavLink } from './portal-header';

export interface HwPortalFooterLink extends HwPortalNavLink { external?: boolean }
export interface HwPortalFooterGroup { title: string; links: readonly HwPortalFooterLink[] }
@Component({selector: 'hw-portal-footer', exportAs: 'hwPortalFooter', standalone: true, template: `<footer class="hw-portal-footer">
  <div class="hw-portal-footer-main">
    <div class="hw-portal-footer-brand"><div #brandMarks class="hw-portal-footer-brand-marks" [attr.role]="brandName ? 'group' : null" [attr.aria-label]="brandName"><ng-content select="[hwFooterBrand]" />@if (brand) {<strong>{{ brand }}</strong>}</div>@if (description) {<p>{{ description }}</p>}</div>
    @if (links.length) {<nav class="hw-portal-footer-group" [attr.aria-label]="texts.need('navigationLabel', navigationLabel, 'links are given')">${headingTemplate('titleLevel', "{{ texts.need('navigationLabel', navigationLabel, 'links are given') }}")}<ul class="hw-portal-footer-links">@for (link of links; track $index) {<li><a class="hw-link" [href]="link.href" [attr.target]="link.external ? '_blank' : null" [attr.rel]="link.external ? 'noopener noreferrer' : null">{{ link.label }}@if (link.external) {<span class="hw-portal-footer-external hw-icon" data-icon="link-square-02" data-size="sm" aria-hidden="true"></span>@if (texts.need('externalLabel', externalLabel); as external) {<span class="hw-sr-only"> {{ external }}</span>}}</a></li>}</ul></nav>}
    @for (group of groups; track $index) {@if (group.links.length) {<nav class="hw-portal-footer-group" [attr.aria-label]="group.title">${headingTemplate('titleLevel', '{{ group.title }}')}<ul class="hw-portal-footer-links">@for (link of group.links; track $index) {<li><a class="hw-link" [href]="link.href" [attr.target]="link.external ? '_blank' : null" [attr.rel]="link.external ? 'noopener noreferrer' : null">{{ link.label }}@if (link.external) {<span class="hw-portal-footer-external hw-icon" data-icon="link-square-02" data-size="sm" aria-hidden="true"></span>@if (texts.need('externalLabel', externalLabel); as external) {<span class="hw-sr-only"> {{ external }}</span>}}</a></li>}</ul></nav>}}
    <section class="hw-portal-footer-support" [attr.hidden]="hasSupport ? null : ''" [attr.aria-label]="hasSupport ? texts.need('supportLabel', supportLabel, 'support content is projected') : null">@if (hasSupport) {${headingTemplate('titleLevel', "{{ texts.need('supportLabel', supportLabel, 'support content is projected') }}")}}<div #supportContent class="hw-portal-footer-support-content"><ng-content select="[hwFooterSupport]" /></div></section>
    <div class="hw-portal-footer-extra"><ng-content /></div>
  </div>
  <div class="hw-portal-footer-bottom">@if (copyright) {<small>{{ copyright }}</small>}@if (legalLinks.length) {<nav class="hw-portal-footer-legal" [attr.aria-label]="texts.need('legalLinksLabel', legalLinksLabel, 'legalLinks are given')"><ul class="hw-portal-footer-links">@for (link of legalLinks; track $index) {<li><a class="hw-link" [href]="link.href" [attr.target]="link.external ? '_blank' : null" [attr.rel]="link.external ? 'noopener noreferrer' : null">{{ link.label }}@if (link.external) {<span class="hw-portal-footer-external hw-icon" data-icon="link-square-02" data-size="sm" aria-hidden="true"></span>@if (texts.need('externalLabel', externalLabel); as external) {<span class="hw-sr-only"> {{ external }}</span>}}</a></li>}</ul></nav>}<div class="hw-portal-footer-partners"><ng-content select="[hwFooterPartners]" /></div></div>
</footer>`})
export class HwPortalFooterComponent {
  /** Level of the headings of the link lists and of the support section, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  @Input() brand = ''; @Input() description = ''; @Input() copyright = '';
  /** Accessible name of the brand group (.hw-portal-footer-brand-marks, with role="group"), for projected [hwFooterBrand] artwork without text. Written only while the group has brand text or artwork; the description stays outside it. */
  @Input() brandLabel = '';
  /** Name and heading of the links landmark. Required when links are given. */
  @Input() navigationLabel = ''; @Input() links: readonly HwPortalFooterLink[] = [];
  @Input() groups: readonly HwPortalFooterGroup[] = []; @Input() legalLinks: readonly HwPortalFooterLink[] = [];
  /** legalLinksLabel is required when legalLinks are given, supportLabel when [hwFooterSupport] content is projected. */
  @Input() legalLinksLabel = ''; @Input() supportLabel = '';
  /** Screen-reader text appended to links marked external. */
  @Input() externalLabel = '';
  protected readonly texts = new HwTexts('hw-portal-footer');
  /** The support heading and its section are shown only while the application projects support content. */
  protected hasSupport = false;
  protected hasBrandMarks = false;
  protected get brandName(): string | null { return this.brandLabel.trim() && (this.brand.trim() || this.hasBrandMarks) ? this.brandLabel : null; }
  @ViewChild('supportContent', {static: true}) private supportContent?: ElementRef<HTMLElement>;
  @ViewChild('brandMarks', {static: true}) private brandMarks?: ElementRef<HTMLElement>;
  constructor() { afterNextRender(() => { const marks = this.brandMarks?.nativeElement; if (marks?.childElementCount && !this.brand.trim() && !this.brandLabel.trim()) reportUnnamedBrand('hw-portal-footer', marks); }); }
  private readonly changeDetector = inject(ChangeDetectorRef);
  /** Projected nodes are in place before this component's own bindings are checked. */
  ngAfterContentChecked(): void {
    const filled = (element?: HTMLElement): boolean => !!element && Array.from(element.childNodes).some(node => node.nodeType === 1 || (node.nodeType === 3 && !!node.textContent?.trim()));
    const hasSupport = filled(this.supportContent?.nativeElement), hasBrandMarks = filled(this.brandMarks?.nativeElement);
    if (hasSupport !== this.hasSupport || hasBrandMarks !== this.hasBrandMarks) { this.hasSupport = hasSupport; this.hasBrandMarks = hasBrandMarks; this.changeDetector.markForCheck(); }
  }
}
