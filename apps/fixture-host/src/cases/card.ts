// card: one card of each kind in a grid. The element around each has a data-look, by which a test finds it: a service with a
// picture, a button that leads to it, another link and a control in the corner; a title that leads somewhere beside a
// picture; a card that opens; one that cannot be used and says why; a card made of parts with its picture at the bottom; a
// link without a title of its own; a plain card; service cards, compact and featured; and a list of three cards in one row,
// whose texts are not equally long.
import { Component } from '@angular/core';
import { HwButtonDirective, HwCardActionsDirective, HwCardBodyDirective, HwCardComponent, HwCardDescriptionDirective, HwCardDetailsDirective, HwCardFooterDirective, HwCardHeaderDirective, HwCardIconComponent, HwCardLinkDirective, HwCardMediaDirective, HwCardRootDirective, HwCardTitleDirective, HwGridComponent, HwIconComponent, HwLinkDirective, HwServiceCardComponent } from '@hawiyah/angular';
import { Button, Card, CardBody, CardDescription, CardFooter, CardHeader, CardIcon, CardLink, CardMedia, CardRoot, CardTitle, Icon, Link, ServiceCard } from '@hawiyah/react';
import { layoutStyles } from '@hawiyah/core';
import { enhance } from '@hawiyah/vanilla';
import { Button as VueButton, Card as VueCard, CardBody as VueCardBody, CardDescription as VueCardDescription, CardFooter as VueCardFooter, CardHeader as VueCardHeader, CardIcon as VueCardIcon, CardLink as VueCardLink, CardMedia as VueCardMedia, CardRoot as VueCardRoot, CardTitle as VueCardTitle, Grid as VueGrid, Icon as VueIcon, Link as VueLink, ServiceCard as VueServiceCard } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

/** A drawing of 400 by 300, so that a place of another ratio has to cut it. */
const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#1b8354"/><circle cx="200" cy="150" r="60" fill="#fff"/></svg>')}`;
const texts = (t: FixtureContext['t']) => ({
  permit: t('Building permit', 'رخصة البناء'),
  permitText: t('For a new building or an extension.', 'لمبنى جديد أو توسعة.'),
  start: t('Start the service', 'ابدأ الخدمة'),
  guide: t('Read the guide', 'اقرأ الدليل'),
  save: t('Save', 'حفظ'),
  time: t('Five working days', 'خمسة أيام عمل'),
  events: t('Events of the municipality and of its partners in the parks and the squares of the city', 'فعاليات الأمانة وشركائها في حدائق المدينة وساحاتها'),
  eventsText: t('Places, dates and tickets.', 'الأماكن والمواعيد والتذاكر.'),
  fees: t('Fees of a permit', 'رسوم الرخصة'),
  feesText: t('The fee depends on the area.', 'تعتمد الرسوم على المساحة.'),
  show: t('Show the fees', 'عرض الرسوم'),
  hide: t('Hide the fees', 'إخفاء الرسوم'),
  fee: t('200 riyals for each floor.', '200 ريال لكل دور.'),
  table: t('Table of fees', 'جدول الرسوم'),
  company: t('Permit of a company', 'رخصة منشأة'),
  reason: t('Your account has no company yet.', 'لا توجد منشأة في حسابك.'),
  parks: t('Parks', 'الحدائق'),
  parksText: t('Opening hours and rules.', 'أوقات العمل والتعليمات.'),
  open: t('Open the page', 'افتح الصفحة'),
  news: t('News of the city', 'أخبار المدينة'),
  plain: t('The office is closed on Thursday.', 'المكتب مغلق يوم الخميس.'),
  category: t('Housing', 'الإسكان'),
  metadata: [{ term: t('Fee', 'الرسوم'), description: t('No fee', 'بلا رسوم') }],
  alt: t('The town hall', 'مبنى الأمانة'),
  group: t('Places of the city', 'أماكن المدينة'),
  places: [
    { id: 'libraries', title: t('Libraries', 'المكتبات'), text: t('Opening hours.', 'أوقات العمل.') },
    { id: 'museums', title: t('Museums', 'المتاحف'), text: t('Opening hours, exhibitions, prices and the way to each of the museums of the city, with a plan of every building.', 'أوقات العمل والمعارض والأسعار والطريق إلى كل متحف من متاحف المدينة، مع مخطط لكل مبنى.') },
    { id: 'markets', title: t('Markets of the quarters and of the harbour', 'أسواق الأحياء والميناء'), text: t('Days and goods.', 'الأيام والبضائع.') },
  ],
});
type Texts = ReturnType<typeof texts>;

const tile = (icon: string) => `<span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="${icon}"></span></span>`;
const service = (text: Texts, variant: string) => `<article class="hw-card hw-card-action hw-service-card" data-variant="${variant}"><header class="hw-card-header"><div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="building-03" aria-hidden="true"></span></div><div><span class="hw-badge" data-tone="neutral">${text.category}</span><h3 class="hw-card-title" id="vanilla-${variant}-title">${text.events}</h3></div></header>
  <div class="hw-card-body"><p>${text.eventsText}</p><dl class="hw-description-list">${text.metadata.map((item) => `<div><dt>${item.term}</dt><dd>${item.description}</dd></div>`).join('')}</dl></div><footer class="hw-card-footer"><a class="hw-link hw-card-link" id="vanilla-${variant}-action" href="#${variant}" aria-labelledby="vanilla-${variant}-action vanilla-${variant}-title">${text.start}</a></footer></article>`;
const media = (text: Texts, attributes = '') => `<div class="hw-card-media" ${attributes}><img src="${picture}" alt="${text.alt}"></div>`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, `<div class="hw-grid">
      <div data-look="service"><article class="hw-card hw-card-action">${media(text, 'style="--hw-card-media-ratio: 16/9"')}
        <header class="hw-card-header" data-orientation="vertical" data-actions="true"><h3 class="hw-card-title" id="vanilla-permit-title">${text.permit}</h3><div class="hw-card-description">${text.permitText}</div><div class="hw-card-actions"><button type="button" class="hw-button" data-variant="ghost" data-size="sm">${text.save}</button></div></header>
        <div class="hw-card-body">${text.time}</div>
        <footer class="hw-card-footer"><a class="hw-button hw-card-link" id="vanilla-permit-action" data-variant="secondary" href="#permit" aria-labelledby="vanilla-permit-action vanilla-permit-title">${text.start}</a><a class="hw-link" href="#guide">${text.guide}</a></footer></article></div>
      <div data-look="title"><article class="hw-card hw-card-action" data-variant="outlined" data-media-placement="start">${media(text)}
        <div class="hw-card-content"><header class="hw-card-header" data-orientation="vertical">${tile('building-03')}<h3 class="hw-card-title"><a class="hw-card-link" href="#events">${text.events}</a></h3><div class="hw-card-description">${text.eventsText}</div></header></div></article></div>
      <div data-look="opens"><article class="hw-card" data-hw="card" data-hw-expand-label="${text.show}" data-hw-collapse-label="${text.hide}"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title" id="vanilla-fees-title">${text.fees}</h3><div class="hw-card-description">${text.feesText}</div></header>
        <div class="hw-card-expand"><button type="button" class="hw-button" data-variant="link" data-size="sm">${text.show}</button></div><div class="hw-card-details" id="vanilla-fees-details">${text.fee} <a class="hw-link" href="#table">${text.table}</a></div></article></div>
      <div data-look="closed"><article class="hw-card hw-card-action" data-disabled="true"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title"><a class="hw-card-link" role="link" aria-disabled="true" tabindex="0" aria-describedby="vanilla-company-reason">${text.company}</a></h3><p class="hw-card-reason" id="vanilla-company-reason">${text.reason}</p></header></article></div>
      <div data-look="parts"><article class="hw-card hw-card-action" data-media-placement="bottom"><header class="hw-card-header" data-orientation="vertical">${tile('building-03')}<h4 class="hw-card-title" id="vanilla-parks-title">${text.parks}</h4><div class="hw-card-description">${text.parksText}</div></header>
        <div class="hw-card-body">${text.time}</div><footer class="hw-card-footer"><a class="hw-button hw-card-link" id="vanilla-parks-action" data-variant="secondary" href="#parks" aria-labelledby="vanilla-parks-action vanilla-parks-title">${text.open}</a></footer>${media(text, 'style="--hw-card-media-ratio: 4/1"')}</article></div>
      <div data-look="speaking"><article class="hw-card hw-card-action"><header class="hw-card-header" id="vanilla-news-header"><h3>${text.news}</h3></header><a class="hw-card-link" href="#news" aria-labelledby="vanilla-news-header"></a></article></div>
      <div data-look="plain"><article class="hw-card"><div class="hw-card-body">${text.plain}</div></article></div>
      <div data-look="compact">${service(text, 'compact')}</div>
      <div data-look="featured">${service(text, 'featured')}</div>
      <div data-look="group"><h2 id="vanilla-group">${text.group}</h2><ul class="hw-grid" role="list" aria-labelledby="vanilla-group" style="--hw-layout-columns: 1; --hw-layout-columns-md: 3">${text.places.map((place) => `<li><article class="hw-card hw-card-action"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title" id="vanilla-${place.id}-title">${place.title}</h3><div class="hw-card-description">${place.text}</div></header><footer class="hw-card-footer"><a class="hw-button hw-card-link" id="vanilla-${place.id}-action" data-variant="secondary" href="#${place.id}" aria-labelledby="vanilla-${place.id}-action vanilla-${place.id}-title">${text.open}</a></footer></article></li>`).join('')}</ul></div>
    </div>`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t), image = h('img', { src: picture, alt: text.alt }), icon = h(Icon, { name: 'building-03' });
    const item = (look: string, card: React.ReactNode) => h('div', { key: look, 'data-look': look }, card);
    return mountReact(root, h('div', { className: 'hw-grid' }, [
      item('service', h(Card, { media: h(CardMedia, { ratio: '16/9' }, image), title: text.permit, description: text.permitText, actions: h(Button, { variant: 'ghost', size: 'sm' }, text.save), href: '#permit', actionLabel: text.start, footer: h(Link, { href: '#guide' }, text.guide) }, text.time)),
      item('title', h(Card, { media: image, mediaPlacement: 'start', variant: 'outlined', icon: 'building-03', title: text.events, description: text.eventsText, href: '#events' })),
      item('opens', h(Card, { title: text.fees, description: text.feesText, expandLabel: text.show, collapseLabel: text.hide, details: [text.fee, ' ', h(Link, { key: 'table', href: '#table' }, text.table)] })),
      item('closed', h(Card, { title: text.company, href: '#company', disabled: true, disabledReason: text.reason })),
      item('parts', h(CardRoot, { mediaPlacement: 'bottom' }, h(CardHeader, null, h(CardIcon, { icon: 'building-03' }), h(CardTitle, { headingLevel: 4 }, text.parks), h(CardDescription, null, text.parksText)), h(CardBody, null, text.time), h(CardFooter, null, h(CardLink, { href: '#parks' }, text.open)), h(CardMedia, { ratio: '4/1' }, image))),
      item('speaking', h(Card, { header: h('h3', null, text.news), href: '#news' })),
      item('plain', h(Card, null, text.plain)),
      ...(['compact', 'featured'] as const).map((variant) => item(variant, h(ServiceCard, { variant, icon, title: text.events, category: text.category, description: text.eventsText, metadata: text.metadata, href: `#${variant}`, actionLabel: text.start }))),
      item('group', [h('h2', { key: 'title', id: 'react-group' }, text.group), h('ul', { key: 'cards', className: 'hw-grid', role: 'list', 'aria-labelledby': 'react-group', style: layoutStyles({ columns: { base: 1, md: 3 } }) }, text.places.map((place) => h('li', { key: place.id }, h(Card, { title: place.title, description: place.text, href: `#${place.id}`, actionLabel: text.open }))))]),
    ]));
  },
  vue(root, { t }) {
    const text = texts(t), image = () => vh('img', { src: picture, alt: text.alt });
    const item = (look: string, card: unknown) => vh('div', { key: look, 'data-look': look }, [card as ReturnType<typeof vh>]);
    return mountVue(root, { render: () => vh('div', { class: 'hw-grid' }, [
      item('service', vh(VueCard, { title: text.permit, description: text.permitText, href: '#permit', actionLabel: text.start }, { media: () => vh(VueCardMedia, { ratio: '16/9' }, image), actions: () => vh(VueButton, { variant: 'ghost', size: 'sm' }, () => text.save), default: () => text.time, footer: () => vh(VueLink, { href: '#guide' }, () => text.guide) })),
      item('title', vh(VueCard, { mediaPlacement: 'start', variant: 'outlined', icon: 'building-03', title: text.events, description: text.eventsText, href: '#events' }, { media: image })),
      item('opens', vh(VueCard, { title: text.fees, description: text.feesText, expandLabel: text.show, collapseLabel: text.hide }, { details: () => [text.fee, ' ', vh(VueLink, { href: '#table' }, () => text.table)] })),
      item('closed', vh(VueCard, { title: text.company, href: '#company', disabled: true, disabledReason: text.reason })),
      item('parts', vh(VueCardRoot, { mediaPlacement: 'bottom' }, () => [vh(VueCardHeader, () => [vh(VueCardIcon, { icon: 'building-03' }), vh(VueCardTitle, { headingLevel: 4 }, () => text.parks), vh(VueCardDescription, () => text.parksText)]), vh(VueCardBody, () => text.time), vh(VueCardFooter, () => vh(VueCardLink, { href: '#parks' }, () => text.open)), vh(VueCardMedia, { ratio: '4/1' }, image)])),
      item('speaking', vh(VueCard, { href: '#news' }, { header: () => vh('h3', text.news) })),
      item('plain', vh(VueCard, () => text.plain)),
      ...(['compact', 'featured'] as const).map((variant) => item(variant, vh(VueServiceCard, { variant, title: text.events, category: text.category, description: text.eventsText, metadata: text.metadata, href: `#${variant}`, actionLabel: text.start }, { icon: () => vh(VueIcon, { name: 'building-03' }) }))),
      vh('div', { 'data-look': 'group' }, [vh('h2', { id: 'vue-group' }, text.group), vh(VueGrid, { as: 'ul', columns: { base: 1, md: 3 }, role: 'list', 'aria-labelledby': 'vue-group' }, () => text.places.map((place) => vh('li', { key: place.id }, [vh(VueCard, { title: place.title, description: place.text, href: `#${place.id}`, actionLabel: text.open })])))]),
    ]) });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-card',
      standalone: true,
      imports: [HwButtonDirective, HwCardActionsDirective, HwCardBodyDirective, HwCardComponent, HwCardDescriptionDirective, HwCardDetailsDirective, HwCardFooterDirective, HwCardHeaderDirective, HwCardIconComponent, HwCardLinkDirective, HwCardMediaDirective, HwCardRootDirective, HwCardTitleDirective, HwGridComponent, HwIconComponent, HwLinkDirective, HwServiceCardComponent],
      template: `<div class="hw-grid">
        <div data-look="service"><hw-card [title]="text.permit" [description]="text.permitText" href="#permit" [actionLabel]="text.start"><img hwCardMedia ratio="16/9" [src]="picture" [alt]="text.alt"><button hwCardActions hwButton type="button" variant="ghost" size="sm">{{ text.save }}</button>{{ text.time }}<a hwCardFooter hwLink href="#guide">{{ text.guide }}</a></hw-card></div>
        <div data-look="title"><hw-card mediaPlacement="start" variant="outlined" icon="building-03" [title]="text.events" [description]="text.eventsText" href="#events"><img hwCardMedia [src]="picture" [alt]="text.alt"></hw-card></div>
        <div data-look="opens"><hw-card [title]="text.fees" [description]="text.feesText" [expandLabel]="text.show" [collapseLabel]="text.hide"><ng-container hwCardDetails>{{ text.fee }} <a hwLink href="#table">{{ text.table }}</a></ng-container></hw-card></div>
        <div data-look="closed"><hw-card [title]="text.company" href="#company" disabled [disabledReason]="text.reason" /></div>
        <div data-look="parts"><article hwCardRoot mediaPlacement="bottom"><header hwCardHeader><hw-card-icon icon="building-03" /><h4 hwCardTitle>{{ text.parks }}</h4><div hwCardDescription>{{ text.parksText }}</div></header><div hwCardBody>{{ text.time }}</div><footer hwCardFooter><a hwCardLink href="#parks">{{ text.open }}</a></footer><div hwCardMedia ratio="4/1"><img [src]="picture" [alt]="text.alt"></div></article></div>
        <div data-look="speaking"><hw-card href="#news"><h3 hwCardHeader>{{ text.news }}</h3></hw-card></div>
        <div data-look="plain"><hw-card>{{ text.plain }}</hw-card></div>
        @for (variant of variants; track variant) {<div [attr.data-look]="variant"><hw-service-card [variant]="variant" [title]="text.events" [category]="text.category" [description]="text.eventsText" [metadata]="text.metadata" [href]="'#' + variant" [actionLabel]="text.start"><hw-icon hwServiceIcon name="building-03" /></hw-service-card></div>}
        <div data-look="group"><h2 id="angular-group">{{ text.group }}</h2><ul hwGrid [columns]="{ base: 1, md: 3 }" role="list" aria-labelledby="angular-group">@for (place of text.places; track place.id) {<li><hw-card [title]="place.title" [description]="place.text" [href]="'#' + place.id" [actionLabel]="text.open" /></li>}</ul></div>
      </div>`,
    })
    class FixtureCard {
      text = text;
      picture = picture;
      variants = ['compact', 'featured'] as const;
    }
    return mountAngular(root, FixtureCard);
  },
};

export default fixture;
