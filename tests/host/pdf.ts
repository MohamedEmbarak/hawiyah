import { inflateSync } from 'node:zlib';

const arabic = /\p{Script=Arabic}/u;

/**
 * The pages of a PDF from Chromium: what draws each page, with its colours, and its text without white space, because a PDF
 * holds runs of glyphs and no words. A run from right to left is stored from left to right and marked as reversed, and so
 * are the words of a line whose spaces come from another font; both come back in the order in which they are read.
 */
export function pdfPages(file: Buffer): { text: string; drawing: string }[] {
  const source = file.toString('latin1');
  const objects = new Map<string, { dictionary: string; content: () => string }>();
  for (const { 0: head, 1: id, index } of source.matchAll(/(?<=[\r\n])(\d+) 0 obj\s+/gu)) {
    const start = index + head.length, end = source.slice(start).search(/\bstream\r?\n|\bendobj\b/u) + start;
    const dictionary = source.slice(start, end);
    objects.set(id!, {
      dictionary,
      content: () => {
        const from = source.indexOf('\n', end) + 1, data = file.subarray(from, from + Number(/\/Length (\d+)/u.exec(dictionary)![1]));
        return (dictionary.includes('/FlateDecode') ? inflateSync(data) : data).toString('latin1');
      },
    });
  }
  const object = (id: string) => objects.get(id)!;
  /** The objects that a page or a drawing calls by a name: /F4 is a font, /X7 a drawing. */
  const named = (dictionary: string, kind: string) => new Map([...(new RegExp(`/${kind} <<([^>]*)>>`, 'u').exec(dictionary)?.[1] ?? '').matchAll(/\/(\w+) (\d+) 0 R/gu)].map(([, name, id]) => [name!, id!]));
  const characters = (hex: string) => String.fromCharCode(...(hex.match(/.{4}/gu) ?? []).map((unit) => parseInt(unit, 16)));
  const fonts = new Map<string, (codes: string) => string[]>();
  const font = (id: string) => {
    const { dictionary } = object(id), glyphs = new Map<number, string>(), map = /\/ToUnicode (\d+) 0 R/u.exec(dictionary);
    for (const [, kind, lines] of (map ? object(map[1]!).content() : '').matchAll(/beginbf(char|range)([^]*?)endbf/gu)) {
      for (const [, first, last, target] of lines!.matchAll(kind === 'char' ? /<(\w+)>() <(\w+)>/gu : /<(\w+)> <(\w+)> <(\w+)>/gu)) {
        const from = parseInt(first!, 16), text = characters(target!);
        for (let code = from; code <= (last ? parseInt(last, 16) : from); code += 1) glyphs.set(code, text.slice(0, -1) + String.fromCharCode(text.charCodeAt(text.length - 1) + code - from));
      }
    }
    const size = dictionary.includes('/Type0') ? /.{4}/gu : /.{2}/gu;
    return (codes: string) => (codes.match(size) ?? []).map((code) => glyphs.get(parseInt(code, 16)) ?? '');
  };
  const read = (id: string, resources: string): { text: string; drawing: string } => {
    const names = named(resources, 'Font'), drawings = named(resources, 'XObject');
    let drawing = object(id).content(), run: string[] = [], reversed = false, replaced = false, placed = false, x = 0, y = 0, decode: (codes: string) => string[] = () => [];
    const runs: { text: string; x: number; y: number }[] = [];
    for (const [token, name, actual, codes, form, left, line, place] of drawing.matchAll(/\/(\w+) [\d.]+ Tf|\/ActualText <FEFF(\w*)>|<(\w+)>(?=[^<>]*T[jJ])|\/(\w+) Do|([-\d.]+) ([-\d.]+) T([md])\b|\/ReversedChars|\bEMC\b|\bET\b/gu)) {
      if (name) {
        const key = names.get(name)!;
        if (!fonts.has(key)) fonts.set(key, font(key));
        decode = fonts.get(key)!;
      } else if (actual !== undefined) { run.push(characters(actual)); replaced = true; }
      else if (codes) { placed = true; if (!replaced) run.push(...decode(codes)); }
      else if (form) {
        const key = drawings.get(form)!;
        if (object(key).dictionary.includes('/Form')) { const inner = read(key, object(key).dictionary); runs.push({ text: inner.text, x: 0, y: NaN }); drawing += inner.drawing; }
      }
      // A run begins where its first glyph stands: at a point of the page (Tm) and as far from it as the first step (Td) says.
      else if (place === 'm') { x = Number(left); y = Number(line); } else if (place) { if (!placed) x += Number(left); }
      else if (token === '/ReversedChars') reversed = true;
      else if (token === 'EMC') replaced = false;
      else { runs.push({ text: (reversed ? run.reverse() : run).join(''), x, y }); run = []; reversed = false; placed = false; }
    }
    let text = '', words: typeof runs = [];
    for (const item of [...runs.filter((part) => part.text.trim()), { text: '', x: 0, y: NaN }]) {
      if (item.y !== words[0]?.y || !arabic.test(item.text)) { text += words.sort((a, b) => b.x - a.x).map((word) => word.text).join(''); words = []; }
      if (arabic.test(item.text)) words.push(item); else text += item.text;
    }
    return { text: text.normalize('NFKC').replaceAll(/\s/gu, ''), drawing };
  };
  const pages = (id: string): { text: string; drawing: string }[] => {
    const { dictionary } = object(id), kids = /\/Kids \[([^\]]*)\]/u.exec(dictionary);
    if (kids) return [...kids[1]!.matchAll(/(\d+) 0 R/gu)].flatMap(([, kid]) => pages(kid!));
    return [read(/\/Contents (\d+) 0 R/u.exec(dictionary)![1]!, dictionary)];
  };
  const catalog = [...objects.values()].find(({ dictionary }) => dictionary.includes('/Type /Catalog'))!;
  return pages(/\/Pages (\d+) 0 R/u.exec(catalog.dictionary)![1]!);
}
