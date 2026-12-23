import type { Fixture } from './support';

const texts = { label: 'Was it useful?', yesLabel: 'Yes', noLabel: 'No', commentLabel: 'Comment', submitLabel: 'Send', successMessage: 'Thank you.', reasonsLabel: 'Why?', yesReasons: [{ value: 'a', label: 'Clear' }], choiceVariant: 'icon-text' as const };

export default {
  vanilla: `<div class="hw-feedback" data-hw="feedback" role="group" aria-labelledby="question" data-choice-variant="icon-text" data-hw-success-message="Thank you."><p id="question">Was it useful?</p>
    <div class="hw-feedback-actions"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-value="yes" aria-pressed="true"><span class="hw-icon hw-feedback-icon" data-icon="thumbs-up" aria-hidden="true"></span><span class="hw-feedback-label">Yes</span></button><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-value="no" aria-pressed="false"><span class="hw-icon hw-feedback-icon" data-icon="thumbs-down" aria-hidden="true"></span><span class="hw-feedback-label">No</span></button></div>
    <div class="hw-feedback-comment" data-hw-feedback-comment><fieldset class="hw-field hw-feedback-reasons"><legend class="hw-label">Why?</legend><label class="hw-choice"><input class="hw-checkbox" type="checkbox" value="a">Clear</label></fieldset>
      <div class="hw-field"><label class="hw-label" for="comment">Comment</label><textarea class="hw-textarea" id="comment" data-size="md" data-variant="outline"></textarea></div><button type="button" class="hw-button" data-variant="primary" data-size="md" data-hw-feedback-submit>Send</button></div><p role="status" data-hw-feedback-status></p></div>`,
  react: ({ Feedback }, h) => [h(Feedback, { ...texts, defaultValue: { helpful: true, comment: '', reasons: [] } })],
  vue: ({ Feedback }, h) => [h(Feedback, { ...texts, defaultValue: { helpful: true, comment: '', reasons: [] } })],
  angular: '<hw-feedback label="Was it useful?" yesLabel="Yes" noLabel="No" commentLabel="Comment" submitLabel="Send" successMessage="Thank you." reasonsLabel="Why?" choiceVariant="icon-text" [yesReasons]="reasons" [value]="value" />',
  state: { reasons: [{ value: 'a', label: 'Clear' }], value: { helpful: true, comment: '', reasons: [] } },
} satisfies Fixture;
