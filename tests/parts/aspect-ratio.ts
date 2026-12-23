import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-aspect-ratio" data-fit="contain"><img src="photo.png" alt=""></div>',
  react: ({ AspectRatio }, h) => [h(AspectRatio, { 'data-fit': 'contain' } as object, h('img', { src: 'photo.png', alt: '' }))],
  vue: ({ AspectRatio }, h) => [h(AspectRatio, { 'data-fit': 'contain' }, () => h('img', { src: 'photo.png', alt: '' }))],
  angular: '<hw-aspect-ratio data-fit="contain"><img src="photo.png" alt=""></hw-aspect-ratio>',
} satisfies Fixture;
