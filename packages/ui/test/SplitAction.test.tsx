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
