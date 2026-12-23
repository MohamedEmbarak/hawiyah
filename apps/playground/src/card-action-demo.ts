import type { Locale } from './data';

export function cardActionMarkup(locale: Locale, framework: 'vanilla' | 'react' | 'vue' | 'angular'): string {
  const t = (en: string, ar: string) => locale === 'ar' ? ar : en;
  const title = t('Service details', 'تفاصيل الخدمة');
  const description = t('Review the requirements before applying.', 'راجع المتطلبات قبل التقديم.');
  const action = t('View requirements', 'عرض المتطلبات');
  const destination = `<p class="hw-hint" id="card-details">${t('Prepare identity details and supporting documents.', 'جهّز بيانات الهوية والمستندات الداعمة.')}</p>`;
  const card = `variant="outlined" title="${title}" description="${description}" href="#card-details"`;
  if (framework === 'react') return `<><Card ${card} headingLevel={2} actionLabel="${action}" />${destination.replace('class=', 'className=')}</>`;
  if (framework === 'vue') return `<Card ${card} :heading-level="2" action-label="${action}" />${destination}`;
  if (framework === 'angular') return `<hw-card ${card} [headingLevel]="2" actionLabel="${action}" />${destination}`;
  return `<article class="hw-card hw-card-action" data-variant="outlined"><header class="hw-card-header" data-orientation="vertical"><h2 class="hw-card-title" id="service-title">${title}</h2><div class="hw-card-description">${description}</div></header><footer class="hw-card-footer"><a class="hw-button hw-card-link" id="service-action" data-variant="secondary" href="#card-details" aria-labelledby="service-action service-title">${action}</a></footer></article>${destination}`;
}

export function cardActionRecipe(locale: Locale) {
  return {
    title: locale === 'ar' ? 'بطاقة بإجراء واضح' : 'Card with an explicit action',
    markup: cardActionMarkup(locale, 'vanilla'),
    react: `import { Card } from '@hawiyah/react';\n\nexport default function Example() { return (${cardActionMarkup(locale, 'react')}); }`,
    vue: `<script setup>\nimport { Card } from '@hawiyah/vue';\n</script>\n<template>${cardActionMarkup(locale, 'vue')}</template>`,
    angular: `import { Component } from '@angular/core';\nimport { HwCardComponent } from '@hawiyah/angular';\n\n@Component({selector:'app-root', standalone:true, imports:[HwCardComponent], template:\`${cardActionMarkup(locale, 'angular')}\`})\nexport class AppComponent {}`,
  };
}
