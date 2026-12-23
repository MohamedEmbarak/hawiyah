import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-choice" for="post"><input class="hw-radio" type="radio" id="post" name="way" value="post" aria-invalid="true">By post</label></div>',
  react: ({ Radio }, h) => [h(Radio, { label: 'By post', name: 'way', value: 'post', 'aria-invalid': true })],
  vue: ({ Radio }, h) => [h(Radio, { label: 'By post', name: 'way', value: 'post', 'aria-invalid': 'true' })],
  angular: '<div class="hw-field"><label class="hw-choice" for="post"><input class="hw-radio" type="radio" id="post" name="way" value="post" aria-invalid="true">By post</label></div>',
} satisfies Fixture;
