// busy-motion: what says "busy". A Spinner, a Button that waits with its text alone and one with an icon; beside them what
// also moves while something loads: a Skeleton and a Progress without a value. The same ring in the other theme, whose turn
// is shorter, and a Spinner and a Button in a part of the page where the application switches the motion off.
import { Component } from '@angular/core';
import { HwButtonComponent, HwIconComponent, HwProgressComponent, HwSkeletonComponent, HwSpinnerComponent } from '@hawiyah/angular';
import { Button, Icon, Progress, Skeleton, Spinner } from '@hawiyah/react';
import { Button as VueButton, Icon as VueIcon, Progress as VueProgress, Skeleton as VueSkeleton, Spinner as VueSpinner } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({ loading: t('Loading requests', 'جارٍ تحميل الطلبات'), send: t('Send', 'إرسال'), download: t('Download', 'تنزيل'), upload: t('Uploading the licence', 'جارٍ رفع الرخصة'), wait: t('Please wait', 'يرجى الانتظار') });
const width = 'inline-size: 8rem';

export default {
  vanilla: (root, { t }) => {
    const text = texts(t), spinner = `<span class="hw-spinner" role="status"><span class="hw-sr-only">${text.loading}</span></span>`, button = `<button class="hw-button" type="button" data-variant="primary" aria-disabled="true" aria-busy="true">${text.send}</button>`;
    html(root, `<div class="fixture-row">
      <div data-look="spinner">${spinner}</div>
      <div data-look="button">${button}</div>
      <div data-look="icon"><button class="hw-button" type="button" data-variant="secondary" aria-disabled="true" aria-busy="true"><span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>${text.download}</button></div>
      <div data-look="skeleton" style="${width}"><span class="hw-skeleton" aria-hidden="true" data-variant="text"></span></div>
      <div data-look="progress" style="${width}"><progress class="hw-progress" max="100" aria-label="${text.upload}"></progress></div>
      <div data-look="theme" data-hw-theme="hawiyah">${spinner}</div>
      <div data-look="none" class="fixture-row" style="--hw-animation-busy: none">${spinner}${button}</div>
    </div>`);
    return () => root.replaceChildren();
  },
  react: (root, { t }) => {
    const text = texts(t), spinner = h(Spinner, { label: text.loading }), button = h(Button, { variant: 'primary', loading: true, loadingMessage: text.wait }, text.send);
    return mountReact(root, h('div', { className: 'fixture-row' },
      h('div', { 'data-look': 'spinner' }, spinner),
      h('div', { 'data-look': 'button' }, button),
      h('div', { 'data-look': 'icon' }, h(Button, { variant: 'secondary', loading: true, loadingMessage: text.wait }, h(Icon, { name: 'download-01' }), text.download)),
      h('div', { 'data-look': 'skeleton', style: { inlineSize: '8rem' } }, h(Skeleton, { variant: 'text' })),
      h('div', { 'data-look': 'progress', style: { inlineSize: '8rem' } }, h(Progress, { label: text.upload })),
      h('div', { 'data-look': 'theme', 'data-hw-theme': 'hawiyah' }, spinner),
      h('div', { 'data-look': 'none', className: 'fixture-row', style: { '--hw-animation-busy': 'none' } as object }, spinner, button)));
  },
  vue: (root, { t }) => {
    const text = texts(t), spinner = () => vh(VueSpinner, { label: text.loading }), button = () => vh(VueButton, { variant: 'primary', loading: true, loadingMessage: text.wait }, () => text.send);
    return mountVue(root, { render: () => vh('div', { class: 'fixture-row' }, [
      vh('div', { 'data-look': 'spinner' }, [spinner()]),
      vh('div', { 'data-look': 'button' }, [button()]),
      vh('div', { 'data-look': 'icon' }, [vh(VueButton, { variant: 'secondary', loading: true, loadingMessage: text.wait }, () => [vh(VueIcon, { name: 'download-01' }), text.download])]),
      vh('div', { 'data-look': 'skeleton', style: width }, [vh(VueSkeleton, { variant: 'text' })]),
      vh('div', { 'data-look': 'progress', style: width }, [vh(VueProgress, { label: text.upload })]),
      vh('div', { 'data-look': 'theme', 'data-hw-theme': 'hawiyah' }, [spinner()]),
      vh('div', { 'data-look': 'none', class: 'fixture-row', style: '--hw-animation-busy: none' }, [spinner(), button()]),
    ]) });
  },
  angular: (root, { t }) => {
    const spinner = '<hw-spinner [label]="text.loading" />', button = '<button hwButton type="button" variant="primary" [loading]="true" [loadingMessage]="text.wait">{{ text.send }}</button>';
    @Component({
      selector: 'fixture-busy-motion', standalone: true, imports: [HwButtonComponent, HwIconComponent, HwProgressComponent, HwSkeletonComponent, HwSpinnerComponent],
      template: `<div class="fixture-row">
        <div data-look="spinner">${spinner}</div>
        <div data-look="button">${button}</div>
        <div data-look="icon"><button hwButton type="button" variant="secondary" [loading]="true" [loadingMessage]="text.wait"><hw-icon name="download-01" />{{ text.download }}</button></div>
        <div data-look="skeleton" style="${width}"><hw-skeleton variant="text" /></div>
        <div data-look="progress" style="${width}"><hw-progress [label]="text.upload" /></div>
        <div data-look="theme" data-hw-theme="hawiyah">${spinner}</div>
        <div data-look="none" class="fixture-row" style="--hw-animation-busy: none">${spinner}${button}</div>
      </div>`,
    })
    class BusyMotion { readonly text = texts(t); }
    return mountAngular(root, BusyMotion);
  },
} satisfies FixtureCase;
