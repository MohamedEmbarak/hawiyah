import { createApp, h, nextTick, reactive, type App, type VNodeChild } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { account } from '../../core/test/fixtures/field-markup.js';
import { boxParts } from '../../core/test/fixtures/input-box.js';
import { IdentifierField, PasswordField, TextField } from '../src/index.js';

const apps: App[] = [];
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
async function mount(render: () => VNodeChild) {
  const host = document.createElement('div'); document.body.append(host); const app = createApp({ render }); apps.push(app); app.mount(host); await nextTick();
  return { host, input: () => host.querySelector<HTMLInputElement>('.hw-input')!, box: () => host.querySelector('.hw-input-control') };
}

describe('icons inside a field', () => {
  it('[tf-icon] stand in one box with the input, at the start and at the end', async () => {
    const { host, box } = await mount(() => h(TextField, { label: 'البريد', icon: 'message-01', 'icon-end': 'arrow-right-01' }));
    expect(boxParts(box()!)).toEqual(['start message-01', 'input', 'end arrow-right-01 turns']); expect([...host.querySelector('.hw-field')!.children].map(part => part.className)).toEqual(['hw-label', 'hw-input-control']);
    expect((await mount(() => h(IdentifierField, { ...account, format: 'iban', name: 'iban', icon: 'file-01' }))).host.querySelector('.hw-field')!.innerHTML).toMatch(/^<label.*<\/label><div class="hw-input-control"><span.*<input.*><\/div><input type="hidden"/);
    expect(boxParts((await mount(() => h(PasswordField, { label: 'كلمة المرور', icon: 'lock-password', showLabel: 'إظهار', hideLabel: 'إخفاء' }))).host.querySelector('.hw-password-control')!)).toEqual(['start lock-password', 'input', 'button']);
  });
  it('[tf-icon-none] a field without an icon keeps the plain input', async () => {
    const { host, box } = await mount(() => h(TextField, { 'aria-label': 'الاسم' })); expect(box()).toBeNull(); expect(host.firstElementChild!.localName).toBe('input');
    expect((await mount(() => h(IdentifierField, { ...account, format: 'iban' }))).box()).toBeNull();
  });
  it('[tf-icon-stays] an icon that goes or comes keeps the input, with its focus and its text', async () => {
    const state = reactive<{ icon?: string; iconEnd?: string }>({ icon: undefined, iconEnd: undefined });
    const { input, box } = await mount(() => h(TextField, { label: 'البريد', icon: state.icon, 'icon-end': state.iconEnd })); const first = input(); first.focus(); first.setAttribute('data-first', '');
    for (const [icon, iconEnd, parts] of [['message-01', undefined, ['start message-01', 'input']], ['message-01', 'tick-02', ['start message-01', 'input', 'end tick-02']], [undefined, 'tick-02', ['input', 'end tick-02']], [undefined, undefined, ['input']]] as const) {
      Object.assign(state, { icon, iconEnd }); await nextTick(); expect(boxParts(box()!)).toEqual(parts); expect(input()).toBe(first); expect(document.activeElement).toBe(first);
    }
  });
});
