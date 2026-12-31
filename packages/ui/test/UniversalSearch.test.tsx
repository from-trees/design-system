import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect, vi } from "vitest";
import { ThemeProvider } from "../src/theme";
import {
  UniversalSearch,
  type UniversalSearchProps,
} from "../src/UniversalSearch";

const design = {
  categoryId: "designs",
  id: "1",
  title: "Sample kitchen",
  href: "/designs/1",
};
const project = {
  categoryId: "projects",
  id: "1",
  title: "Harbor",
  href: "/projects/1",
  reason: "Approve changes",
};
const results = {
  categories: [
    { id: "designs", label: "Designs", icon: "file", count: 13 },
    { id: "projects", label: "Projects", icon: "folder", count: 1 },
  ],
  bestMatches: [design, project],
  groups: [
    { categoryId: "designs", items: [design] },
    { categoryId: "projects", items: [project] },
  ],
  important: [project],
};
function Harness(props: Partial<UniversalSearchProps>) {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState<string>();
  return (
    <ThemeProvider>
      <UniversalSearch
        open
        onOpenChange={() => {}}
        query={query}
        onQueryChange={setQuery}
        results={results}
        category={category}
        onCategoryChange={setCategory}
        onSelect={() => {}}
        {...props}
      />
    </ThemeProvider>
  );
}
it("focuses search, follows ranking, and routes same-ID items through the app", async () => {
  const user = userEvent.setup(),
    onSelect = vi.fn(),
    onOpenChange = vi.fn();
  render(<Harness onSelect={onSelect} onOpenChange={onOpenChange} />);
  const input = await screen.findByRole("textbox", {
    name: "Search all records",
  });
  expect(input).toHaveFocus();
  await user.keyboard("sample");
  expect(input).toHaveValue("sample");
  await user.keyboard("{Enter}");
  expect(onSelect).toHaveBeenCalledWith(design);
  await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(onSelect).toHaveBeenLastCalledWith(project);
  await user.keyboard("{ArrowUp}{ArrowUp}");
  expect(input).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
it("uses server counts, navigates tabs and preserves contextual actions", async () => {
  const user = userEvent.setup(),
    onSelect = vi.fn();
  render(<Harness onSelect={onSelect} />);
  await user.click(await screen.findByRole("tab", { name: "All 14" }));
  await user.keyboard("{ArrowLeft}");
  expect(
    screen.getByRole("tab", { name: "Projects 1", selected: true }),
  ).toHaveFocus();
  const panel = within(screen.getByRole("tabpanel"));
  expect(panel.queryByText("Sample kitchen")).toBeNull();
  expect(panel.getByText("Harbor")).toBeVisible();
  await user.keyboard("{Home}{ArrowRight}");
  expect(panel.getByText("Sample kitchen")).toBeVisible();
  await user.click(
    within(screen.getByRole("complementary", { name: "Important" })).getByText(
      "Approve changes",
    ),
  );
  expect(onSelect).toHaveBeenCalledWith(project);
});
it("hides stale results during requests and failures and supports retry and empty states", async () => {
  const user = userEvent.setup(),
    onRetry = vi.fn(),
    onSelect = vi.fn();
  const { rerender } = render(<Harness loading onSelect={onSelect} />);
  expect(await screen.findByText("Searching…")).toBeVisible();
  await user.keyboard("{Enter}");
  expect(onSelect).not.toHaveBeenCalled();
  rerender(<Harness error="Offline" onRetry={onRetry} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  expect(screen.queryByText("Sample kitchen")).toBeNull();
  await user.click(screen.getByRole("button", { name: "Retry" }));
  expect(onRetry).toHaveBeenCalledOnce();
  rerender(
    <Harness
      query="missing"
      results={{ categories: [], bestMatches: [], important: [], groups: [] }}
    />,
  );
  expect(screen.getByText(/No matching records/)).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
});
it("limits best matches to the first five without changing the response", async () => {
  const bestMatches = Array.from({ length: 7 }, (_, i) => ({
    ...design,
    id: String(i),
    title: "Design " + i,
  }));
  render(<Harness results={{ ...results, bestMatches }} />);
  const best = within(
    await screen.findByRole("region", { name: "Best matches" }),
  );
  expect(best.getAllByRole("button")).toHaveLength(5);
  expect(best.queryByText("Design 5")).toBeNull();
  expect(bestMatches).toHaveLength(7);
});
