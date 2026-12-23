// Type fixture for react.layout.test.tsx. It is compiled, never run: a line under @ts-expect-error must be an error (an
// unused marker is itself an error), and every other line must compile.
import { createRef } from 'react';
import { AspectRatio, Center, Columns, Container, Grid, GridItem, Inline, Link, Section, Sidebar, Spacer, Stack } from '@hawiyah/react';
import type { GridItemProps, LayoutComponentProps, LayoutElement } from '@hawiyah/react';

const box = createRef<HTMLDivElement>(), list = createRef<HTMLUListElement>(), form = createRef<HTMLFormElement>(), region = createRef<HTMLElement>(), fields = createRef<HTMLFieldSetElement>();
export const accepted = <>
  <Stack ref={box} gap={4} rowGap={{ md: 6 }} direction={{ base: 'column', md: 'row' }} align={{ base: 'stretch', lg: 'center' }} justify={{ md: 'between' }} wrap={{ base: false, md: true }} onClick={event => event.currentTarget.align} />
  <Stack as="form" ref={form} noValidate action="/requests" onSubmit={event => event.currentTarget.elements} />
  <Grid as="ul" ref={list} columns={{ base: 1, md: 2 }} hideBelow="md" /><Grid as="ol" start={3} minItemWidth="12rem" /><Inline as="fieldset" ref={fields} disabled dividers />
  <Section ref={region} label="Summary" tone="brand" /><Section as="article" ref={region} /><Container as="main" ref={region} size="narrow" queryContainer />
  <GridItem span={{ base: 'full', md: 2 }} start={{ md: 3 }} ref={box} /><GridItem as="section" ref={region} aria-label="Cell" hideFrom="lg" />
  <Columns template="main-aside" sticky collapseAt="md" /><Sidebar side="end" collapseAt="lg" sidebarWidth="20rem" /><Center maxWidth="40rem" /><AspectRatio ratio={2} fit="contain" /><Spacer gap={8} ref={box} />
</>;
export const props: LayoutComponentProps = { gap: 2, id: 'a' }, ofForm: LayoutComponentProps<'form'> = { as: 'form', action: '/' }, item: GridItemProps<'nav'> = { as: 'nav', span: 2, 'aria-label': 'Parts' }, element: LayoutElement = 'dl';

// @ts-expect-error The ref of a list is no ref of a div.
export const reference = <Stack as="ul" ref={box} />;
// @ts-expect-error A list has no action.
export const attribute = <Stack as="ul" action="/requests" />;
// @ts-expect-error An inline element is no layout.
export const inline = <Stack as="span" />;
// @ts-expect-error A component is no element: the application puts the layout inside it.
export const component = <Stack as={Link} />;
// @ts-expect-error The order on the page is the order of the document.
export const reverse = <Stack direction="row-reverse" />;
// @ts-expect-error Only a Stack and an Inline have lines between their children.
export const lines = <Grid dividers />;
// @ts-expect-error A free space has no content.
export const content = <Spacer>text</Spacer>;
// @ts-expect-error A free space is no landmark.
export const landmark = <Spacer as="nav" />;
// @ts-expect-error A cell has no columns of its own: a grid stands inside it.
export const cell = <GridItem columns={2} />;
// @ts-expect-error The widths of the steps have names.
export const step = <Stack hideBelow="768px" />;
// @ts-expect-error A step that does not exist.
export const unknownStep = <Stack gap={{ base: 2, xxl: 4 }} />;
