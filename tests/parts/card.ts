import type { Fixture } from './support';

// A card with a picture and every text, one that opens, one that leads somewhere and cannot be used, and one that the
// application puts together from the parts.
const icon = '<span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light" aria-hidden="true"><span class="hw-icon" data-icon="building-03" aria-hidden="true"></span></span>';
export default {
  vanilla: `<article class="hw-card" data-variant="outlined" data-media-placement="start"><div class="hw-card-media">Picture</div><div class="hw-card-content"><header class="hw-card-header" data-orientation="vertical" data-actions="true">${icon}<h3 class="hw-card-title">Title</h3><div class="hw-card-description">Text</div><div class="hw-card-actions">Save</div></header><div class="hw-card-body">More</div><footer class="hw-card-footer">Facts</footer></div></article>
    <article class="hw-card" data-hw="card" data-hw-expand-label="More" data-hw-collapse-label="Less"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title">Title</h3></header><div class="hw-card-expand"><button class="hw-button" data-variant="link" data-size="sm" aria-expanded="false">More</button></div><div class="hw-card-details">Fees</div></article>
    <article class="hw-card hw-card-action" data-disabled="true"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title">Title</h3><p class="hw-card-reason" id="reason">Later</p></header><footer class="hw-card-footer"><a class="hw-button hw-card-link" data-variant="secondary" role="link" aria-disabled="true" tabindex="0" aria-describedby="reason">Start</a></footer></article>
    <article class="hw-card hw-card-action"><div class="hw-card-media">Picture</div><header class="hw-card-header" data-orientation="vertical">${icon}<h3 class="hw-card-title"><a class="hw-card-link" href="/a">Title</a></h3><div class="hw-card-description">Text</div></header><div class="hw-card-body">More</div><footer class="hw-card-footer">Facts</footer></article>`,
  react: ({ Card, CardRoot, CardMedia, CardHeader, CardIcon, CardTitle, CardLink, CardDescription, CardBody, CardFooter }, h) => [
    h(Card, { variant: 'outlined', mediaPlacement: 'start', media: 'Picture', icon: 'building-03', title: 'Title', description: 'Text', actions: 'Save', footer: 'Facts' }, 'More'),
    h(Card, { title: 'Title', details: 'Fees', expandLabel: 'More', collapseLabel: 'Less' }),
    h(Card, { title: 'Title', href: '/a', actionLabel: 'Start', disabled: true, disabledReason: 'Later' }),
    h(CardRoot, null, h(CardMedia, null, 'Picture'), h(CardHeader, null, h(CardIcon, { icon: 'building-03' }), h(CardTitle, null, h(CardLink, { href: '/a' }, 'Title')), h(CardDescription, null, 'Text')), h(CardBody, null, 'More'), h(CardFooter, null, 'Facts')),
  ],
  vue: ({ Card, CardRoot, CardMedia, CardHeader, CardIcon, CardTitle, CardLink, CardDescription, CardBody, CardFooter }, h) => [
    h(Card, { variant: 'outlined', mediaPlacement: 'start', icon: 'building-03', title: 'Title', description: 'Text' }, { media: () => 'Picture', actions: () => 'Save', default: () => 'More', footer: () => 'Facts' }),
    h(Card, { title: 'Title', expandLabel: 'More', collapseLabel: 'Less' }, { details: () => 'Fees' }),
    h(Card, { title: 'Title', href: '/a', actionLabel: 'Start', disabled: true, disabledReason: 'Later' }),
    h(CardRoot, null, () => [h(CardMedia, null, () => 'Picture'), h(CardHeader, null, () => [h(CardIcon, { icon: 'building-03' }), h(CardTitle, null, () => h(CardLink, { href: '/a' }, () => 'Title')), h(CardDescription, null, () => 'Text')]), h(CardBody, null, () => 'More'), h(CardFooter, null, () => 'Facts')]),
  ],
  angular: `<hw-card variant="outlined" mediaPlacement="start" icon="building-03" title="Title" description="Text"><span hwCardMedia>Picture</span><span hwCardActions>Save</span>More<span hwCardFooter>Facts</span></hw-card>
    <hw-card title="Title" expandLabel="More" collapseLabel="Less"><span hwCardDetails>Fees</span></hw-card>
    <hw-card title="Title" href="/a" actionLabel="Start" disabled disabledReason="Later" />
    <article hwCardRoot><div hwCardMedia>Picture</div><header hwCardHeader><hw-card-icon icon="building-03" /><h3 hwCardTitle><a hwCardLink href="/a">Title</a></h3><div hwCardDescription>Text</div></header><div hwCardBody>More</div><footer hwCardFooter>Facts</footer></article>`,
} satisfies Fixture;
