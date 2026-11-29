// 404.html, removal of index.csr.html, skip links of the language pages, licences, preview files, sitemap.xml,
// verification of the prerendered routes and of the sitemap.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { writeLicences } from "../postbuild/licences.mjs";
import { addRootNoscript, moveNotFound, removeClientShell, rewriteSkipLinks, writePreviewFiles } from "../postbuild/postbuild.mjs";
import { writeSitemap } from "../postbuild/sitemap.mjs";
import { verifyRoutes } from "../postbuild/verify-routes.mjs";

export default {
  id: "70-postbuild",
  configurations: ["production", "development"],
  generate: false,
  preview: true,
  async run(ctx) {
    const browserDir = join(ctx.guideDir, ctx.browserDir);
    const generatedDir = join(ctx.guideDir, ctx.generatedDir);
    moveNotFound(browserDir);
    removeClientShell(browserDir);
    addRootNoscript(browserDir);
    rewriteSkipLinks(browserDir);
    const licences = writeLicences({ guideDir: ctx.guideDir, browserDir, noticeFile: join(ctx.guideDir, "../NOTICE") });
    if (ctx.preview) {
      const manifest = JSON.parse(readFileSync(join(ctx.guideDir, "package.json"), "utf8"));
      const versions = Object.fromEntries(Object.entries(manifest.dependencies).filter(([name]) => name.startsWith("@hawiyah/"))
        // A preview manifest names file:../../package-check/hawiyah-<name>-<version>.tgz.
        .map(([name, value]) => [name, String(value).match(/-(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\.tgz$/)?.[1] ?? value]));
      writePreviewFiles(browserDir, ctx.preview, versions);
    }
    const routesFile = join(ctx.guideDir, ctx.outDir, "prerendered-routes.json");
    const { siteOrigin } = JSON.parse(readFileSync(join(generatedDir, "build-info.json"), "utf8"));
    const urls = writeSitemap({ browserDir, routesFile, siteOrigin, basePath: ctx.basePath });
    const manifestFile = join(generatedDir, "content", "manifest.json");
    const result = verifyRoutes({
      browserDir,
      basePath: ctx.basePath,
      preview: ctx.preview !== null,
      features: JSON.parse(readFileSync(join(generatedDir, "features.json"), "utf8")),
      manifest: existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : null,
      prerenderedRoutesFile: routesFile,
      siteOrigin,
    });
    ctx.summary.prerenderedPages = result.pages;
    ctx.log(`${result.documents} documents verified (${result.pages} pages), ${licences.length} licence files, sitemap.xml with ${urls} URLs`);
  },
};
