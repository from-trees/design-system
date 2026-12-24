import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { ThemeProvider, ReviewWorkspace, DocumentSource } from "../src";

it("keeps document strings inert, retains blank lines and identifies only the selected occurrence", () => {
  const text = "<button>approve</button>";
  render(
    <ThemeProvider>
      <DocumentSource
        title="Proof"
        pages={[[text, "", text]]}
        page={0}
        onPageChange={vi.fn()}
        selection={{
          page: 0,
          line: 2,
          label: "Value",
          original: text,
          proposed: "",
        }}
      />
    </ThemeProvider>,
  );
  expect(screen.queryByRole("button", { name: "approve" })).toBeNull();
  const lines = screen.getAllByText(text);
  expect(lines[0]).not.toHaveAttribute("aria-current");
  expect(lines[1]).toHaveAttribute("aria-current", "true");
  expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
});
it("keeps help available without a source and blocks dismissal during save", async () => {
  const close = vi.fn();
  render(
    <ThemeProvider>
      <ReviewWorkspace
        title="Review"
        open
        onClose={close}
        dismissible={false}
        companionLabel="Original"
        headerActions={<button>Help</button>}
        overview="Overview"
        footer="Saving"
      >
        {null}
      </ReviewWorkspace>
    </ThemeProvider>,
  );
  expect(screen.getByRole("button", { name: "Help" })).toBeEnabled();
  expect(screen.queryByRole("button", { name: "Original" })).toBeNull();
  await userEvent.setup().keyboard("{Escape}");
  expect(close).not.toHaveBeenCalled();
});

it("controls page boundaries and hides stale selections on other, missing or empty pages", async () => {
  const change = vi.fn();
  const action = vi.fn();
  const user = userEvent.setup();
  const view = (page: number, line = 0, pages = [["First"], ["Second"]]) => (
    <DocumentSource
      title="Receipt"
      page={page}
      pages={pages}
      onPageChange={change}
      selection={{
        page: 1,
        line,
        label: "Price",
        original: "4",
        proposed: "6",
      }}
      actions={<button onClick={action}>View file</button>}
    />
  );
  const { rerender } = render(view(-1));
  expect(screen.getByText("First")).toBeVisible();
  expect(screen.queryByText("Price")).toBeNull();
  expect(screen.getByText("Previous page")).toBeDisabled();
  await user.click(screen.getByText("Next page"));
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByText("First")).toBeVisible();
  rerender(view(1));
  expect(screen.getByText("Next page")).toBeDisabled();
  expect(screen.getByText("Second")).toHaveAttribute("aria-current", "true");
  await user.click(screen.getByText("View file"));
  expect(action).toHaveBeenCalledOnce();
  await user.click(screen.getByText("Previous page"));
  expect(change).toHaveBeenLastCalledWith(0);
  rerender(view(1, 5));
  expect(screen.queryByText("Price")).toBeNull();
  rerender(view(8));
  expect(screen.getByText("First")).toBeVisible();
  rerender(view(0, 0, []));
  expect(screen.queryByRole("article")).toBeNull();
});

it("reveals repeated jumps, blank lines and whitespace in a bounded number of text blocks", () => {
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
  const lines = [
    "  item\t A  ",
    ...Array<string>(5000).fill(""),
    "X".repeat(80000),
  ];
  const view = (line: number, jumpId: number) => (
    <DocumentSource
      title="Proof"
      pages={[lines]}
      page={0}
      onPageChange={vi.fn()}
      jumpId={jumpId}
      selection={{ page: 0, line, label: "Row", original: "", proposed: "" }}
    />
  );
  const { rerender } = render(view(5000, 0));
  const article = screen.getByRole("article");
  const selected = () => article.querySelector('[aria-current="true"]');
  expect(selected()?.textContent).toBe("");
  expect(selected()?.previousElementSibling?.textContent).toBe(
    lines.slice(0, 5000).join("\n"),
  );
  expect(article.querySelectorAll("*").length).toBeLessThan(10);
  rerender(view(5000, 1));
  expect(scroll).toHaveBeenCalledTimes(2);
  rerender(view(5001, 1));
  expect(selected()?.textContent).toBe(lines[5001]);
  expect(scroll.mock.instances.at(-1)).toBe(selected());
  scroll.mockRestore();
});

it("keeps the overview mounted across controlled changes and honors a dismissal guard", async () => {
  const close = vi.fn(),
    change = vi.fn();
  const user = userEvent.setup();
  const view = (show: boolean, dismissible = false) => (
    <ThemeProvider>
      <ReviewWorkspace
        open
        title="Invoice"
        onClose={close}
        dismissible={dismissible}
        footer={<button>Save</button>}
        overview={<input aria-label="Draft" />}
        companionLabel="Original"
        showCompanion={show}
        onCompanionChange={change}
      >
        <button>File</button>
      </ReviewWorkspace>
    </ThemeProvider>
  );
  const { rerender } = render(view(false));
  const draft = screen.getByLabelText("Draft");
  await user.type(draft, "unsaved");
  await user.click(screen.getByText("Original", { selector: "button" }));
  expect(change).toHaveBeenCalledWith(true);
  expect(screen.queryByRole("separator")).toBeNull();
  rerender(view(true));
  expect(screen.getByRole("separator")).toHaveAttribute("aria-valuenow", "33");
  await user.click(screen.getByText("← Overview"));
  expect(change).toHaveBeenLastCalledWith(false);
  expect(screen.queryByText("Close")).toBeNull();
  await user.keyboard("{Escape}");
  expect(close).not.toHaveBeenCalled();
  rerender(view(false, true));
  expect(screen.getByLabelText("Draft")).toBe(draft);
  expect(draft).toHaveValue("unsaved");
  expect(screen.getByText("Save")).toBeEnabled();
  await user.keyboard("{Escape}");
  expect(close).toHaveBeenCalledOnce();
});
