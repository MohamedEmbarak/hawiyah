// confirmation-panel-tones: the two other tones of the panel and the parts that the success case cannot show with it: an
// info panel with a title alone, and a warning panel under a level 2 heading with a reference that is too long for one
// line of a phone, without a copy button, and with a link as its only action.
import { Component } from '@angular/core';
import { HwConfirmationPanelComponent, HwLinkComponent } from '@hawiyah/angular';
import { ConfirmationPanel, Link } from '@hawiyah/react';
import { ConfirmationPanel as VueConfirmationPanel, Link as VueLink } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  info: t('Your request is being checked', 'طلبك قيد التدقيق'),
  warning: {
    title: t('Your request was sent, but the approval of the building owner is missing', 'أُرسل طلبك، لكن تنقصه موافقة مالك المبنى'),
    description: t('Add the approval within ten days. After that, the request closes and you start again.', 'أضف الموافقة خلال عشرة أيام. بعد ذلك يُغلق الطلب وتبدأ من جديد.'),
    referenceLabel: t('Request number', 'رقم الطلب'),
    reference: 'COMMERCIAL-LICENCE-RIYADH-2026-0000451200',
  },
  content: t('You can also bring the original to a service centre.', 'يمكنك أيضًا إحضار الأصل إلى أحد مراكز الخدمة.'),
  add: t('Add the missing document', 'إضافة المستند الناقص'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { info, warning, content, add } = texts(t);
    html(
      root,
      `<div class="hw-stack">
        <section class="hw-confirmation" data-tone="info" aria-labelledby="vanilla-info-title"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="information-circle" aria-hidden="true"></span></span><h1 class="hw-confirmation-title" id="vanilla-info-title" tabindex="-1">${info}</h1></section>
        <section class="hw-confirmation" data-tone="warning" aria-labelledby="vanilla-warning-title"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="alert-02" aria-hidden="true"></span></span><h2 class="hw-confirmation-title" id="vanilla-warning-title" tabindex="-1">${warning.title}</h2><p class="hw-confirmation-description">${warning.description}</p><p class="hw-confirmation-reference"><span>${warning.referenceLabel}</span> <bdi class="hw-confirmation-reference-value">${warning.reference}</bdi></p><div class="hw-confirmation-content"><p>${content}</p></div><div class="hw-confirmation-actions"><a class="hw-link" href="#add">${add}</a></div></section>
      </div>`,
    );
    return () => undefined;
  },
  react(root, { t }) {
    const { info, warning, content, add } = texts(t);
    return mountReact(
      root,
      h('div', { className: 'hw-stack' }, h(ConfirmationPanel, { title: info, tone: 'info' }), h(ConfirmationPanel, { ...warning, tone: 'warning', headingLevel: 2, actions: h(Link, { href: '#add' }, add) }, h('p', null, content))),
    );
  },
  vue(root, { t }) {
    const { info, warning, content, add } = texts(t);
    return mountVue(root, {
      render: () =>
        vh('div', { class: 'hw-stack' }, [
          vh(VueConfirmationPanel, { title: info, tone: 'info' }),
          vh(VueConfirmationPanel, { ...warning, tone: 'warning', headingLevel: 2 }, { default: () => vh('p', content), actions: () => vh(VueLink, { href: '#add' }, () => add) }),
        ]),
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-confirmation-panel-tones',
      standalone: true,
      imports: [HwConfirmationPanelComponent, HwLinkComponent],
      template: `<div class="hw-stack">
        <hw-confirmation-panel [title]="text.info" tone="info" />
        <hw-confirmation-panel [title]="text.warning.title" [headingLevel]="2" tone="warning" [description]="text.warning.description" [referenceLabel]="text.warning.referenceLabel" [reference]="text.warning.reference"><p>{{ text.content }}</p><a hwLink hwConfirmationActions href="#add">{{ text.add }}</a></hw-confirmation-panel>
      </div>`,
    })
    class FixtureConfirmationPanelTones {
      text = text;
    }
    return mountAngular(root, FixtureConfirmationPanelTones);
  },
};

export default fixture;
