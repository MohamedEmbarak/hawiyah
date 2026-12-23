// Type fixture for react.button.test.tsx. It is compiled, never run: every element marked with @ts-expect-error must be
// rejected by the compiler (an unused marker is itself an error), and every unmarked element must compile.
import { createElement, createRef } from 'react';
import { Button, ButtonGroup, Dialog, IconButton } from '../src/index.js';
import type { ButtonActionProps, ButtonLinkProps, ButtonProps } from '../src/index.js';

const button = createRef<HTMLButtonElement>(), anchor = createRef<HTMLAnchorElement>();
declare const address: string | undefined;
declare const pressed: boolean;
/** An application can extend each form, and pass on the props of both. */
interface SaveProps extends ButtonActionProps { draft: boolean }
interface OpenProps extends ButtonLinkProps { section: string }
export const Save = ({ draft, ...props }: SaveProps) => <Button {...props} variant={draft ? 'secondary' : 'primary'} />;
export const Open = ({ section, ...props }: OpenProps) => <Button {...props} data-section={section} />;
export const Either = (props: ButtonProps) => <Button {...props} />;

export const accepted = <>
  <Button ref={button} type="submit" form="request" name="step" value="2" loading loadingMessage="Sending" onClick={event => event.currentTarget.form?.reset()}>Send</Button>
  <Button ref={anchor} href="/requests" external externalLabel="opens in a new tab" hrefLang="ar" onClick={event => event.currentTarget.hash}>Requests</Button>
  <Button href={address}>Requests</Button>
  <Button icon="download-01" iconEnd="arrow-down-01" fullWidth="narrow" size="lg">Download</Button>
  <Button variant="outline-danger" disabled focusableWhenDisabled aria-describedby="why" onColor>Delete</Button>
  <Button pressed={pressed} onPressedChange={next => next.valueOf()}>Bold</Button>
  <IconButton ref={button} label="Search" icon="search-01" tooltipPlacement="bottom" badge="3" badgeLabel="3 filters" defaultPressed />
  <IconButton ref={anchor} label="Home" icon="home-01" href="/" tooltip={false} />
  <IconButton label="Own drawing"><svg /></IconButton>
  <ButtonGroup label="Actions" narrowLayout="stack" size="sm" disabled onColor><Button>One</Button></ButtonGroup>
  {createElement(Dialog, { title: 'Edit', closeLabel: 'Close', trigger: createElement<ButtonActionProps>(Button, null, 'Edit') })}
</>;

export const rejected = <>
  {/* @ts-expect-error a link does not load */}
  <Button href="/requests" loading>Requests</Button>
  {/* @ts-expect-error a link is not pressed */}
  <Button href="/requests" pressed>Requests</Button>
  {/* @ts-expect-error a link submits nothing */}
  <Button href="/requests" type="submit">Requests</Button>
  {/* @ts-expect-error the element of a link is an anchor */}
  <Button href="/requests" ref={button}>Requests</Button>
  {/* @ts-expect-error the element of a button is a button */}
  <Button ref={anchor}>Save</Button>
  {/* @ts-expect-error only a link opens a new tab */}
  <Button external externalLabel="opens in a new tab">Save</Button>
  {/* @ts-expect-error an icon alone needs a name */}
  <IconButton icon="search-01" />
  {/* @ts-expect-error no such variant */}
  <Button variant="tertiary">Save</Button>
  {/* @ts-expect-error a group has two layouts for a phone */}
  <ButtonGroup label="Actions" narrowLayout="column" />
</>;
