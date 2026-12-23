// The files for teams without npm as one archive, hawiyah-<version>.zip: the script, the stylesheet with its icons and
// fonts, the licences and a page that uses them. check-packages.mjs makes it from the packages that it has verified, and
// the publish workflow adds it to the release.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

/** A zip archive of `[path, content]` entries. The same files give the same bytes: it keeps no time and no owner. */
export function zip(entries) {
  const contents = [], directory = [];
  let offset = 0;
  for (const [path, content] of [...entries].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (/[^ -~]/.test(path)) throw new Error(`browser-archive: ${path} has a letter outside ASCII`);
    const name = Buffer.from(path), packed = deflateRawSync(content, { level: 9 });
    // Version 2.0, no flags, deflate, 1 January 1980, checksum and sizes, length of the name, no extra field.
    const fields = Buffer.alloc(26);
    for (const [index, value] of [20, 0, 8, 0, 33].entries()) fields.writeUInt16LE(value, index * 2);
    for (const [index, value] of [crc32(content), packed.length, content.length].entries()) fields.writeUInt32LE(value, 10 + index * 4);
    fields.writeUInt16LE(name.length, 22);
    contents.push(Buffer.from("PK\x03\x04"), fields, name, packed);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(offset, 10);
    directory.push(Buffer.from("PK\x01\x02\x14\x00"), fields, place, name);
    offset += 30 + name.length + packed.length;
  }
  const size = directory.reduce((sum, part) => sum + part.length, 0), end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...contents, ...directory, end]);
}

/** Writes the archive from the folders of the two packages. Returns its entries by their path inside the archive. */
export function writeBrowserArchive({ vanilla, styles, example, file }) {
  const { version } = JSON.parse(readFileSync(resolve(vanilla, "package.json"), "utf8"));
  const files = new Map([["example.html", readFileSync(example)], ["hawiyah.min.js", readFileSync(resolve(vanilla, "dist/browser/hawiyah.min.js"))]]);
  for (const name of ["styles.min.css", "reset.css", "fonts.css"]) files.set(name, readFileSync(resolve(styles, "dist", name)));
  for (const entry of readdirSync(resolve(styles, "dist/assets"), { recursive: true, withFileTypes: true }))
    if (entry.isFile()) {
      const path = resolve(entry.parentPath, entry.name);
      files.set(path.slice(resolve(styles, "dist").length + 1).replaceAll("\\", "/"), readFileSync(path));
    }
  files.set("LICENSE", readFileSync(resolve(vanilla, "LICENSE")));
  // Both packages name what they include. In the archive the files lie beside the page, not in dist.
  const notices = [vanilla, styles].flatMap((folder) => readFileSync(resolve(folder, "NOTICE"), "utf8").trim().split(/\n{2,}/));
  files.set("NOTICE", Buffer.from(`${[...new Set(notices)].join("\n\n").replaceAll(/dist\/(?:browser\/)?/g, "")}\n`));
  const entries = [...files].map(([path, content]) => [`hawiyah-${version}/${path}`, content]);
  writeFileSync(file, zip(entries));
  return new Map(entries);
}
