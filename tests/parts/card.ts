import type { Fixture } from './support';

export default {
  vanilla: `<article class="hw-card" data-variant="outlined"><header class="hw-card-header">Title</header><div class="hw-card-body">Text</div><footer class="hw-card-footer">Actions</footer></article>
    <a class="hw-card hw-card-action" role="link" aria-disabled="true" data-disabled="true" tabindex="-1"><header class="hw-card-header">Title</header><div class="hw-card-body">Link</div><footer class="hw-card-footer">More</footer></a>`,
  react: ({ Card }, h) => [h(Card, { variant: 'outlined', header: 'Title', footer: 'Actions' }, 'Text'), h(Card, { href: '/a', disabled: true, header: 'Title', footer: 'More' }, 'Link')],
  vue: ({ Card }, h) => [h(Card, { variant: 'outlined' }, { header: () => 'Title', footer: () => 'Actions', default: () => 'Text' }), h(Card, { href: '/a', disabled: true }, { header: () => 'Title', footer: () => 'More', default: () => 'Link' })],
  angular: '<hw-card variant="outlined"><span hwCardHeader>Title</span>Text<span hwCardFooter>Actions</span></hw-card><hw-card href="/a" disabled><span hwCardHeader>Title</span>Link<span hwCardFooter>More</span></hw-card>',
} satisfies Fixture;
