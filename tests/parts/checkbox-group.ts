import type { Fixture } from './support';

export default {
  vanilla: `<fieldset class="hw-field hw-checkbox-group" data-hw="checkbox-group" data-orientation="horizontal" aria-invalid="true"><legend class="hw-label">Way</legend><div class="hw-choice-list"><label class="hw-choice" for="post"><input class="hw-checkbox" type="checkbox" id="post" name="way" value="post" aria-labelledby="post-label" aria-describedby="post-text"><span id="post-label">Post</span><span class="hw-choice-description" id="post-text">A week</span></label></div><p class="hw-error">Choose one.</p></fieldset>`,
  react: ({ CheckboxGroup }, h) => [h(CheckboxGroup, { label: 'Way', orientation: 'horizontal', error: 'Choose one.', options: [{ value: 'post', label: 'Post', description: 'A week' }] })],
  vue: ({ CheckboxGroup }, h) => [h(CheckboxGroup, { label: 'Way', orientation: 'horizontal', error: 'Choose one.', options: [{ value: 'post', label: 'Post', description: 'A week' }] })],
  angular: `<hw-checkbox-group label="Way" orientation="horizontal" error="Choose one." [options]="[{value: 'post', label: 'Post', description: 'A week'}]" />`,
} satisfies Fixture;
