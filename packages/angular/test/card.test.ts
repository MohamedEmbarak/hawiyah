import '@angular/compiler';
import './fixtures/texts';
import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HwCardComponent, HwCardLinkDirective, HwCardRootDirective, HwCardTitleDirective } from '@hawiyah/angular';
import { markup, page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

/** Whether a browser would follow the link: the document of the tests cannot. */
function follows(link: HTMLElement): boolean {
  let followed = false; const stop = (event: Event) => { followed = !event.defaultPrevented; event.preventDefault(); };
  document.addEventListener('click', stop); link.click(); document.removeEventListener('click', stop); return followed;
}
/** The markup of the documentation: without the marks of the directives, the inputs that are written on their elements, and the host elements that carry a tile. */
const plain = (source: Element | string) => markup(source).replace(/ (?:hw[a-z]+|ratio|icon|exportas)="[^"]*"/gu, '').replace(/<hw-card-icon( [^>]*)>(.*?)<\/hw-card-icon>/gu, '<span$1>$2</span>');
const parts = {
  media: '<div class="hw-card-media"><img alt="" src="/office.jpg"></div>',
  icon: '<span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="building-03"></span></span>',
  description: '<div class="hw-card-description">For a new building.</div>',
  actions: '<div class="hw-card-actions"><button type="button">Save</button></div>',
};
const order = (parent: Element) => [...parent.children].map(child => child.className);

describe('the parts of a card', () => {
  it('[card-parts-today] without the new inputs the markup is the one of before', () => {
    const { root } = page(`<hw-card id="a" class="own" variant="flat"><h3 hwCardHeader>Title</h3>Text<b hwCardFooter>Foot</b></hw-card><hw-card />`); const [card, bare] = [...root.querySelectorAll('article')];
    expect(plain(card!)).toBe(markup('<article class="hw-card" data-variant="flat"><header class="hw-card-header"><h3>Title</h3></header><div class="hw-card-body">Text</div><footer class="hw-card-footer"><b>Foot</b></footer></article>'));
    // Empty regions hold nothing, so the stylesheet hides them.
    expect(plain(bare!)).toBe(markup('<article class="hw-card"><header class="hw-card-header"></header><div class="hw-card-body"></div><footer class="hw-card-footer"></footer></article>'));
    expect([...bare!.children].every(region => region.matches(':empty'))).toBe(true);
  });

  it('[card-parts-markup] the parts stand in the order of the documentation, and hw-card writes the same tree with no class twice', () => {
    const permit = (id: string) => `<article class="hw-card" data-variant="outlined"${id === 'permit' ? ' id="permit"' : ''}>${parts.media}<header class="hw-card-header" data-orientation="vertical" data-actions="true">${parts.icon}<h3 id="${id}-title" class="hw-card-title">Building permit</h3>${parts.description}${parts.actions}</header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Foot</footer></article>`;
    const composed = page(`<article hwCardRoot id="permit" variant="outlined"><div hwCardMedia><img alt="" src="/office.jpg"></div><header hwCardHeader><hw-card-icon icon="building-03" /><h3 hwCardTitle>Building permit</h3><div hwCardDescription>For a new building.</div><div hwCardActions><button type="button">Save</button></div></header><div hwCardBody>Text</div><footer hwCardFooter>Foot</footer></article>`);
    expect(plain(composed.root.querySelector('article')!).replace(' variant="outlined"', '')).toBe(markup(permit('permit')));
    const packaged = page(`<hw-card id="other" variant="outlined" icon="building-03" title="Building permit" description="For a new building."><img hwCardMedia alt="" src="/office.jpg"><button hwCardActions type="button">Save</button>Text<ng-container ngProjectAs="[hwCardFooter]">Foot</ng-container></hw-card>`);
    expect(plain(packaged.root.querySelector('article')!)).toBe(markup(permit('other')));
    for (const name of ['media', 'header', 'actions', 'title', 'description', 'body', 'footer', 'icon']) expect(packaged.root.querySelectorAll(`.hw-card-${name}`), name).toHaveLength(1);
    expect(packaged.root.querySelector('hw-card')!.hasAttribute('title')).toBe(false);
  });

  it('[card-parts-media] the picture is the first element, the last one at the bottom, and beside the rest of the card at the start', () => {
    const { root, update } = page(`<hw-card title="Office" [mediaPlacement]="place">@if (shown) {<img hwCardMedia alt="" src="/office.jpg">}Text</hw-card>`, { place: undefined as string | undefined, shown: true });
    // A picture in a block of the template is projected as a whole by the card, so it is found and has its place.
    expect(order(root.querySelector('article')!)).toEqual(['hw-card-media', 'hw-card-header', 'hw-card-body', 'hw-card-footer']);
    update({ place: 'bottom' }); expect(order(root.querySelector('article')!)).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-footer', 'hw-card-media']); expect(root.querySelector('article')!.dataset['mediaPlacement']).toBe('bottom');
    update({ place: 'start' }); expect(order(root.querySelector('article')!)).toEqual(['hw-card-media', 'hw-card-content']); expect(order(root.querySelector('.hw-card-content')!)).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-footer']);
    update({ shown: false }); expect(root.querySelector('.hw-card-content, .hw-card-media')).toBeNull();
  });

  it('[card-parts-ratio] the ratio of a picture is a custom property of its place', () => {
    const { root, update } = page(`<hw-card><img hwCardMedia [ratio]="ratio" alt="" src="/a.jpg"></hw-card><article hwCardRoot><div hwCardMedia [ratio]="ratio"></div></article>`, { ratio: '16/9' as string | undefined });
    const shown = () => [...root.querySelectorAll<HTMLElement>('.hw-card-media')].map(media => media.style.getPropertyValue('--hw-card-media-ratio'));
    expect(shown()).toEqual(['16/9', '16/9']); expect(root.querySelector('img')!.getAttribute('style')).toBeNull(); update({ ratio: '1' }); expect(shown()).toEqual(['1', '1']);
  });

  it('[card-parts-level] the title has the level that is asked for, and its own id wins', () => {
    const { root } = page(`<hw-card title="Office" [headingLevel]="2" /><article hwCardRoot><h4 hwCardTitle id="own">Office</h4><a hwCardLink href="/a">Open</a></article>`);
    expect(root.querySelector('h2')!.id).toMatch(/-title$/u); expect(root.querySelector('h4')!.id).toBe('own'); expect(root.querySelector('a')!.getAttribute('aria-labelledby')).toMatch(/-action own$/u);
  });

  it('[card-parts-import] content marked for a region whose directive is not imported still shows, and the mistake is named once', () => {
    const warnings = missingTextWarnings();
    class Host {} Component({ standalone: true, imports: [HwCardComponent], template: `<hw-card title="Permit" expandLabel="Show" collapseLabel="Hide"><p hwCardDetails>Fees</p></hw-card>` })(Host);
    const fixture = TestBed.createComponent(Host); fixture.detectChanges(); fixture.detectChanges(); const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('article > [hwCardDetails]')!.textContent).toBe('Fees'); expect(root.querySelector('button')).toBeNull(); expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-card has content marked \[hwCardDetails\].*does not import HwCardDetailsDirective/u)]);
  });
});

describe('the icon of a card', () => {
  it('[card-icon] the tile is hidden from assistive technology and takes a size, a tone and a style', () => {
    const { root } = page(`<hw-card-icon icon="building-03" /><hw-card-icon class="own" icon="building-03" size="xl" tone="warning" iconStyle="outline" />`); const [first, second] = [...root.querySelectorAll<HTMLElement>('hw-card-icon')];
    expect(plain(first!)).toBe(markup(parts.icon));
    expect([second!.dataset['size'], second!.dataset['tone'], second!.dataset['style'], second!.classList.contains('own')]).toEqual(['xl', 'warning', 'outline', true]);
  });
});

describe('a card that opens', () => {
  const texts = 'expandLabel="Show the fees" collapseLabel="Hide the fees"';
  it('[card-expand] the button is read with the title, controls the region and reports every change of the reader', () => {
    const { root, state, update } = page(`<hw-card id="permit" title="Building permit" ${texts} [(expanded)]="expanded" (expandedChange)="heard.push($event)">Text<div hwCardDetails>200 SAR</div></hw-card>`, { expanded: false, heard: [] as boolean[] });
    expect(plain(root.querySelector('.hw-card-expand')!)).toBe(markup('<div class="hw-card-expand"><button type="button" class="hw-button" id="permit-expand" data-variant="link" data-size="sm" aria-expanded="false" aria-controls="permit-details" aria-labelledby="permit-expand permit-title">Show the fees</button></div>'));
    const button = root.querySelector<HTMLButtonElement>('button')!, region = root.querySelector('#permit-details')!;
    expect(region.previousElementSibling).toBe(button.parentElement); expect(region.getAttribute('hidden')).toBe('until-found'); button.focus();
    button.click(); update();
    expect(state.heard).toEqual([true]); expect([button.textContent, button.getAttribute('aria-expanded'), region.hasAttribute('hidden')]).toEqual(['Hide the fees', 'true', false]); expect(document.activeElement).toBe(button);
    button.click(); update(); expect(state.heard).toEqual([true, false]); expect(region.getAttribute('hidden')).toBe('until-found');
    // What the application sets is not reported.
    update({ expanded: true }); expect(state.heard).toEqual([true, false]); expect(region.hasAttribute('hidden')).toBe(false);
  });

  it('[card-expand-found] what the search of the browser finds opens the card and is reported', () => {
    const { root, state, update } = page(`<hw-card title="Building permit" ${texts} (expandedChange)="heard.push($event)"><div hwCardDetails>200 SAR</div></hw-card>`, { heard: [] as boolean[] }), region = root.querySelector('.hw-card-details')!;
    region.dispatchEvent(new Event('beforematch', { bubbles: true })); update();
    expect(state.heard).toEqual([true]); expect(region.hasAttribute('hidden')).toBe(false); expect(root.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('[card-expand-disabled] a disabled card stays as it was, and its button can say why', () => {
    const { root, state, update } = page(`<hw-card id="permit" title="Permit" ${texts} expanded [disabled]="disabled" disabledReason="Your account has no company yet." (expandedChange)="heard.push($event)"><p hwCardDetails>Fees</p></hw-card><hw-card title="Closed" ${texts} disabled><p hwCardDetails>Fees</p></hw-card>`, { disabled: false, heard: [] as boolean[] });
    expect(root.querySelector('.hw-card-reason')).toBeNull(); update({ disabled: true });
    const button = root.querySelector<HTMLButtonElement>('button')!, [region, closed] = [...root.querySelectorAll('.hw-card-details')]; button.click(); update();
    expect(state.heard).toEqual([]); expect(region!.hasAttribute('hidden')).toBe(false); expect(root.querySelector('article')!.dataset['disabled']).toBe('true');
    expect([button.disabled, button.getAttribute('aria-disabled'), button.getAttribute('aria-describedby')]).toEqual([false, 'true', 'permit-reason']); expect(root.querySelector('.hw-card-header > #permit-reason')!.textContent).toBe('Your account has no company yet.');
    // What nobody can open is not found either.
    expect(closed!.getAttribute('hidden')).toBe('');
  });

  it('[card-expand-texts] without both texts there is no button, the part is open, and the missing text is reported once', () => {
    const warnings = missingTextWarnings(), { root, update } = page(`<hw-card title="Permit" expandLabel="Show"><p hwCardDetails>Fees</p></hw-card>`); update();
    expect(root.querySelector('button')).toBeNull(); expect(root.querySelector('.hw-card-details')!.hasAttribute('hidden')).toBe(false);
    expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-card requires "collapseLabel" when \[hwCardDetails\] is given/u)]);
  });

  it('[card-expand-untitled] without a title the text of the button is its name', () => {
    expect(page(`<hw-card ${texts}>Text<p hwCardDetails>Fees</p></hw-card>`).root.querySelector('button')!.hasAttribute('aria-labelledby')).toBe(false);
  });
});

describe('a card that leads somewhere', () => {
  it('[card-link-title] the title is the one link of an article', () => {
    const { root } = page(`<hw-card id="permit" title="Building permit" href="/permit" target="_blank" rel="noopener">Text</hw-card>`);
    expect(plain(root.querySelector('article')!)).toBe(markup('<article class="hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" target="_blank" rel="noopener" class="hw-card-link">Building permit</a></h3></header><div class="hw-card-body">Text</div><footer class="hw-card-footer"></footer></article>'));
  });

  it('[card-link-button] with an actionLabel the link is a button in the foot that is read with the title', () => {
    const { root } = page(`<hw-card id="permit" title="Building permit" href="/permit" actionLabel="Start the service"><a hwCardFooter href="/fees">Fees</a></hw-card>`);
    expect(plain(root.querySelector('h3')!)).toBe(markup('<h3 id="permit-title" class="hw-card-title">Building permit</h3>'));
    expect(plain(root.querySelector('footer')!)).toBe(markup('<footer class="hw-card-footer"><a href="/permit" class="hw-button hw-card-link" id="permit-action" data-variant="secondary" aria-labelledby="permit-action permit-title">Start the service</a><a href="/fees">Fees</a></footer>'));
    expect(root.querySelectorAll('.hw-card-link')).toHaveLength(1);
  });

  it('[card-link-speaking] a card without a title is named by its head or its body, and the missing title is reported', () => {
    const warnings = missingTextWarnings();
    const { root } = page(`<hw-card id="one" href="/permit"><h3 hwCardHeader>Building permit</h3>Text</hw-card><hw-card id="two" href="/permit">Building permit</hw-card>`);
    expect([...root.querySelectorAll('article > a.hw-card-link:last-child')].map(link => [link.textContent, root.querySelector(`#${link.getAttribute('aria-labelledby')}`)!.textContent])).toEqual([['', 'Building permit'], ['', 'Building permit']]);
    expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-card has "href" but no "title"/u)]);
    const own = page(`<hw-card href="/permit" aria-label="Permit" />`).root.querySelector('a')!; expect([own.getAttribute('aria-label'), own.hasAttribute('aria-labelledby')]).toEqual(['Permit', false]); expect(warnings).toHaveLength(1);
  });

  it('[card-link-both] a card that has a link does not open, and the mistake is reported', () => {
    const warnings = missingTextWarnings(), { root } = page(`<hw-card title="Permit" href="/permit" expandLabel="Show" collapseLabel="Hide"><p hwCardDetails>Fees</p></hw-card>`);
    expect(root.querySelector('button, .hw-card-details, [hwCardDetails]')).toBeNull(); expect(root.querySelectorAll('a')).toHaveLength(1); expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-card has "href" and "details"/u)]);
  });

  it('[card-link-disabled] a disabled link has no address and does nothing; with a reason it can be reached and read', () => {
    const { root, update } = page(`<hw-card id="permit" title="Permit" href="/permit" [disabled]="disabled" [disabledReason]="reason" />`, { disabled: true, reason: '' }), link = () => root.querySelector('a')!;
    expect([link().hasAttribute('href'), link().getAttribute('role'), link().getAttribute('aria-disabled'), link().tabIndex, link().hasAttribute('aria-describedby')]).toEqual([false, 'link', 'true', -1, false]);
    expect(follows(link())).toBe(false); expect(root.querySelector('article')!.dataset['disabled']).toBe('true');
    update({ reason: 'Not yet open.' }); expect([link().tabIndex, link().getAttribute('aria-describedby')]).toEqual([0, 'permit-reason']);
    update({ disabled: false }); expect([link().getAttribute('href'), link().hasAttribute('role'), link().hasAttribute('tabindex')]).toEqual(['/permit', false, false]); expect(follows(link())).toBe(true);
  });

  it('[card-link-part] hwCardLink is the link of the application, in the title or as a button, and the card shows that it leads somewhere', () => {
    const { root, update } = page(`<article hwCardRoot id="permit" [disabled]="disabled"><header hwCardHeader><h3 hwCardTitle>@if (form === 'title') {<a hwCardLink href="/permit">Building permit</a>} @else {Building permit}</h3></header>@if (form === 'button') {<footer hwCardFooter><a hwCardLink href="/permit" data-variant="outline">Start</a></footer>}</article>`, { form: 'title', disabled: false });
    expect(plain(root.querySelector('article')!)).toBe(markup('<article id="permit" class="hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" class="hw-card-link">Building permit</a></h3></header></article>'));
    update({ disabled: true }); expect([root.querySelector('a')!.getAttribute('aria-disabled'), root.querySelector('a')!.hasAttribute('href')]).toEqual(['true', false]); update({ disabled: false }); expect(root.querySelector('a')!.getAttribute('href')).toBe('/permit');
    update({ form: 'button' }); expect(plain(root.querySelector('footer')!)).toBe(markup('<footer class="hw-card-footer"><a data-variant="outline" href="/permit" id="permit-action" aria-labelledby="permit-action permit-title" class="hw-card-link hw-button">Start</a></footer>')); expect(root.querySelector('article')!.classList.contains('hw-card-action')).toBe(true);
    update({ form: 'none' }); expect(root.querySelector('article')!.className).toBe('hw-card');
  });

  it('[card-link-router] a router directive on the same anchor writes the address and hears the activation, except while the card is disabled', () => {
    const visited: string[] = [];
    // What RouterLink does on an anchor: it writes href from its input and takes the activation over.
    class StandInRouterLink { routerLink = ''; go(event: Event) { visited.push(this.routerLink); event.preventDefault(); } }
    Directive({ selector: 'a[routerLink]', standalone: true, inputs: ['routerLink'], host: { '[attr.href]': 'routerLink', '(click)': 'go($event)' } })(StandInRouterLink);
    class Host { disabled = false; }
    Component({ standalone: true, changeDetection: ChangeDetectionStrategy.Default, imports: [StandInRouterLink, HwCardRootDirective, HwCardTitleDirective, HwCardLinkDirective], template: `<article hwCardRoot [disabled]="disabled"><h3 hwCardTitle><a hwCardLink routerLink="/permit">Building permit</a></h3></article>` })(Host);
    const fixture = TestBed.createComponent(Host); document.body.append(fixture.nativeElement); fixture.detectChanges(); const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(link.getAttribute('href')).toBe('/permit'); link.click(); expect(visited).toEqual(['/permit']);
    fixture.componentInstance.disabled = true; fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); expect(link.hasAttribute('href')).toBe(false); link.click(); expect(visited).toEqual(['/permit']);
  });
});

describe('hw-service-card', () => {
  it('[card-service] its own link covers the card, also when the application writes it with hwCardLink; another action does not', () => {
    const { root } = page(`<hw-service-card title="Building permit" href="/permit" actionLabel="Start" /><hw-service-card title="Own" href="/permit"><a hwServiceAction href="/permit">Start</a></hw-service-card><hw-service-card title="Router"><a hwServiceAction hwLink hwCardLink href="/permit">Start</a></hw-service-card><hw-service-card title="Closed" href="/permit" actionLabel="Start" disabled />`);
    const [card, own, router, closed] = [...root.querySelectorAll('article')];
    expect(plain(card!.querySelector('a')!)).toBe(markup(`<a class="hw-card-link hw-link" id="${card!.querySelector('h3')!.id.replace('-title', '-action')}" href="/permit" aria-labelledby="${card!.querySelector('h3')!.id.replace('-title', '-action')} ${card!.querySelector('h3')!.id}">Start</a>`));
    expect([card, own, router, closed].map(article => article!.classList.contains('hw-card-action'))).toEqual([true, false, true, true]); expect([card, own].map(article => article!.hasAttribute('data-variant'))).toEqual([false, false]);
    expect([closed!.querySelector('a')!.getAttribute('aria-disabled'), closed!.dataset['disabled']]).toEqual(['true', 'true']); expect(router!.querySelector('a')!.className.split(' ').sort()).toEqual(['hw-card-link', 'hw-link']);
  });
});
