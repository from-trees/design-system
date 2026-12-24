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

test("main starts at the manifest version, counts merges once and resets on a version bump", (t) => {
  mkdirSync("output", { recursive: true });
  const cwd = mkdtempSync("output/release-test-");
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" });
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
  function bump(version) {
    for (const path of manifests)
      write(
        path,
        JSON.stringify(
          { version, dependencies: { "@from-trees/ui": version } },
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
  bump("0.19.0");
  commit("Base");
  write("scripts/prepare-ui-release.mjs", "// Initial release workflow");
  commit("Enable releases");
  check("0.19.0");
  git("switch", "-c", "feature");
  write("example", "first");
  commit("First");
  write("example", "second");
  commit("Second");
  git("switch", "main");
  git("merge", "--no-ff", "feature", "-m", "Merge");
  check("0.19.1");
  check("0.19.1");
  write("docs", "notes");
  commit("Documentation");
  check("0.19.2");
  bump("0.20.0");
  commit("New minor");
  check("0.20.0");
});

const bytes = Buffer.from("checked bytes");
const expected =
  "sha512-" + createHash("sha512").update(bytes).digest("base64");
const version = "0.19.0";
const tarball =
  "https://npm.pkg.github.com/download/@from-trees/ui/0.19.0/test";
const record = { name: "@from-trees/ui", version, dist: { tarball } };
const pkg = { versions: { [version]: record } };

test("publishes the checked archive, reads it back, then verifies a retry without publishing again", async () => {
  const files = [];
  const io = {
    metadata: () => (files.length ? pkg : null),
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
  assert.deepEqual(files, ["./output/from-trees-ui-0.19.0.tgz"]);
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
  await assert.rejects(release("0.19.0-rc.1", expected, bytes, io), /stable/);
  io.metadata = () => ({ versions: {}, "dist-tags": { latest: "0.19.10" } });
  await assert.rejects(release("0.19.9", expected, bytes, io), /backwards/);
  io.metadata = () => {
    throw new Error("403");
  };
  await assert.rejects(release(version, expected, bytes, io), /403/);
});
