// page-header: the head of a page with every region, and the head of a section that has a title alone. The first action opens
// the next page as a router does: the application renders the new head, focuses its title and changes the title of the
// document. `stack=1` in the address stacks the actions on a phone.
import { afterNextRender, Component, inject, Injector, signal, ViewChild } from '@angular/core';
import { HwBadgeComponent, HwBreadcrumbComponent, HwButtonDirective, HwPageHeaderComponent } from '@hawiyah/angular';
import { Badge, Breadcrumb, Button, PageHeader } from '@hawiyah/react';
import { Badge as VueBadge, Breadcrumb as VueBreadcrumb, Button as VueButton, PageHeader as VuePageHeader } from '@hawiyah/vue';
import { Fragment, useEffect, useRef, useState } from 'react';
import { h as vh, nextTick, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t, adapter, params }: FixtureContext) => ({
  id: `${adapter}-page`,
  narrowLayout: params.has('stack') ? 'stack' as const : undefined,
  titles: [
    t('Request to renew the commercial licence of an establishment with several branches', 'طلب تجديد الرخصة التجارية لمنشأة لها عدة فروع في أكثر من منطقة إدارية'),
    t('Documents of the request', 'مستندات الطلب'),
  ],
  breadcrumbs: [{ label: t('Home', 'الرئيسية'), href: '#home' }, { label: t('My requests', 'طلباتي'), href: '#requests' }, { label: t('Request', 'الطلب') }],
  path: t('Path', 'المسار'),
  status: t('Under review', 'قيد المراجعة'),
  reference: 'HW-2026-004512',
  description: t('A specialist checks the request within three working days.', 'يدقق مختص في الطلب خلال ثلاثة أيام عمل.'),
  next: t('Open the documents', 'فتح المستندات'),
  others: [t('Print the request', 'طباعة الطلب'), t('Withdraw the request', 'سحب الطلب')],
  sections: t('Parts of the request', 'أجزاء الطلب'),
  section: t('Attachments', 'المرفقات'),
});

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context);
    html(root, `<header class="hw-page-header" id="${text.id}"${text.narrowLayout ? ' data-narrow-layout="stack"' : ''}>
      <nav class="hw-breadcrumb" aria-label="${text.path}"><ol>${text.breadcrumbs.map(({ label, href }) => `<li>${href ? `<a href="${href}">${label}</a>` : `<span aria-current="page">${label}</span>`}</li>`).join('')}</ol></nav>
      <div class="hw-page-header-main">
        <div><h1 class="hw-page-header-title" id="${text.id}-title" tabindex="-1">${text.titles[0]}</h1><div class="hw-page-header-meta"><span class="hw-badge" data-tone="info">${text.status}</span><bdi>${text.reference}</bdi></div><p>${text.description}</p></div>
        <div class="hw-page-header-actions"><button class="hw-button" type="button" data-variant="primary" data-size="md">${text.next}</button>${text.others.map((label) => `<button class="hw-button" type="button" data-variant="secondary" data-size="md">${label}</button>`).join('')}</div>
      </div>
      <p>${text.sections}</p>
    </header>
    <header class="hw-page-header"><div class="hw-page-header-main"><div><h2 class="hw-page-header-title" id="${text.id}-part-title" tabindex="-1">${text.section}</h2></div></div></header>`);
    let page = 0;
    root.querySelector('button')!.addEventListener('click', () => {
      const title = root.querySelector<HTMLElement>('.hw-page-header-title')!;
      title.textContent = document.title = text.titles[++page % 2]!;
      title.focus();
    });
    return () => root.replaceChildren();
  },
  react(root, context) {
    const text = texts(context);
    function Page() {
      const [page, setPage] = useState(0), header = useRef<HTMLElement>(null);
      useEffect(() => { if (!page) return; document.title = text.titles[page % 2]!; header.current!.focus(); }, [page]);
      return h(Fragment, null,
        h(PageHeader, {
          ref: header, id: text.id, title: text.titles[page % 2], description: text.description, narrowLayout: text.narrowLayout,
          breadcrumb: h(Breadcrumb, { items: text.breadcrumbs, label: text.path }),
          meta: h(Fragment, null, h(Badge, { tone: 'info' }, text.status), h('bdi', null, text.reference)),
          actions: h(Fragment, null, h(Button, { onClick: () => setPage(page + 1) }, text.next), text.others.map((label) => h(Button, { key: label, variant: 'secondary' }, label))),
        }, h('p', null, text.sections)),
        h(PageHeader, { id: `${text.id}-part`, title: text.section, headingLevel: 2 }));
    }
    return mountReact(root, h(Page));
  },
  vue(root, context) {
    const text = texts(context), page = ref(0), header = ref<InstanceType<typeof VuePageHeader>>();
    const open = async () => { page.value += 1; document.title = text.titles[page.value % 2]!; await nextTick(); header.value!.focus(); };
    return mountVue(root, {
      render: () => [
        vh(VuePageHeader, { ref: header, id: text.id, title: text.titles[page.value % 2], description: text.description, narrowLayout: text.narrowLayout }, {
          breadcrumb: () => vh(VueBreadcrumb, { items: text.breadcrumbs, label: text.path }),
          meta: () => [vh(VueBadge, { tone: 'info' }, () => text.status), vh('bdi', text.reference)],
          actions: () => [vh(VueButton, { onClick: open }, () => text.next), text.others.map((label) => vh(VueButton, { variant: 'secondary' }, () => label))],
          default: () => vh('p', text.sections),
        }),
        vh(VuePageHeader, { id: `${text.id}-part`, title: text.section, headingLevel: 2 }),
      ],
    });
  },
  angular(root, context) {
    const text = texts(context);
    @Component({
      selector: 'fixture-page-header',
      standalone: true,
      imports: [HwBadgeComponent, HwBreadcrumbComponent, HwButtonDirective, HwPageHeaderComponent],
      template: `<hw-page-header #head [id]="text.id" [title]="text.titles[page() % 2]" [description]="text.description" [narrowLayout]="text.narrowLayout ?? 'wrap'">
          <hw-breadcrumb hwBreadcrumb [items]="text.breadcrumbs" [label]="text.path" />
          <ng-container hwPageHeaderMeta><hw-badge tone="info">{{ text.status }}</hw-badge><bdi>{{ text.reference }}</bdi></ng-container>
          <ng-container hwPageHeaderActions><button hwButton type="button" (click)="open()">{{ text.next }}</button>@for (label of text.others; track label) {<button hwButton type="button" variant="secondary">{{ label }}</button>}</ng-container>
          <p>{{ text.sections }}</p>
        </hw-page-header>
        <hw-page-header [id]="text.id + '-part'" [title]="text.section" [headingLevel]="2" />`,
    })
    class FixturePageHeader {
      text = text;
      page = signal(0);
      @ViewChild('head') head!: HwPageHeaderComponent;
      injector = inject(Injector);
      open() {
        this.page.update((page) => page + 1);
        document.title = text.titles[this.page() % 2]!;
        afterNextRender(() => this.head.focus(), { injector: this.injector });
      }
    }
    return mountAngular(root, FixturePageHeader);
  },
};

export default fixture;
