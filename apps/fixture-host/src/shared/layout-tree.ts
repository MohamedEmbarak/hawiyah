// One tree of layouts, dividers, the frame of a page and plain elements for the four adapters, so that a case about layouts
// says once what stands where.
// The vanilla rendering is authored markup: the class, the data attributes of the documentation for what is not the default and,
// in `style`, the custom properties of layoutStyles() and layoutItemStyles().
import { Component } from '@angular/core';
import * as angular from '@hawiyah/angular';
import { layoutItemStyles, layoutStyles, type AppShellSticky, type LayoutElement, type LayoutItemProps, type LayoutOwnProps, type LayoutProps } from '@hawiyah/core';
import * as react from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh, type VNode } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const classes = { Container: 'hw-container', Stack: 'hw-stack', Inline: 'hw-inline', Grid: 'hw-grid', GridItem: 'hw-grid-item', Columns: 'hw-columns', Sidebar: 'hw-sidebar', Center: 'hw-center', Spacer: 'hw-spacer', AspectRatio: 'hw-aspect-ratio', Section: 'hw-section', Divider: 'hw-divider', AppShell: 'hw-app-shell' } as const;
type LayoutName = keyof typeof classes;
type ShellProps = { mainId?: string; skipLabel?: string; sidebarLabel?: string; asideLabel?: string; sticky?: boolean | AppShellSticky };
type Props = LayoutProps & Omit<LayoutOwnProps, 'sticky'> & Omit<LayoutItemProps, keyof LayoutProps> & ShellProps & { as?: LayoutElement; label?: string; orientation?: 'vertical' };
/** The regions of a shell around its main one, each with one element in it. */
type Regions = Partial<Record<'header' | 'sidebar' | 'aside' | 'footer', TreeNode>>;
export interface TreeNode { layout?: LayoutName; tag: string; props: Props; attributes: Record<string, string>; children: (TreeNode | string)[]; regions?: Regions }
type Children = (TreeNode | string | false)[];

/** A layout. `part` names it for the test. */
export const layout = (name: LayoutName, part: string, props: Props = {}, children: Children = [], attributes: Record<string, string> = {}): TreeNode => ({
  layout: name, tag: props.as ?? ({ Section: 'section', Divider: 'hr' } as Partial<Record<LayoutName, string>>)[name] ?? 'div', props, attributes: { ...(part && { 'data-part': part }), ...attributes }, children: children.filter((child) => child !== false),
});
/** The frame of a page. The children are the content of its main region. */
export const shell = (part: string, props: Props, regions: Regions, children: Children): TreeNode => ({ ...layout('AppShell', part, props, children), regions });
/** A plain element. */
export const element = (tag: string, attributes: Record<string, string> = {}, ...children: Children): TreeNode => ({ tag, props: {}, attributes, children: children.filter((child) => child !== false) });

const attribute = (name: string, value: string) => ` ${name}="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`;
const unless = (usual: string, value: string | undefined) => value !== usual && value;
const text = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('{', '&#123;').replaceAll('}', '&#125;');

function markup(node: TreeNode | string): string {
  if (typeof node === 'string') return text(node);
  const { layout: name, tag, props, attributes, children } = node;
  const { size, dividers, template, sticky, side, collapseAt, fit, tone, hideBelow, hideFrom, queryContainer, label, orientation } = props;
  const written: Record<string, string | false | undefined> = !name ? attributes : {
    class: [classes[name], attributes['class']].filter(Boolean).join(' '), role: attributes['role'] ?? (tag === 'ul' || tag === 'ol' ? 'list' : undefined), 'aria-label': label, 'aria-hidden': name === 'Spacer' && 'true', 'aria-orientation': orientation,
    'data-size': unless('default', size), 'data-dividers': dividers && 'true', 'data-template': unless('equal', template), 'data-sticky': sticky === true ? 'true' : unless('none', sticky || undefined),
    'data-side': side, 'data-collapse-at': collapseAt, 'data-fit': unless('cover', fit), 'data-tone': unless('default', tone),
    'data-hw-hide-below': hideBelow, 'data-hw-hide-from': hideFrom,
    ...Object.fromEntries(Object.entries(attributes).filter(([key]) => key !== 'class')),
  };
  const styles = name && Object.entries(name === 'GridItem' ? layoutItemStyles(props) : layoutStyles(props)).map(([key, value]) => `${key}: ${value}`).join('; ');
  const opening = `${tag}${Object.entries(written).map(([key, value]) => typeof value === 'string' ? attribute(key, value) : '').join('')}${queryContainer ? ' data-hw-query-container' : ''}${styles ? attribute('style', styles) : ''}`;
  return ['input', 'img', 'hr'].includes(tag) ? `<${opening}>` : `<${opening}>${node.regions ? frame(node, node.regions) : children.map(markup).join('')}</${tag}>`;
}
function frame({ props: { mainId, skipLabel, sidebarLabel, asideLabel }, children }: TreeNode, regions: Regions): string {
  const region = (name: keyof Regions, tag: string, label?: string) => regions[name] ? `<${tag} class="hw-app-shell-${name}"${label ? attribute('aria-label', label) : ''}>${markup(regions[name])}</${tag}>` : '';
  return `<a class="hw-skip-link" data-hw="skip-link" href="#${mainId}">${skipLabel}</a>${region('header', 'div')}<div class="hw-app-shell-body">${region('sidebar', 'aside', sidebarLabel)}<main class="hw-app-shell-main" id="${mainId}" tabindex="-1">${children.map(markup).join('')}</main>${region('aside', 'aside', asideLabel)}</div>${region('footer', 'div')}`;
}
const reactNames: Record<string, string> = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', hidden: 'hidden' };
const inReact = (node: TreeNode | string, key?: number): ReturnType<typeof h> | string => typeof node === 'string' ? node
  : h((node.layout ? react[node.layout] : node.tag) as 'div', { key, ...node.props, ...Object.fromEntries(Object.entries(node.regions ?? {}).map(([name, region]) => [name, inReact(region)])), ...Object.fromEntries(Object.entries(node.attributes).map(([name, value]) => [reactNames[name] ?? name, name === 'hidden' ? true : name === 'tabindex' ? Number(value) : value])) } as object, ...node.children.map((child) => inReact(child)));
const inVue = (node: TreeNode | string): VNode | string => typeof node === 'string' ? node
  : node.layout ? vh(vue[node.layout] as typeof vue.Stack, { ...node.props, ...node.attributes } as object, { default: () => node.children.map(inVue), ...Object.fromEntries(Object.entries(node.regions ?? {}).map(([name, region]) => [name, () => [inVue(region)]])) }) : vh(node.tag, node.attributes, node.children.map(inVue));
/** The template of Angular. A layout is an element of its own, or an attribute on the element that `as` names. */
function template(node: TreeNode | string, values: unknown[]): string {
  if (typeof node === 'string') return text(node);
  const { layout: name, tag, props, attributes, children } = node;
  const own = Object.entries(attributes).map(([key, value]) => key === 'hidden' ? ' hidden' : attribute(key, value)).join('');
  if (!name) return ['input', 'img', 'hr'].includes(tag) ? `<${tag}${own}>` : `<${tag}${own}>${children.map((child) => template(child, values)).join('')}</${tag}>`;
  const inputs = Object.entries(props).filter(([key]) => key !== 'as').map(([key, value]) => ` [${key}]="values[${values.push(value) - 1}]"`).join('');
  const native = !['div', 'hr'].includes(tag), selector = classes[name];
  const regions = Object.entries(node.regions ?? {}).map(([region, child]) => template({ ...child, attributes: { [`hwShell${region[0]!.toUpperCase()}${region.slice(1)}`]: '', ...child.attributes } }, values)).join('');
  const inner = regions + children.map((child, index) => name === 'Sidebar' && index === 0 && typeof child !== 'string' ? template({ ...child, attributes: { hwSidebar: '', ...child.attributes } }, values) : template(child, values)).join('');
  return native ? `<${tag} ${name === 'Sidebar' ? 'hwSidebarLayout' : `hw${name}`}${own}${inputs}>${inner}</${tag}>` : `<${selector}${own}${inputs}>${inner}</${selector}>`;
}

/** The same tree in the four adapters. */
export function treeCase(tree: (context: FixtureContext) => TreeNode[]): FixtureCase {
  return {
    vanilla(root, context) { html(root, tree(context).map(markup).join('')); const end = enhance(root); return () => { end(); root.replaceChildren(); }; },
    react: (root, context) => mountReact(root, h(Fragment, null, ...tree(context).map((node) => inReact(node)))),
    vue: (root, context) => mountVue(root, { render: () => tree(context).map(inVue) }),
    angular(root, context) {
      const values: unknown[] = [];
      const source = tree(context).map((node) => template(node, values)).join('');
      class Page { readonly values = values; }
      Component({ selector: 'fixture-layout', template: source, imports: [angular.HwContainerComponent, angular.HwStackComponent, angular.HwInlineComponent, angular.HwGridComponent, angular.HwGridItemDirective, angular.HwColumnsComponent, angular.HwSidebarComponent, angular.HwCenterComponent, angular.HwSpacerComponent, angular.HwAspectRatioComponent, angular.HwSectionComponent, angular.HwDividerComponent, angular.HwAppShellComponent] })(Page);
      return mountAngular(root, Page);
    },
  };
}
