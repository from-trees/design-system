import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { MenuButton, ThemeProvider } from "../src/index";

it("keeps a single action direct without an empty disclosure", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  render(
    <ThemeProvider>
      <MenuButton
        label="More options"
        defaultActionId="save"
        actions={[{ id: "save", label: "Save", onAction: save }]}
      />
    </ThemeProvider>,
  );
  expect(screen.getAllByRole("button")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(save).toHaveBeenCalledTimes(1);
});

it("allows only the alternative when the primary is unavailable", async () => {
  const user = userEvent.setup();
  const save = vi.fn();
  const draft = vi.fn();
  render(
    <ThemeProvider>
      <MenuButton
        label="More options"
        defaultActionId="save"
        actions={[
          { id: "save", label: "Save", disabled: true, onAction: save },
          { id: "draft", label: "Save draft", onAction: draft },
        ]}
      />
    </ThemeProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Save" }));
  await user.click(screen.getByRole("button", { name: "More options" }));
  expect(screen.getAllByRole("menuitem")).toHaveLength(1);
  await user.click(screen.getByRole("menuitem", { name: "Save draft" }));
  expect(save).not.toHaveBeenCalled();
  expect(draft).toHaveBeenCalledTimes(1);
});

it("opts into the complete menu without bypassing disabled or busy commands", async () => {
  const user = userEvent.setup();
  const approve = vi.fn();
  const view = (disabled: boolean, busy = false) => (
    <ThemeProvider>
      <MenuButton
        label="Review actions"
        defaultActionId="approve"
        includeDefaultInMenu
        busy={busy}
        actions={[
          { id: "approve", label: "Approve", disabled, onAction: approve },
          { id: "copy", label: "Copy", onAction: vi.fn() },
        ]}
      />
    </ThemeProvider>
  );
  const { rerender } = render(view(true));
  const menu = screen.getByRole("button", { name: "Review actions" });
  await user.click(menu);
  expect(screen.getByRole("menuitem", { name: "Approve" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await user.keyboard("{Escape}");
  rerender(view(false, true));
  expect(menu).toBeDisabled();
  rerender(view(false));
  await user.click(menu);
  await user.click(screen.getByRole("menuitem", { name: "Approve" }));
  expect(approve).toHaveBeenCalledOnce();
});
