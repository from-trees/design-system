// Run on a full checkout before the first pack. Only the CI checkout changes.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

// npm needs three unpadded numeric fields. Encode January 5 as 105.
function datePrefix(date) {
  return `${date.getUTCFullYear()}.${(date.getUTCMonth() + 1) * 100 + date.getUTCDate()}`;
}

export function assertDateVersion(version) {
  const [year, monthDay, sequence] = String(version).split(".").map(Number);
  const date = new Date(
    Date.UTC(year, Math.floor(monthDay / 100) - 1, monthDay % 100),
  );
  if (
    !/^\d{4}\.[1-9]\d{2,3}\.[1-9]\d*$/.test(version) ||
    !Number.isSafeInteger(sequence) ||
    version !== `${datePrefix(date)}.${sequence}`
  )
    throw new Error(`Expected a valid stable DateVer, received ${version}`);
}

export function releaseVersion() {
  if (git("rev-parse", "--is-shallow-repository") !== "false")
    throw new Error("Release versioning requires full history");

  // Count only main's first-parent commits since automation began. %ct is
  // committer time, independent of author date, runner timezone and retry time.
  const start = git(
    "log",
    "-1",
    "--first-parent",
    "--diff-filter=A",
    "--format=%H",
    "--",
    "scripts/prepare-ui-release.mjs",
  );
  if (!start) throw new Error("Missing UI release history");
  const history = git(
    "log",
    "--first-parent",
    "--format=%ct",
    start + "..HEAD",
  );
  const times = history ? history.split("\n") : [];
  times.push(git("show", "-s", "--format=%ct", start));
  const days = times.map((seconds) =>
    datePrefix(new Date(Number(seconds) * 1000)),
  );
  const today = days[0];
  const version = `${today}.${days.filter((day) => day === today).length}`;
  assertDateVersion(version);
  return version;
}

function prepare() {
  const version = releaseVersion();
  for (const path of ["", "apps/catalog/", "packages/ui/"]) {
    const file = path + "package.json";
    const pkg = JSON.parse(readFileSync(file, "utf8"));
    pkg.version = version;
    if (path === "apps/catalog/") pkg.dependencies["@from-trees/ui"] = version;
    writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
  }
  console.log("UI release version", version);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) prepare();
