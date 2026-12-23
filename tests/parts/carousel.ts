import type { Fixture } from './support';

const texts = { label: 'Notices', previousLabel: 'Back', nextLabel: 'On', getSlideLabel: '{position} of {total}', emptyLabel: 'None', indicatorsLabel: 'Choose' };

export default {
  apart: { 'hw-carousel-slide-title': 'only Angular has slides with a title' },
  vanilla: `<section class="hw-carousel" data-hw="carousel" aria-label="Notices" data-hw-slide-label="{position} of {total}" data-hw-empty-label="None"><div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track"><div class="hw-carousel-slide" data-hw-slide>One</div><div class="hw-carousel-slide" data-hw-slide>Two</div></div></div>
    <div class="hw-carousel-controls hw-inline"><div class="hw-carousel-pagination" role="group" aria-label="Choose"><button class="hw-carousel-dot" type="button" data-hw-carousel-dot="0"></button><button class="hw-carousel-dot" type="button" data-hw-carousel-dot="1"></button></div>
      <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" type="button" data-variant="secondary" data-size="md" data-hw-previous aria-label="Back"></button><button class="hw-button hw-carousel-arrow" type="button" data-variant="secondary" data-size="md" data-hw-next aria-label="On"></button></div><span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span></div></section>
    <section class="hw-carousel" data-hw="carousel" aria-label="Notices" data-hw-slide-label="{position} of {total}" data-hw-empty-label="None"><div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track"><p class="hw-carousel-empty">None</p></div></div>
    <div class="hw-carousel-controls hw-inline"><div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" type="button" data-variant="secondary" data-size="md" data-hw-previous aria-label="Back"></button><button class="hw-button hw-carousel-arrow" type="button" data-variant="secondary" data-size="md" data-hw-next aria-label="On"></button></div><span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span></div></section>`,
  react: ({ Carousel }, h) => [h(Carousel, { ...texts, slides: ['One', 'Two'] }), h(Carousel, { ...texts, slides: [] })],
  vue: ({ Carousel }, h) => [h(Carousel, { ...texts, slides: ['One', 'Two'] }), h(Carousel, { ...texts, slides: [] })],
  angular: `<hw-carousel label="Notices" previousLabel="Back" nextLabel="On" getSlideLabel="{position} of {total}" emptyLabel="None" indicatorsLabel="Choose" [slides]="[{title: 'First', content: 'One'}, {content: 'Two'}]" />
    <hw-carousel label="Notices" previousLabel="Back" nextLabel="On" getSlideLabel="{position} of {total}" emptyLabel="None" indicatorsLabel="Choose" [slides]="[]" />`,
} satisfies Fixture;
