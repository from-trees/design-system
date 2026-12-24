import { readFile } from "node:fs/promises";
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
    const settle = () =>
      page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    async function waitForMenu() {
      await page.waitForFunction(
        () =>
          document.querySelector('[role="menu"]')?.getBoundingClientRect()
            .height > 0,
      );
      await settle();
    }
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
      if (title === "Send estimate")
        await capture(`email-bottom-${page.viewportSize().height}`);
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
    await page.goto(base + "#document-source");
    await page.getByText("Code", { exact: true }).click();
    assert.equal(
      await page.locator("pre code").textContent(),
      await readFile("apps/catalog/src/DocumentSourceExample.tsx", "utf8"),
    );
    await capture("document-code");
    await page.getByText("Preview", { exact: true }).click();
    await press("Review invoice");
    await press("Review help");
    await press("Close Review help");
    const note = get("Receiving note", "textbox");
    await note.fill("Keep this note");
    assert.equal(await get("Show source for receiving note").count(), 0);
    const paper = get("Source text", "article");
    const selected = paper.locator('[aria-current="true"]');
    const back = async (name) => {
      if (!mobile) return;
      await press("← Overview");
      assert(
        await get(name).evaluate((el) => document.activeElement === el),
        "Restore " + name,
      );
    };
    await press("Show source for supplier");
    assert.equal(await selected.innerText(), "Sierra Hardware");
    await back("Show source for supplier");
    await press("Hinge actions");
    await press("Show source", "menuitem");
    assert.match(await selected.innerText(), /Clip hinge/);
    await back("Hinge actions");
    const jump = "Show source for quantity";
    const quantity = get("Quantity", "textbox");
    await get(jump).focus();
    await page.keyboard.press("Enter");
    await page.getByText("Source value · 8 / Proposed · 8").waitFor();
    assert(await get("Previous page").isDisabled());
    await back(jump);
    await quantity.fill("3");
    if (mobile) await press(jump);
    await page.getByText("Source value · 8 / Proposed · 3").waitFor();
    await capture("document-quantity");
    await press("Enlarge text");
    await press("Fit page");
    await back(jump);
    await press(jump);
    await page.getByText("Source value · 8 / Proposed · 3").waitFor();
    await back(jump);
    await press("Show source for total");
    assert.match(await selected.innerText(), /Total +\$124\.00/);
    assert(await get("Next page").isDisabled());
    await press("Previous page");
    assert.equal(await selected.count(), 0);
    await press("Next page");
    assert.match(await selected.innerText(), /Total +\$124\.00/);
    const selectionVisible = () =>
      selected.evaluate((el) => {
        const paper = el.closest('[role="region"]');
        const rect = el.getBoundingClientRect();
        return (
          rect.top >= paper.getBoundingClientRect().top &&
          rect.bottom <= paper.getBoundingClientRect().bottom + 1 &&
          paper.scrollWidth <= paper.clientWidth
        );
      });
    assert(await selectionVisible());
    if (mobile)
      assert(
        await paper.getByRole("region").evaluate((el) => el.scrollTop > 0),
      );
    await page.getByText("Source text · 2 of 2").waitFor();
    await settle();
    await capture("document-total");
    await back("Show source for total");
    if (!mobile) {
      const divider = get("Resize overview", "separator");
      await divider.press("ArrowRight");
      assert.equal(await divider.getAttribute("aria-valuenow"), "35");
      await page.setViewportSize({ width: 820, height: 810 });
      const bounds = await get("Overview", "region").boundingBox();
      assert(Math.abs(bounds.width - 287) < 2);
      await capture("document-split");
      await page.setViewportSize(viewport);
      await press("Original");
    } else {
      await page.setViewportSize({ width: 320, height: 640 });
      await press("Original");
      await get("← Overview").waitFor();
      await settle();
      assert(await selectionVisible());
      await capture("document-narrow");
      await back("Original");
      await capture("document-overview");
    }
    assert.equal(await note.inputValue(), "Keep this note");
    assert.equal(await quantity.inputValue(), "3");
    await press("Document actions");
    await get("Done", "menuitem").waitFor();
    await waitForMenu();
    await capture("document-menu");
    await press("Done", "menuitem");
    await get("Invoice SH-1047", "dialog").waitFor({ state: "hidden" });
    await page.setViewportSize(viewport);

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
    await waitForMenu();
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
