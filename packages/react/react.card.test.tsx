import { act, createRef, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Card, CardBody, CardDescription, CardFooter, CardHeader, CardIcon, CardLink, CardMedia, CardRoot, CardTitle, ServiceCard } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: { unmount(): void }[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); vi.restoreAllMocks(); });
async function mount(node: ReactNode) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  const render = (next: ReactNode) => act(() => root.render(next));
  await render(node); return { container, render };
}
const Untyped = Card as unknown as (props: Record<string, unknown>) => ReactNode;
const messages = () => warn.mock.calls.map(([message]: unknown[]) => String(message));
/** Whether a browser would follow the link: the document of the tests cannot. */
const follows = async (link: HTMLElement) => {
  let followed = false; const stop = (event: Event) => { followed = !event.defaultPrevented; event.preventDefault(); };
  document.addEventListener('click', stop); await act(async () => { link.click(); }); document.removeEventListener('click', stop); return followed;
};
/** Markup with the attributes in the order of their names, which is not part of the contract. */
const markup = (html: string) => {
  const holder = document.createElement('template'); holder.innerHTML = html;
  for (const element of holder.content.querySelectorAll('*')) { const attributes = [...element.attributes].sort((a, b) => a.name < b.name ? -1 : 1); for (const { name } of attributes) element.removeAttribute(name); for (const { name, value } of attributes) element.setAttribute(name, value); }
  return holder.innerHTML;
};
const parts = {
  media: '<div class="hw-card-media"><img alt="" src="/office.jpg"></div>',
  icon: '<span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="building-03"></span></span>',
  description: '<div class="hw-card-description">For a new building.</div>',
  actions: '<div class="hw-card-actions"><button type="button">Save</button></div>',
};
const picture = <img alt="" src="/office.jpg" />;

describe('the parts of a card', () => {
  it('[card-parts-today] without the new properties the markup is the one of before', async () => {
    const { container, render } = await mount(<Card>Text</Card>);
    expect(markup(container.innerHTML)).toBe(markup('<article class="hw-card"><div class="hw-card-body">Text</div></article>'));
    await render(<Card id="a" className="own" variant="flat" header={<h3>Title</h3>} footer="Foot" data-testid="card">Text</Card>);
    expect(markup(container.innerHTML)).toBe(markup('<article id="a" data-testid="card" class="hw-card own" data-variant="flat"><header class="hw-card-header"><h3>Title</h3></header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Foot</footer></article>'));
    await render(<Card />); expect(markup(container.innerHTML)).toBe(markup('<article class="hw-card"><div class="hw-card-body"></div></article>'));
    expect(warn).not.toHaveBeenCalled();
  });

  it('[card-parts-markup] the parts stand in the order of the documentation, and Card writes the same tree', async () => {
    const permit = `<article id="permit" class="hw-card" data-variant="outlined">${parts.media}<header class="hw-card-header" data-orientation="vertical" data-actions="true">${parts.icon}<h3 id="permit-title" class="hw-card-title">Building permit</h3>${parts.description}${parts.actions}</header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Foot</footer></article>`;
    const actions = <button type="button">Save</button>;
    const composed = await mount(<CardRoot id="permit" variant="outlined"><CardMedia>{picture}</CardMedia><CardHeader actions={actions}><CardIcon icon="building-03" /><CardTitle>Building permit</CardTitle><CardDescription>For a new building.</CardDescription></CardHeader><CardBody>Text</CardBody><CardFooter>Foot</CardFooter></CardRoot>);
    expect(markup(composed.container.innerHTML)).toBe(markup(permit));
    const packaged = await mount(<Card id="permit" variant="outlined" media={picture} icon="building-03" title="Building permit" description="For a new building." actions={actions} footer="Foot">Text</Card>);
    expect(markup(packaged.container.innerHTML)).toBe(markup(permit));
  });

  it('[card-parts-media] the picture is the first element, the last one at the bottom, and beside the rest of the card at the start', async () => {
    const { container, render } = await mount(<Card media={picture} title="Office">Text</Card>);
    const order = () => [...container.querySelector('article')!.children].map(child => child.className);
    expect(order()).toEqual(['hw-card-media', 'hw-card-header', 'hw-card-body']);
    await render(<Card media={picture} mediaPlacement="bottom" title="Office">Text</Card>);
    expect(order()).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-media']); expect(container.querySelector('article')!.dataset.mediaPlacement).toBe('bottom');
    await render(<Card media={picture} mediaPlacement="start" title="Office" footer="Foot">Text</Card>);
    expect(order()).toEqual(['hw-card-media', 'hw-card-content']); expect([...container.querySelector('.hw-card-content')!.children].map(child => child.className)).toEqual(['hw-card-header', 'hw-card-body', 'hw-card-footer']);
    await render(<Card mediaPlacement="start">Text</Card>); expect(container.querySelector('.hw-card-content')).toBeNull();
  });

  it('[card-parts-ratio] the ratio of a picture is a custom property, and a CardMedia is not wrapped in a second one', async () => {
    const { container, render } = await mount(<Card media={<CardMedia ratio="16/9" className="own">{picture}</CardMedia>} />);
    const media = () => container.querySelector<HTMLElement>('.hw-card-media')!;
    expect(container.querySelectorAll('.hw-card-media')).toHaveLength(1); expect(media().className).toBe('hw-card-media own'); expect(media().style.getPropertyValue('--hw-card-media-ratio')).toBe('16/9');
    await render(<Card media={<CardMedia ratio="1">{picture}</CardMedia>} />); expect(media().style.getPropertyValue('--hw-card-media-ratio')).toBe('1');
    // A picture alone needs no body below it.
    expect(container.querySelector('.hw-card-body')).toBeNull();
  });

  it('[card-parts-level] the title has the level that is asked for, and its own id wins', async () => {
    const { container, render } = await mount(<Card title="Office" headingLevel={2} />);
    expect(container.querySelector('h2')!.id).toMatch(/-title$/u);
    await render(<CardRoot><CardTitle id="own" headingLevel={4}>Office</CardTitle><CardLink href="/a">Open</CardLink></CardRoot>);
    expect(container.querySelector('h4')!.id).toBe('own'); expect(container.querySelector('a')!.getAttribute('aria-labelledby')).toMatch(/-action own$/u);
  });
});

describe('the icon of a card', () => {
  it('[card-icon] the tile is hidden from assistive technology and takes a size, a tone and a style', async () => {
    const { container, render } = await mount(<CardIcon icon="building-03" />);
    expect(markup(container.innerHTML)).toBe(markup(parts.icon));
    await render(<CardIcon icon="building-03" size="xl" tone="warning" iconStyle="outline" className="own" />);
    const tile = container.querySelector<HTMLElement>('.hw-card-icon')!; expect([tile.dataset.size, tile.dataset.tone, tile.dataset.style, tile.classList.contains('own')]).toEqual(['xl', 'warning', 'outline', true]);
  });
});

describe('a card that opens', () => {
  const texts = { expandLabel: 'Show the fees', collapseLabel: 'Hide the fees' };
  it('[card-expand] the button is read with the title, controls the region and reports every change of the reader', async () => {
    const changed = vi.fn(), { container } = await mount(<Card id="permit" title="Building permit" details="200 SAR" {...texts} onExpandedChange={changed}>Text</Card>);
    expect(markup(container.querySelector('.hw-card-expand')!.outerHTML)).toBe(markup('<div class="hw-card-expand"><button type="button" class="hw-button" id="permit-expand" data-variant="link" data-size="sm" aria-expanded="false" aria-controls="permit-details" aria-labelledby="permit-expand permit-title">Show the fees</button></div>'));
    const button = container.querySelector<HTMLButtonElement>('button')!, region = container.querySelector('#permit-details')!;
    expect(region.previousElementSibling).toBe(button.parentElement); expect(region.getAttribute('hidden')).toBe('until-found'); button.focus();
    await act(async () => { button.click(); });
    expect(changed.mock.calls).toEqual([[true]]); expect([button.textContent, button.getAttribute('aria-expanded'), region.hasAttribute('hidden')]).toEqual(['Hide the fees', 'true', false]); expect(document.activeElement).toBe(button);
    await act(async () => { button.click(); }); expect(changed.mock.calls).toEqual([[true], [false]]); expect(region.getAttribute('hidden')).toBe('until-found');
    expect(warn).not.toHaveBeenCalled();
  });

  it('[card-expand-found] what the search of the browser finds opens the card and is reported', async () => {
    const changed = vi.fn(), { container } = await mount(<Card title="Building permit" details="200 SAR" {...texts} onExpandedChange={changed} />);
    const region = container.querySelector('.hw-card-details')!;
    await act(async () => { region.dispatchEvent(new Event('beforematch', { bubbles: true })); });
    expect(changed.mock.calls).toEqual([[true]]); expect(region.hasAttribute('hidden')).toBe(false); expect(container.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('[card-expand-controlled] a state that the application keeps stays as it is', async () => {
    const { container, render } = await mount(<Card title="Permit" details="Fees" {...texts} expanded={false} />), region = () => container.querySelector('.hw-card-details')!;
    await act(async () => { container.querySelector('button')!.click(); }); expect(region().getAttribute('hidden')).toBe('until-found');
    await act(async () => { region().dispatchEvent(new Event('beforematch')); }); expect(region().getAttribute('hidden')).toBe('until-found');
    await render(<Card title="Permit" details="Fees" {...texts} expanded />); expect(region().hasAttribute('hidden')).toBe(false);
    const other = await mount(<Card title="Permit" details="Fees" {...texts} defaultExpanded />); expect(other.container.querySelector('.hw-card-details')!.hasAttribute('hidden')).toBe(false);
  });

  it('[card-expand-disabled] a disabled card stays as it was, and its button can say why', async () => {
    const changed = vi.fn(), { container, render } = await mount(<Card id="permit" title="Permit" details="Fees" {...texts} defaultExpanded onExpandedChange={changed} />);
    await render(<Card id="permit" title="Permit" details="Fees" {...texts} defaultExpanded disabled disabledReason="Your account has no company yet." onExpandedChange={changed} />);
    const button = container.querySelector<HTMLButtonElement>('button')!, region = container.querySelector('.hw-card-details')!; await act(async () => { button.click(); });
    expect(changed).not.toHaveBeenCalled(); expect(region.hasAttribute('hidden')).toBe(false); expect(container.querySelector('article')!.dataset.disabled).toBe('true');
    expect([button.disabled, button.getAttribute('aria-disabled'), button.getAttribute('aria-describedby')]).toEqual([false, 'true', 'permit-reason']); expect(container.querySelector('.hw-card-header > #permit-reason')!.textContent).toBe('Your account has no company yet.');
    // What nobody can open is not found either.
    const closed = await mount(<Card title="Permit" details="Fees" {...texts} disabled />); expect(closed.container.querySelector('.hw-card-details')!.getAttribute('hidden')).toBe('');
  });

  it('[card-expand-texts] without both texts there is no button, the part is open, and the missing text is reported once', async () => {
    const { container, render } = await mount(<Untyped title="Permit" details="Fees" expandLabel="Show" />); await render(<Untyped title="Permit" details="Fees" expandLabel="Show" />);
    expect(container.querySelector('button')).toBeNull(); expect(container.querySelector('.hw-card-details')!.hasAttribute('hidden')).toBe(false);
    expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card requires "collapseLabel" when details are given/u)]);
  });

  it('[card-expand-untitled] without a title the text of the button is its name', async () => {
    const { container } = await mount(<Card details="Fees" {...texts}>Text</Card>); expect(container.querySelector('button')!.hasAttribute('aria-labelledby')).toBe(false);
  });
});

describe('a card that leads somewhere', () => {
  it('[card-link-title] the title is the one link of an article', async () => {
    const ref = createRef<HTMLElement>(), { container } = await mount(<Card ref={ref} id="permit" className="own" title="Building permit" href="/permit" target="_blank" rel="noopener">Text</Card>);
    expect(markup(container.innerHTML)).toBe(markup('<article id="permit" class="hw-card hw-card-action own"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" target="_blank" rel="noopener" class="hw-card-link">Building permit</a></h3></header><div class="hw-card-body">Text</div></article>'));
    expect(ref.current).toBe(container.querySelector('article')); expect(warn).not.toHaveBeenCalled();
  });

  it('[card-link-button] with an actionLabel the link is a button in the foot that is read with the title', async () => {
    const { container } = await mount(<Card id="permit" title="Building permit" href="/permit" actionLabel="Start the service" footer={<a href="/fees">Fees</a>} />);
    expect(container.querySelector('h3')!.innerHTML).toBe('Building permit');
    expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a href="/permit" class="hw-button hw-card-link" id="permit-action" data-variant="secondary" aria-labelledby="permit-action permit-title">Start the service</a><a href="/fees">Fees</a>'));
    expect(container.querySelectorAll('.hw-card-link')).toHaveLength(1); expect(container.querySelector('.hw-card-body')).toBeNull();
  });

  it('[card-link-speaking] a card without a title is named by its head or its body, and the missing title is reported', async () => {
    const { container, render } = await mount(<Card id="permit" href="/permit" header={<h3>Building permit</h3>}>Text</Card>);
    const link = () => container.querySelector('article > a.hw-card-link:last-child')!;
    expect(link().getAttribute('aria-labelledby')).toBe('permit-header'); expect(container.querySelector('#permit-header')!.textContent).toBe('Building permit'); expect(link().textContent).toBe('');
    await render(<Card id="permit" href="/permit">Building permit</Card>); expect(container.querySelector(`#${link().getAttribute('aria-labelledby')}`)!.textContent).toBe('Building permit');
    await render(<Card id="permit" href="/permit" aria-label="Permit" />); expect([link().getAttribute('aria-label'), link().hasAttribute('aria-labelledby')]).toEqual(['Permit', false]);
    expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card has "href" but no "title"/u)]);
  });

  it('[card-link-both] a card that has a link does not open, and the mistake is reported', async () => {
    const { container } = await mount(<Card title="Permit" href="/permit" details="Fees" expandLabel="Show" collapseLabel="Hide" />);
    expect(container.querySelector('button, .hw-card-details')).toBeNull(); expect(container.querySelectorAll('a')).toHaveLength(1); expect(messages()).toEqual([expect.stringMatching(/^Hawiyah: Card has "href" and "details"/u)]);
  });

  it('[card-link-disabled] a disabled link has no address and does nothing; with a reason it can be reached and read', async () => {
    const clicked = vi.fn(), { container, render } = await mount(<Card id="permit" title="Permit" href="/permit" disabled onClick={clicked} />), link = () => container.querySelector('a')!;
    expect([link().hasAttribute('href'), link().getAttribute('role'), link().getAttribute('aria-disabled'), link().tabIndex, link().hasAttribute('aria-describedby')]).toEqual([false, 'link', 'true', -1, false]);
    expect(await follows(link())).toBe(false); expect(clicked).not.toHaveBeenCalled(); expect(container.querySelector('article')!.dataset.disabled).toBe('true');
    await render(<Card id="permit" title="Permit" href="/permit" disabled disabledReason="Not yet open." />); expect([link().tabIndex, link().getAttribute('aria-describedby')]).toEqual([0, 'permit-reason']);
    await render(<Card id="permit" title="Permit" href="/permit" onClick={clicked} />); expect([link().getAttribute('href'), link().hasAttribute('role'), link().hasAttribute('tabindex')]).toEqual(['/permit', false, false]);
    expect(await follows(link())).toBe(true); expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('[card-link-part] CardLink is the link of a composed card, in the title or as a button, and the card shows that it leads somewhere', async () => {
    const { container, render } = await mount(<CardRoot id="permit"><CardHeader><CardTitle><CardLink href="/permit">Building permit</CardLink></CardTitle></CardHeader></CardRoot>);
    expect(markup(container.innerHTML)).toBe(markup('<article id="permit" class="hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 id="permit-title" class="hw-card-title"><a href="/permit" class="hw-card-link">Building permit</a></h3></header></article>'));
    await render(<CardRoot id="permit"><CardTitle>Building permit</CardTitle><CardFooter><CardLink href="/permit" data-variant="outline">Start</CardLink></CardFooter></CardRoot>);
    expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a data-variant="outline" href="/permit" id="permit-action" aria-labelledby="permit-action permit-title" class="hw-button hw-card-link">Start</a>'));
    await render(<CardRoot id="permit" disabled><CardTitle><CardLink href="/permit">Building permit</CardLink></CardTitle></CardRoot>); expect(container.querySelector('a')!.getAttribute('aria-disabled')).toBe('true');
    await render(<CardRoot id="permit"><CardTitle>Building permit</CardTitle></CardRoot>); expect(container.querySelector('article')!.className).toBe('hw-card');
  });
});

describe('ServiceCard', () => {
  it('[card-service] is a card whose own link is read with the title and covers it', async () => {
    const { container, render } = await mount(<ServiceCard id="permit" title="Building permit" href="/permit" actionLabel="Start" category="Housing" icon={<i />} variant="featured" headingLevel={2} />);
    expect(container.querySelector('article')!.className).toBe('hw-card hw-card-action hw-service-card'); expect(container.querySelector('article')!.dataset.variant).toBe('featured');
    expect(markup(container.querySelector('.hw-service-card-icon')!.outerHTML)).toBe(markup('<div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><i></i></div>'));
    expect(markup(container.querySelector('h2')!.outerHTML)).toBe(markup('<h2 id="permit-title" class="hw-card-title">Building permit</h2>'));
    expect(markup(container.querySelector('footer')!.innerHTML)).toBe(markup('<a class="hw-link hw-card-link" id="permit-action" href="/permit" aria-labelledby="permit-action permit-title">Start</a>'));
    await render(<ServiceCard title="Building permit" href="/permit" action={<a href="/permit">Start</a>} />); expect(container.querySelector('.hw-card-action, .hw-card-link')).toBeNull(); expect(container.querySelector('article')!.hasAttribute('data-variant')).toBe(false);
    await render(<ServiceCard title="Building permit" href="/permit" actionLabel="Start" disabled />); expect([container.querySelector('a')!.getAttribute('aria-disabled'), container.querySelector('article')!.dataset.disabled]).toEqual(['true', 'true']);
  });
});

it('[card-ssr] renders on the server and hydrates without a mismatch; a closed part is hidden before the script runs', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {}), recovered = vi.fn();
  const page = <StrictMode>
    <Card title="Building permit" media={<CardMedia ratio="16/9">{picture}</CardMedia>} details="200 SAR" expandLabel="Show" collapseLabel="Hide">Text</Card>
    <CardRoot><CardTitle>Building permit</CardTitle><CardLink href="/permit">Start</CardLink></CardRoot><ServiceCard title="Housing" href="/housing" actionLabel="Open" />
  </StrictMode>;
  const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(page);
  const region = container.querySelector('.hw-card-details')!, link = container.querySelector('.hw-card-link')!; expect(region.hasAttribute('hidden')).toBe(true);
  expect(link.getAttribute('aria-labelledby')!.split(' ').map(id => container.querySelector(`[id="${id}"]`)!.textContent)).toEqual(['Start', 'Building permit']);
  await act(async () => { roots.push(hydrateRoot(container, page, { onRecoverableError: recovered })); });
  expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(container.querySelector('.hw-card-details')).toBe(region);
  expect(region.getAttribute('hidden')).toBe('until-found'); expect(link.closest('article')!.className).toBe('hw-card hw-card-action');
  await act(async () => { container.querySelector('button')!.click(); }); expect(region.hasAttribute('hidden')).toBe(false);
});
