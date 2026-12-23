import type { Fixture } from './support';

const words = { label: 'Pages', previousLabel: 'Previous', nextLabel: 'Next', getPageLabel: 'Page {page}', getGapLabel: 'Pages {start} to {end}', jumpLabel: 'Page number', goLabel: 'Go' };
const texts = { ...words, totalPages: 500 };
/** Links with their words, and a status in place of the numbers. */
const links = { ...words, page: 2, totalPages: 3, getPageHref: '?page={page}', showArrowLabels: true, getStatusLabel: 'Page {page} of {total}', display: 'compact' as const };
const named = 'data-hw-page-label="Page {page}" data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Page number" data-hw-go-label="Go"';
const inputs = 'label="Pages" previousLabel="Previous" nextLabel="Next" getPageLabel="Page {page}" getGapLabel="Pages {start} to {end}" jumpLabel="Page number" goLabel="Go"';

export default {
  vanilla: `<nav class="hw-pagination" data-hw="pagination" aria-label="Pages" data-hw-total="500" data-hw-current="1" ${named}>
    <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous"></button><span data-hw-pagination-items></span><button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next"></button></nav>
    <nav class="hw-pagination" id="off" aria-label="Pages" data-hw-total="500" data-hw-current="1" ${named}>
    <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous"></button><span data-hw-pagination-items></span><button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next"></button></nav>
    <nav class="hw-pagination" data-hw="pagination" aria-label="Pages" data-display="compact" data-hw-total="3" data-hw-current="2" data-hw-page-href="?page={page}" data-hw-status-label="Page {page} of {total}" ${named}>
    <a class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous><span class="hw-pagination-arrow-label">Previous</span></a><span data-hw-pagination-items></span><a class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next><span class="hw-pagination-arrow-label">Next</span></a></nav>`,
  start: (root, { createPagination }) => createPagination(root.querySelector<HTMLElement>('#off')!, { disabled: true }),
  react: ({ Pagination }, h) => [h(Pagination, texts), h(Pagination, { ...texts, disabled: true }), h(Pagination, links)],
  vue: ({ Pagination }, h) => [h(Pagination, texts), h(Pagination, { ...texts, disabled: true }), h(Pagination, links)],
  angular: `<hw-pagination ${inputs} [totalPages]="500" /><hw-pagination ${inputs} [totalPages]="500" disabled />
    <hw-pagination ${inputs} [totalPages]="3" [page]="2" getPageHref="?page={page}" showArrowLabels getStatusLabel="Page {page} of {total}" display="compact" />`,
} satisfies Fixture;
