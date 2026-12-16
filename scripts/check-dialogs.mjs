// Run against the built catalog with a local Chrome installation.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  root: "apps/catalog",
  configFile: false,
  preview: { host: "127.0.0.1", port: 5198 },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const mobile of [false, true]) {
    const viewport = mobile
      ? { width: 390, height: 650 }
      : { width: 1440, height: 900 };
    const page = await browser.newPage({
      viewport,
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(5000);
    await page.goto(server.resolvedUrls.local[0] + "?example=overlays");
    await page.evaluate(() => {
      document.addEventListener("animationstart", (event) => {
        if (event.target.matches('[data-ft-ui="overlay"]')) {
          document.body.dataset.fade = "started";
        }
      });
    });
    const press = (el) => (mobile ? el.tap() : el.click());
    const dialog = page.getByRole("dialog", { name: "Drawing package" });
    const body = dialog.getByRole("region", {
      name: "Drawing package content",
    });
    const group = (name) => dialog.locator("summary").filter({ hasText: name });
    const done = dialog.getByRole("button", { name: "Done" });
    const close = dialog.getByRole("button", { name: "Close Drawing package" });
    for (const workflow of [false, true]) {
      const name = workflow ? "Choose pages in workflow" : "Choose pages";
      const trigger = page.getByRole("button", { name, exact: true });
      await press(trigger);
      await dialog.waitFor();
      const shell = dialog.locator("..");
      const start = await shell.boundingBox();
      assert(Math.abs(start.y + start.height / 2 - viewport.height / 2) <= 0.5);
      const header = await close.boundingBox();
      const footer = await done.boundingBox();
      const width = await body.evaluate((el) => el.clientWidth);
      const stable = async () => {
        const box = await shell.boundingBox();
        assert(
          Math.abs(box.x - start.x) <= 0.5 && Math.abs(box.y - start.y) <= 0.5,
          JSON.stringify({ start, box }),
        );
        assert(box.x >= 0 && box.x + box.width <= viewport.width);
        assert(box.y >= 0 && box.y + box.height <= viewport.height);
        assert.deepEqual(await close.boundingBox(), header);
        assert.equal(await body.evaluate((el) => el.clientWidth), width);
        assert.deepEqual(await done.boundingBox(), footer);
        assert.equal(box.height, start.height);
      };
      assert(await body.evaluate((el) => el.scrollHeight <= el.clientHeight));
      for (const section of [
        "Level views",
        "Level views",
        "Elevations",
        "Section cuts",
      ]) {
        await press(group(section));
        await stable();
      }
      assert(
        await body.evaluate((el) => el.scrollHeight > el.clientHeight + 100),
      );
      const expandedFooter = await done.boundingBox();
      assert(expandedFooter.y + expandedFooter.height <= viewport.height);
      await body.focus();
      await page.keyboard.press("End");
      await page.waitForFunction(() => {
        const el = document.activeElement;
        return (
          el.scrollTop > 0 &&
          Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) <= 1
        );
      });
      await press(dialog.getByText("Section cuts · Sheet 32", { exact: true }));
      await stable();
      await press(dialog.getByText("Both", { exact: true }));
      assert(await dialog.getByRole("radio", { name: "Both" }).isChecked());
      await stable();
      assert.deepEqual(await done.boundingBox(), expandedFooter);
      await press(group("Section cuts"));
      await stable();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      if (!mobile)
        await page.waitForFunction(
          (el) => el === document.activeElement,
          await trigger.elementHandle(),
        );
      console.log(name, viewport, start);
    }
    // The existing Rename demo preserves its help state across closes.
    // Only a new open should incorporate the additional paragraph into the shell.
    const rename = page.getByRole("button", { name: "Rename", exact: true });
    const form = page.getByRole("dialog", { name: "Rename project" });
    await press(rename);
    const initial = await form.boundingBox();
    await press(form.getByRole("button", { name: "Project name help" }));
    assert.deepEqual(await form.boundingBox(), initial);
    await press(form.getByRole("button", { name: "Cancel" }));
    await form.waitFor({ state: "detached" });
    await press(rename);
    assert((await form.boundingBox()).height > initial.height);
    await press(form.getByRole("button", { name: "Cancel" }));
    await form.waitFor({ state: "detached" });
    assert.equal(
      await page.locator("body").getAttribute("data-fade"),
      mobile ? null : "started",
    );
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
