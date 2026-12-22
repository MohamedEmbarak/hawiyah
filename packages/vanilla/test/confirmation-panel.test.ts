import { resetTextWarnings } from '@hawiyah/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { enhance } from '../src/index.js';

// ConfirmationPanel is static markup in HTML: only its copy button has a controller, the one of CopyButton.
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.replaceChildren(); delete (navigator as { clipboard?: unknown }).clipboard; vi.restoreAllMocks(); });
const markup = '<section class="hw-confirmation" data-tone="success" aria-labelledby="sent-title"><span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>'
  + '<h1 class="hw-confirmation-title" id="sent-title" tabindex="-1">تم إرسال الطلب</h1>'
  + '<p class="hw-confirmation-reference"><span>رقم الطلب</span> <bdi class="hw-confirmation-reference-value" id="sent-reference">HW-1024</bdi><span class="hw-copy" data-hw="copy-button" data-hw-target="sent-reference" data-hw-label="نسخ رقم الطلب" data-hw-copied-message="تم النسخ" data-hw-failed-message="تعذر النسخ"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message"></span></span></p>'
  + '<div class="hw-confirmation-actions"><a class="hw-link" href="#requests">طلباتي</a></div></section>';

it('[cp-copy] [cp-focus] [cp-rtl] [cp-cleanup] enhance() binds the copy button, takes no focus and restores the markup', async () => {
  const writeText = vi.fn(async () => {}); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  document.body.innerHTML = `<div dir="rtl">${markup}</div>`; const root = document.querySelector('section')!, before = root.cloneNode(true);
  for (let turn = 1; turn <= 2; turn++) {
    const cleanup = enhance(document.body); const button = root.querySelector('button')!;
    expect(document.activeElement).toBe(document.body); expect(button.getAttribute('aria-label')).toBe('نسخ رقم الطلب');
    button.click(); await vi.waitFor(() => expect(root.querySelector('[role=status]')!.textContent).toBe('تم النسخ')); expect(writeText).toHaveBeenNthCalledWith(turn, 'HW-1024');
    cleanup(); expect(root.isEqualNode(before)).toBe(true);
  }
  expect(warn).not.toHaveBeenCalled();
  const heading = document.getElementById(root.getAttribute('aria-labelledby')!)!; heading.focus(); expect(document.activeElement).toBe(heading);
});
