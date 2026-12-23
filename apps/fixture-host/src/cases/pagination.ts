// Six rows of pages: links that a small router follows, with a status for a phone; buttons with words beside the arrows; the
// short form in a narrow card; a list whose length is not known; a long list with a field for the page; and one that is off.
import { Component, signal, type OnDestroy } from '@angular/core';
import { HwPaginationComponent } from '@hawiyah/angular';
import { Pagination, type PaginationProps } from '@hawiyah/react';
import { createPagination } from '@hawiyah/vanilla';
import { Pagination as VuePagination } from '@hawiyah/vue';
import { useEffect, useState } from 'react';
import { h as vh, onBeforeUnmount, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Row { id: string; label: string; page: number; totalPages?: number; hasNextPage?: boolean; link?: boolean; status?: boolean; display?: 'compact'; words?: boolean; disabled?: boolean; narrow?: boolean }
const content = (t: FixtureContext['t']) => ({
  texts: {
    previousLabel: t('Previous page', 'الصفحة السابقة'), nextLabel: t('Next page', 'الصفحة التالية'), getPageLabel: t('Page {page}', 'الصفحة {page}'), getGapLabel: t('Pages {start} to {end}', 'الصفحات من {start} إلى {end}'),
    jumpLabel: t('Page number', 'رقم الصفحة'), goLabel: t('Go', 'انتقال'),
  },
  statusLabel: t('Page {page} of {total}', 'الصفحة {page} من {total}'),
  rows: [
    { id: 'links', label: t('Requests', 'الطلبات'), page: 11, totalPages: 20, link: true, status: true },
    { id: 'words', label: t('Licences', 'الرخص'), page: 5, totalPages: 9, words: true },
    { id: 'compact', label: t('Messages', 'الرسائل'), page: 3, totalPages: 12, status: true, display: 'compact', words: true, narrow: true },
    { id: 'open', label: t('Events', 'الفعاليات'), page: 8, hasNextPage: true },
    { id: 'long', label: t('Records', 'السجلات'), page: 5000, totalPages: 10000, link: true },
    { id: 'off', label: t('Archive', 'الأرشيف'), page: 2, totalPages: 20, link: true, disabled: true },
  ] as Row[],
});
/** A router for the hash: `#links-12` is page 12 of the first row. */
const addressOf = (id: string) => (page: number) => `#${id}-${page}`;
const watchHash = (show: (id: string, page: number) => void) => {
  const read = () => { const [, id, page] = /^#(\w+)-(\d+)$/.exec(location.hash) ?? []; if (id) show(id, Number(page)); };
  addEventListener('hashchange', read); return () => removeEventListener('hashchange', read);
};
const card = 'inline-size: min(20rem, 100%);';

export default {
  vanilla(root, { t }) {
    const { rows, texts, statusLabel } = content(t);
    html(root, rows.map(({ id, label, link, words, narrow }) => {
      const arrow = (side: 'previous' | 'next', name: string) => { const tag = link ? 'a' : 'button'; return `<${tag} class="hw-button hw-pagination-arrow" data-variant="ghost"${link ? '' : ' type="button"'} data-hw-${side} data-hw-page="${side}"${words ? '' : ` aria-label="${name}"`}>${words ? `<span class="hw-pagination-arrow-label">${name}</span>` : ''}</${tag}>`; };
      return `<div data-pages="${id}" style="${narrow ? card : ''}"><nav class="hw-pagination" data-hw="pagination" aria-label="${label}">${arrow('previous', texts.previousLabel)}<span class="hw-pagination-items" data-hw-pagination-items></span>${arrow('next', texts.nextLabel)}</nav></div>`;
    }).join(''));
    const controllers = new Map(rows.map(({ id, page, totalPages, hasNextPage, link, status, display, disabled }) => [id, createPagination(root.querySelector<HTMLElement>(`[data-pages="${id}"] .hw-pagination`)!, {
      page, totalPages, hasNextPage, display, disabled, getPageHref: link ? addressOf(id) : undefined, getStatusLabel: status ? statusLabel : undefined, getPageLabel: texts.getPageLabel, getGapLabel: texts.getGapLabel, jumpLabel: texts.jumpLabel, goLabel: texts.goLabel,
    })]));
    const stop = watchHash((id, page) => controllers.get(id)?.select(page));
    return () => { stop(); controllers.forEach((controller) => controller.destroy()); };
  },
  react(root, { t }) {
    const { rows, texts, statusLabel } = content(t);
    const Pages = ({ id, label, page, totalPages, hasNextPage, link, status, display, words, disabled }: Row) => {
      const [shown, setShown] = useState(page); useEffect(() => watchHash((row, next) => { if (row === id) setShown(next); }), [id]);
      return h(Pagination, { ...texts, label, page: shown, totalPages, hasNextPage, display, disabled, showArrowLabels: words, getStatusLabel: status ? statusLabel : undefined, ...(link ? { getPageHref: addressOf(id) } : { onPageChange: setShown }) } as PaginationProps);
    };
    return mountReact(root, h('div', null, rows.map((row) => h('div', { key: row.id, 'data-pages': row.id, style: row.narrow ? { inlineSize: 'min(20rem, 100%)' } : undefined }, h(Pages, row)))));
  },
  vue(root, { t }) {
    const { rows, texts, statusLabel } = content(t);
    return mountVue(root, { setup() {
      const shown = ref(Object.fromEntries(rows.map(({ id, page }) => [id, page]))); onBeforeUnmount(watchHash((id, page) => { shown.value[id] = page; }));
      return () => rows.map(({ id, label, totalPages, hasNextPage, link, status, display, words, disabled, narrow }) => vh('div', { key: id, 'data-pages': id, style: narrow ? card : undefined }, [
        vh(VuePagination, { ...texts, label, page: shown.value[id], 'onUpdate:page': (page: number) => { shown.value[id] = page; }, totalPages, hasNextPage, display, disabled, showArrowLabels: words, getPageHref: link ? addressOf(id) : undefined, getStatusLabel: status ? statusLabel : undefined }),
      ]));
    } });
  },
  angular(root, { t }) {
    const { rows, texts, statusLabel } = content(t);
    @Component({
      selector: 'fixture-pagination',
      standalone: true,
      imports: [HwPaginationComponent],
      template: `@for (row of rows; track row.id) {<div [attr.data-pages]="row.id" [style]="row.narrow ? card : ''"><hw-pagination [label]="row.label" [page]="shown()[row.id]!" (pageChange)="show(row.id, $event)" [totalPages]="row.totalPages" [hasNextPage]="row.hasNextPage" [display]="row.display ?? 'responsive'" [disabled]="!!row.disabled" [showArrowLabels]="!!row.words"
        [getPageHref]="hrefs[row.id]" [getStatusLabel]="row.status ? statusLabel : undefined" [previousLabel]="texts.previousLabel" [nextLabel]="texts.nextLabel" [getPageLabel]="texts.getPageLabel" [getGapLabel]="texts.getGapLabel" [jumpLabel]="texts.jumpLabel" [goLabel]="texts.goLabel" /></div>}`,
    })
    class FixturePagination implements OnDestroy {
      rows = rows; texts = texts; statusLabel = statusLabel; card = card;
      hrefs: Record<string, ((page: number) => string) | undefined> = Object.fromEntries(rows.map(({ id, link }) => [id, link ? addressOf(id) : undefined]));
      shown = signal<Record<string, number>>(Object.fromEntries(rows.map(({ id, page }) => [id, page])));
      show(id: string, page: number) { this.shown.update((pages) => ({ ...pages, [id]: page })); }
      private stop = watchHash((id, page) => this.show(id, page));
      ngOnDestroy() { this.stop(); }
    }
    return mountAngular(root, FixturePagination);
  },
} satisfies FixtureCase;
