import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
await mkdir("output/playwright", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390]) {
    const phone = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: phone ? 844 : 900 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: "reduce",
    });
    page.on("pageerror", (e) => console.error(e.message));
    page.setDefaultTimeout(8500);
    const press = async (el) => (phone ? el.tap() : el.click());
    const button = (name) => page.getByRole("button", { name, exact: true });
    const snap = async (name) => {
      await page.waitForTimeout(350);
      await page.screenshot({
        path: "output/playwright/" + name + "-" + width + ".png",
      });
    };
    await page.goto(
      "http://127.0.0.1:5277/?example=purchase-planning&project=desks",
    );
    await press(button("Plan purchases"));
    await page
      .getByText("Select supplier", { exact: true })
      .first()
      .waitFor({ timeout: 45000 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await snap("plan");
    const first = page.getByRole("checkbox", {
      name: "Select Rift white oak 10/4",
    });
    if (phone) await press(first);
    else {
      await page.getByRole("row").filter({ has: first }).focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(120);
      await page.keyboard.press("Space");
    }
    assert(await first.isChecked());
    assert.equal(await page.getByRole("dialog").count(), 0);
    await press(page.getByText("Rift white oak 10/4", { exact: true }).first());
    await button("Choose Valley Lumber").waitFor();
    await snap("compare");
    if (!phone) {
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      assert(
        await page.evaluate(
          () => document.activeElement.closest('[role="grid"]') !== null,
        ),
      );
      await press(button("Compare suppliers for Rift white oak 10/4"));
    }
    await press(button("Choose Valley Lumber"));
    await page.getByText("$330.00 over", { exact: false }).first().waitFor();
    await press(
      page.getByRole("checkbox", {
        name: "Select available rows on this page",
      }),
    );
    await page.getByText("5 selected", { exact: false }).waitFor();
    await press(button("Review orders"));
    await button("Create 3 drafts").waitFor();
    await snap("review");
    await press(button("Create 3 drafts"));
    await page
      .getByText("3 vendor drafts created.", { exact: false })
      .waitFor();
    await snap("drafts");
    await page
      .getByLabel("Example", { exact: true })
      .selectOption("Missing cost");
    await press(button("Purchasing issues, 1 warning"));
    await press(button("Expected cost, 1 occurrence"));
    await button("Review missing cost").waitFor();
    await snap("partial");
    await press(button("Close diagnostics"));
    await page
      .getByLabel("Example", { exact: true })
      .selectOption("Blocked glue-up");
    await press(button("Purchasing issues, 1 error"));
    await press(button("Stock fit, 1 occurrence"));
    await press(button("Review stock"));
    await snap("stock");
    await page.close();
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
