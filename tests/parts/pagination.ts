import type { Fixture } from './support';

const texts = { label: 'Pages', totalPages: 500, previousLabel: 'Previous', nextLabel: 'Next', getPageLabel: 'Page {page}', getGapLabel: 'Pages {start} to {end}', jumpLabel: 'Page number', goLabel: 'Go' };

export default {
  vanilla: `<nav class="hw-pagination" data-hw="pagination" aria-label="Pages" data-hw-total="500" data-hw-current="1" data-hw-page-label="Page {page}" data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Page number" data-hw-go-label="Go">
    <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous"></button><span data-hw-pagination-items></span><button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next"></button></nav>
    <nav class="hw-pagination" id="off" aria-label="Pages" data-hw-total="500" data-hw-current="1" data-hw-page-label="Page {page}" data-hw-gap-label="Pages {start} to {end}" data-hw-jump-label="Page number" data-hw-go-label="Go">
    <button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="previous" data-hw-previous type="button" aria-label="Previous"></button><span data-hw-pagination-items></span><button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-page="next" data-hw-next type="button" aria-label="Next"></button></nav>`,
  start: (root, { createPagination }) => createPagination(root.querySelector<HTMLElement>('#off')!, { disabled: true }),
  react: ({ Pagination }, h) => [h(Pagination, texts), h(Pagination, { ...texts, disabled: true })],
  vue: ({ Pagination }, h) => [h(Pagination, texts), h(Pagination, { ...texts, disabled: true })],
  angular: `<hw-pagination label="Pages" [totalPages]="500" previousLabel="Previous" nextLabel="Next" getPageLabel="Page {page}" getGapLabel="Pages {start} to {end}" jumpLabel="Page number" goLabel="Go" />
    <hw-pagination disabled label="Pages" [totalPages]="500" previousLabel="Previous" nextLabel="Next" getPageLabel="Page {page}" getGapLabel="Pages {start} to {end}" jumpLabel="Page number" goLabel="Go" />`,
} satisfies Fixture;
