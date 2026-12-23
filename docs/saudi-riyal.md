# Saudi riyal display

The Saudi riyal sign is the Unicode character `⃁` (U+20C1, SAUDI RIYAL SIGN).
Hawiyah treats it as text, with an SVG of the same outline for places that
cannot hold text. Do not substitute the separate older U+FDFC rial sign.

## The character

`@hawiyah/styles` self-hosts HawiyahRiyal, a 2.5 kB font that holds this one
character, and the font tokens `--hw-font-sans` and `--hw-font-mono` name it
first. Wherever Hawiyah sets text, `⃁` therefore renders with the bundled glyph,
whether or not the operating system knows the character yet. Its
`unicode-range` is U+20C1 alone: letters and digits never use it, and a browser
downloads the file only when a page contains the character. One face serves
every weight, so bold text shows the same symbol rather than a synthesized one.
Interface typography and numeric input behavior stay unchanged.

The class `hw-riyal` sets the same family on an element of its own. Use it
around the symbol in text whose font stack is not Hawiyah's, and in an input
addon, where it sizes the symbol as an adornment (`--hw-riyal-input-size`,
1.75rem by default).

## The SVG

`@hawiyah/styles/assets/saudi-riyal.svg` draws the same outline as one SVG path
in a 24-unit square, filled with `currentColor`.

- As an icon, it follows `hw-icon`: the current text colour and the icon size.

  ```html
  <span class="hw-icon" data-icon="saudi-riyal" aria-hidden="true"></span>
  ```

- As an image, it serves where Hawiyah's stylesheet does not reach, such as an
  email or a document: `<img src="saudi-riyal.svg" alt="ريال سعودي">`.

Prefer the character in running text: it copies, searches and wraps as text.

## Amounts

Keep a localized currency name available to assistive technology: speech
engines do not all name U+20C1 yet. Hide the symbol and add the name as
visually hidden text, and use `bdi` around an amount embedded in
mixed-direction content.

```html
<bdi>200 <span class="hw-riyal" aria-hidden="true">⃁</span><span class="hw-sr-only">ريال سعودي</span></bdi>
```

`@hawiyah/core` formats the amount. `formatRiyal` and `formatRiyalToParts` keep
everything `Intl.NumberFormat` produces for the currency `SAR`, with Latin
digits, and replace only its currency label with U+20C1. Intl decides where the
sign goes: before the number in English, and after it in Arabic, which puts it
to the left of the number in right-to-left text. The locale is required, as for
every Intl helper of Hawiyah.

```ts
import { formatRiyal, formatRiyalToParts } from '@hawiyah/core';

formatRiyal(1250, { locale: 'en', maximumFractionDigits: 0 });    // "⃁ 1,250"
formatRiyal(1250, { locale: 'ar-SA', maximumFractionDigits: 0 }); // "1,250 ⃁", with Intl's direction marks
```

`formatRiyalToParts` returns the parts, so a template can wrap the sign:

```tsx
<bdi>
  {formatRiyalToParts(amount, { locale }).map((part, index) =>
    part.type === 'currency' ? <span key={index} className="hw-riyal" aria-hidden="true">{part.value}</span> : part.value)}
  <span className="hw-sr-only">{currencyName}</span>
</bdi>
```

In an amount input, name the currency in the label, such as “Amount in Saudi
riyals” / “المبلغ بالريال السعودي”, and make the symbol addon decorative, as the
[InputGroup examples](components/input-group.md) do. Keep numeric values
numeric, and keep `SAR` as the currency code in APIs and storage. Number
validation, minimum and decimal-step constraints remain native.

Stat accepts this pattern for its value and trend in every framework: React
nodes, the Vue `#value` and `#trend` slots, and Angular `[hwStatValue]` and
`[hwStatTrend]` content. It also takes the sign with its hidden name as the unit
of a plain number, smaller and quieter than the number, through `unit`, `#unit` or
`[hwStatUnit]`; `unitPlacement` is then the side where Intl puts the sign, `start`
in English and `end` in Arabic. The guide's amount addon, service fees and copyable
examples use it too.

## Source and license

HawiyahRiyal is a renamed subset of **Noto Naskh Arabic 2.021**. Only U+20C1 and
the required missing-glyph entry remain; the symbol's outline and advance width
are unchanged. `saudi-riyal.svg` writes the same two contours as an SVG path,
scaled uniformly into its 24-unit square with no point added, moved or
redrawn. Neither is an official export of the symbol. The original font is
Copyright 2022 The Noto Project Authors, under SIL OFL 1.1, and the SVG is
distributed under the same license. The complete license, the source and
archive hashes, and the reproducible recipes of the font and the SVG are in
`packages/styles/src/assets/fonts/riyal-LICENSE.txt` and `riyal-provenance.json`.
The styles package and the deployed guide retain those notices. The OFL license
remains separate from Hawiyah's Apache 2.0 license.
