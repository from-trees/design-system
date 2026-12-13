import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { SourceComparison, ReviewFiles, DiscussionEntry } from "../src";
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    value: vi.fn(),
  });
});
afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
  Reflect.deleteProperty(document, "elementFromPoint");
});
it.each(["split", "unified"] as const)(
  "anchors ranges to one side in %s",
  async (mode) => {
    const user = userEvent.setup(),
      select = vi.fn();
    const rows = [
      {
        original: { number: 3, content: "before" },
        proposed: { number: 5, content: "after", comments: 1 },
      },
      {
        original: { number: 4, content: "same" },
        proposed: { number: 6, content: "same" },
        unchanged: true,
      },
    ];
    render(
      <SourceComparison
        rows={rows}
        mode={mode}
        selection={{ side: "proposed", start: 6, end: 6 }}
        onSelect={select}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: /proposed line 5, 1 comments/ }),
    );
    expect(select).toHaveBeenLastCalledWith({
      side: "proposed",
      start: 5,
      end: 6,
    });
    await user.click(screen.getByRole("button", { name: "original line 4" }));
    expect(select).toHaveBeenLastCalledWith({
      side: "original",
      start: 4,
      end: 4,
    });
  },
);
it("filters a nested tree while retaining its path and review state", async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  render(
    <ReviewFiles
      files={["app/lib/a.ts", "test/b.ts"].map((path) => ({
        path,
        status: "Modified",
        added: 1,
        removed: 1,
        unresolved: 2,
        reviewed: true,
      }))}
      value="test/b.ts"
      onChange={change}
    />,
  );
  await user.type(screen.getByRole("searchbox"), "LIB/");
  expect(screen.queryByText(/b.ts/)).toBeNull();
  await user.click(screen.getByRole("button", { name: /✓ a.ts.*2 open/ }));
  expect(change).toHaveBeenCalledWith("app/lib/a.ts");
});
it("distinguishes an agent report from resolution and keeps system events read only", () => {
  render(
    <>
      <DiscussionEntry
        actor={{
          kind: "Agent",
          name: "Code helper",
          execution: "22",
          initiator: "Alex",
        }}
        dateTime="2026-12-10T16:00:00Z"
        addressed
      >
        {"<script>bad()</script>"}
      </DiscussionEntry>
      <DiscussionEntry
        actor={{ kind: "System", name: "Review" }}
        dateTime="2026-12-10T16:02:00Z"
        actions={<button>Edit</button>}
      >
        Opened
      </DiscussionEntry>
    </>,
  );
  expect(screen.getByText("Agent")).toBeTruthy();
  expect(screen.getByText("Started by Alex · Run 22")).toBeTruthy();
  expect(screen.getByText("Reported addressed")).toBeTruthy();
  expect(screen.getByText("<script>bad()</script>")).toBeTruthy();
  expect(screen.queryByText("Edit")).toBeNull();
});
it.each(["split", "unified"] as const)(
  "previews a reverse drag and commits once on release in %s",
  (mode) => {
    const select = vi.fn();
    render(
      <SourceComparison
        mode={mode}
        rows={[1, 2, 3].map((number) => ({
          proposed: { number, content: "line" },
        }))}
        onSelect={select}
      />,
    );
    const start = screen.getByRole("button", { name: "proposed line 3" });
    const end = screen.getByRole("button", { name: "proposed line 1" });
    Object.defineProperty(document, "elementFromPoint", {
      configurable: true,
      value: () => end,
    });
    const event = { pointerId: 5, isPrimary: true, button: 0 };
    fireEvent.pointerDown(start, event);
    fireEvent.pointerMove(start, event);
    expect(select).not.toHaveBeenCalled();
    fireEvent.pointerUp(start, event);
    fireEvent.click(start, { detail: 1 });
    expect(select).toHaveBeenCalledExactlyOnceWith({
      side: "proposed",
      start: 1,
      end: 3,
    });
  },
);
