import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, reactive, ref } from 'vue';
import type { App, VNodeChild } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import { Card, CardBody, CardDescription, CardFooter, CardHeader, CardIcon, CardLink, CardMedia, CardRoot, CardTitle, ServiceCard } from '../src/index.js';

const apps: App[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
function mount(render: () => VNodeChild) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render }); apps.push(app); app.mount(container); return container;
}
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message)).filter((message: string) => message.startsWith('Hawiyah:'));
/** Whether a browser would follow the link: the document of the tests cannot. */
const follows = async (link: HTMLElement) => {
  let followed = false; const stop = (event: Event) => { followed = !event.defaultPrevented; event.preventDefault(); };
  document.addEventListener('click', stop); link.click(); await nextTick(); document.removeEventListener('click', stop); return followed;
};
/** Markup without the comments of Vue, with the attributes and the classes in the order of their names: none of it is part of the contract. */
const markup = (html: string) => {
  const holder = document.createElement('template'); holder.innerHTML = html.replace(/<!--.*?-->/gu, '');
  for (const element of holder.content.querySelectorAll('*')) { const attributes = [...element.attributes].sort((a, b) => a.name < b.name ? -1 : 1); for (const { name } of attributes) element.removeAttribute(name); for (const { name, value } of attributes) element.setAttribute(name, name === 'class' ? value.split(' ').sort().join(' ') : value); }
  return holder.innerHTML;
};
const parts = {
  media: '<div class="hw-card-media"><img alt="" src="/office.jpg"></div>',
  icon: '<span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="building-03"></span></span>',
  description: '<div class="hw-card-description">For a new building.</div>',
  actions: '<div class="hw-card-actions"><button type="button">Save</button></div>',
};
const picture = () => h('img', { alt: '', src: '/office.jpg' });

describe('the parts of a card', () => {
  it('[card-parts-today] without the new properties the markup is the one of before', () => {
    expect(markup(mount(() => h(Card, () => 'Text')).innerHTML)).toBe(markup('<article class="hw-card"><div class="hw-card-body">Text</div></article>'));
    expect(markup(mount(() => h(Card, { id: 'a', class: 'own', variant: 'flat', 'data-testid': 'card' }, { header: () => h('h3', 'Title'), default: () => 'Text', footer: () => 'Foot' })).innerHTML))
      .toBe(markup('<article id="a" data-testid="card" class="own hw-card" data-variant="flat"><header class="hw-card-header"><h3>Title</h3></header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Foot</footer></article>'));
    expect(markup(mount(() => h(Card)).innerHTML)).toBe(markup('<article class="hw-card"><div class="hw-card-body"></div></article>')); expect(warn).not.toHaveBeenCalled();
  });

  it('[card-parts-markup] the parts stand in the order of the documentation, and Card writes the same tree', () => {
    const permit = `<article id="permit" class="hw-card" data-variant="outlined">${parts.media}<header class="hw-card-header" data-orientation="vertical" data-actions="true">${parts.icon}<h3 id="permit-title" class="hw-card-title">Building permit</h3>${parts.description}${parts.actions}</header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Foot</footer></article>`;
    const actions = () => h('button', { type: 'button' }, 'Save');
    const composed = mount(() => h(CardRoot, { id: 'permit', variant: 'outlined' }, () => [h(CardMedia, picture), h(CardHeader, null, { default: () => [h(CardIcon, { icon: 'building-03' }), h(CardTitle, () => 'Building permit'), h(CardDescription, () => 'For a new building.')], actions }), h(CardBody, () => 'Text'), h(CardFooter, () => 'Foot')]));
    expect(markup(composed.innerHTML)).toBe(markup(permit));
    const packaged = mount(() => h(Card, { id: 'permit', variant: 'outlined', icon: 'building-03', title: 'Building permit', description: 'For a new building.' }, { media: picture, actions, default: () => 'Text', footer: () => 'Foot' }));
    expect(markup(packaged.innerHTML)).toBe(markup(permit));
  });

  it('[card-parts-media] the picture is the first element, the last one at the bottom, and beside the rest of the card at the start', async () => {
    const props = reactive<{ title?: string; mediaPlacement?: 'bottom' | 'start' }>({ title: 'Office' }), shown = ref(true);
    const container = mount(() => h(Card, props, { ...(shown.value ? { media: picture } : {}), default: () => 'Text', footer: () => 'Foot' })), order = (parent: string) => [...container.querySelector(parent)!.children].map(child => child.className);
    expect(order('article')).toEqual(['hw-card-media', 'hw-card-header', 'hw-card-body', 'hw-card-footer']);
    props.mediaPlacement = 'bottom'; await nextTick(); expect(order('article')).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-footer', 'hw-card-media']); expect(container.querySelector('article')!.dataset.mediaPlacement).toBe('bottom');
    props.mediaPlacement = 'start'; await nextTick(); expect(order('article')).toEqual(['hw-card-media', 'hw-card-content']); expect(order('.hw-card-content')).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-footer']);
    shown.value = false; await nextTick(); expect(container.querySelector('.hw-card-content')).toBeNull();
  });

  it('[card-parts-ratio] the ratio of a picture is a custom property, and a CardMedia is not wrapped in a second one', async () => {
    const ratio = ref('16/9'), container = mount(() => h(Card, null, { media: () => h(CardMedia, { ratio: ratio.value, class: 'own' }, picture) })), media = () => container.querySelector<HTMLElement>('.hw-card-media')!;
    expect(container.querySelectorAll('.hw-card-media')).toHaveLength(1); expect([...media().classList].sort()).toEqual(['hw-card-media', 'own']); expect(media().style.getPropertyValue('--hw-card-media-ratio')).toBe('16/9');
    ratio.value = '1'; await nextTick(); expect(media().style.getPropertyValue('--hw-card-media-ratio')).toBe('1');
    // A picture alone needs no body below it.
    expect(container.querySelector('.hw-card-body')).toBeNull();
  });

  it('[card-parts-level] the title has the level that is asked for, and its own id wins', () => {
    expect(mount(() => h(Card, { title: 'Office', headingLevel: 2 })).querySelector('h2')!.id).toMatch(/-title$/u);
    const container = mount(() => h(CardRoot, () => [h(CardTitle, { id: 'own', headingLevel: 4 }, () => 'Office'), h(CardLink, { href: '/a' }, () => 'Open')]));
    expect(container.querySelector('h4')!.id).toBe('own'); expect(container.querySelector('a')!.getAttribute('aria-labelledby')).toMatch(/-action own$/u);
  });
});

describe('the icon of a card', () => {
  it('[card-icon] the tile is hidden from assistive technology and takes a size, a tone and a style', () => {
    expect(markup(mount(() => h(CardIcon, { icon: 'building-03' })).innerHTML)).toBe(markup(parts.icon));
    const tile = mount(() => h(CardIcon, { icon: 'building-03', size: 'xl', tone: 'warning', iconStyle: 'outline', class: 'own' })).querySelector<HTMLElement>('.hw-card-icon')!;
    expect([tile.dataset.size, tile.dataset.tone, tile.dataset.style, tile.classList.contains('own')]).toEqual(['xl', 'warning', 'outline', true]);
  });
});

describe('a card that opens', () => {
  const texts = { expandLabel: 'Show the fees', collapseLabel: 'Hide the fees' }, details = () => '200 SAR';
  it('[card-expand] the button is read with the title, controls the region and reports every change of the reader', async () => {
    const changed = vi.fn(), container = mount(() => h(Card, { id: 'permit', title: 'Building permit', ...texts, 'onUpdate:expanded': changed }, { default: () => 'Text', details }));
    expect(markup(container.querySelector('.hw-card-expand')!.outerHTML)).toBe(markup('<div class="hw-card-expand"><button type="button" class="hw-button" id="permit-expand" data-variant="link" data-size="sm" aria-expanded="false" aria-controls="permit-details" aria-labelledby="permit-expand permit-title">Show the fees</button></div>'));
    const button = container.querySelector<HTMLButtonElement>('button')!, region = container.querySelector('#permit-details')!;
    expect(region.previousElementSibling).toBe(button.parentElement); expect(region.getAttribute('hidden')).toBe('until-found'); button.focus();
    button.click(); await nextTick();
    expect(changed.mock.calls).toEqual([[true]]); expect([button.textContent, button.getAttribute('aria-expanded'), region.hasAttribute('hidden')]).toEqual(['Hide the fees', 'true', false]); expect(document.activeElement).toBe(button);
    button.click(); await nextTick(); expect(changed.mock.calls).toEqual([[true], [false]]); expect(region.getAttribute('hidden')).toBe('until-found'); expect(warn).not.toHaveBeenCalled();
  });

  it('[card-expand-found] what the search of the browser finds opens the card and is reported', async () => {
    const changed = vi.fn(), container = mount(() => h(Card, { title: 'Building permit', ...texts, 'onUpdate:expanded': changed }, { details })), region = container.querySelector('.hw-card-details')!;
    region.dispatchEvent(new Event('beforematch', { bubbles: true })); await nextTick();
    expect(changed.mock.calls).toEqual([[true]]); expect(region.hasAttribute('hidden')).toBe(false); expect(container.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('[card-expand-controlled] a state that the application keeps stays as it is', async () => {
    const expanded = ref(false), container = mount(() => h(Card, { title: 'Permit', ...texts, expanded: expanded.value }, { details })), region = container.querySelector('.hw-card-details')!;
    container.querySelector('button')!.click(); await nextTick(); expect(region.getAttribute('hidden')).toBe('until-found');
    region.dispatchEvent(new Event('beforematch')); await nextTick(); await nextTick(); expect(region.getAttribute('hidden')).toBe('until-found');
    expanded.value = true; await nextTick(); expect(region.hasAttribute('hidden')).toBe(false);
    expect(mount(() => h(Card, { title: 'Permit', ...texts, defaultExpanded: true }, { details })).querySelector('.hw-card-details')!.hasAttribute('hidden')).toBe(false);
  });

  it('[card-expand-disabled] a disabled card stays as it was, and its button can say why', async () => {
    const changed = vi.fn(), disabled = ref(false), container = mount(() => h(Card, { id: 'permit', title: 'Permit', ...texts, defaultExpanded: true, disabled: disabled.value, disabledReason: 'Your account has no company yet.', 'onUpdate:expanded': changed }, { details }));
    expect(container.querySelector('.hw-card-reason')).toBeNull(); disabled.value = true; await nextTick();
    const button = container.querySelector<HTMLButtonElement>('button')!, region = container.querySelector('.hw-card-details')!; button.click(); await nextTick();
    expect(changed).not.toHaveBeenCalled(); expect(region.hasAttribute('hidden')).toBe(false); expect(container.querySelector('article')!.dataset.disabled).toBe('true');
    expect([button.disabled, button.getAttribute('aria-disabled'), button.getAttribute('aria-describedby')]).toEqual([false, 'true', 'permit-reason']); expect(container.querySelector('.hw-card-header > #permit-reason')!.textContent).toBe('Your account has no company yet.');
    // What nobody can open is not found either.
    expect(mount(() => h(Card, { title: 'Permit', ...texts, disabled: true }, { details })).querySelector('.hw-card-details')!.getAttribute('hidden')).toBe('');
  });

  it('[card-expand-texts] without both texts there is no button, the part is open, and the missing text is reported once', () => {
    const container = mount(() => [h(Card, { title: 'Permit', expandLabel: 'Show' }, { details }), h(Card, { title: 'Permit', expandLabel: 'Show' }, { details })]);
    expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-card-details')!.hasAttribute('hidden')).toBe(false);
    expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card requires "collapseLabel" when details are given/u)]);
  });

  it('[card-expand-untitled] without a title the text of the button is its name', () => {
    expect(mount(() => h(Card, texts, { default: () => 'Text', details })).querySelector('button')!.hasAttribute('aria-labelledby')).toBe(false);
  });
});

describe('a card that leads somewhere', () => {
  it('[card-link-title] the title is the one link of an article', () => {
    const container = mount(() => h(Card, { id: 'permit', class: 'own', title: 'Building permit', href: '/permit', target: '_blank', rel: 'noopener' }, () => 'Text'));
    expect(markup(container.innerHTML)).toBe(markup('<article id="permit" class="own hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" target="_blank" rel="noopener" class="hw-card-link">Building permit</a></h3></header><div class="hw-card-body">Text</div></article>'));
    expect(warn).not.toHaveBeenCalled();
  });

  it('[card-link-button] with an actionLabel the link is a button in the foot that is read with the title', () => {
    const container = mount(() => h(Card, { id: 'permit', title: 'Building permit', href: '/permit', actionLabel: 'Start the service' }, { footer: () => h('a', { href: '/fees' }, 'Fees') }));
    expect(markup(container.querySelector('h3')!.innerHTML)).toBe('Building permit');
    expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a href="/permit" class="hw-button hw-card-link" id="permit-action" data-variant="secondary" aria-labelledby="permit-action permit-title">Start the service</a><a href="/fees">Fees</a>'));
    expect(container.querySelectorAll('.hw-card-link')).toHaveLength(1); expect(container.querySelector('.hw-card-body')).toBeNull();
  });

  it('[card-link-speaking] a card without a title is named by its head or its body, and the missing title is reported', () => {
    const link = (container: Element) => container.querySelector('article > a.hw-card-link:last-child')!;
    const head = mount(() => h(Card, { id: 'permit', href: '/permit' }, { header: () => h('h3', 'Building permit'), default: () => 'Text' }));
    expect(link(head).getAttribute('aria-labelledby')).toBe('permit-header'); expect(head.querySelector('#permit-header')!.textContent).toBe('Building permit'); expect(link(head).textContent).toBe('');
    const body = mount(() => h(Card, { id: 'other', href: '/permit' }, () => 'Building permit')); expect(body.querySelector(`#${link(body).getAttribute('aria-labelledby')}`)!.textContent).toBe('Building permit');
    const own = link(mount(() => h(Card, { href: '/permit', 'aria-label': 'Permit' }))); expect([own.getAttribute('aria-label'), own.hasAttribute('aria-labelledby')]).toEqual(['Permit', false]);
    expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card has "href" but no "title"/u)]);
  });

  it('[card-link-both] a card that has a link does not open, and the mistake is reported', () => {
    const container = mount(() => h(Card, { title: 'Permit', href: '/permit', expandLabel: 'Show', collapseLabel: 'Hide' }, { details: () => 'Fees' }));
    expect(container.querySelector('button, .hw-card-details')).toBeNull(); expect(container.querySelectorAll('a')).toHaveLength(1); expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card has "href" and "details"/u)]);
  });

  it('[card-link-disabled] a disabled link has no address and does nothing; with a reason it can be reached and read', async () => {
    const clicked = vi.fn(), props = reactive<{ disabled: boolean; disabledReason?: string }>({ disabled: true }), container = mount(() => h(Card, { id: 'permit', title: 'Permit', href: '/permit', onClick: clicked, ...props })), link = () => container.querySelector('a')!;
    expect([link().hasAttribute('href'), link().getAttribute('role'), link().getAttribute('aria-disabled'), link().tabIndex, link().hasAttribute('aria-describedby')]).toEqual([false, 'link', 'true', -1, false]);
    expect(await follows(link())).toBe(false); expect(clicked).not.toHaveBeenCalled(); expect(container.querySelector('article')!.dataset.disabled).toBe('true');
    props.disabledReason = 'Not yet open.'; await nextTick(); expect([link().tabIndex, link().getAttribute('aria-describedby')]).toEqual([0, 'permit-reason']);
    props.disabled = false; await nextTick(); expect([link().getAttribute('href'), link().hasAttribute('role'), link().hasAttribute('tabindex')]).toEqual(['/permit', false, false]);
    expect(await follows(link())).toBe(true); expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('[card-link-part] CardLink is the link of a composed card, in the title or as a button, and the card shows that it leads somewhere', async () => {
    const form = ref<'title' | 'button' | 'disabled' | 'none'>('title');
    const container = mount(() => h(CardRoot, { id: 'permit', disabled: form.value === 'disabled' }, () => form.value === 'button'
      ? [h(CardTitle, () => 'Building permit'), h(CardFooter, () => h(CardLink, { href: '/permit', 'data-variant': 'outline' }, () => 'Start'))]
      : h(CardHeader, () => h(CardTitle, () => form.value === 'none' ? 'Building permit' : h(CardLink, { href: '/permit' }, () => 'Building permit')))));
    await nextTick();
    expect(markup(container.innerHTML)).toBe(markup('<article id="permit" class="hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" class="hw-card-link">Building permit</a></h3></header></article>'));
    form.value = 'button'; await nextTick(); await nextTick(); expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a data-variant="outline" href="/permit" id="permit-action" aria-labelledby="permit-action permit-title" class="hw-button hw-card-link">Start</a>'));
    form.value = 'disabled'; await nextTick(); expect(container.querySelector('a')!.getAttribute('aria-disabled')).toBe('true');
    form.value = 'none'; await nextTick(); await nextTick(); expect(container.querySelector('article')!.className).toBe('hw-card');
  });
});

describe('ServiceCard', () => {
  it('[card-service] is a card whose own link is read with the title and covers it', () => {
    const container = mount(() => h(ServiceCard, { id: 'permit', title: 'Building permit', href: '/permit', actionLabel: 'Start', category: 'Housing', variant: 'featured', headingLevel: 2 }, { icon: () => h('i') }));
    expect(container.querySelector('article')!.className).toBe('hw-card hw-card-action hw-service-card'); expect(container.querySelector('article')!.dataset.variant).toBe('featured');
    expect(markup(container.querySelector('.hw-service-card-icon')!.outerHTML)).toBe(markup('<div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><i></i></div>'));
    expect(markup(container.querySelector('h2')!.outerHTML)).toBe(markup('<h2 id="permit-title" class="hw-card-title">Building permit</h2>'));
    expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a class="hw-link hw-card-link" id="permit-action" href="/permit" aria-labelledby="permit-action permit-title">Start</a>'));
    const own = mount(() => h(ServiceCard, { title: 'Building permit', href: '/permit' }, { action: () => h('a', { href: '/permit' }, 'Start') })); expect(own.querySelector('.hw-card-action, .hw-card-link')).toBeNull(); expect(own.querySelector('article')!.hasAttribute('data-variant')).toBe(false);
    const disabled = mount(() => h(ServiceCard, { title: 'Building permit', href: '/permit', actionLabel: 'Start', disabled: true })); expect([disabled.querySelector('a')!.getAttribute('aria-disabled'), disabled.querySelector('article')!.dataset.disabled]).toEqual(['true', 'true']);
  });
});

it('[card-ssr] renders on the server and hydrates without a mismatch; a closed part is hidden before the script runs', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const page = { render: () => [
    h(Card, { title: 'Building permit', expandLabel: 'Show', collapseLabel: 'Hide' }, { media: () => h(CardMedia, { ratio: '16/9' }, picture), default: () => 'Text', details: () => '200 SAR' }),
    h(CardRoot, () => [h(CardTitle, () => 'Building permit'), h(CardLink, { href: '/permit' }, () => 'Start')]), h(ServiceCard, { title: 'Housing', href: '/housing', actionLabel: 'Open' }),
  ] };
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(page));
  const region = container.querySelector('.hw-card-details')!, link = container.querySelector('.hw-card-link')!; expect(region.getAttribute('hidden')).toBe('until-found');
  expect(link.getAttribute('aria-labelledby')!.split(' ').map(id => container.querySelector(`[id="${id}"]`)!.textContent)).toEqual(['Start', 'Building permit']);
  const app = createSSRApp(page); apps.push(app); app.mount(container); await nextTick();
  expect(warn).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('.hw-card-details')).toBe(region); expect(link.closest('article')!.className).toBe('hw-card hw-card-action');
  container.querySelector('button')!.click(); await nextTick(); expect(region.hasAttribute('hidden')).toBe(false);
});
