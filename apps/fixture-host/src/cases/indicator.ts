// indicator: counts and dots on people, on a button and on a link, in the four corners, and alone in a heading and a line.
import { Component } from '@angular/core';
import { HwAvatarComponent, HwIndicatorComponent } from '@hawiyah/angular';
import { Avatar, Indicator } from '@hawiyah/react';
import { Avatar as VueAvatar, Indicator as VueIndicator } from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

type Tone = 'danger' | 'primary' | 'neutral' | 'success' | 'warning' | 'info';
interface Mark { look: string; count?: number; max?: number; showZero?: boolean; content?: string; dot?: boolean; tone?: Tone; placement?: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start'; anchor?: 'circle'; label?: string }
const texts = (t: FixtureContext['t']) => ({
  person: t('Sara Alharbi', 'سارة الحربي'), initials: t('SA', 'س ح'), messages: t('Messages, 3 new', 'الرسائل، 3 جديدة'),
  heading: t('Requests', 'الطلبات'), line: t('Waiting for you', 'بانتظارك'),
  people: [
    { look: 'count', count: 3, anchor: 'circle', label: t('3 open requests', '3 طلبات مفتوحة') },
    { look: 'many', count: 240, anchor: 'circle', label: t('More than 99 open requests', 'أكثر من 99 طلبًا مفتوحًا') },
    { look: 'dot', dot: true, tone: 'success', anchor: 'circle', placement: 'bottom-end', label: t('Online', 'متصلة') },
    { look: 'none', count: 0, anchor: 'circle', label: t('No open requests', 'لا توجد طلبات مفتوحة') },
    { look: 'zero', count: 0, showZero: true, anchor: 'circle', tone: 'neutral', label: t('No open requests', 'لا توجد طلبات مفتوحة') },
    ...(['top-start', 'bottom-start', 'bottom-end'] as const).map((placement) => ({ look: placement, count: 3, placement, tone: 'info' as const, label: t('3 open requests', '3 طلبات مفتوحة') })),
  ] satisfies Mark[] as Mark[],
  alone: { count: 12, tone: 'primary' } satisfies Partial<Mark>, words: { count: 5, max: 4, tone: 'warning', label: t('5 requests', '5 طلبات') } satisfies Partial<Mark>, word: { content: t('New', 'جديد'), tone: 'success' } satisfies Partial<Mark>,
});
/** What core getIndicatorText returns, written out: the authored markup of a page holds the text. */
const shown = ({ count, max = 99, showZero, content }: Partial<Mark>) => content ?? (count! > max ? `${max}+` : count || showZero ? String(count) : '');

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { person, initials, messages, heading, line, people, alone, words, word } = texts(t);
    const inner = (mark: Partial<Mark>, single = false) => {
      const { dot, tone = 'danger', label } = mark, text = shown(mark), quiet = single && !label ? '' : ' aria-hidden="true"';
      return dot ? `<span class="hw-indicator-mark" data-dot data-tone="${tone}" aria-hidden="true"></span><span class="hw-sr-only">${label}</span>` : text ? `<span class="hw-indicator-mark hw-badge" data-tone="${tone}" data-size="sm"${quiet}>${text}</span>${label ? `<span class="hw-sr-only">${label}</span>` : ''}` : '';
    };
    const single = (mark: Partial<Mark>) => `<span class="hw-indicator" data-inline>${inner(mark, true)}</span>`;
    html(root, `<div style="display:flex;flex-wrap:wrap;gap:24px">${people.map((mark) => `<div data-look="${mark.look}"><span class="hw-indicator" data-placement="${mark.placement ?? 'top-end'}"${mark.anchor ? ` data-anchor="${mark.anchor}"` : ''}><span class="hw-avatar" role="img" aria-label="${person}"><span aria-hidden="true">${initials}</span></span>${inner(mark)}</span></div>`).join('')}
      <div data-look="button"><span class="hw-indicator" data-placement="top-end"><button type="button" class="hw-button hw-icon-button" data-variant="outline" data-size="md" aria-label="${messages}"><span class="hw-icon" data-icon="message-01" aria-hidden="true"></span></button>${inner({ count: 3 })}</span></div></div>
      <h3 data-look="heading">${heading} ${single(alone)}</h3><p data-look="line">${line} ${single(words)} ${single(word)}<span data-look="empty">${single({ count: 0 })}</span></p>`);
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const { person, initials, messages, heading, line, people, alone, words, word } = texts(t);
    return mountReact(root, h(Fragment, null, h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 24 } },
      people.map(({ look, ...mark }) => h('div', { key: look, 'data-look': look }, h(Indicator, mark, h(Avatar, { name: person, initials })))),
      h('div', { 'data-look': 'button' }, h(Indicator, { count: 3 }, h('button', { type: 'button', className: 'hw-button hw-icon-button', 'data-variant': 'outline', 'data-size': 'md', 'aria-label': messages }, h('span', { className: 'hw-icon', 'data-icon': 'message-01', 'aria-hidden': true }))))),
    h('h3', { 'data-look': 'heading' }, heading, ' ', h(Indicator, alone)),
    h('p', { 'data-look': 'line' }, line, ' ', h(Indicator, words), ' ', h(Indicator, word), h('span', { 'data-look': 'empty' }, h(Indicator, { count: 0 })))));
  },
  vue(root, { t }) {
    const { person, initials, messages, heading, line, people, alone, words, word } = texts(t);
    return mountVue(root, { render: () => [
      vh('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '24px' } }, [
        ...people.map(({ look, ...mark }) => vh('div', { key: look, 'data-look': look }, [vh(VueIndicator, mark, { default: () => vh(VueAvatar, { name: person, initials }) })])),
        vh('div', { 'data-look': 'button' }, [vh(VueIndicator, { count: 3 }, { default: () => vh('button', { type: 'button', class: 'hw-button hw-icon-button', 'data-variant': 'outline', 'data-size': 'md', 'aria-label': messages }, [vh('span', { class: 'hw-icon', 'data-icon': 'message-01', 'aria-hidden': 'true' })]) })]),
      ]),
      vh('h3', { 'data-look': 'heading' }, [heading, ' ', vh(VueIndicator, alone)]),
      vh('p', { 'data-look': 'line' }, [line, ' ', vh(VueIndicator, words), ' ', vh(VueIndicator, word), vh('span', { 'data-look': 'empty' }, [vh(VueIndicator, { count: 0 })])]),
    ] });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-indicator',
      standalone: true,
      imports: [HwAvatarComponent, HwIndicatorComponent],
      template: `<div style="display:flex;flex-wrap:wrap;gap:24px">@for (mark of text.people; track mark.look) {<div [attr.data-look]="mark.look"><hw-indicator [count]="mark.count" [max]="mark.max ?? 99" [showZero]="mark.showZero" [dot]="mark.dot" [tone]="mark.tone ?? 'danger'" [placement]="mark.placement ?? 'top-end'" [anchor]="mark.anchor" [label]="mark.label ?? ''"><hw-avatar [name]="text.person" [initials]="text.initials" /></hw-indicator></div>}<div data-look="button"><hw-indicator [count]="3"><button type="button" class="hw-button hw-icon-button" data-variant="outline" data-size="md" [attr.aria-label]="text.messages"><span class="hw-icon" data-icon="message-01" aria-hidden="true"></span></button></hw-indicator></div></div>
        <h3 data-look="heading">{{ text.heading }} <hw-indicator [count]="text.alone.count" tone="primary" /></h3><p data-look="line">{{ text.line }} <hw-indicator [count]="text.words.count" [max]="text.words.max" tone="warning" [label]="text.words.label" /> <hw-indicator [content]="text.word.content" tone="success" /><span data-look="empty"><hw-indicator [count]="0" /></span></p>`,
    })
    class FixtureIndicator {
      text = text;
    }
    return mountAngular(root, FixtureIndicator);
  },
};

export default fixture;
