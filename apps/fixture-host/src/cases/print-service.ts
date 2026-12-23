// print-service: the page of a service with the whole frame of a portal, for paper. It holds each kind of part that paper
// leaves out (navigation, site verification, tools, pagination, feedback, cookies, notices, buttons), what is closed on the
// screen (questions, a disclosure, slides that are not in view), choices and a long text in a field, an element for each
// kind of medium, and a dialog that is longer than one page. The content and the vanilla markup are in shared/print.ts.
import { Component } from '@angular/core';
import {
  HwAccordionComponent, HwAlertComponent, HwBreadcrumbComponent, HwButtonDirective, HwCarouselComponent, HwCheckboxComponent, HwCollapsibleComponent, HwCookieConsentComponent, HwCopyButtonComponent,
  HwDialogComponent, HwFeedbackComponent, HwPageHeaderComponent, HwPaginationComponent, HwPortalFooterComponent, HwPortalHeaderComponent, HwSecondaryNavComponent, HwServiceDetailsComponent,
  HwSidebarComponent, HwSideNavigationComponent, HwSiteVerificationComponent, HwStackComponent, HwTabComponent, HwTabsComponent, HwTextareaComponent, HwTimelineComponent, HwToastRegionComponent,
} from '@hawiyah/angular';
import * as React from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import * as Vue from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { serviceMarkup, servicePage } from '../shared/print';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    html(root, serviceMarkup(servicePage(t)));
    return enhance(root);
  },
  react(root, { t }) {
    const text = servicePage(t);
    return mountReact(root, h('div', null,
      h('div', { className: 'hw-portal-masthead', 'data-variant': 'sticky' },
        h(React.SiteVerification, { ...text.verification, defaultOpen: true }),
        h(React.SecondaryNav, text.area),
        h(React.PortalHeader, { ...text.header, homeHref: '#home', actions: h(React.Button, { variant: 'secondary' }, text.signIn) }),
      ),
      h(React.PageHeader, { ...text.page, breadcrumb: h(React.Breadcrumb, text.breadcrumb), actions: h(React.Button, null, text.start) }),
      h(React.Sidebar, null,
        h(React.SideNavigation, text.sections),
        h(React.Stack, null,
          h(React.ServiceDetails, { ...text.details, action: h(React.Button, null, text.start) }),
          h(React.Tabs, { ...text.tabs, items: text.tabs.items.map((item) => ({ ...item, content: h('p', null, item.content) })) }),
          h(React.Accordion, { items: text.questions }),
          h(React.Collapsible, { label: text.more.label }, h('p', null, text.more.content)),
          h(React.Carousel, { ...text.steps, defaultIndex: 1, slides: text.steps.slides.map((item) => h('p', { key: item.id }, item.content)) }),
          h(React.Timeline, text.timeline),
          h(React.Alert, null, h('p', null, text.notice)),
          h(React.Checkbox, { label: text.confirmed, defaultChecked: true }),
          h(React.Textarea, { label: text.remarks.label, defaultValue: text.remarks.value, rows: 3 }),
          h('div', { className: 'hw-toolbar', role: 'toolbar', 'aria-label': text.tools.label }, h(React.Link, { href: '#larger' }, text.tools.larger), h(React.CopyButton, { ...text.copy, display: 'text' })),
          h('p', { 'data-hw-print': 'hide' }, text.onScreen),
          h('p', { 'data-hw-print': 'only' }, text.onPaper),
          h(React.Pagination, { ...text.pages, totalPages: 4 }),
          h(React.Feedback, text.feedback),
          h(React.Dialog, { ...text.dialog, trigger: h(React.Button, { variant: 'secondary' }, text.openDialog) }, text.conditions.map((item) => h('p', { key: item }, item))),
        ),
      ),
      h(React.PortalFooter, text.footer),
      h(React.CookieConsent, text.consent),
      h(React.ToastRegion, text.notices),
    ));
  },
  vue(root, { t }) {
    const text = servicePage(t);
    const paragraph = (content: string) => () => vh('p', content);
    return mountVue(root, {
      render: () => [
        vh('div', { class: 'hw-portal-masthead', 'data-variant': 'sticky' }, [
          vh(Vue.SiteVerification, { ...text.verification, defaultOpen: true }),
          vh(Vue.SecondaryNav, text.area),
          vh(Vue.PortalHeader, { ...text.header, homeHref: '#home' }, { actions: () => vh(Vue.Button, { variant: 'secondary' }, () => text.signIn) }),
        ]),
        vh(Vue.PageHeader, text.page, { breadcrumb: () => vh(Vue.Breadcrumb, text.breadcrumb), actions: () => vh(Vue.Button, () => text.start) }),
        vh(Vue.Sidebar, () => [
          vh(Vue.SideNavigation, text.sections),
          vh(Vue.Stack, () => [
            vh(Vue.ServiceDetails, text.details, { action: () => vh(Vue.Button, () => text.start) }),
            vh(Vue.Tabs, text.tabs, { panel: ({ item }: { item: { content: string } }) => vh('p', item.content) }),
            vh(Vue.Accordion, { items: text.questions }),
            vh(Vue.Collapsible, { label: text.more.label }, paragraph(text.more.content)),
            vh(Vue.Carousel, { ...text.steps, defaultIndex: 1 }, { slide: ({ item }: { item: { content: string } }) => vh('p', item.content) }),
            vh(Vue.Timeline, text.timeline),
            vh(Vue.Alert, paragraph(text.notice)),
            vh(Vue.Checkbox, { label: text.confirmed, defaultValue: true }),
            vh(Vue.Textarea, { label: text.remarks.label, defaultValue: text.remarks.value, rows: 3 }),
            vh('div', { class: 'hw-toolbar', role: 'toolbar', 'aria-label': text.tools.label }, [vh(Vue.Link, { href: '#larger' }, () => text.tools.larger), vh(Vue.CopyButton, { ...text.copy, display: 'text' })]),
            vh('p', { 'data-hw-print': 'hide' }, text.onScreen),
            vh('p', { 'data-hw-print': 'only' }, text.onPaper),
            vh(Vue.Pagination, { ...text.pages, totalPages: 4 }),
            vh(Vue.Feedback, text.feedback),
            vh(Vue.Dialog, text.dialog, {
              trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(Vue.Button, { ...attrs, variant: 'secondary' }, () => text.openDialog),
              default: () => text.conditions.map((item) => vh('p', item)),
            }),
          ]),
        ]),
        vh(Vue.PortalFooter, text.footer),
        vh(Vue.CookieConsent, text.consent),
        vh(Vue.ToastRegion, text.notices),
      ],
    });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-print-service',
      standalone: true,
      imports: [
        HwAccordionComponent, HwAlertComponent, HwBreadcrumbComponent, HwButtonDirective, HwCarouselComponent, HwCheckboxComponent, HwCollapsibleComponent, HwCookieConsentComponent, HwCopyButtonComponent,
        HwDialogComponent, HwFeedbackComponent, HwPageHeaderComponent, HwPaginationComponent, HwPortalFooterComponent, HwPortalHeaderComponent, HwSecondaryNavComponent, HwServiceDetailsComponent,
        HwSidebarComponent, HwSideNavigationComponent, HwSiteVerificationComponent, HwStackComponent, HwTabComponent, HwTabsComponent, HwTextareaComponent, HwTimelineComponent, HwToastRegionComponent,
      ],
      template: `
        <div class="hw-portal-masthead" data-variant="sticky">
        <hw-site-verification [label]="text.verification.label" [detailsLabel]="text.verification.detailsLabel" [domain]="text.verification.domain" [domainLabel]="text.verification.domainLabel" [domainDescription]="text.verification.domainDescription" [httpsLabel]="text.verification.httpsLabel" [httpsDescription]="text.verification.httpsDescription" [open]="true" />
        <hw-secondary-nav [label]="text.area.label" [items]="text.area.items" />
        <hw-portal-header [brand]="text.header.brand" homeHref="#home" [mainId]="text.header.mainId" [skipLabel]="text.header.skipLabel" [links]="text.header.links" [navigationLabel]="text.header.navigationLabel" [menuLabel]="text.header.menuLabel"><button hwButton variant="secondary">{{ text.signIn }}</button></hw-portal-header>
        </div>
        <hw-page-header [title]="text.page.title" [description]="text.page.description"><hw-breadcrumb hwBreadcrumb [label]="text.breadcrumb.label" [items]="text.breadcrumb.items" /><button hwButton>{{ text.start }}</button></hw-page-header>
        <hw-sidebar>
          <nav hwSideNavigation hwSidebar [label]="text.sections.label" [items]="text.sections.items"></nav>
          <hw-stack>
            <hw-service-details [title]="text.details.title" [description]="text.details.description" [metadata]="text.details.metadata" [requirementsLabel]="text.details.requirementsLabel" [requirements]="text.details.requirements"><button hwButton hwServiceAction>{{ text.start }}</button></hw-service-details>
            <hw-tabs [label]="text.tabs.label" [overflowLabel]="text.tabs.overflowLabel">@for (item of text.tabs.items; track item.value) {<hw-tab [value]="item.value" [label]="item.label"><p>{{ item.content }}</p></hw-tab>}</hw-tabs>
            <hw-accordion [items]="text.questions" />
            <hw-collapsible [label]="text.more.label"><p>{{ text.more.content }}</p></hw-collapsible>
            <hw-carousel [label]="text.steps.label" [index]="1" [previousLabel]="text.steps.previousLabel" [nextLabel]="text.steps.nextLabel" [indicatorsLabel]="text.steps.indicatorsLabel" [emptyLabel]="text.steps.emptyLabel" [getSlideLabel]="text.steps.getSlideLabel" [slides]="text.steps.slides" />
            <hw-timeline [label]="text.timeline.label" [items]="text.timeline.items" />
            <hw-alert><p>{{ text.notice }}</p></hw-alert>
            <hw-checkbox [label]="text.confirmed" [value]="true" />
            <hw-textarea [label]="text.remarks.label" [value]="text.remarks.value" [rows]="3" />
            <div class="hw-toolbar" role="toolbar" [attr.aria-label]="text.tools.label"><a class="hw-link" href="#larger">{{ text.tools.larger }}</a><hw-copy-button [text]="text.copy.text" [label]="text.copy.label" [copiedMessage]="text.copy.copiedMessage" [failedMessage]="text.copy.failedMessage" display="text" /></div>
            <p data-hw-print="hide">{{ text.onScreen }}</p>
            <p data-hw-print="only">{{ text.onPaper }}</p>
            <hw-pagination [label]="text.pages.label" [totalPages]="4" [previousLabel]="text.pages.previousLabel" [nextLabel]="text.pages.nextLabel" [getPageLabel]="text.pages.getPageLabel" [getGapLabel]="text.pages.getGapLabel" [jumpLabel]="text.pages.jumpLabel" [goLabel]="text.pages.goLabel" />
            <hw-feedback [label]="text.feedback.label" [yesLabel]="text.feedback.yesLabel" [noLabel]="text.feedback.noLabel" [commentLabel]="text.feedback.commentLabel" [submitLabel]="text.feedback.submitLabel" [successMessage]="text.feedback.successMessage" />
            <button hwButton variant="secondary" (click)="open = true">{{ text.openDialog }}</button>
            <hw-dialog [title]="text.dialog.title" [closeLabel]="text.dialog.closeLabel" [(open)]="open">@for (item of text.conditions; track item) {<p>{{ item }}</p>}</hw-dialog>
          </hw-stack>
        </hw-sidebar>
        <hw-portal-footer [description]="text.footer.description" [navigationLabel]="text.footer.navigationLabel" [links]="text.footer.links" [copyright]="text.footer.copyright" [externalLabel]="text.footer.externalLabel" />
        <hw-cookie-consent [title]="text.consent.title" [description]="text.consent.description" [acceptLabel]="text.consent.acceptLabel" [rejectLabel]="text.consent.rejectLabel" />
        <hw-toast-region [label]="text.notices.label" [messages]="text.notices.messages" />
      `,
    })
    class FixturePrintService {
      text = servicePage(t);
      open = false;
    }
    return mountAngular(root, FixturePrintService);
  },
};

export default fixture;
