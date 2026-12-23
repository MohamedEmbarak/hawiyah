import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { account } from '../../core/test/fixtures/field-markup';
import { boxParts } from '../../core/test/fixtures/input-box';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const identifier = `<hw-identifier-field label="${account.label}" invalidMessage="${account.invalidMessage}" format="iban"`;

describe('icons inside a field', () => {
  it('[tf-icon] stand in one box with the input, at the start and at the end', () => {
    const { root } = page(`<hw-text-field label="البريد" icon="message-01" iconEnd="arrow-right-01" />${identifier} name="iban" icon="file-01" /><hw-password-field label="كلمة المرور" icon="lock-password" showLabel="إظهار" hideLabel="إخفاء" />`);
    const [text, number, password] = root.querySelectorAll('.hw-field');
    expect(boxParts(text!.querySelector('.hw-input-control')!)).toEqual(['start message-01', 'input', 'end arrow-right-01 turns']); expect([...text!.children].map(part => part.className)).toEqual(['hw-label', 'hw-input-control']);
    expect([...number!.children].map(part => part.className || part.getAttribute('type'))).toEqual(['hw-label', 'hw-input-control', 'hidden']); expect(boxParts(number!.children[1]!)).toEqual(['start file-01', 'input']);
    expect(boxParts(password!.querySelector('.hw-password-control')!)).toEqual(['start lock-password', 'input', 'button']);
  });
  it('[tf-icon-none] a field without an icon keeps the plain input', () => {
    const { root } = page(`<hw-text-field aria-label="الاسم" />${identifier} />`);
    expect(root.querySelector('.hw-input-control')).toBeNull(); expect([...root.querySelectorAll('.hw-field > input')]).toHaveLength(2);
  });
  it('[tf-icon-stays] an icon that goes or comes keeps the input, with its focus and its text', () => {
    const { root, update } = page<{ icon?: string; iconEnd?: string }>('<hw-text-field label="البريد" [icon]="icon" [iconEnd]="iconEnd" />', { icon: undefined, iconEnd: undefined });
    const input = () => root.querySelector('input')!, first = input(); first.focus(); first.value = 'sara'; first.dispatchEvent(new Event('input'));
    for (const [icon, iconEnd, parts] of [['message-01', undefined, ['start message-01', 'input']], ['message-01', 'tick-02', ['start message-01', 'input', 'end tick-02']], [undefined, 'tick-02', ['input', 'end tick-02']], [undefined, undefined, ['input']]] as const) {
      update({ icon, iconEnd }); expect(boxParts(root.querySelector('.hw-input-control')!)).toEqual(parts); expect(input()).toBe(first); expect(document.activeElement).toBe(first); expect(first.value).toBe('sara');
    }
  });
});
