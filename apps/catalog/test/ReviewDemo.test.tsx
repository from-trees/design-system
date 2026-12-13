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
  expect(screen.getByText("History").closest("details")).not.toHaveAttribute(
    "open",
  );
  expect(button("Approve and queue")).toBeEnabled();
  await user.click(button("Review actions"));
  expect(
    screen.queryByRole("menuitem", { name: "Approve and queue" }),
  ).toBeNull();
  expect(
    screen.getByRole("menuitem", { name: "Copy Codex prompt" }),
  ).toBeVisible();
  await user.click(screen.getByRole("menuitem", { name: "Request changes" }));
  expect(screen.getAllByText("Changes requested").length).toBeGreaterThan(0);
  await user.click(button("Review actions"));
  await user.click(screen.getByRole("menuitem", { name: "Copy Codex prompt" }));
  expect(await navigator.clipboard.readText()).toContain("discount exceeds");
  await user.click(button("Approve and queue"));
  expect(button("Approval saved")).toBeDisabled();
  await user.click(button("Review actions"));
  expect(
    screen.getByRole("menuitem", { name: "Request changes" }),
  ).toBeVisible();
  await user.keyboard("{Escape}");
  await user.click(button("Code View"));
  const code = within(screen.getByRole("region", { name: "Code review" }));
  code.getByRole("button", { name: "proposed line 2" }).focus();
  await user.keyboard("{Enter}");
  await user.click(code.getByRole("checkbox", { name: "Blocking" }));
  await user.type(code.getByRole("textbox"), "Check this line");
  await user.click(code.getByRole("button", { name: "Save" }));
  expect(button("Approve and queue")).toBeDisabled();
  await user.click(button("Review actions"));
  expect(
    screen.queryByRole("menuitem", { name: "Approve and queue" }),
  ).toBeNull();
  await user.click(screen.getByRole("menuitem", { name: "Request changes" }));
  expect(button("Approve and queue")).toBeDisabled();
  expect(screen.queryByRole("menu")).toBeNull();
});

it("offers cancellation only in the saved approval menu", async () => {
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <ReviewDemo standalone />
    </ThemeProvider>,
  );
  const button = (name: string) => screen.getByRole("button", { name });
  const direct = button("Approve and queue");
  expect(direct).not.toHaveAttribute("aria-haspopup");
  await user.click(direct);
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(button("Approval saved")).toBeDisabled();
  const name = "Cancel batch inclusion and approval";
  expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  await user.click(button("Review actions"));
  await user.click(screen.getByRole("menuitem", { name }));
  expect(button("Approve and queue")).toBeEnabled();
  await user.click(button("Review actions"));
  expect(screen.queryByRole("menuitem", { name })).not.toBeInTheDocument();
});
