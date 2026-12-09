import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ParameterRow,
  SearchableObjectSelector,
  type SearchableObjectOption,
} from "../src";

const options: readonly SearchableObjectOption[] = [
  {
    id: "brass",
    label: "Café Bridge",
    secondaryLabel: "Brushed brass",
    metadata: "Kitchen faucet",
    searchValues: ["HB-104-BB", "wall mount", 2026],
    thumbnail: "/bridge.webp",
  },
  {
    id: "chrome",
    label: "Arc",
    secondaryLabel: "Chrome",
    metadata: "Bathroom faucet",
    searchValues: ["AR-230-PC"],
  },
  { id: "unavailable", label: "Unavailable", disabled: true },
];
const specialOptions = [
  { id: "built-in", label: "Built-in" },
  { id: "none", label: "None" },
];

function Picker({ onChange = vi.fn() }: { onChange?: (id: string) => void }) {
  const [value, setValue] = useState("built-in");
  return (
    <ParameterRow
      label="Faucet"
      help="Choose a fixture"
      error="Check compatibility"
    >
      <SearchableObjectSelector
        options={options}
        specialOptions={specialOptions}
        value={value}
        onChange={(id) => {
          setValue(id);
          onChange(id);
        }}
      />
    </ParameterRow>
  );
}

describe("SearchableObjectSelector", () => {
  it("matches each term across visible and hidden fields, and keeps special choices available", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    const trigger = screen.getByRole("button", { name: "Built-in Faucet" });
    expect(trigger).toHaveAccessibleDescription(
      "Choose a fixture Check compatibility",
    );
    await user.click(trigger);
    const search = screen.getByRole("searchbox", { name: "Search choices" });
    expect(search).toHaveFocus();
    await user.type(search, "HB-104 2026 cafE brass wall");
    expect(
      screen.getByRole("option", {
        name: "Café Bridge Brushed brass Kitchen faucet",
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole("option", { name: /^Arc/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/HB-104/)).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Built-in" })).toBeVisible();
    expect(screen.getByRole("option", { name: "None" })).toBeVisible();
    await user.type(search, " missing");
    expect(screen.getByRole("status")).toHaveTextContent("No matching items");
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it("selects with arrows and Enter, dismisses with Escape, and clears the search on reopen", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Picker onChange={onChange} />);
    screen.getByRole("button", { name: "Built-in Faucet" }).focus();
    await user.keyboard("{Enter}");
    const initialSearch = screen.getByRole("searchbox");
    await user.keyboard("{ArrowDown}");
    expect(initialSearch).toHaveAttribute("aria-activedescendant");
    await user.type(initialSearch, "chrome");
    const match = screen.getByRole("option", { name: /^Arc/ });
    await waitFor(() =>
      expect(initialSearch).toHaveAttribute("aria-activedescendant", match.id),
    );
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledExactlyOnceWith("chrome");

    const selected = screen.getByRole("button", { name: "Arc Faucet" });
    await waitFor(() => expect(selected).toHaveFocus());
    await user.keyboard("{Enter}");
    const search = screen.getByRole("searchbox");
    expect(search).toHaveValue("");
    expect(screen.getByRole("option", { name: /^Arc/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.type(search, "unmatched");
    await user.keyboard("{Escape}");
    expect(search).not.toBeInTheDocument();
    await waitFor(() => expect(selected).toHaveFocus());
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("shows lazy, decorative thumbnails and falls back when an image fails", async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(screen.getByRole("button", { name: "Built-in Faucet" }));
    const option = screen.getByRole("option", { name: /^Café Bridge/ });
    const image = option.querySelector("img")!;
    expect(image).toHaveAttribute("loading", "lazy");
    expect(image).toHaveAttribute("alt", "");
    fireEvent.error(image);
    expect(option.querySelector("img")).toBeNull();
    expect(option.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Unavailable" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("keeps a saved disabled choice visible, and supports disabled and empty controls", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <SearchableObjectSelector
        label="Object"
        value="unavailable"
        options={options}
        onChange={onChange}
        disabled
      />,
    );
    const trigger = screen.getByRole("button", { name: "Unavailable Object" });
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(onChange).not.toHaveBeenCalled();
    rerender(
      <SearchableObjectSelector
        label="Object"
        value={null}
        options={[]}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: "No items available Object" }),
    ).toBeDisabled();
  });
});
