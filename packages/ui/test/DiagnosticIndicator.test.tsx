import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import {
  DiagnosticIndicator,
  ThemeProvider,
  type DiagnosticOccurrence,
} from "../src";

const base: DiagnosticOccurrence = {
  id: "1",
  scopeId: "a",
  severity: "warning",
  type: "mount",
  typeLabel: "Mounting",
  message: "Check the left side.",
};

it("scopes and filters before counting, groups by severity and type, and supports keyboard disclosure", async () => {
  const user = userEvent.setup();
  const warnings = Array.from({ length: 142 }, (_, i) => ({
    ...base,
    id: "w" + i,
    message: "Mount " + i,
  }));
  const occurrences: DiagnosticOccurrence[] = [
    ...warnings,
    { ...base, id: "error", severity: "error" },
    { ...base, id: "other-type", type: "bracket", message: "Bracket pending" },
    { ...base, id: "hidden", suppressed: true, message: "Hidden detail" },
    { ...base, id: "outside", scopeId: "b", message: "Other scope" },
  ];
  const view = (rows: DiagnosticOccurrence[]) => (
    <ThemeProvider>
      <DiagnosticIndicator label="Hardware" scopeId="a" occurrences={rows} />
    </ThemeProvider>
  );
  const { rerender } = render(view(occurrences));
  const trigger = screen.getByRole("button", {
    name: "Hardware diagnostics, 144 occurrences",
  });
  await user.tab();
  expect(trigger).toHaveFocus();
  await user.keyboard("{Enter}");
  const dialog = await screen.findByRole("dialog", {
    name: "Hardware diagnostics",
  });
  expect(
    within(dialog)
      .getAllByRole("heading")
      .map((h) => h.textContent),
  ).toEqual(["Hardware diagnostics", "Errors (1)", "Warnings (143)"]);
  const warning = within(dialog).getByRole("region", { name: "Warnings" });
  const group = within(warning).getByRole("button", {
    name: "Mounting, 142 occurrences",
  });
  expect(group).toHaveAttribute("aria-expanded", "false");
  expect(within(dialog).queryByText("Mount 0")).toBeNull();
  group.focus();
  await user.keyboard(" ");
  expect(group).toHaveAttribute("aria-expanded", "true");
  expect(within(warning).getAllByRole("listitem")).toHaveLength(142);
  expect(within(dialog).queryByText("Hidden detail")).toBeNull();
  expect(within(dialog).queryByText("Other scope")).toBeNull();
  rerender(view(occurrences.map((item) => ({ ...item, suppressed: true }))));
  expect(within(dialog).getByText("No warnings or errors.")).toBeVisible();
  expect(within(dialog).queryByRole("listitem")).toBeNull();
  expect(within(dialog).getByRole("button", { name: "Close diagnostics" })).toHaveFocus();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() =>
    expect(
      screen.getByRole("button", {
        name: "Hardware diagnostics, 0 occurrences",
      }),
    ).toHaveFocus(),
  );
});

it("includes all supplied scopes when scopeId is omitted", async () => {
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <DiagnosticIndicator
        label="Project"
        occurrences={[base, { ...base, id: "2", scopeId: "b" }]}
      />
    </ThemeProvider>,
  );
  await user.click(
    screen.getByRole("button", { name: "Project diagnostics, 2 occurrences" }),
  );
  await user.click(
    screen.getByRole("button", { name: "Mounting, 2 occurrences" }),
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

it("runs only the chosen occurrence action and restores trigger focus", async () => {
  const user = userEvent.setup();
  const selected: string[] = [];
  const actions = ["Left", "Right"].map((id) => ({
    id,
    label: id,
    ariaLabel: "Select " + id,
    onAction: () => selected.push(id),
  }));
  render(
    <ThemeProvider>
      <DiagnosticIndicator
        label="Design"
        occurrences={[{ ...base, actions }, { ...base, id: "2" }]}
      />
    </ThemeProvider>,
  );
  const trigger = screen.getByRole("button", { name: /Design diagnostics/ });
  await user.click(trigger);
  expect(screen.queryByText("Left")).toBeNull();
  await user.click(screen.getByRole("button", { name: /Mounting/ }));
  await user.tab();
  expect(screen.getByRole("button", { name: "Select Left" })).toHaveFocus();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(selected).toEqual(["Right"]);
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(screen.queryByRole("dialog")).toBeNull();
});
