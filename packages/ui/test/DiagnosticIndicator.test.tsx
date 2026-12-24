import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import {
  DiagnosticIndicator,
  DiagnosticIndicators,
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
  expect(
    within(dialog).getByRole("button", { name: "Close diagnostics" }),
  ).toHaveFocus();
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
        occurrences={[
          { ...base, actions },
          { ...base, id: "2" },
        ]}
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

const info: DiagnosticOccurrence = {
  ...base,
  id: "i",
  severity: "info",
  message: "See the installation report.",
};
const error: DiagnosticOccurrence = { ...base, id: "e", severity: "error" };

it.each([
  { rows: [], icon: "check", headings: [] },
  { rows: [info], icon: "info", headings: ["Information (1)"] },
  {
    rows: [info, base, error],
    icon: "triangle-alert",
    headings: ["Errors (1)", "Warnings (1)", "Information (1)"],
  },
])(
  "keeps the combined indicator inspectable with $icon",
  async ({ rows, icon, headings }) => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <DiagnosticIndicator label="Run" occurrences={rows} />
      </ThemeProvider>,
    );
    const button = screen.getByRole("button", {
      name:
        "Run diagnostics, " +
        rows.length +
        (rows.length === 1 ? " occurrence" : " occurrences"),
    });
    expect(button.querySelector("svg")).toHaveClass("lucide-" + icon);
    await user.click(button);
    expect(
      screen.queryAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(headings);
    if (!rows.length)
      expect(screen.getByText("No warnings or errors.")).toBeVisible();
  },
);

function indicators(occurrences: DiagnosticOccurrence[]) {
  return (
    <ThemeProvider>
      <DiagnosticIndicators label="Run" scopeId="a" occurrences={occurrences} />
      <button>Help</button>
    </ThemeProvider>
  );
}

it("offers separate, ordered disclosures without leaking hidden groups or counts", async () => {
  const user = userEvent.setup();
  const calls: string[] = [];
  render(
    indicators([
      {
        ...info,
        actions: [
          {
            id: "open",
            label: "View report",
            onAction: () => calls.push("report"),
          },
        ],
      },
      base,
      error,
      { ...base, id: "2" },
      {
        ...info,
        id: "hidden",
        typeLabel: "Hidden title",
        message: "Private",
        suppressed: true,
      },
      {
        ...info,
        id: "other",
        scopeId: "b",
        type: "other",
        typeLabel: "Other",
        message: "Private",
      },
    ]),
  );
  const group = screen.getByRole("group", { name: "Run diagnostics" });
  const buttons = within(group).getAllByRole("button");
  expect(buttons).toHaveLength(3);
  ["circle-x", "triangle-alert", "info"].forEach((icon, i) =>
    expect(buttons[i].querySelector("svg")).toHaveClass("lucide-" + icon),
  );
  ["Run, 1 error", "Run, 2 warnings", "Run, 1 info item"].forEach((name, i) =>
    expect(buttons[i]).toHaveAccessibleName(name),
  );
  await user.tab();
  for (const [i, heading] of ["Errors", "Warnings", "Information"].entries()) {
    expect(buttons[i]).toHaveFocus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name: "Run · " + heading });
    expect(within(dialog).getAllByRole("region")).toHaveLength(1);
    await user.click(within(dialog).getByRole("button", { name: /Mounting/ }));
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(
      i === 1 ? 2 : 1,
    );
    expect(document.body.innerHTML).not.toMatch(/Private|Hidden title|Other/);
    if (i === 2) {
      await user.tab();
      await user.keyboard(" ");
      expect(calls).toEqual(["report"]);
    } else await user.keyboard("{Escape}");
    await waitFor(() => expect(buttons[i]).toHaveFocus());
    await user.tab();
  }
  expect(screen.getByRole("button", { name: "Help" })).toHaveFocus();
});

it("keeps expansion during polls and recovers focus as severities disappear", async () => {
  const user = userEvent.setup();
  const { rerender } = render(indicators([base, info]));
  await user.click(screen.getByRole("button", { name: "Run, 1 warning" }));
  const type = screen.getByRole("button", { name: /Mounting/ });
  await user.click(type);
  rerender(indicators([info, { ...base, message: "Changed" }]));
  expect(type).toHaveFocus();
  expect(screen.getByText("Changed")).toBeVisible();
  expect(
    document.querySelector(
      '[role="alert"], [role="status"], [aria-live="polite"]',
    ),
  ).toBeNull();
  rerender(indicators([info]));
  expect(screen.queryByRole("dialog")).toBeNull();
  const last = screen.getByRole("button", { name: "Run, 1 info item" });
  await waitFor(() => expect(last).toHaveFocus());
  await user.keyboard(" ");
  expect(screen.getByRole("dialog")).toBeVisible();
  rerender(indicators([{ ...info, suppressed: true }]));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("button", { name: /Run/ })).toBeNull();
  await waitFor(() => expect(screen.getByText("No findings")).toHaveFocus());
  await user.tab();
  expect(screen.getByRole("button", { name: "Help" })).toHaveFocus();
  expect(screen.queryByRole("group")).toBeNull();
});

it("omits an initially empty group and dismisses outside", async () => {
  const user = userEvent.setup();
  const { rerender } = render(
    indicators([
      { ...info, suppressed: true },
      { ...base, scopeId: "b" },
    ]),
  );
  expect(screen.queryByRole("group")).toBeNull();
  rerender(indicators([info]));
  const trigger = screen.getByRole("button", { name: "Run, 1 info item" });
  await user.click(trigger);
  expect(screen.getByRole("dialog")).toBeVisible();
  await user.click(document.body);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
