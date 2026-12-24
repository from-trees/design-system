// Run on a full main checkout before the first pack. Only the CI checkout changes.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

export function releaseVersion(base, distance) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(base))
    throw new Error("Expected a stable UI version");
  const [major, minor, patch] = base.split(".").map(Number);
  if (
    ![major, minor, patch + distance].every(Number.isSafeInteger) ||
    distance < 0
  )
    throw new Error("Invalid release version or commit distance");
  return [major, minor, patch + distance].join(".");
}

export function prepare() {
  if (git("rev-parse", "--is-shallow-repository") !== "false")
    throw new Error("Release versioning requires full history");

  // A new version in source starts a series. The merge that introduces this
  // workflow starts the first series even if the manifest already existed.
  const distance = (...filters) => {
    const start = git("log", "-1", "--first-parent", "--format=%H", ...filters);
    if (!start) throw new Error("Missing UI release history");
    return Number(
      git("rev-list", "--count", "--first-parent", start + "..HEAD"),
    );
  };
  const offset = Math.min(
    distance("--diff-filter=A", "--", "scripts/prepare-ui-release.mjs"),
    distance("-G", '^  "version":', "--", "packages/ui/package.json"),
  );
  const read = (file) => JSON.parse(readFileSync(file, "utf8"));
  const base = read("packages/ui/package.json").version;
  const version = releaseVersion(base, offset);
  for (const path of ["", "apps/catalog/", "packages/ui/"]) {
    const file = path + "package.json";
    const pkg = read(file);
    if (pkg.version !== base) throw new Error("Mismatched version in " + file);
    pkg.version = version;
    if (path === "apps/catalog/") pkg.dependencies["@from-trees/ui"] = version;
    writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
  }
  console.log("UI release version", version);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) prepare();
