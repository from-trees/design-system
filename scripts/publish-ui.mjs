import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { assertDateVersion } from "./prepare-ui-release.mjs";

const registry = "https://npm.pkg.github.com";
const name = "@from-trees/ui";
const integrity = (bytes) =>
  "sha512-" + createHash("sha512").update(bytes).digest("base64");

async function request(url) {
  if (new URL(url).origin !== registry)
    throw new Error("Unexpected UI registry");
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + process.env.NODE_AUTH_TOKEN },
    signal: AbortSignal.timeout(30000),
  });
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`GitHub Packages returned ${response.status}`);
  return response;
}

async function metadata() {
  const response = await request(registry + "/@from-trees%2fui");
  if (!response) return null;
  const pkg = await response.json();
  if (pkg.name !== name || !pkg.versions)
    throw new Error("Invalid UI registry response");
  return pkg;
}

function publish(file) {
  execFileSync(
    "npm",
    [
      "publish",
      file,
      "--ignore-scripts",
      "--registry",
      registry,
      "--tag",
      "latest",
    ],
    { stdio: "inherit" },
  );
}

async function download(url) {
  const response = await request(url);
  if (!response) throw new Error("Published UI archive is missing");
  return response.arrayBuffer();
}

// Keep the registry operations replaceable for offline tests. No install or
// build scripts run with package write access.
export async function release(
  version,
  expected,
  bytes,
  registryIO = { metadata, publish, download },
) {
  assertDateVersion(version);
  if (integrity(bytes) !== expected)
    throw new Error("Unexpected build archive");
  const pkg = await registryIO.metadata();
  let published = pkg?.versions[version];
  const existing = !!published;
  if (!existing) {
    const latest = pkg?.["dist-tags"]?.latest;
    // Allow migration from an earlier numeric release while guarding latest.
    if (latest && !/^\d+\.\d+\.\d+$/.test(latest))
      throw new Error("Invalid latest version");
    if (
      latest &&
      latest.localeCompare(version, "en", {
        numeric: true,
      }) > 0
    )
      throw new Error(`Refusing to move latest backwards from ${latest}`);
    await registryIO.publish(`./output/from-trees-ui-${version}.tgz`);
    for (const wait of [0, 1000, 3000, 6000, 12000]) {
      if (wait) await delay(wait);
      published = (await registryIO.metadata())?.versions[version];
      if (published) break;
    }
  }
  if (published?.name !== name || published.version !== version)
    throw new Error("Could not verify published UI identity");
  const { tarball } = published.dist;
  if (integrity(await registryIO.download(tarball)) !== expected)
    throw new Error(`Registry bytes differ for ${name}@${version}`);
  return { existing, tarball };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {
    GITHUB_REF,
    GITHUB_REPOSITORY,
    GITHUB_SHA,
    GITHUB_STEP_SUMMARY,
    NODE_AUTH_TOKEN,
    UI_INTEGRITY,
    UI_VERSION,
  } = process.env;
  if (
    GITHUB_REF !== "refs/heads/main" ||
    GITHUB_REPOSITORY !== "from-trees/design-system" ||
    !NODE_AUTH_TOKEN
  )
    throw new Error("UI releases require the main publication job");
  const version = UI_VERSION;
  assertDateVersion(version);
  const bytes = await readFile(`./output/from-trees-ui-${version}.tgz`);
  const { existing, tarball } = await release(version, UI_INTEGRITY, bytes);
  const receipt = [
    `## ${existing ? "Verified existing" : "Published and verified"} ${name}@${version}`,
    `Source [${GITHUB_SHA}](https://github.com/${GITHUB_REPOSITORY}/commit/${GITHUB_SHA})`,
    `[Registry archive](${tarball})`,
    `Integrity \`${UI_INTEGRITY}\``,
  ].join("\n\n");
  console.log(receipt);
  await appendFile(GITHUB_STEP_SUMMARY, receipt + "\n");
}
