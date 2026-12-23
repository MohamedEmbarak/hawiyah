// Bundles packages/vanilla/browser/index.ts into one classic script, dist/browser/hawiyah.min.js, for pages without a
// build step. build.mjs calls it after the package itself, because the script is made from the published modules.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("../", import.meta.url));
const vanilla = resolve(root, "packages/vanilla");
const read = (...path) => readFileSync(resolve(...path), "utf8");
const { version } = JSON.parse(read(vanilla, "package.json"));

const output = await build({
  configFile: false,
  root: vanilla,
  logLevel: "error",
  build: {
    write: false,
    target: "es2022",
    minify: true,
    // A script without exports needs no name; the option is required for this format.
    lib: { entry: resolve(vanilla, "browser/index.ts"), name: "Hawiyah", formats: ["iife"], fileName: () => "hawiyah.min.js" },
  },
});
const files = [output].flat().flatMap((result) => result.output);
if (files.length !== 1 || files[0].type !== "chunk") throw new Error(`build-browser: one file expected, got ${files.map((file) => file.fileName).join(", ")}`);
const [{ code, modules }] = files;

// Each package inside the file is named in its first comment. A new one stops the build here, and has to be added to
// this list, to NOTICE and to packages/vanilla/NOTICE.
const packages = {
  "@internationalized/date": `Copyright 2020 Adobe, Apache License 2.0. Portions are based on code from the
  TC39 Temporal proposal and from ICU; the NOTICE file of https://github.com/adobe/react-spectrum holds their licences`,
};
const included = new Map();
for (const id of Object.keys(modules)) {
  const [, folder, name] = /^(.*\/node_modules\/)((?:@[^/]+\/)?[^/]+)\//.exec(id.replaceAll("\\", "/")) ?? [];
  if (name && !included.has(name)) included.set(name, JSON.parse(read(folder, name, "package.json")));
}
const licences = [...included].sort(([a], [b]) => a.localeCompare(b)).map(([name, manifest]) => {
  if (!packages[name] || manifest.license !== "Apache-2.0") throw new Error(`build-browser: ${name} (${manifest.license}) is not named in the comment of the file and in NOTICE`);
  return `- ${name} ${manifest.version}, ${packages[name]}`;
});
const [owner] = /^Copyright .+$/m.exec(read(root, "NOTICE"));
const banner = `Hawiyah ${version} for pages without a build step: @hawiyah/vanilla and @hawiyah/core
${owner}
Licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0

It includes
${licences.join("\n")}
- an Umm al-Qura calendar table derived from HijriDate 2.3.0, under this licence:

${read(root, "packages/core/third-party/hijridate-LICENSE.txt").trim()}`;
const directory = resolve(vanilla, "dist/browser");
mkdirSync(directory, { recursive: true });
writeFileSync(resolve(directory, "hawiyah.min.js"), `/*!\n${banner.replace(/^/gm, " * ").replace(/ +$/gm, "")}\n */\n${code.trim()}\n`);
console.log(`Built dist/browser/hawiyah.min.js with ${[...included.keys()].join(" and ")}.`);
