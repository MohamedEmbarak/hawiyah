import { expect, it } from 'vitest';
import { sheet } from './cascade';

it('[tf-icon-room] a browser without :has(), such as Firefox 120, keeps both sides of the text free', () => {
  const [, fallback] = /@supports not selector\(:has\(\*\)\) \{\s*\.hw-input-control \{([^}]*)\}/.exec(sheet('text-field.css'))!;
  for (const side of ['start', 'end']) expect(fallback).toContain(`--_hw-room-${side}: calc(var(--_hw-input-${side}) + var(--_hw-input-icon) + var(--hw-space-2));`);
});
