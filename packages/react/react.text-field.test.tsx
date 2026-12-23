import { act } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { account } from '../core/test/fixtures/field-markup.js';
import { boxParts } from '../core/test/fixtures/input-box.js';
import { IdentifierField, PasswordField, TextField } from './src/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await act(async () => root.unmount()); document.body.replaceChildren(); });
async function mount(node: ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host); roots.push(root);
  const render = (next: ReactNode) => act(async () => root.render(next)); await render(node);
  return { host, render, input: () => host.querySelector<HTMLInputElement>('.hw-input')!, box: () => host.querySelector('.hw-input-control') };
}

describe('icons inside a field', () => {
  it('[tf-icon] stand in one box with the input, at the start and at the end', async () => {
    const { host, box } = await mount(<TextField label="البريد" icon="message-01" iconEnd="arrow-right-01" />);
    expect(boxParts(box()!)).toEqual(['start message-01', 'input', 'end arrow-right-01 turns']); expect([...host.querySelector('.hw-field')!.children].map(part => part.className)).toEqual(['hw-label', 'hw-input-control']);
    expect((await mount(<IdentifierField {...account} format="iban" name="iban" icon="file-01" />)).host.querySelector('.hw-field')!.innerHTML).toMatch(/^<label.*<\/label><div class="hw-input-control"><span.*<input.*><\/div><input type="hidden"/);
    expect(boxParts((await mount(<PasswordField label="كلمة المرور" icon="lock-password" showLabel="إظهار" hideLabel="إخفاء" />)).host.querySelector('.hw-password-control')!)).toEqual(['start lock-password', 'input', 'button']);
  });
  it('[tf-icon-none] a field without an icon keeps the plain input', async () => {
    const { host, box } = await mount(<TextField aria-label="الاسم" />); expect(box()).toBeNull(); expect(host.firstElementChild!.localName).toBe('input');
    expect((await mount(<IdentifierField {...account} format="iban" />)).box()).toBeNull();
  });
  it('[tf-icon-stays] an icon that goes or comes keeps the input, with its focus and its text', async () => {
    const field = (icon?: string, iconEnd?: string) => <TextField label="البريد" icon={icon} iconEnd={iconEnd} />;
    const { render, input, box } = await mount(field()); const first = input(); first.focus(); first.value = 'sara';
    for (const [icon, iconEnd, parts] of [['message-01', undefined, ['start message-01', 'input']], ['message-01', 'tick-02', ['start message-01', 'input', 'end tick-02']], [undefined, 'tick-02', ['input', 'end tick-02']], [undefined, undefined, ['input']]] as const) {
      await render(field(icon, iconEnd)); expect(boxParts(box()!)).toEqual(parts); expect(input()).toBe(first); expect(document.activeElement).toBe(first); expect(first.value).toBe('sara');
    }
    await render(<TextField label="البريد" />); expect(input()).toBe(first);
  });
});
