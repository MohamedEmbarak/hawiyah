// stat: a figure with every part beside and above its chart, in a wide, a narrow and a very narrow box and in one of its own
// width, and a row of figures whose trends have each direction and colour. The charts are drawn by the page.
import { Component } from '@angular/core';
import { HwStatComponent } from '@hawiyah/angular';
import { Stat } from '@hawiyah/react';
import { Stat as VueStat } from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

type Direction = 'up' | 'down' | 'none';
interface Figure { look: string; width?: number; fits?: boolean; chart?: number; placement?: 'end' | 'bottom'; help?: boolean; action?: boolean; icon?: 'file-01' }
interface Trend { look: string; label: string; value: string; unit?: string; unitPlacement?: 'start'; description?: string; trend?: string; trendDirection?: Direction; trendLabel?: string; trendTone?: 'success' | 'danger' }
const figures: Figure[] = [
  { look: 'wide', width: 560, chart: 40, help: true, action: true, icon: 'file-01' }, { look: 'narrow', width: 260, chart: 40, help: true, action: true, icon: 'file-01' },
  { look: 'tall', width: 560, chart: 200 }, { look: 'bottom', width: 560, chart: 40, placement: 'bottom', help: true, icon: 'file-01' }, { look: 'help', width: 260, help: true },
  { look: 'tile', width: 158, help: true, icon: 'file-01' }, { look: 'fit', fits: true, help: true, icon: 'file-01' },
];
const texts = (t: FixtureContext['t']) => {
  const up = t('Up:', 'ارتفاع:'), down = t('Down:', 'انخفاض:');
  return {
    figure: {
      label: t('Requests that wait for a decision of the municipality', 'طلبات بانتظار قرار البلدية'), value: '1,240', unit: t('requests', 'طلب'), description: t('Since the start of January', 'منذ بداية يناير'),
      trend: t('12% more than in the same months of last year', '12٪ أكثر من الأشهر نفسها من العام الماضي'), trendDirection: 'up', trendLabel: up, trendTone: 'danger',
    } as const,
    chartLabel: t('Requests rose from 200 in January to 1,240 in June', 'ارتفعت الطلبات من 200 في يناير إلى 1,240 في يونيو'), help: t('What counts as a request', 'ما الذي يُحسب طلبًا'), all: t('All requests', 'كل الطلبات'),
    row: [
      { look: 'time', label: t('Average time', 'متوسط المدة'), value: '4', unit: t('days', 'أيام'), trend: t('1 day', 'يوم واحد'), trendDirection: 'down', trendLabel: down, trendTone: 'success' },
      { look: 'complaints', label: t('Complaints', 'الشكاوى'), value: '38', trend: '9%', trendDirection: 'up', trendLabel: up, trendTone: 'danger' },
      { look: 'visits', label: t('Visits', 'الزيارات'), value: '12,400', description: t('In all branches', 'في جميع الفروع'), trend: '3%', trendDirection: 'up', trendLabel: up },
      { look: 'same', label: t('Branches', 'الفروع'), value: '14', trend: t('No change', 'لا تغيير'), trendDirection: 'none' },
      { look: 'fee', label: t('Fee', 'الرسوم'), value: '120', unit: t('SAR', 'ريال'), unitPlacement: 'start' },
      { look: 'plain', label: t('Offices', 'المكاتب'), value: '9' },
    ] satisfies Trend[] as Trend[],
  };
};
const box = ({ width, fits }: Figure) => fits ? 'inline-size:fit-content' : `max-inline-size:${width}px`, wide = ({ placement }: Figure) => placement ? 480 : 220;
const line = (height: number) => `M2 ${height - 4} L70 ${height * 0.6} L140 ${height * 0.7} L218 4`;
const row = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:16px';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { figure, chartLabel, help, all, row: trends } = texts(t);
    const value = ({ value, unit, unitPlacement }: Partial<Trend>) => { const own = unit ? `<bdi>${value}</bdi>` : value!, of = `<span class="hw-stat-unit">${unit}</span>`; return `<strong class="hw-stat-value">${!unit ? own : unitPlacement ? `${of} ${own}` : `${own} ${of}`}</strong>`; };
    const trend = ({ trend, trendDirection, trendLabel, trendTone }: Partial<Trend>) => trend ? `<span class="hw-stat-trend"${trendTone ? ` data-tone="${trendTone}"` : ''} data-direction="${trendDirection}">${trendDirection === 'none' ? '' : `<span class="hw-icon" data-icon="arrow-${trendDirection}-02" aria-hidden="true"></span><span class="hw-sr-only">${trendLabel} </span>`}${trend}</span>` : '';
    const drawn = ({ chart, placement }: Figure) => chart ? `<div class="hw-stat-chart"${placement ? ` data-placement="${placement}"` : ''} role="img" aria-label="${chartLabel}"><svg width="${wide({ look: '', placement })}" height="${chart}" viewBox="0 0 220 ${chart}" fill="none" stroke="currentColor" stroke-width="2"><path d="${line(chart)}"/></svg></div>` : '';
    const question = `<button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="sm" aria-label="${help}"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></button>`;
    html(root, `${figures.map((of) => `<div data-look="${of.look}" style="${box(of)};margin-block-end:16px"><div class="hw-stat">${of.icon ? `<span class="hw-icon-background" data-variant="featured" data-size="sm" data-tone="primary" aria-hidden="true"><span class="hw-icon" data-icon="${of.icon}"></span></span>` : ''}<span class="hw-stat-label">${figure.label}</span>${of.help ? `<span class="hw-stat-label-end">${question}</span>` : ''}${value(figure)}<p class="hw-stat-description">${figure.description}</p>${trend(figure)}${drawn(of)}${of.action ? `<div class="hw-stat-actions"><a class="hw-link" href="#requests">${all}</a></div>` : ''}</div></div>`).join('')}
      <div data-look="row" style="${row}">${trends.map((of) => `<div class="hw-stat" id="vanilla-${of.look}"><span class="hw-stat-label">${of.label}</span>${value(of)}${of.description ? `<p class="hw-stat-description">${of.description}</p>` : ''}${trend(of)}</div>`).join('')}</div>`);
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const { figure, chartLabel, help, all, row: trends } = texts(t);
    const drawn = (of: Figure) => of.chart && h('svg', { width: wide(of), height: of.chart, viewBox: `0 0 220 ${of.chart}`, fill: 'none', stroke: 'currentColor', strokeWidth: 2 }, h('path', { d: line(of.chart) }));
    const question = h('button', { type: 'button', className: 'hw-button hw-icon-button', 'data-variant': 'ghost', 'data-size': 'sm', 'aria-label': help }, h('span', { className: 'hw-icon', 'data-icon': 'information-circle', 'aria-hidden': true }));
    return mountReact(root, h(Fragment, null,
      figures.map((of) => h('div', { key: of.look, 'data-look': of.look, style: { maxInlineSize: of.width, inlineSize: of.fits ? 'fit-content' : undefined, marginBlockEnd: 16 } }, h(Stat, { ...figure, icon: of.icon, labelEnd: of.help && question, chart: drawn(of), chartLabel, chartPlacement: of.placement, actions: of.action && h('a', { className: 'hw-link', href: '#requests' }, all) }))),
      h('div', { 'data-look': 'row', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,9rem),1fr))', gap: 16 } }, trends.map(({ look, ...of }) => h(Stat, { key: look, id: `react-${look}`, ...of })))));
  },
  vue(root, { t }) {
    const { figure, chartLabel, help, all, row: trends } = texts(t);
    const drawn = (of: Figure) => vh('svg', { width: wide(of), height: of.chart, viewBox: `0 0 220 ${of.chart}`, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [vh('path', { d: line(of.chart!) })]);
    const question = () => vh('button', { type: 'button', class: 'hw-button hw-icon-button', 'data-variant': 'ghost', 'data-size': 'sm', 'aria-label': help }, [vh('span', { class: 'hw-icon', 'data-icon': 'information-circle', 'aria-hidden': 'true' })]);
    return mountVue(root, { render: () => [
      ...figures.map((of) => vh('div', { key: of.look, 'data-look': of.look, style: `${box(of)};margin-block-end:16px` }, [vh(VueStat, { ...figure, icon: of.icon, chartLabel, chartPlacement: of.placement }, {
        ...(of.help && { 'label-end': question }), ...(of.chart && { chart: () => drawn(of) }), ...(of.action && { actions: () => vh('a', { class: 'hw-link', href: '#requests' }, all) }),
      })])),
      vh('div', { 'data-look': 'row', style: row }, trends.map(({ look, ...of }) => vh(VueStat, { key: look, id: `vue-${look}`, ...of }))),
    ] });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-stat',
      standalone: true,
      imports: [HwStatComponent],
      template: `@for (of of figures; track of.look) {<div [attr.data-look]="of.look" style="margin-block-end:16px" [style.max-inline-size.px]="of.width" [style.inline-size]="of.fits ? 'fit-content' : null"><hw-stat [label]="text.figure.label" [icon]="of.icon" [value]="text.figure.value" [unit]="text.figure.unit" [description]="text.figure.description" [trend]="text.figure.trend" trendDirection="up" [trendLabel]="text.figure.trendLabel" trendTone="danger" [chartLabel]="text.chartLabel" [chartPlacement]="of.placement">
          @if (of.help) {<button hwStatLabelEnd type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="sm" [attr.aria-label]="text.help"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></button>}
          @if (of.chart) {<svg hwStatChart [attr.width]="wide(of)" [attr.height]="of.chart" [attr.viewBox]="'0 0 220 ' + of.chart" fill="none" stroke="currentColor" stroke-width="2"><path [attr.d]="line(of.chart)"/></svg>}
          @if (of.action) {<a hwStatActions class="hw-link" href="#requests">{{ text.all }}</a>}
        </hw-stat></div>}<div data-look="row" style="${row}">@for (of of text.row; track of.look) {<hw-stat [id]="'angular-' + of.look" [label]="of.label" [value]="of.value" [unit]="of.unit ?? ''" [unitPlacement]="of.unitPlacement ?? 'end'" [description]="of.description ?? ''" [trend]="of.trend ?? ''" [trendDirection]="of.trendDirection" [trendLabel]="of.trendLabel ?? ''" [trendTone]="of.trendTone" />}</div>`,
    })
    class FixtureStat {
      text = text; figures = figures; wide = wide; line = line;
    }
    return mountAngular(root, FixtureStat);
  },
};

export default fixture;
