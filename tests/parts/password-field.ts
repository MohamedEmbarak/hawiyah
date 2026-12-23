import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-field hw-password-field" data-hw="password-field"><label class="hw-label" for="password">Password</label><div class="hw-password-control"><input class="hw-input" id="password" type="password" data-size="lg" data-variant="filled" data-hw-password-input>
    <button class="hw-button hw-password-toggle" type="button" data-variant="ghost" data-size="lg" data-toggle-variant="icon" aria-label="Show" aria-pressed="false" data-hw-password-toggle data-hw-hide-label="Hide"><span class="hw-password-icon" aria-hidden="true"></span></button></div></div>`,
  react: ({ PasswordField }, h) => [h(PasswordField, { label: 'Password', showLabel: 'Show', hideLabel: 'Hide', size: 'lg', variant: 'filled' })],
  vue: ({ PasswordField }, h) => [h(PasswordField, { label: 'Password', showLabel: 'Show', hideLabel: 'Hide', size: 'lg', variant: 'filled' })],
  angular: '<hw-password-field label="Password" showLabel="Show" hideLabel="Hide" size="lg" variant="filled" />',
} satisfies Fixture;
