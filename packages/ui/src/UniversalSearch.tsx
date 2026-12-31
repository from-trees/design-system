import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import * as stylex from "@stylexjs/stylex";
import { Dialog } from "./Overlay";
import { Icon } from "./Icon";
import { Button } from "./Button";
import { Status } from "./Feedback";
import { color, metrics, space } from "./tokens.stylex";

export type UniversalSearchItem = {
  id: string;
  categoryId: string;
  title: string;
  subtitle?: string;
  href: string;
  reason?: string;
};
export type UniversalSearchCategory = {
  id: string;
  label: string;
  icon: string;
  count: number;
};
export type UniversalSearchResults<
  T extends UniversalSearchItem = UniversalSearchItem,
> = {
  categories: readonly UniversalSearchCategory[];
  bestMatches: readonly T[];
  groups: readonly { categoryId: string; items: readonly T[] }[];
  important: readonly T[];
};
export type UniversalSearchProps<
  T extends UniversalSearchItem = UniversalSearchItem,
> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  category?: string;
  onCategoryChange: (category?: string) => void;
  results: UniversalSearchResults<T>;
  onSelect: (item: T) => void;
  renderIcon?: (key: string) => ReactNode;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
};

const narrow = "@media (max-width: 760px)";
const styles = stylex.create({
  search: {
    display: "flex",
    alignItems: "center",
    gap: space.md,
    paddingInline: space.lg,
    borderRadius: metrics.radius,
    backgroundColor: color.subtle,
    color: color.accent,
    outline: { default: "none", ":focus-within": `2px solid ${color.focus}` },
  },
  input: {
    backgroundColor: "transparent",
    width: "100%",
    minWidth: 0,
    borderWidth: 0,
    outline: "none",
    fontFamily: "inherit",
    fontSize: 20,
    color: color.ink,
    paddingBlock: space.lg,
  },
  columns: {
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0,2fr) minmax(0,1fr)",
      [narrow]: "minmax(0,1fr)",
    },
    gap: space.xl,
    marginTop: space.xl,
    alignItems: "start",
  },
  important: {
    backgroundColor: color.subtle,
    borderRadius: metrics.radius,
    padding: space.lg,
  },
  heading: {
    fontSize: 16,
    fontWeight: 650,
    margin: 0,
    marginBottom: space.sm,
    display: "flex",
    alignItems: "center",
    gap: space.sm,
  },
  row: {
    display: "flex",
    gap: space.md,
    alignItems: "center",
    width: "100%",
    textAlign: "start",
    fontFamily: "inherit",
    fontSize: metrics.font,
    color: color.ink,
    backgroundColor: {
      default: "transparent",
      ":hover": color.hovered,
      ":focus-visible": color.hovered,
    },
    borderWidth: 0,
    borderRadius: metrics.radius,
    cursor: "pointer",
    padding: space.sm,
    minHeight: 48,
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
  },
  glyph: {
    display: "grid",
    placeItems: "center",
    width: 34,
    height: 34,
    flexShrink: 0,
    backgroundColor: color.surface,
    color: color.accent,
    borderRadius: metrics.radius,
    boxShadow: `inset 0 0 0 1px ${color.border}`,
  },
  copy: {
    display: "grid",
    flexGrow: 1,
    minWidth: 0,
    gap: space.xs,
    overflowWrap: "anywhere",
  },
  detail: { color: color.muted, fontSize: metrics.small, lineHeight: 1.5 },
  reason: { color: color.accent, fontWeight: 600 },
  tabs: {
    display: "flex",
    flexWrap: "wrap",
    gap: space.xs,
    borderBottomStyle: "solid",
    borderBottomWidth: 1,
    borderBottomColor: color.border,
    paddingBlock: space.md,
    marginBottom: space.lg,
  },
  tab: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    backgroundColor: { default: "transparent", ":hover": color.hovered },
    color: color.ink,
    fontFamily: "inherit",
    fontSize: metrics.font,
    fontWeight: 550,
    cursor: "pointer",
    paddingInline: space.md,
    minHeight: 44,
    borderWidth: 0,
    borderRadius: metrics.radius,
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: 2,
    overflowWrap: "anywhere",
  },
  selected: {
    backgroundColor: { default: color.accent, ":hover": color.accentHover },
    color: color.onAccent,
  },
  count: { fontSize: metrics.small, fontVariantNumeric: "tabular-nums" },
  group: { marginBottom: space.lg },
  notice: {
    marginTop: space.lg,
    display: "grid",
    gap: space.md,
    justifyItems: "start",
  },
});

export function UniversalSearch<T extends UniversalSearchItem>(
  props: UniversalSearchProps<T>,
) {
  const {
    open,
    onOpenChange,
    query,
    onQueryChange,
    category,
    onCategoryChange,
    results,
    onSelect,
    loading,
    error,
    onRetry,
    renderIcon,
  } = props;
  const { categories, bestMatches, important, groups } = results;
  const root = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const metadata = new Map(categories.map((c) => [c.id, c]));
  const tabs = [
    {
      id: undefined,
      label: "All",
      icon: "",
      count: categories.reduce((sum, c) => sum + c.count, 0),
    },
    ...categories,
  ];
  const active = Math.max(
    0,
    tabs.findIndex((c) => c.id === category),
  );
  const visible = groups.filter(
    (g) => g.items.length && (!active || g.categoryId === category),
  );
  const best = bestMatches.slice(0, 5);
  const icon = (key?: string) =>
    (key && renderIcon?.(key)) || <Icon name="document" />;
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
    if (!["Enter", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    const rows = Array.from(
      root.current!.querySelectorAll<HTMLButtonElement>("[data-search-row]"),
    );
    const index = rows.indexOf(e.target as HTMLButtonElement);
    if (index < 0 && e.target !== input.current) return;
    if (e.key === "Enter" && index === -1) {
      e.preventDefault();
      rows[0]?.click();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = index + (e.key === "ArrowDown" ? 1 : -1);
    if (next === -1) input.current?.focus();
    else rows[next < 0 ? rows.length - 1 : next]?.focus();
  }
  function row(item: T) {
    const meta = metadata.get(item.categoryId);
    return (
      <button
        key={JSON.stringify([item.categoryId, item.id])}
        type="button"
        data-search-row=""
        {...stylex.props(styles.row)}
        onClick={() => onSelect(item)}
      >
        <span aria-hidden="true" {...stylex.props(styles.glyph)}>
          {icon(meta?.icon)}
        </span>
        <span {...stylex.props(styles.copy)}>
          <strong>{item.title}</strong>
          <span {...stylex.props(styles.detail)}>
            {[meta?.label ?? item.categoryId, item.subtitle]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {item.reason && (
            <span {...stylex.props(styles.reason)}>{item.reason}</span>
          )}
        </span>
        <Icon name="chevronRight" />
      </button>
    );
  }
  return (
    <Dialog
      title="Universal search"
      size="workflow"
      open={open}
      onOpenChange={onOpenChange}
    >
      <div ref={root} onKeyDown={navigate}>
        <label {...stylex.props(styles.search)}>
          <Icon name="search" size={24} />
          <input
            ref={input}
            autoFocus
            aria-label="Search all records"
            placeholder="Search records…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            {...stylex.props(styles.input)}
          />
        </label>
        {error ? (
          <div {...stylex.props(styles.notice)}>
            <Status tone="danger">{error}</Status>
            {onRetry && <Button onPress={onRetry}>Retry</Button>}
          </div>
        ) : loading ? (
          <div {...stylex.props(styles.notice)}>
            <Status>Searching…</Status>
          </div>
        ) : (
          <div {...stylex.props(styles.columns)}>
            <div>
              {best.length > 0 && (
                <section aria-label="Best matches">
                  <h3 {...stylex.props(styles.heading)}>Best matches</h3>
                  {best.map(row)}
                </section>
              )}
              <div
                role="tablist"
                aria-label="Result categories"
                {...stylex.props(styles.tabs)}
              >
                {tabs.map((tab, i) => (
                  <button
                    type="button"
                    role="tab"
                    aria-label={tab.label + " " + tab.count}
                    key={JSON.stringify(tab.id) ?? "all"}
                    id={uid + "-tab-" + i}
                    aria-controls={uid + "-panel"}
                    aria-selected={active === i}
                    tabIndex={active === i ? 0 : -1}
                    {...stylex.props(
                      styles.tab,
                      i === active && styles.selected,
                    )}
                    onClick={() => onCategoryChange(tab.id)}
                    onKeyDown={(e) => {
                      const destination = (
                        {
                          ArrowRight: (i + 1) % tabs.length,
                          ArrowLeft: (i + tabs.length - 1) % tabs.length,
                          Home: 0,
                          End: tabs.length - 1,
                        } as Record<string, number>
                      )[e.key];
                      if (destination === undefined) return;
                      e.preventDefault();
                      const target =
                        e.currentTarget.parentElement!.querySelectorAll(
                          "button",
                        )[destination];
                      target.focus();
                      target.click();
                    }}
                  >
                    <span aria-hidden="true">
                      {i ? icon(tab.icon) : <Icon name="parts" />}
                    </span>
                    {tab.label}
                    <span {...stylex.props(styles.count)}>{tab.count}</span>
                  </button>
                ))}
              </div>
              <div
                role="tabpanel"
                id={uid + "-panel"}
                aria-labelledby={uid + "-tab-" + active}
              >
                {visible.length ? (
                  visible.map((g) => (
                    <section key={g.categoryId} {...stylex.props(styles.group)}>
                      <h3 {...stylex.props(styles.heading)}>
                        {metadata.get(g.categoryId)?.label ?? g.categoryId}
                      </h3>
                      {g.items.map(row)}
                    </section>
                  ))
                ) : (
                  <p role="status">
                    {query.trim()
                      ? "No matching records. Try another keyword."
                      : "Start typing to find records."}
                  </p>
                )}
              </div>
            </div>
            <aside aria-label="Important" {...stylex.props(styles.important)}>
              <h3 {...stylex.props(styles.heading)}>
                <Icon name="history" />
                Important
              </h3>
              {important.length ? (
                important.map(row)
              ) : (
                <p {...stylex.props(styles.detail)}>Nothing needs attention.</p>
              )}
            </aside>
          </div>
        )}
      </div>
    </Dialog>
  );
}
