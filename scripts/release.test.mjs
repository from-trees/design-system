import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { release } from "./publish-ui.mjs";
import { assertDateVersion } from "./prepare-ui-release.mjs";

test("DateVer counts only main merges since activation, repeats deterministically and rolls over at UTC midnight", (t) => {
  mkdirSync("output", { recursive: true });
  const cwd = mkdtempSync("output/release-test-");
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  let date = "2026-12-24T10:00:00-08:00";
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      stdio: "pipe",
      env: {
        ...process.env,
        GIT_COMMITTER_DATE: date,
        GIT_AUTHOR_DATE: "2020-01-01T00:00:00Z",
      },
    });
  const write = (file, data) => writeFileSync(resolve(cwd, file), data);
  function commit(message) {
    git("add", ".");
    git("commit", "-m", message);
  }
  const manifests = [
    "packages/ui/package.json",
    "apps/catalog/package.json",
    "package.json",
  ];
  function initManifests() {
    const local = "0.0.0-dev";
    for (const path of manifests)
      write(
        path,
        JSON.stringify(
          { version: local, dependencies: { "@from-trees/ui": local } },
          null,
          2,
        ) + "\n",
      );
  }
  function check(version) {
    execFileSync(
      process.execPath,
      [resolve("scripts/prepare-ui-release.mjs")],
      { cwd },
    );
    for (const file of manifests)
      assert.equal(
        JSON.parse(readFileSync(resolve(cwd, file))).version,
        version,
      );
    assert.equal(
      JSON.parse(readFileSync(resolve(cwd, manifests[1]))).dependencies[
        "@from-trees/ui"
      ],
      version,
    );
    git("restore", "--", ...manifests);
  }
  git("init", "-b", "main");
  git("config", "user.name", "Release test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  for (const dir of ["packages/ui", "apps/catalog", "scripts"])
    mkdirSync(resolve(cwd, dir), { recursive: true });
  initManifests();
  commit("Base");
  git("switch", "-c", "automation");
  write("scripts/prepare-ui-release.mjs", "// Initial release workflow");
  commit("Enable releases");
  git("switch", "main");
  git("merge", "--no-ff", "automation", "-m", "Start publishing");
  check("2026.1224.1");

  git("switch", "-c", "feature");
  write("example", "first");
  commit("First");
  write("example", "second");
  commit("Second");
  git("switch", "main");
  git("merge", "--no-ff", "feature", "-m", "Merge");
  check("2026.1224.2");
  check("2026.1224.2");
  date = "2026-12-24T16:00:00-08:00";
  write("docs", "notes");
  commit("Documentation");
  check("2026.1225.1");
  date = "2027-01-05T02:00:00Z";
  write("docs", "more notes");
  commit("New year");
  check("2027.105.1");
});

test("publication requires a real calendar date and a positive unpadded sequence", () => {
  for (const valid of ["2028.229.1", "2027.101.10", "2026.1231.100"])
    assert.doesNotThrow(() => assertDateVersion(valid));
  for (const bad of [
    "0.19.0",
    "0.0.0-dev",
    "2026.229.1",
    "2027.0105.1",
    "2026.1331.1",
    "2026.1224.0",
    "2026.1224.02",
    "2026.1224.1-rc.1",
    "2026.1224.1.1",
  ])
    assert.throws(() => assertDateVersion(bad), /DateVer/);
});

const bytes = Buffer.from("checked bytes");
const expected =
  "sha512-" + createHash("sha512").update(bytes).digest("base64");
const version = "2026.1224.1";
const tarball =
  "https://npm.pkg.github.com/download/@from-trees/ui/2026.1224.1/test";
const record = { name: "@from-trees/ui", version, dist: { tarball } };
const pkg = { versions: { [version]: record } };

test("publishes the checked archive, reads it back, then verifies a retry without publishing again", async () => {
  const files = [];
  const io = {
    metadata: () =>
      files.length ? pkg : { versions: {}, "dist-tags": { latest: "0.19.0" } },
    publish: (path) => files.push(path),
    download: (url) => {
      assert.equal(url, tarball);
      return bytes;
    },
  };
  assert.deepEqual(await release(version, expected, bytes, io), {
    existing: false,
    tarball,
  });
  assert.deepEqual(await release(version, expected, bytes, io), {
    existing: true,
    tarball,
  });
  assert.deepEqual(files, ["./output/from-trees-ui-2026.1224.1.tgz"]);
});

test("verifies actual Fetch response bodies on registry readback", async (t) => {
  const data = Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0xff, 0x80]);
  const digest = "sha512-" + createHash("sha512").update(data).digest("base64");
  let archive = data;
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "https://npm.pkg.github.com/@from-trees%2fui")
      return Response.json({ name: record.name, ...pkg });
    assert.equal(url, tarball);
    return new Response(archive);
  });
  assert.deepEqual(await release(version, digest, data), {
    existing: true,
    tarball,
  });
  archive = Buffer.from(data);
  archive[0] ^= 1;
  await assert.rejects(release(version, digest, data), /Registry bytes differ/);
});

test("supports a first publication with no prior registry entry", async () => {
  let published = false;
  const io = {
    metadata: () => (published ? pkg : null),
    publish: () => {
      published = true;
    },
    download: () => bytes,
  };
  assert.deepEqual(await release(version, expected, bytes, io), {
    existing: false,
    tarball,
  });
});

test("rejects tampering, version conflicts, stale runs, prereleases and registry errors", async () => {
  const io = {
    metadata: () => pkg,
    publish: () => assert.fail("must not publish"),
    download: () => Buffer.from("different"),
  };
  await assert.rejects(
    release(version, expected, Buffer.from("wrong"), io),
    /build archive/,
  );
  await assert.rejects(
    release(version, expected, bytes, io),
    /Registry bytes differ/,
  );
  await assert.rejects(
    release("2026.1224.1-rc.1", expected, bytes, io),
    /stable/,
  );
  io.metadata = () => ({
    versions: {},
    "dist-tags": { latest: "2026.1224.10" },
  });
  await assert.rejects(
    release("2026.1224.9", expected, bytes, io),
    /backwards/,
  );
  io.metadata = () => ({ versions: {}, "dist-tags": { latest: "2027.101.1" } });
  await assert.rejects(
    release("2026.1231.12", expected, bytes, io),
    /backwards/,
  );
  io.metadata = () => {
    throw new Error("403");
  };
  await assert.rejects(release(version, expected, bytes, io), /403/);
});
