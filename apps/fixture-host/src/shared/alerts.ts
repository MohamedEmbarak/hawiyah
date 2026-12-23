// The messages of the alert cases: one list of data that each adapter draws with its own Alert, Button, Link and Badge. The
// application of the case takes a message away when the reader closes it or uses its action, at once or when its server has
// answered, and says for some of them where the focus goes then.
import { NgTemplateOutlet } from '@angular/common';
import { Component, Input, signal, type OnInit } from '@angular/core';
import { toneIcons, type IconName } from '@hawiyah/core';
import { HwAlertComponent, HwBadgeComponent, HwButtonDirective, HwLinkDirective } from '@hawiyah/angular';
import { Alert, Badge, Button, Link } from '@hawiyah/react';
import { createAlert } from '@hawiyah/vanilla';
import { Alert as VueAlert, Badge as VueBadge, Button as VueButton, Link as VueLink } from '@hawiyah/vue';
import { Fragment, useState, type ReactNode } from 'react';
import { defineComponent, h as vh, ref, type PropType, type VNodeChild } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type Adapter, type FixtureCase, type FixtureContext, type Teardown } from '../host';
import { recorder } from './requests';

/** A piece of a sentence: words, a badge, a link or a number that keeps its direction. */
export interface Part { text?: string; badge?: string; link?: string; href?: string; number?: string }
export interface Message {
  id: string;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  variant?: 'outline' | 'minimal';
  size?: 'sm';
  placement?: 'page';
  title?: string;
  /** A title with parts, in the place of `title`. */
  parts?: readonly Part[];
  headingLevel?: 2 | 3;
  icon?: IconName | false;
  toneLabel?: string;
  text?: readonly Part[];
  actions?: readonly Part[];
  /** Name of the close button. */
  close?: string;
  /** Takes the message away after a press, at once or after 400 ms. */
  leaves?: 'at once' | 'later';
  /** Selector of what takes the focus when the message has gone. */
  finalFocus?: string;
}

const LATER = 400;
const wait = (message: Message, leave: () => void) => { if (message.leaves === 'later') setTimeout(leave, LATER); else if (message.leaves) leave(); };
const target = ({ finalFocus }: Message) => finalFocus ? () => document.querySelector<HTMLElement>(finalFocus) : undefined;
/** Ids differ between the adapters, which stand on one page. */
const named = (messages: readonly Message[], adapter: Adapter): Message[] => messages.map((message) => ({ ...message, id: `${adapter}-${message.id}`, finalFocus: message.finalFocus?.replace('#', `#${adapter}-`) }));

const inline = (parts: readonly Part[] = []) => parts.map((part) => part.badge ? `<span class="hw-badge" data-tone="info">${part.badge}</span>` : part.link ? `<a class="hw-link" href="${part.href}">${part.link}</a>` : part.number ? `<bdi>${part.number}</bdi>` : part.text).join('');
const button = (label: string, more = '') => `<button type="button" class="hw-button" data-variant="secondary" data-size="sm"${more}>${label}</button>`;
function markup(message: Message): string {
  const { id, tone, variant, size, placement, title, parts, headingLevel, icon, toneLabel, text, actions, close, finalFocus } = message, name = title ?? inline(parts), page = placement === 'page';
  const Title = headingLevel ? `h${headingLevel}` : page ? 'h2' : 'p', role = page ? (name ? ` role="region" aria-labelledby="${id}-title"` : '') : ` role="${tone === 'danger' ? 'alert' : 'status'}"`;
  const data = `${variant ? ` data-variant="${variant}"` : ''}${size ? ` data-size="${size}"` : ''}${page ? ' data-placement="page"' : ''}`, hook = close || finalFocus ? ` data-hw="alert"${finalFocus ? ` data-hw-final-focus="${finalFocus}"` : ''}` : '';
  return `<div class="hw-alert" id="${id}" data-tone="${tone}"${data}${role}${hook}>${icon === false ? '' : `<span class="hw-icon hw-alert-icon" data-icon="${icon ?? toneIcons[tone]}" aria-hidden="true"></span>`}<div class="hw-alert-content"><div class="hw-alert-text">${toneLabel ? `<span class="hw-sr-only">${toneLabel} </span>` : ''}${name ? `<${Title} class="hw-alert-title" id="${id}-title">${name}</${Title}>` : ''}${text ? name ? `<p>${inline(text)}</p>` : inline(text) : ''}</div>${actions ? `<div class="hw-alert-actions">${actions.map((part) => part.link ? inline([part]) : button(part.text!)).join('')}</div>` : ''}</div>${close ? `<button type="button" class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" aria-label="${close}" data-hw-dismiss><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>` : ''}</div>`;
}
/** Connects the messages of the markup. A press on a button takes its message away, as the list of data says. */
function connect(root: HTMLElement, messages: readonly Message[], log?: (entry: unknown) => void): () => void {
  const ends = messages.filter(({ close, finalFocus }) => close || finalFocus).map((message) => {
    const alert = root.querySelector<HTMLElement>(`#${message.id}`)!, controller = createAlert(alert, { onDismiss: () => { log?.({ dismissed: message.id.replace(/^\w+-/, '') }); leave(); } });
    const leave = () => wait(message, () => { controller.destroy(); alert.remove(); });
    for (const action of alert.querySelectorAll('.hw-alert-actions button')) action.addEventListener('click', leave);
    return () => controller.destroy();
  });
  return () => ends.forEach((end) => end());
}

const reactParts = (parts: readonly Part[] = []): ReactNode => h(Fragment, null, ...parts.map((part) => part.badge ? h(Badge, { tone: 'info' }, part.badge) : part.link ? h(Link, { href: part.href }, part.link) : part.number ? h('bdi', null, part.number) : part.text));
/** The messages of one list, drawn by React. */
function ReactAlerts({ messages, log }: { messages: readonly Message[]; log?: (entry: unknown) => void }) {
  const [gone, setGone] = useState<readonly string[]>([]);
  return h(Fragment, null, ...messages.filter(({ id }) => !gone.includes(id)).map((message) => {
    const { title, parts, text, actions, close, leaves: _, finalFocus: __, ...more } = message, name = title ?? (parts && reactParts(parts)), leave = () => wait(message, () => setGone((ids) => [...ids, message.id]));
    return h(Alert, {
      ...more, key: message.id, title: name, finalFocus: target(message), closeLabel: close, onDismiss: close ? () => { log?.({ dismissed: message.id.replace(/^\w+-/, '') }); leave(); } : undefined,
      actions: actions && h(Fragment, null, ...actions.map((part) => part.link ? reactParts([part]) : h(Button, { variant: 'secondary', size: 'sm', onClick: leave }, part.text))),
    }, text && (name ? h('p', null, reactParts(text)) : reactParts(text)));
  }));
}

const vueParts = (parts: readonly Part[] = []): VNodeChild[] => parts.map((part) => part.badge ? vh(VueBadge, { tone: 'info' }, () => part.badge) : part.link ? vh(VueLink, { href: part.href }, () => part.link) : part.number ? vh('bdi', part.number) : part.text);
/** The messages of one list, drawn by Vue. */
const VueAlerts = defineComponent({
  props: { messages: { type: Array as PropType<readonly Message[]>, required: true }, log: Function as PropType<(entry: unknown) => void> },
  setup: ({ messages, log }) => {
    const gone = ref<readonly string[]>([]);
    return () => messages.filter(({ id }) => !gone.value.includes(id)).map((message) => {
      const { parts, text, actions, close, leaves: _, finalFocus: __, ...more } = message, leave = () => wait(message, () => { gone.value = [...gone.value, message.id]; });
      return vh(VueAlert, { ...more, key: message.id, finalFocus: target(message), closeLabel: close, onDismiss: close ? () => { log?.({ dismissed: message.id.replace(/^\w+-/, '') }); leave(); } : undefined }, {
        ...parts && { title: () => vueParts(parts) },
        default: () => text && (message.title || parts ? vh('p', vueParts(text)) : vueParts(text)),
        ...actions && { actions: () => actions.map((part) => part.link ? vueParts([part]) : vh(VueButton, { variant: 'secondary', size: 'sm', onClick: leave }, () => part.text)) },
      });
    });
  },
});

/** The messages of one list, drawn by Angular. */
@Component({
  selector: 'fixture-alerts', standalone: true, imports: [HwAlertComponent, HwBadgeComponent, HwButtonDirective, HwLinkDirective, NgTemplateOutlet],
  styles: ':host { display: contents }',
  template: `<ng-template #inline let-parts>@for (part of parts; track $index) {@if (part.badge) {<hw-badge tone="info">{{ part.badge }}</hw-badge>} @else if (part.link) {<a hwLink [href]="part.href">{{ part.link }}</a>} @else if (part.number) {<bdi>{{ part.number }}</bdi>} @else {{{ part.text }}}}</ng-template>
    <ng-template #body let-message>@if (message.text; as text) {@if (message.title || message.parts) {<p><ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: text }" /></p>} @else {<ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: text }" />}}</ng-template>
    <ng-template #actions let-message>@for (part of message.actions; track $index) {@if (part.link) {<a hwLink [href]="part.href">{{ part.link }}</a>} @else {<button hwButton variant="secondary" size="sm" (click)="leave(message)">{{ part.text }}</button>}}</ng-template>
    @for (message of shown(); track message.id) {
      @if (message.close) {
        <hw-alert [id]="message.id" [tone]="message.tone" [variant]="message.variant" [size]="message.size" [placement]="message.placement" [title]="message.title ?? ''" [headingLevel]="message.headingLevel" [icon]="message.icon" [toneLabel]="message.toneLabel ?? ''" [finalFocus]="target(message)" [closeLabel]="message.close" (dismissed)="dismiss(message)"><ng-container ngProjectAs="[hwAlertTitle]"><ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: message.parts }" /></ng-container><ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: message }" />@if (message.actions) {<div hwAlertActions><ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: message }" /></div>}</hw-alert>
      } @else {
        <hw-alert [id]="message.id" [tone]="message.tone" [variant]="message.variant" [size]="message.size" [placement]="message.placement" [title]="message.title ?? ''" [headingLevel]="message.headingLevel" [icon]="message.icon" [toneLabel]="message.toneLabel ?? ''" [finalFocus]="target(message)"><ng-container ngProjectAs="[hwAlertTitle]"><ng-container [ngTemplateOutlet]="inline" [ngTemplateOutletContext]="{ $implicit: message.parts }" /></ng-container><ng-container [ngTemplateOutlet]="body" [ngTemplateOutletContext]="{ $implicit: message }" />@if (message.actions) {<div hwAlertActions><ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{ $implicit: message }" /></div>}</hw-alert>
      }
    }`,
})
class AngularAlerts implements OnInit {
  @Input() messages: readonly Message[] = [];
  @Input() log?: (entry: unknown) => void;
  readonly shown = signal<readonly Message[]>([]);
  readonly target = target;
  ngOnInit() { this.shown.set(this.messages); }
  leave(message: Message) { wait(message, () => this.shown.update((messages) => messages.filter(({ id }) => id !== message.id))); }
  dismiss(message: Message) { this.log?.({ dismissed: message.id.replace(/^\w+-/, '') }); this.leave(message); }
}

/** A case whose page is plain markup, the same for each adapter, around the messages: `page` draws it with one empty
 * element [data-messages="name"] for each list. `own` makes an id of the page that belongs to one adapter. */
export function alertCase(content: (t: FixtureContext['t'], own: (id: string) => string) => { page: string; lists: Record<string, readonly Message[]> }): FixtureCase {
  const start = (mount: (place: HTMLElement, messages: Message[], log: (entry: unknown) => void) => Teardown | Promise<Teardown>) => async (root: HTMLElement, { t, adapter }: FixtureContext) => {
    const { page, lists } = content(t, (id) => `${adapter}-${id}`), log = recorder(root), ends: Teardown[] = [];
    html(root, page);
    for (const [name, messages] of Object.entries(lists)) ends.push(await mount(root.querySelector<HTMLElement>(`[data-messages="${name}"]`)!, named(messages, adapter), log));
    return () => ends.forEach((end) => end());
  };
  return {
    vanilla: start((place, messages, log) => { html(place, messages.map(markup).join('')); return connect(place, messages, log); }),
    react: start((place, messages, log) => mountReact(place, h(ReactAlerts, { messages, log }))),
    vue: start((place, messages, log) => mountVue(place, { render: () => vh(VueAlerts, { messages, log }) })),
    angular: start((place, messages, log) => {
      @Component({ selector: 'fixture-alert-list', standalone: true, imports: [AngularAlerts], styles: ':host { display: contents }', template: '<fixture-alerts [messages]="messages" [log]="log" />' })
      class List { readonly messages = messages; readonly log = log; }
      return mountAngular(place, List);
    }),
  };
}
