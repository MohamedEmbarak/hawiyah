// Publishes the seven @hawiyah packages to npm from the tarballs that
// check-packages.mjs builds and verifies. Without --publish this is a dry run.
//
//   node scripts/publish-packages.mjs              build, verify, npm publish --dry-run
//   node scripts/publish-packages.mjs --publish    build, verify, publish for real
//   --tag <name>                                   npm dist-tag (default: latest,
//                                                  or next for a prerelease version)
//   --registry <url>                               publish to this registry instead of
//                                                  the one npm is configured with, such
//                                                  as a private mirror of the release
//   --token-env <NAME>                             authenticate to --registry with the
//                                                  token in this environment variable
//
// With --token-env, npm reads the token from the environment through a
// generated config file that names only the variable, so the token is never
// written to disk or passed as an argument. That file replaces the user's npm
// config for the run.
//
// Packages publish in dependency order. Versions already on the registry are
// skipped, so an interrupted release can be resumed by running it again.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const order = ["tokens", "styles", "core", "vanilla", "react", "vue", "angular"];
const args = process.argv.slice(2);
const publish = args.includes("--publish");

function option(name, what) {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("-")) throw new Error(`${name} needs ${what}`);
  return value;
}

const requestedTag = option("--tag", "a dist-tag name");
const registryOption = option("--registry", "a registry URL");
const tokenEnv = option("--token-env", "an environment variable name");
if (tokenEnv && !registryOption) throw new Error("--token-env needs --registry");

let registry;
if (registryOption) {
  registry = new URL(registryOption);
  if (registry.protocol !== "https:") throw new Error("--registry must be an https URL");
  if (!registry.pathname.endsWith("/")) registry.pathname += "/";
}
const registryName = registry ? registry.host : "npm";
const npmArgs = registry ? ["--registry", registry.href] : [];
const npmEnv = {};
if (tokenEnv) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(tokenEnv))
    throw new Error(`--token-env must name an environment variable, not ${tokenEnv}`);
  if (!process.env[tokenEnv]) throw new Error(`${tokenEnv} is not set`);
  const userconfig = resolve(root, ".artifacts/registry.npmrc");
  mkdirSync(resolve(root, ".artifacts"), { recursive: true });
  writeFileSync(userconfig, `//${registry.host}${registry.pathname}:_authToken=\${${tokenEnv}}\n`);
  npmEnv.npm_config_userconfig = userconfig;
}

function run(cmd, cmdArgs, options = {}) {
  const result = spawnSync(cmd, cmdArgs, {
    cwd: root,
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    env: { ...process.env, ...options.env },
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  if (!options.allowFailure && result.status !== 0)
    throw new Error(`${cmd} ${cmdArgs.join(" ")} failed (${result.status})`);
  return result;
}

const manifests = order.map((name) =>
  JSON.parse(readFileSync(resolve(root, "packages", name, "package.json"), "utf8")),
);
const versions = new Set(manifests.map((manifest) => manifest.version));
if (versions.size !== 1)
  throw new Error(`Packages must share one version; found ${[...versions].join(", ")}`);
const [version] = versions;
const tag = requestedTag || (version.includes("-") ? "next" : "latest");

function requireCleanTree(when) {
  if (!publish) return;
  const status = run("git", ["status", "--porcelain"], { capture: true }).stdout.trim();
  if (status) throw new Error(`Working tree must be clean ${when} publishing:\n${status}`);
}

requireCleanTree("before");
run(process.execPath, ["scripts/build.mjs", "--packages"]);
// The build must not rewrite tracked sources, or the release would not match its commit.
requireCleanTree("after building, before");
run(process.execPath, ["scripts/check-packages.mjs"], { env: { HAWIYAH_RELEASE: "1" } });

const released = [];
for (const [index, name] of order.entries()) {
  const id = manifests[index].name;
  const tarball = resolve(root, ".artifacts/package-check", `hawiyah-${name}-${version}.tgz`);
  if (!existsSync(tarball)) throw new Error(`Missing verified tarball for ${id}`);
  const view = run("npm", ["view", `${id}@${version}`, "version", ...npmArgs], {
    capture: true,
    allowFailure: true,
    env: npmEnv,
  });
  if (view.status === 0 && view.stdout.trim() === version) {
    console.log(`${id}@${version} is already on ${registryName}; skipping.`);
    continue;
  }
  if (view.status !== 0 && !/E404|404 Not Found/.test(view.stderr))
    throw new Error(`Could not check ${id}@${version} on ${registryName}:\n${view.stderr}`);
  run(
    "npm",
    [
      "publish",
      tarball,
      "--access",
      "public",
      "--tag",
      tag,
      ...npmArgs,
      ...(publish ? [] : ["--dry-run"]),
    ],
    { env: npmEnv },
  );
  released.push(id);
}
if (released.length === 0)
  console.log(`All @hawiyah/* ${version} packages were already on ${registryName}; nothing was published.`);
else if (publish) console.log(`Published ${released.join(", ")} ${version} to ${registryName} with dist-tag ${tag}.`);
else console.log(`Dry run complete for ${released.length} @hawiyah/* ${version} packages. Re-run with --publish to release.`);
