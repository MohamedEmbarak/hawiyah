// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { formatNumber, formatRiyal, formatRiyalToParts, SAUDI_RIYAL_SIGN } from '../src/index.js';

const RLM = '\u200F';

describe('Saudi riyal formatting', () => {
  it('names the Unicode sign, not the older rial sign', () => {
    expect(SAUDI_RIYAL_SIGN).toBe('⃁');
    expect(SAUDI_RIYAL_SIGN).not.toBe('﷼');
  });

  it('keeps Intl placement: before the number in English, after it in Arabic', () => {
    expect(formatRiyal(1234.5, { locale: 'en' })).toMatch(/^⃁\s1,234\.50$/u);
    expect(formatRiyal(1234.5, { locale: 'ar-SA' })).toMatch(new RegExp(`^${RLM}1,234\\.50\\s⃁${RLM}$`, 'u'));
  });

  it('changes only the currency part and keeps every other part of Intl', () => {
    for (const locale of ['en', 'ar-SA']) {
      const intl = new Intl.NumberFormat(locale, { style: 'currency', currency: 'SAR', numberingSystem: 'latn' }).formatToParts(98765.4);
      const parts = formatRiyalToParts(98765.4, { locale });
      expect(parts.map(part => part.type)).toEqual(intl.map(part => part.type));
      for (const [index, part] of parts.entries()) expect(part.value).toBe(part.type === 'currency' ? SAUDI_RIYAL_SIGN : intl[index]!.value);
      expect(parts.filter(part => part.type === 'currency')).toHaveLength(1);
    }
  });

  it('writes Latin digits even when the caller asks for Arabic-Indic ones', () => {
    const text = formatRiyal(1250, { locale: 'ar-SA', numberingSystem: 'arab', maximumFractionDigits: 0 });
    expect(text).toContain('1,250');
    expect(text).not.toMatch(/[٠-٩]/u);
  });

  it('passes number options through, and the number matches formatNumber', () => {
    expect(formatRiyal(1250, { locale: 'en', maximumFractionDigits: 0 })).toMatch(/^⃁\s1,250$/u);
    expect(formatRiyal(-5, { locale: 'en', currencySign: 'accounting' })).toMatch(/^\(⃁\s5\.00\)$/u);
    expect(formatRiyal(12n, { locale: 'en' })).toMatch(/^⃁\s12\.00$/u);
    const number = formatRiyalToParts(1234.5, { locale: 'ar-SA' }).filter(part => ['integer', 'group', 'decimal', 'fraction'].includes(part.type)).map(part => part.value).join('');
    expect(number).toBe(formatNumber(1234.5, { locale: 'ar-SA', minimumFractionDigits: 2 }));
  });

  it('keeps direction marks that an ICU version places inside the currency label', () => {
    const parts = (currency: string): Intl.NumberFormatPart[] => [
      { type: 'integer', value: '5' }, { type: 'literal', value: '\u00A0' }, { type: 'currency', value: currency },
    ];
    const spy = vi.spyOn(Intl.NumberFormat.prototype, 'formatToParts');
    try {
      spy.mockReturnValueOnce(parts(`ر.س.${RLM}`));
      expect(formatRiyal(5, { locale: 'ar-SA' })).toBe(`5\u00A0⃁${RLM}`);
      spy.mockReturnValueOnce(parts(`${RLM}\u061Cر.س.\u200E`));
      expect(formatRiyalToParts(5, { locale: 'ar-SA' }).at(-1)).toEqual({ type: 'currency', value: `${RLM}\u061C⃁\u200E` });
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps the currency fixed to SAR whatever the options say', () => {
    const loose = { locale: 'en', currency: 'USD', style: 'percent', currencyDisplay: 'name' } as unknown as Parameters<typeof formatRiyal>[1];
    expect(formatRiyal(3, loose)).toMatch(/^⃁\s3\.00$/u);
  });
});
