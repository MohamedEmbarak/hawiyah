// Post-build file moves (build step 70): the prerendered 404 route becomes 404.html,
// which GitHub Pages serves for every missing path; index.csr.html (the client-only
// shell of the '**' route) is removed; the skip link of every language page points
// at the page itself; preview builds receive preview.json and robots.txt.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Moves <browserDir>/404/index.html to <browserDir>/404.html and asserts the move. */
export function moveNotFound(browserDir) {
  const from = join(browserDir, "404", "index.html");
  const to = join(browserDir, "404.html");
  if (!existsSync(from)) throw new Error("postbuild: 404/index.html was not prerendered");
  renameSync(from, to);
  const folder = join(browserDir, "404");
  if (readdirSync(folder).length > 0) throw new Error("postbuild: 404/ holds files besides index.html");
  rmdirSync(folder);
  if (!existsSync(to) || existsSync(folder)) throw new Error("postbuild: moving 404/index.html to 404.html failed");
  return to;
}

export const ROOT_NOSCRIPT = '<noscript><meta http-equiv="refresh" content="0; url=ar/"></noscript>';

/**
 * Readers of the root document without script go to the default language. The
 * element is written into the prerendered index.html only (after the pre-paint
 * script): an application that inserted it at run time would trigger the refresh
 * in the browser too.
 */
export function addRootNoscript(browserDir) {
  const file = join(browserDir, "index.html");
  const html = readFileSync(file, "utf8");
  if (html.includes(ROOT_NOSCRIPT)) return file;
  const at = html.indexOf("</script>");
  if (at < 0 || at > html.indexOf("</head>")) throw new Error("postbuild: index.html has no pre-paint script in its head");
  const end = at + "</script>".length;
  writeFileSync(file, html.slice(0, end) + ROOT_NOSCRIPT + html.slice(end));
  return file;
}

const MAIN = /<main\b[^>]*\sid="main"/;
const SKIP_LINK = /<a\b[^>]*\sclass="(?:[^"]*\s)?hw-skip-link(?:\s[^"]*)?"[^>]*>/;

/** The base-relative path of a prerendered page: en/components/button/index.html is en/components/button/. */
export function pagePath(file) {
  return file.split(sep).join("/").replace(/index\.html$/, "");
}

/**
 * The skip link the portal header prerenders is href="#main", which resolves
 * against <base href> to the root document instead of the page. Every page of a
 * language that has main#main gets its own base-relative path before the
 * fragment (en/components/button/#main), so the link works before hydration and
 * without script; after hydration the adapter's binding sets its own value.
 * Open item: the portal header of the 0.3.1 release renders a document-relative
 * href when a <base> element is present, and this rewrite is then removed.
 * @returns {number} The number of documents rewritten.
 */
export function rewriteSkipLinks(browserDir, langs = ["ar", "en"]) {
  let count = 0;
  const visit = (dir) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.name === "index.html") {
        const html = readFileSync(path, "utf8");
        if (!MAIN.test(html)) continue;
        const link = SKIP_LINK.exec(html)?.[0];
        if (!link) throw new Error(`postbuild: ${relative(browserDir, path)} has main#main and no skip link`);
        if (!/\shref="[^"]*"/.test(link)) throw new Error(`postbuild: the skip link of ${relative(browserDir, path)} has no href`);
        const rewritten = link.replace(/\shref="[^"]*"/, ` href="${pagePath(relative(browserDir, path))}#main"`);
        if (rewritten === link) continue;
        writeFileSync(path, html.replace(link, rewritten));
        count++;
      }
    }
  };
  for (const lang of langs) visit(join(browserDir, lang));
  return count;
}

/** Deletes index.csr.html; it is not served. */
export function removeClientShell(browserDir) {
  const file = join(browserDir, "index.csr.html");
  const existed = existsSync(file);
  rmSync(file, { force: true });
  return existed;
}

/**
 * Preview builds only: preview.json names the commit and the tarballs, robots.txt
 * keeps crawlers away.
 * @param {string} browserDir
 * @param {{ commit: string, tarballsDir: string }} preview
 * @param {Record<string, string>} versions Package name to version, from package.json.
 */
export function writePreviewFiles(browserDir, preview, versions) {
  const packages = {};
  for (const [name, version] of Object.entries(versions)) {
    const file = join(preview.tarballsDir, `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`);
    if (!existsSync(file)) throw new Error(`postbuild: preview tarball ${file} is missing`);
    packages[name] = { version, tarballSha512: createHash("sha512").update(readFileSync(file)).digest("base64") };
  }
  const json = { commit: preview.commit, builtAt: new Date().toISOString(), packages };
  writeFileSync(join(browserDir, "preview.json"), `${JSON.stringify(json, null, 2)}\n`);
  writeFileSync(join(browserDir, "robots.txt"), "User-agent: *\nDisallow: /\n");
  return json;
}
