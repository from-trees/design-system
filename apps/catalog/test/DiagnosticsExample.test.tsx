import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { ThemeProvider } from "@from-trees/ui";
import App from "../src/App";
import {
  ciWarnings,
  DiagnosticsExample,
  OrdinaryDiffCI,
  type CIWindow,
} from "../src/DiagnosticsExample";
import source from "../src/DiagnosticsExample.tsx?raw";

const button = (name: string) => screen.getByRole("button", { name });

it("shows the complete, type-checked preview module in the actual Code tab", async () => {
  const user = userEvent.setup();
  history.replaceState(null, "", "/#feedback");
  const { container } = render(<App />);
  expect(button("Revision 4, 1 info item")).toBeVisible();
  await user.click(screen.getByRole("radio", { name: "Code" }));
  const code = container.querySelector("pre code")?.textContent;
  expect(code).toBe(source);
  for (const text of [
    'from "@from-trees/ui"',
    "DiagnosticIndicators",
    "DiagnosticOccurrence",
    "DiagnosticIndicator",
    "<Panel",
    "actions=",
    "onAction:",
    'scopeId="r4"',
    'scopeId="finishes"',
    "suppressed: true",
    'severity: "error"',
    'severity: "warning"',
    'severity: "info"',
    "UploadExample",
    "OrdinaryDiffCI",
    '<Status tone="warning">',
  ])
    expect(code).toContain(text);
  expect(code).not.toMatch(/from ["']\./);
  await user.click(screen.getByRole("radio", { name: "Preview" }));
  expect(button("Ordinary diff CI, 4 warnings")).toBeVisible();
});

it("keeps revision checks scoped and replaces the upload result on retry and reset", async () => {
  const user = userEvent.setup();
  render(
    <ThemeProvider>
      <DiagnosticsExample />
    </ThemeProvider>,
  );
  expect(screen.queryByRole("status")).toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(/Check the selected revision/)).toBeNull();
  expect(
    within(screen.getByRole("region", { name: "Finishes" })).queryByRole(
      "button",
    ),
  ).toBeNull();
  await user.click(button("Revision 4, 1 warning"));
  await user.click(button("Revision selection, 1 occurrence"));
  expect(screen.getByText(/Check the selected revision/)).toBeVisible();
  await user.keyboard("{Escape}");
  await user.click(button("Revision 4, 1 error"));
  await user.click(button("Export eligibility, 1 occurrence"));
  await user.click(button("View sheet report"));
  expect(screen.getByText(/Sheet report ·/)).toBeVisible();
  await user.click(button("Upload two drawings"));
  expect(screen.getByRole("status")).toHaveTextContent("1 of 2 uploaded");
  await user.click(button("Retry Elevation.pdf"));
  expect(screen.getByRole("status")).toHaveTextContent(
    "Both drawings uploaded",
  );
  expect(screen.queryByText(/Elevation.pdf failed/)).toBeNull();
  await user.click(button("New batch"));
  expect(screen.queryByRole("status")).toBeNull();
});

const sample: CIWindow = {
  id: "24h",
  label: "24 hours",
  runs: 12,
  p95: 300,
  setupP95: 60,
};
it("checks each measured percentile strictly above its limit, with stable IDs", () => {
  expect(ciWarnings([])).toEqual([]);
  expect(
    ciWarnings([
      sample,
      { ...sample, runs: 0, p95: 999, setupP95: 999 },
      { ...sample, p95: null, setupP95: undefined },
      { ...sample, p95: NaN, setupP95: Infinity },
    ]),
  ).toEqual([]);
  const run = { ...sample, p95: 301, setupP95: null };
  const setup = {
    ...sample,
    id: "7d",
    label: "7 days",
    p95: undefined,
    setupP95: 61,
  };
  expect(ciWarnings([run, setup]).map((x) => x.id)).toEqual([
    "p95-24h",
    "setupP95-7d",
  ]);
  expect(ciWarnings([setup, { ...run, p95: 400 }]).map((x) => x.id)).toEqual([
    "setupP95-7d",
    "p95-24h",
  ]);
});

it("shows both windows and four grouped warnings without stacking or accumulating on refresh", async () => {
  const user = userEvent.setup();
  const view = (samples?: CIWindow[]) => (
    <ThemeProvider>
      <OrdinaryDiffCI samples={samples} />
    </ThemeProvider>
  );
  const { rerender } = render(view());
  const panel = screen.getByRole("region", { name: "Ordinary diff CI" });
  expect(within(panel).getAllByText(/14m 32s/)).toHaveLength(2);
  expect(within(panel).getAllByText(/1m 30s/)).toHaveLength(2);
  expect(within(panel).queryByRole("status")).toBeNull();
  await user.click(button("Ordinary diff CI, 4 warnings"));
  await user.click(button("Run p95, 2 occurrences"));
  await user.click(button("Setup p95, 2 occurrences"));
  rerender(view());
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  for (const window of ["24 hours", "7 days"]) {
    expect(screen.getByText(window + " · 14m 32s (limit 5 min)")).toBeVisible();
    expect(screen.getByText(window + " · 1m 30s (limit 1 min)")).toBeVisible();
  }
  rerender(view([sample]));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(within(panel).queryByRole("button")).toBeNull();
  rerender(view([]));
  expect(screen.getByText("No runs recorded.")).toBeVisible();
});
