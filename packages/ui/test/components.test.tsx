import { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ActionGroup,
  Button,
  Dialog,
  MenuButton,
  Parameters,
  SidePanel,
  ThemeProvider,
  parseMeasurement,
} from "../src/index";
import type { Action } from "../src/MenuButton";

describe("measurement parsing", () => {
  it.each([
    ["30", 30],
    ["30.5", 30.5],
    ["30 1/2", 30.5],
    ["30-1/2", 30.5],
    ["1/2", 0.5],
    ["-2 1/4", -2.25],
    [".5", 0.5],
    ["-0", -0],
  ])("parses %s", (raw, value) => expect(parseMeasurement(raw)).toBe(value));
  it.each(["", " ", "1/0", "1e999", "NaN", "Infinity", "2abc", "1/2/3", "--2"])(
    "rejects %s",
    (raw) => expect(parseMeasurement(raw)).toBeNull(),
  );
});
describe("action hierarchy", () => {
  const actions = (fn: () => void): Action[] => [
    { id: "save", label: "Save", icon: "save", onAction: fn },
    { id: "copy", label: "Duplicate", icon: "copy", onAction: fn },
    {
      id: "delete",
      label: "Delete",
      icon: "delete",
      destructive: true,
      onAction: fn,
    },
  ];
  it("collapses three actions to a primary and menu", async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(
      <ThemeProvider>
        <ActionGroup actions={actions(fn)} primaryId="save" />
      </ThemeProvider>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "Duplicate" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Duplicate" }),
    );
    expect(fn).toHaveBeenCalledOnce();
  });
  it("supports keyboard dismissal and restores the menu trigger", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <MenuButton label="Object actions" actions={actions(vi.fn())} />
      </ThemeProvider>,
    );
    const trigger = screen.getByRole("button", { name: "Object actions" });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu")).toBeVisible();
    await user.keyboard("{ArrowDown}{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });
  it("does not activate disabled menu items", async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(
      <ThemeProvider>
        <MenuButton
          actions={[
            { id: "delete", label: "Delete", onAction: fn, disabled: true },
          ]}
        />
      </ThemeProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      await screen.findByRole("menuitem", { name: "Delete" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(fn).not.toHaveBeenCalled();
  });
});
describe("parameters", () => {
  it("preserves app-defined group and field order, commits fractions and protects against invalid input", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <ThemeProvider>
        <Parameters
          groups={[
            {
              id: "placement",
              label: "Placement first",
              parameters: [
                { id: "offset", label: "Offset", value: 12, onChange: change },
              ],
            },
            {
              id: "size",
              label: "Dimensions",
              parameters: [
                { id: "depth", label: "Depth", value: 24, onChange: change },
                {
                  id: "width",
                  label: "Width",
                  value: 30,
                  min: 1,
                  onChange: change,
                },
              ],
            },
          ]}
        />
      </ThemeProvider>,
    );
    expect(screen.getAllByRole("textbox").map((e) => e.id)).toEqual(
      ["Offset", "Depth", "Width"].map(
        (label) => screen.getByLabelText(label).id,
      ),
    );
    const width = screen.getByLabelText("Width");
    await user.clear(width);
    await user.type(width, "30 1/2{Enter}");
    expect(change).toHaveBeenLastCalledWith(30.5);
    change.mockClear();
    await user.clear(width);
    await user.type(width, "0{Enter}");
    expect(change).not.toHaveBeenCalled();
    expect(width).toHaveAttribute("aria-invalid", "true");
    expect(width).not.toHaveFocus();
    await user.click(width);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(width).toHaveValue("30");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("accepts unrelated schemas and units without adding cabinet fields or defaults", async () => {
    const change = vi.fn(),
      other = vi.fn();
    const user = userEvent.setup();
    render(
      <Parameters
        groups={[
          {
            id: "quality",
            label: "Quality first",
            parameters: [
              {
                id: "gain-pct",
                label: "Gain",
                unit: "%",
                value: 25,
                onChange: change,
              },
            ],
          },
          {
            id: "output",
            label: "Output second",
            parameters: [
              {
                id: "duration-ms",
                label: "Duration",
                unit: "ms",
                value: 200,
                onChange: other,
              },
              { id: "count", label: "Samples", value: 8, onChange: other },
            ],
          },
        ]}
      />,
    );
    expect(
      screen
        .getAllByRole("group")
        .map((group) => group.querySelector("legend")?.textContent),
    ).toEqual(["Quality first", "Output second"]);
    expect(
      screen
        .getAllByRole("textbox")
        .map((input) => input.getAttribute("aria-describedby")),
    ).toEqual([expect.any(String), expect.any(String), null]);
    expect(screen.getByLabelText("Gain")).toHaveAccessibleDescription("%");
    expect(screen.getByLabelText("Duration")).toHaveAccessibleDescription("ms");
    expect(screen.queryByText("in")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Width")).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("Gain"));
    await user.type(screen.getByLabelText("Gain"), "30.5{Enter}");
    expect(change).toHaveBeenCalledExactlyOnceWith(30.5);
    expect(other).not.toHaveBeenCalled();
  });
  it("resets drafts when an external saved value changes", () => {
    const fn = vi.fn();
    const { rerender } = render(
      <Parameters
        groups={[
          {
            id: "custom",
            label: "Controls",
            parameters: [{ id: "w", label: "Width", value: 30, onChange: fn }],
          },
        ]}
      />,
    );
    rerender(
      <Parameters
        groups={[
          {
            id: "custom",
            label: "Controls",
            parameters: [{ id: "w", label: "Width", value: 36, onChange: fn }],
          },
        ]}
      />,
    );
    expect(screen.getByLabelText("Width")).toHaveValue("36");
  });
});
function OverlayHarness({
  side = false,
  fullScreen = false,
  workflow = false,
}: {
  side?: boolean;
  fullScreen?: boolean;
  workflow?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const props = {
    title: "Example task",
    description: "A contextual example",
    open,
    onOpenChange: setOpen,
    children: <Button>Inside task</Button>,
  };
  return (
    <ThemeProvider theme="dark">
      <Button onPress={() => setOpen(true)}>Open task</Button>
      {side ? (
        <SidePanel {...props} size={workflow ? "workflow" : "default"} />
      ) : (
        <Dialog
          {...props}
          size={fullScreen ? "fullscreen" : workflow ? "workflow" : "default"}
        />
      )}
    </ThemeProvider>
  );
}

describe("overlays", () => {
  it("uses visual viewport CSS pixels at a reduced page scale", async () => {
    const viewport = Object.assign(new EventTarget(), { height: 1569, scale: 0.46 });
    vi.stubGlobal("visualViewport", viewport);
    try {
      const user = userEvent.setup();
      render(<OverlayHarness side />);
      await user.click(screen.getByRole("button", { name: "Open task" }));
      const overlay = screen.getByRole("dialog").closest('[data-ft-ui="overlay"]');
      expect(overlay?.getAttribute("style")).toContain("1569px");
      act(() => {
        viewport.height = 1100;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(overlay?.getAttribute("style")).toContain("1100px");
      act(() => {
        viewport.scale = 1;
        viewport.dispatchEvent(new Event("resize"));
      });
      expect(overlay?.getAttribute("style")).not.toContain("1100px");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    { side: false, fullScreen: false },
    { side: true, fullScreen: false },
    { side: false, fullScreen: true },
    { side: false, fullScreen: false, workflow: true },
    { side: true, fullScreen: false, workflow: true },
  ])(
    "contains focus and returns it to the opener (%j)",
    async ({ side, fullScreen, workflow }) => {
      const user = userEvent.setup();
      render(
        <OverlayHarness
          side={side}
          fullScreen={fullScreen}
          workflow={workflow}
        />,
      );
      const trigger = screen.getByRole("button", { name: "Open task" });
      await user.click(trigger);
      const dialog = await screen.findByRole("dialog", {
        name: "Example task",
      });
      expect(dialog).toHaveAccessibleDescription("A contextual example");
      expect(dialog.contains(document.activeElement)).toBe(true);
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
      expect(
        within(dialog).getByRole("button", { name: "Inside task" }),
      ).toBeVisible();
      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );
});
