// badge: every tone in every style, badges with icons, and a long text with two icons in a narrow place.
import { Component } from '@angular/core';
import { HwBadgeComponent } from '@hawiyah/angular';
import { Badge } from '@hawiyah/react';
import { Badge as VueBadge } from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  tones: { neutral: t('Draft', 'مسودة'), primary: t('Digital', 'رقمية'), info: t('In review', 'قيد المراجعة'), success: t('Approved', 'مقبول'), warning: t('Expires soon', 'ينتهي قريبًا'), danger: t('Rejected', 'مرفوض') },
  verified: t('Verified', 'موثّق'), site: t('Opens the municipality site', 'يفتح موقع البلدية'), long: t('Approved with conditions by the municipality and the civil defence', 'مقبول بشروط من البلدية والدفاع المدني'),
});
const tones = ['neutral', 'primary', 'info', 'success', 'warning', 'danger'] as const, variants = ['soft', 'neutral', 'outline', 'inverted', 'ghost', 'dot'] as const;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), icon = (name: string) => `<span class="hw-icon" data-icon="${name}" aria-hidden="true"></span>`;
    html(root, `${variants.map((variant) => `<div class="hw-badges" data-look="${variant}">${tones.map((tone) => `<span class="hw-badge" data-tone="${tone}" data-variant="${variant}">${text.tones[tone]}</span>`).join('')}</div>`).join('')}
      <div class="hw-badges" data-look="icons"><span class="hw-badge" data-tone="success">${icon('checkmark-circle-02')}${text.verified}</span><span class="hw-badge" data-tone="primary" data-variant="outline">${text.site}${icon('link-square-02')}</span></div>
      <div style="inline-size:180px" data-look="long"><span class="hw-badge" data-tone="warning">${icon('alert-02')}${text.long}${icon('file-01')}</span></div>`);
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(root, h(Fragment, null,
      variants.map((variant) => h('div', { key: variant, className: 'hw-badges', 'data-look': variant }, tones.map((tone) => h(Badge, { key: tone, tone, variant }, text.tones[tone])))),
      h('div', { className: 'hw-badges', 'data-look': 'icons' }, h(Badge, { tone: 'success', icon: 'checkmark-circle-02' }, text.verified), h(Badge, { tone: 'primary', variant: 'outline', iconEnd: 'link-square-02' }, text.site)),
      h('div', { style: { inlineSize: 180 }, 'data-look': 'long' }, h(Badge, { tone: 'warning', icon: 'alert-02', iconEnd: 'file-01' }, text.long))));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(root, { render: () => [
      ...variants.map((variant) => vh('div', { key: variant, class: 'hw-badges', 'data-look': variant }, tones.map((tone) => vh(VueBadge, { key: tone, tone, variant }, { default: () => text.tones[tone] })))),
      vh('div', { class: 'hw-badges', 'data-look': 'icons' }, [vh(VueBadge, { tone: 'success', icon: 'checkmark-circle-02' }, { default: () => text.verified }), vh(VueBadge, { tone: 'primary', variant: 'outline', iconEnd: 'link-square-02' }, { default: () => text.site })]),
      vh('div', { style: { inlineSize: '180px' }, 'data-look': 'long' }, [vh(VueBadge, { tone: 'warning', icon: 'alert-02', iconEnd: 'file-01' }, { default: () => text.long })]),
    ] });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-badge',
      standalone: true,
      imports: [HwBadgeComponent],
      template: `@for (variant of variants; track variant) {<div class="hw-badges" [attr.data-look]="variant">@for (tone of tones; track tone) {<hw-badge [tone]="tone" [variant]="variant">{{ text.tones[tone] }}</hw-badge>}</div>}
        <div class="hw-badges" data-look="icons"><hw-badge tone="success" icon="checkmark-circle-02">{{ text.verified }}</hw-badge><hw-badge tone="primary" variant="outline" iconEnd="link-square-02">{{ text.site }}</hw-badge></div>
        <div style="inline-size:180px" data-look="long"><hw-badge tone="warning" icon="alert-02" iconEnd="file-01">{{ text.long }}</hw-badge></div>`,
    })
    class FixtureBadge {
      tones = tones; variants = variants; text = text;
    }
    return mountAngular(root, FixtureBadge);
  },
};

export default fixture;
