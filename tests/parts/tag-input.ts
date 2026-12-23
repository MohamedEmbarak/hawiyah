import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-field"><label class="hw-label" for="topics">Topics</label><div class="hw-tag-input" data-hw="tag-input" data-hw-value='["Permits"]' data-hw-remove-label="Remove {tag}"><ul role="list" data-hw-tags><li class="hw-chip">Permits<button type="button" aria-label="Remove Permits"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button><input type="hidden" value="Permits"></li></ul><input class="hw-input" id="topics" data-hw-tag-input></div></div>`,
  react: ({ TagInput }, h) => [h(TagInput, { label: 'Topics', defaultValue: ['Permits'], getRemoveLabel: 'Remove {tag}' })],
  vue: ({ TagInput }, h) => [h(TagInput, { label: 'Topics', defaultValue: ['Permits'], getRemoveLabel: 'Remove {tag}' })],
  angular: `<hw-tag-input label="Topics" [value]="['Permits']" getRemoveLabel="Remove {tag}" />`,
} satisfies Fixture;
