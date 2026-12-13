import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import { ThemeProvider } from "@from-trees/ui";
import { ReviewDemo } from "../src/ReviewDemo";
it("keeps the menu usable during a changes request and requires resolution of blockers only", async () => {
  localStorage.setItem("catalog:review-mode", "split");
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <ReviewDemo standalone />
    </ThemeProvider>,
  );
  const button = (name: string) => screen.getByRole("button", { name });
  const approve = () =>
    screen.getByRole("menuitem", { name: "Approve & Queue" });
  expect(screen.getByText("History").closest("details")).not.toHaveAttribute(
    "open",
  );
  expect(button("Approve & Queue")).toBeDisabled();
  await user.click(button("Review actions"));
  expect(approve()).toHaveAttribute("aria-disabled", "true");
  await user.click(screen.getByRole("menuitem", { name: "Request Changes" }));
  await user.click(button("Changes Requested"));
  await user.click(screen.getByRole("menuitem", { name: "Copy Codex Prompt" }));
  expect(await navigator.clipboard.readText()).toContain("discount exceeds");
  await user.click(button("Code View"));
  const code = within(screen.getByRole("region", { name: "Code review" }));
  await user.click(code.getByRole("button", { name: "Resolve" }));
  await user.click(button("Changes Requested"));
  await user.click(approve());
  expect(button("Approval saved")).toBeVisible();
  await user.click(code.getByRole("button", { name: "Reopen" }));
  expect(button("Approve & Queue")).toBeDisabled();
  await user.click(button("Review actions"));
  expect(approve()).toHaveAttribute("aria-disabled", "true");
});

it.each(["direct", "menu"])(
  "approves through the %s action without approving on disclosure",
  async (path) => {
    localStorage.setItem("catalog:review-mode", "split");
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ReviewDemo standalone />
      </ThemeProvider>,
    );
    const button = (name: string) => screen.getByRole("button", { name });
    await user.click(button("Code View"));
    await user.click(
      within(screen.getByRole("region", { name: "Code review" })).getByRole(
        "button",
        { name: "Resolve" },
      ),
    );
    const direct = button("Approve & Queue");
    expect(direct).toBeEnabled();
    expect(direct).not.toHaveAttribute("aria-haspopup");
    if (path === "menu") {
      await user.click(button("Review actions"));
      expect(direct).toBeInTheDocument();
      await user.click(
        screen.getByRole("menuitem", { name: "Approve & Queue" }),
      );
    } else await user.click(direct);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(button("Approval saved")).toBeVisible();
  },
);
