import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { attributesOf, markup, page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });

const icons = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('hw-icon')];

describe('hw-icon and hw-featured-icon', () => {
  it('[ICON-04] the host is the icon: hidden without a name, an image with one', () => {
    const { root } = page(`<hw-icon name="home-01" /><hw-icon [name]="'home-01'" [size]="'sm'" /><hw-icon [name]="'download-01'" [label]="'Download'" /><hw-icon [name]="'download-01'" [label]="' '" />`);
    const [plain, small, named, blank] = icons(root).map(attributesOf);
    // name is an input and leaves no attribute behind.
    expect(plain).toEqual({ class: 'hw-icon', 'data-icon': 'home-01', 'aria-hidden': 'true' });
    expect(small).toEqual({ class: 'hw-icon', 'data-icon': 'home-01', 'data-size': 'sm', 'aria-hidden': 'true' });
    expect(named).toEqual({ class: 'hw-icon', 'data-icon': 'download-01', role: 'img', 'aria-label': 'Download' });
    expect(blank).toEqual({ class: 'hw-icon', 'data-icon': 'download-01', 'aria-hidden': 'true' });
    for (const icon of icons(root)) expect(icon.childNodes).toHaveLength(0);
  });
  it('[ICON-04] a name that the application writes on the host makes the icon an image too, and wins over label', () => {
    const { root, update } = page(`<hw-icon name="download-01" [label]="label" aria-label="Get the file" /><hw-icon name="download-01" aria-labelledby="title" /><hw-icon name="download-01" [attr.aria-label]="own" />`, { label: '' as string | undefined, own: null as string | null });
    const [given, referred, bound] = icons(root) as [HTMLElement, HTMLElement, HTMLElement], state = (icon: HTMLElement) => ['role', 'aria-label', 'aria-hidden'].map(name => icon.getAttribute(name));
    expect(state(given)).toEqual(['img', 'Get the file', null]); expect(state(referred)).toEqual(['img', null, null]); expect(state(bound)).toEqual([null, null, 'true']);
    update({ label: 'Download', own: 'Get it' }); expect(state(given)).toEqual(['img', 'Get the file', null]); expect(state(bound)).toEqual(['img', 'Get it', null]);
    update({ label: undefined, own: null }); expect(state(given)).toEqual(['img', 'Get the file', null]); expect(state(bound)).toEqual([null, null, 'true']);
  });
  it('[ICON-04] label names the icon as long as the application binds no aria-label, and again when that one ends', () => {
    const { root, update } = page(`<hw-icon name="download-01" [label]="label" [attr.aria-label]="own" />`, { label: 'Download', own: null as string | null }), name = () => icons(root)[0]!.getAttribute('aria-label');
    expect(name()).toBe('Download'); update({ own: 'Get it' }); expect(name()).toBe('Get it'); update({ label: 'Save' }); expect(name()).toBe('Get it');
    update({ own: null }); expect(name()).toBe('Save'); update({ own: ' ' }); expect(name()).toBe('Save');
  });
  it('[ICON-05] the five arrows turn with the direction, unless directional is false; another icon turns when it is asked to', () => {
    const { root, update } = page(`<hw-icon [name]="name" [directional]="directional" />`, { name: 'arrow-left-01', directional: undefined as boolean | undefined });
    const turning = (name: string, directional?: boolean) => { update({ name, directional }); return icons(root)[0]!.getAttribute('data-directional'); };
    for (const name of ['arrow-left-01', 'arrow-left-02', 'arrow-right-01', 'arrow-right-02', 'arrow-up-right-01']) { expect(turning(name), name).toBe('true'); expect(turning(name, false), name).toBeNull(); }
    for (const name of ['arrow-down-01', 'home-01', 'own-arrow']) expect(turning(name), name).toBeNull();
    expect(turning('own-arrow', true)).toBe('true');
    const words = icons(page(`<hw-icon name="arrow-left-01" directional="false" /><hw-icon name="own-arrow" directional />`).root); expect(words.map(icon => icon.getAttribute('data-directional'))).toEqual([null, 'true']);
  });
  it('[ICON-04] takes the class, the attributes and the size of authored markup, and follows a new name', () => {
    const { root, update } = page(`<hw-icon [name]="name" [size]="size" id="own" class="own-artwork" data-x="1" data-size="2xl" style="color: red" />`, { name: 'own-icon', size: undefined as 'sm' | undefined }), icon = icons(root)[0]!;
    expect([icon.id, [...icon.classList].sort(), icon.style.color, icon.dataset.x, icon.dataset.size, icon.dataset.icon]).toEqual(['own', ['hw-icon', 'own-artwork'], 'red', '1', '2xl', 'own-icon']);
    // size wins while it has a value.
    update({ name: 'tick-02', size: 'sm' }); expect([icon.dataset.icon, icon.dataset.size]).toEqual(['tick-02', 'sm']);
    update({ size: undefined }); expect(icon.dataset.size).toBe('2xl');
  });
  it('[ICON-06] hw-featured-icon writes the recipe of the stylesheet on its host, and only what the application asks for', () => {
    const { root } = page(`<hw-featured-icon [icon]="'home-01'" [size]="'lg'" [tone]="'primary'" [iconStyle]="'light'" [shape]="'square'" /><hw-featured-icon [icon]="'arrow-right-01'" class="own" /><hw-featured-icon [icon]="'alert-02'" [tone]="'danger'" aria-label="Failed" />`);
    const tiles = [...root.querySelectorAll('hw-featured-icon')], recipe = (attributes: string, icon: string) => markup(`<hw-featured-icon ${attributes}><span class="hw-icon" ${icon}></span></hw-featured-icon>`);
    expect(markup(tiles[0]!)).toBe(recipe('class="hw-icon-background" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" data-shape="square" aria-hidden="true"', 'data-icon="home-01"'));
    expect(markup(tiles[1]!)).toBe(recipe('class="hw-icon-background own" data-variant="featured" aria-hidden="true"', 'data-icon="arrow-right-01" data-directional="true"'));
    expect(markup(tiles[2]!)).toBe(recipe('class="hw-icon-background" data-variant="featured" data-tone="danger" role="img" aria-label="Failed"', 'data-icon="alert-02"'));
  });
  it('[ICON-06] keeps the size, the tone, the style and the shape of authored markup while the input has no value', () => {
    const { root, update } = page(`<hw-featured-icon icon="alert-02" data-size="lg" data-tone="danger" data-style="dark" data-shape="square" [size]="size" [tone]="tone" />`, { size: undefined as 'sm' | undefined, tone: undefined as 'info' | undefined });
    const tile = root.querySelector<HTMLElement>('hw-featured-icon')!, look = () => ['size', 'tone', 'style', 'shape'].map(name => tile.dataset[name]);
    expect(look()).toEqual(['lg', 'danger', 'dark', 'square']); update({ size: 'sm', tone: 'info' }); expect(look()).toEqual(['sm', 'info', 'dark', 'square']);
    update({ size: undefined, tone: undefined }); expect(look()).toEqual(['lg', 'danger', 'dark', 'square']);
  });
  it('[ICON-05] the icon of a tile turns as hw-icon does', () => {
    const { root } = page(`<hw-featured-icon icon="arrow-right-01" /><hw-featured-icon icon="arrow-right-01" [directional]="false" /><hw-featured-icon icon="own-arrow" directional />`);
    expect([...root.querySelectorAll('.hw-icon')].map(icon => icon.getAttribute('data-directional'))).toEqual(['true', null, 'true']);
  });
  it('[ICON-03] stays silent in a unit test, which draws nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    page(`<hw-icon name="no-such-icon" /><hw-featured-icon icon="no-such-icon" />`); expect(warn).not.toHaveBeenCalled();
  });
});
