// sitemap.xml (build step 70): one <url> per prerendered page of a language, with
// the absolute address of its canonical and the hreflang alternates that
// HeadService writes (ar, en and x-default). The root language chooser, the 404
// document and language redirects are left out. checkSitemap() is the
// verification of verify-routes.mjs: every <loc> is a prerendered route and equals
// the canonical of its page, and every page with a canonical is listed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const SITEMAP_FILE = "sitemap.xml";
const LANGS = ["ar", "en"];

const escapeXml = (value) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
const unescapeXml = (value) => value.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[name]);

/** A prerendered route ('/hawiyah/en/components/button') as a base-relative page path ('en/components/button/'). */
export function routePath(route, basePath) {
  const prefix = basePath.replace(/\/$/, "");
  const rest = route.startsWith(prefix) ? route.slice(prefix.length) : route;
  const trimmed = rest.replace(/^\/+/, "").replace(/\/+$/, "");
  return trimmed ? `${trimmed}/` : "";
}

/** The routes Angular reports in prerendered-routes.json, as base-relative page paths. */
export function prerenderedPaths(routesFile, basePath) {
  return Object.keys(JSON.parse(readFileSync(routesFile, "utf8")).routes ?? {}).map((route) => routePath(route, basePath));
}

const isRedirect = (html) => /<meta http-equiv="refresh"/.test(html) && !/<noscript><meta http-equiv="refresh"/.test(html);

/** The pages a sitemap lists: language pages only, no redirect, in route order. */
export function sitemapPaths({ browserDir, paths }) {
  return paths.filter((path) => {
    if (!LANGS.includes(path.split("/")[0])) return false;
    const file = join(browserDir, path, "index.html");
    return existsSync(file) && !isRedirect(readFileSync(file, "utf8"));
  });
}

/** The sitemap document for base-relative page paths under <siteOrigin><basePath>. */
export function sitemapXml({ paths, siteOrigin, basePath }) {
  const absolute = (path) => escapeXml(`${siteOrigin}${basePath}${path}`);
  const urls = paths.map((path) => {
    const inner = path.slice(path.indexOf("/") + 1);
    const alternates = [...LANGS.map((lang) => [lang, `${lang}/${inner}`]), ["x-default", ""]]
      .map(([hreflang, href]) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${absolute(href)}"/>`);
    return [`  <url>`, `    <loc>${absolute(path)}</loc>`, ...alternates, `  </url>`].join("\n");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/** Writes <browserDir>/sitemap.xml from prerendered-routes.json. Returns the number of URLs. */
export function writeSitemap({ browserDir, routesFile, siteOrigin, basePath }) {
  const paths = sitemapPaths({ browserDir, paths: prerenderedPaths(routesFile, basePath) });
  if (paths.length === 0) throw new Error("postbuild: the sitemap has no page");
  writeFileSync(join(browserDir, SITEMAP_FILE), sitemapXml({ paths, siteOrigin, basePath }));
  return paths.length;
}

/** The href of the canonical link of a document, or null. */
export function canonicalOf(html) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (/\srel="canonical"/i.test(tag)) return unescapeXml(/\shref="([^"]*)"/i.exec(tag)?.[1] ?? "");
  }
  return null;
}

/**
 * Problems of <browserDir>/sitemap.xml: a <loc> that is not a prerendered route or
 * not the canonical of its page, and a page with a canonical that is not listed.
 * @param {{ browserDir: string, siteOrigin: string, basePath: string, pages: string[], routes?: string[] }} options
 *   pages: the base-relative files of the page documents; routes: the prerendered page paths.
 */
export function checkSitemap({ browserDir, siteOrigin, basePath, pages, routes }) {
  const file = join(browserDir, SITEMAP_FILE);
  if (!existsSync(file)) return [`${SITEMAP_FILE}: missing`];
  const xml = readFileSync(file, "utf8");
  const problems = [];
  const prefix = `${siteOrigin}${basePath}`;
  const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => unescapeXml(match[1]));
  if (locs.length === 0) problems.push(`${SITEMAP_FILE}: no <loc>`);
  const listed = new Set();
  for (const loc of locs) {
    if (!loc.startsWith(prefix)) {
      problems.push(`${SITEMAP_FILE}: <loc> ${loc} is not under ${prefix}`);
      continue;
    }
    const path = loc.slice(prefix.length);
    if (listed.has(path)) problems.push(`${SITEMAP_FILE}: <loc> ${loc} is listed twice`);
    listed.add(path);
    if (routes && !routes.includes(path)) problems.push(`${SITEMAP_FILE}: <loc> ${loc} is not a prerendered route`);
    const page = join(browserDir, path, "index.html");
    if (!existsSync(page)) {
      problems.push(`${SITEMAP_FILE}: <loc> ${loc} has no document`);
      continue;
    }
    const canonical = canonicalOf(readFileSync(page, "utf8"));
    if (canonical !== loc) problems.push(`${SITEMAP_FILE}: <loc> ${loc} differs from the canonical of ${path}index.html (${canonical ?? "none"})`);
  }
  for (const doc of pages) {
    const canonical = canonicalOf(readFileSync(join(browserDir, doc), "utf8"));
    if (canonical && !locs.includes(canonical)) problems.push(`${SITEMAP_FILE}: ${doc} has the canonical ${canonical} and is not listed`);
  }
  return problems;
}
