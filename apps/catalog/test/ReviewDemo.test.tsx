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
  expect(button("Approve & Queue")).toBeEnabled();
  await user.click(button("Review actions"));
  expect(approve()).not.toHaveAttribute("aria-disabled", "true");
  await user.click(screen.getByRole("menuitem", { name: "Request Changes" }));
  expect(button("Changes Requested")).toBeDisabled();
  await user.click(button("Review actions"));
  await user.click(screen.getByRole("menuitem", { name: "Copy Codex Prompt" }));
  expect(await navigator.clipboard.readText()).toContain("discount exceeds");
  await user.click(button("Review actions"));
  await user.click(approve());
  expect(button("Approval saved")).toBeDisabled();
  await user.click(button("Review actions"));
  expect(
    screen.getByRole("menuitem", { name: "Request Changes" }),
  ).toBeVisible();
  await user.keyboard("{Escape}");
  await user.click(button("Code View"));
  const code = within(screen.getByRole("region", { name: "Code review" }));
  code.getByRole("button", { name: "proposed line 2" }).focus();
  await user.keyboard("{Enter}");
  await user.click(code.getByRole("checkbox", { name: "Blocking" }));
  await user.type(code.getByRole("textbox"), "Check this line");
  await user.click(code.getByRole("button", { name: "Save" }));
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
    const name = "Cancel batch inclusion and approval";
    expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    await user.click(button("Review actions"));
    await user.click(screen.getByRole("menuitem", { name }));
    expect(button("Approve & Queue")).toBeEnabled();
    await user.click(button("Review actions"));
    expect(screen.queryByRole("menuitem", { name })).not.toBeInTheDocument();
  },
);
