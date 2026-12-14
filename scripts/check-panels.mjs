// Run against the compiled catalog with a local Chrome installation.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  root: "apps/catalog",
  configFile: false,
  preview: { host: "127.0.0.1", port: 5197 },
});
const base = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const mobile of [false, true]) {
    const viewport = mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 };
    const page = await browser.newPage({
      viewport,
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(4000);
    const get = (name, role = "button") =>
      page.getByRole(role, { name, exact: true });
    const press = (name, role) =>
      mobile ? get(name, role).tap() : get(name, role).click();
    const capture = (name) =>
      page.screenshot({
        path: `output/playwright/${mobile ? "mobile" : "desktop"}-${name}.png`,
      });
    async function scroll(title) {
      const body = get(title + " content", "region");
      const bounds = () =>
        body.evaluate((el) =>
          [el.previousElementSibling, el.nextElementSibling].map((n) => {
            const { top, bottom, left, right } = n.getBoundingClientRect();
            return [top, bottom, left, right];
          }),
        );
      const before = await bounds();
      assert(
        before.every(
          ([t, b, l, r]) =>
            t >= 0 && b <= viewport.height && l >= 0 && r <= viewport.width,
        ),
      );
      await body.focus();
      await page.keyboard.press("End");
      await page.waitForFunction(
        () =>
          document.activeElement.scrollTop > 0 &&
          Math.abs(
            document.activeElement.scrollHeight -
              document.activeElement.clientHeight -
              document.activeElement.scrollTop,
          ) < 1,
      );
      assert.deepEqual(await bounds(), before);
      if (title === "Send estimate") await capture(`email-bottom-${page.viewportSize().height}`);
      assert.equal(await page.evaluate(() => window.scrollY), 0);
      await body.evaluate((el) => {
        el.scrollTop = 0;
        el.blur();
      });
    }
    // Check that wrapping recipients only increases the scrollable content.
    await page.goto(base + "?example=email-delivery");
    await press("Compose email");
    const email = get("Send estimate", "dialog");
    const initialBounds = await email.boundingBox();
    const cc = get("Cc", "textbox");
    await cc.fill("designer@example.test, builder@example.test");
    await cc.press("Enter");
    const recipients = get("Cc recipients", "list").getByRole("listitem");
    assert.equal(await recipients.count(), 3);
    assert(
      (await recipients.last().boundingBox()).y >
        (await recipients.first().boundingBox()).y,
    );
    await capture("email-wrapped");
    assert.deepEqual(await email.boundingBox(), initialBounds);
    await scroll("Send estimate");
    if (!mobile) {
      await page.setViewportSize({ width: viewport.width, height: 720 });
      await capture("email-short");
      await scroll("Send estimate");
      await page.setViewportSize(viewport);
    }
    await press("Cancel");
    await email.waitFor({ state: "hidden" });
    await page.goto(base + "?example=panel-actions");
    for (const [size, width] of [
      ["workflow", 640],
      ["wide-workflow", 1100],
      ["fullscreen", 1440],
    ]) {
      await page.getByLabel("Presentation").selectOption(size);
      await press("Open panel");
      const panel = get("Finish schedule", "dialog");
      assert.equal(
        Math.round((await panel.boundingBox()).width),
        Math.min(viewport.width, width) -
          (mobile || size === "fullscreen" ? 0 : 1),
      );
      await scroll("Finish schedule");
      await press("Close Finish schedule");
    }
    for (const state of ["Loading", "Disabled", "Empty", "Error"]) {
      await page.getByLabel("Example state").selectOption(state);
      await press("Open panel");
      assert(await get("Save schedule").isDisabled());
      assert.equal(
        await get("Schedule actions").isDisabled(),
        ["Loading", "Disabled"].includes(state),
      );
      assert.equal(
        await get("Schedule actions", "group").getAttribute("aria-busy"),
        state === "Loading" ? "true" : null,
      );
      if (state === "Error") {
        await press("Retry");
        assert(await get("Save schedule").isEnabled());
      }
      await press("Close Finish schedule");
    }
    await page.goto(base + "?example=code-review");
    await scroll("Diff 42 · Revision 2");
    await capture("overview");
    await press("Code View");
    await get("Code review", "region").waitFor();
    await capture("code");
    if (mobile) await press("← Overview");
    const trigger = get("Review actions");
    if (!mobile) {
      await trigger.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowDown");
      assert(
        await get("Copy Codex prompt", "menuitem").evaluate(
          (el) => el === document.activeElement,
        ),
      );
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        () =>
          document.activeElement.getAttribute("aria-label") ===
          "Review actions",
      );
    }
    await press("Review actions");
    await get("Request changes", "menuitem").waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector('[role="menu"]')?.getBoundingClientRect()
          .height > 0,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await capture("menu");
    await press("Request changes", "menuitem");
    await page
      .getByText("Changes requested", { exact: true })
      .first()
      .waitFor();
    await press("Approve and queue");
    assert(await get("Approval saved").isDisabled());
    await page.close();
    console.log("Passed", viewport);
  }
} finally {
  await browser?.close();
  await server.close();
}
