// The rules of a stylesheet without comments and spaces. No rule is merged, moved or rewritten, so the short file styles a
// page as the readable one does. A general minifier would drop the older of two values that are there for older browsers.
export function minifyCss(css) {
  const kept = [];
  const keep = (text) => `\0${kept.push(text) - 1}\0`;
  const restore = (text) => text.replace(/\0(\d+)\0/g, (_, index) => restore(kept[index]));
  return restore(css
    .replace(/("(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|url\(\s*[^"'()\s]+\s*\))|\/\*[\s\S]*?\*\//g, (_, text) => text ? keep(text) : "")
    .replace(/\s+/g, " ")
    // A script can read the value of a custom property, and `--name: ;` needs its space to be valid in older browsers.
    .replace(/([{};] ?)(--[\w-]+) ?:([^;{}]*)(?=[;}])/g, (_, before, name, value) => `${before}${name}:${keep(value.trim() || " ")}`)
    .replace(/ ?([{};,]) ?/g, "$1")
    .replace(/([(:]) /g, "$1")
    .replace(/ (\)|!important)/g, "$1")
    .replace(/;}/g, "}")
    .trim());
}
