import { useState } from "react";
import {
  Button,
  Icon,
  UniversalSearch,
  type UniversalSearchItem,
} from "@from-trees/ui";
import type { ExampleState } from "./demos";

const types = [
  { id: "designs", label: "Designs", icon: "file" },
  { id: "projects", label: "Projects", icon: "folder" },
  { id: "people", label: "People", icon: "users" },
  { id: "estimates", label: "Estimates", icon: "receipt" },
];
const records: UniversalSearchItem[] = [
  {
    id: "d1",
    categoryId: "designs",
    title: "Sample kitchen",
    subtitle: "Project A",
    href: "/designs/d1",
  },
  {
    id: "p1",
    categoryId: "projects",
    title: "Harbor House",
    subtitle: "Kitchen renovation",
    href: "/projects/p1",
  },
  {
    id: "c1",
    categoryId: "people",
    title: "Maya Davis",
    subtitle: "Harbor House · Designer",
    href: "/people/c1",
  },
  {
    id: "e1",
    categoryId: "estimates",
    title: "Kitchen cabinetry",
    subtitle: "Harbor House · EST-104",
    href: "/estimates/e1",
    reason: "Review pricing changes",
  },
  {
    id: "d2",
    categoryId: "designs",
    title: "Island layout",
    subtitle: "Harbor House · Kitchen",
    href: "/designs/d2",
    reason: "Resolve two comments",
  },
  {
    id: "p2",
    categoryId: "projects",
    title: "Project A",
    subtitle: "Kitchen and dining room",
    href: "/projects/p2",
  },
];
export function UniversalSearchDemo({ state }: { state: ExampleState }) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState<string>(),
    [selection, setSelection] = useState<UniversalSearchItem>(),
    [failed, setFailed] = useState(state === "error");
  const matches = records.filter((r) =>
    [r.id, r.title, r.subtitle]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const groups = types.map((t) => ({
    categoryId: t.id,
    items: matches.filter((m) => m.categoryId === t.id),
  }));
  const categories = types.map((t, i) => ({
    ...t,
    count: groups[i].items.length,
  }));
  return (
    <>
      <Button
        icon="search"
        variant="primary"
        isDisabled={state === "disabled"}
        onPress={() => setOpen(true)}
      >
        Search workspace
      </Button>
      {selection && (
        <p>
          Selected {selection.title} · {selection.href}
        </p>
      )}
      <UniversalSearch
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
        category={category}
        onCategoryChange={setCategory}
        results={{
          categories,
          groups,
          bestMatches: matches.slice(0, 3),
          important: matches.filter((r) => r.reason),
        }}
        loading={state === "loading"}
        error={failed ? "Search could not load." : undefined}
        onRetry={() => setFailed(false)}
        renderIcon={(key) => (
          <Icon
            name={
              key === "folder" || key === "users" || key === "receipt"
                ? key
                : "document"
            }
          />
        )}
        onSelect={(item) => {
          setSelection(item);
          setOpen(false);
        }}
      />
    </>
  );
}
