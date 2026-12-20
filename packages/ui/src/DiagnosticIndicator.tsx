import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button, Dialog, DialogTrigger, Popover } from "react-aria-components";
import * as stylex from "@stylexjs/stylex";
import { Button as ActionButton } from "./Button";
import { gap, layout, marginBlock } from "./utilities";
import { Icon } from "./Icon";
import { useThemeStyles } from "./theme";
import { color, space } from "./tokens.stylex";

export type DiagnosticOccurrence = {
  id: string;
  severity: "error" | "warning";
  type: string;
  typeLabel: string;
  message: string;
  scopeId: string;
  suppressed?: boolean;
  actions?: readonly {
    id: string;
    label: string;
    ariaLabel?: string;
    onAction: () => void;
  }[];
};

export type DiagnosticIndicatorProps = {
  label: string;
  occurrences: readonly DiagnosticOccurrence[];
  scopeId?: string;
};

const styles = stylex.create({
  trigger: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    minHeight: 24,
    minWidth: 24,
    paddingInline: space.xs,
    borderWidth: 0,
    borderRadius: 6,
    backgroundColor: { default: "transparent", ":hover": color.hovered },
    color: color.muted,
    cursor: "pointer",
    fontVariantNumeric: "tabular-nums",
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: 2,
  },
  warning: { color: color.warning },
  error: { color: color.danger },
  popover: {
    boxSizing: "border-box",
    width: "min(360px, calc(100vw - 24px))",
    maxHeight: "min(440px, var(--available-height))",
    overflowY: "auto",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: 8,
    backgroundColor: color.surface,
    color: color.ink,
    boxShadow: "0 4px 18px #0002",
    zIndex: 300,
  },
  dialog: { padding: space.lg, overflowWrap: "anywhere" },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  heading: { marginBlock: 0, fontSize: 16 },
  severity: {
    marginBlockStart: space.lg,
    marginBlockEnd: space.xs,
    fontSize: 13,
  },
  group: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: space.sm,
    textAlign: "start",
    backgroundColor: { default: "transparent", ":hover": color.hovered },
    borderWidth: 0,
    borderRadius: 4,
    padding: space.sm,
    color: color.ink,
    cursor: "pointer",
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
  },
  count: {
    marginInlineStart: "auto",
    color: color.muted,
    fontVariantNumeric: "tabular-nums",
  },
  list: { paddingInlineStart: space.xl, marginBlock: space.sm },
});

function DiagnosticGroup({ items }: { items: DiagnosticOccurrence[] }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={
          items[0].typeLabel +
          ", " +
          items.length +
          (items.length === 1 ? " occurrence" : " occurrences")
        }
        onClick={() => setOpen(!open)}
        {...stylex.props(styles.group)}
      >
        <Icon name={open ? "chevronDown" : "chevronRight"} size={14} />
        {items[0].typeLabel}
        <span {...stylex.props(styles.count)}>{items.length}</span>
      </button>
      <ul id={listId} hidden={!open} {...stylex.props(styles.list)}>
        {open &&
          items.map((item) => (
            <li key={item.id}>
              {item.message}
              {item.actions?.length ? (
                <div
                  {...stylex.props(layout.row, layout.wrap, gap.xs, marginBlock.xs)}
                >
                  {item.actions.map((action) => (
                    <ActionButton
                      key={action.id}
                      slot="close"
                      aria-label={action.ariaLabel}
                      onPress={action.onAction}
                    >
                      {action.label}
                    </ActionButton>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
      </ul>
    </>
  );
}

export function DiagnosticIndicator({
  label,
  occurrences,
  scopeId,
}: DiagnosticIndicatorProps) {
  const theme = useThemeStyles();
  const groups = {
    error: new Map<string, DiagnosticOccurrence[]>(),
    warning: new Map<string, DiagnosticOccurrence[]>(),
  };
  const counts = { error: 0, warning: 0 };
  for (const item of occurrences) {
    if (item.suppressed || (scopeId !== undefined && item.scopeId !== scopeId))
      continue;
    const level = groups[item.severity];
    const group = level.get(item.type);
    if (group) group.push(item);
    else level.set(item.type, [item]);
    counts[item.severity]++;
  }
  const count = counts.error + counts.warning;
  const title = label + " diagnostics";
  return (
    <DialogTrigger>
      <Button
        aria-label={
          title + ", " + count + (count === 1 ? " occurrence" : " occurrences")
        }
        {...stylex.props(
          styles.trigger,
          counts.error > 0
            ? styles.error
            : counts.warning > 0 && styles.warning,
        )}
      >
        <Icon name={count ? "warning" : "check"} size={16} />
        {count}
      </Button>
      <Popover
        placement="bottom end"
        offset={6}
        {...stylex.props(theme, styles.popover)}
      >
        <DiagnosticDetails title={title} counts={counts} groups={groups} />
      </Popover>
    </DialogTrigger>
  );
}

function DiagnosticDetails({
  title,
  counts,
  groups,
}: {
  title: string;
  counts: Record<DiagnosticOccurrence["severity"], number>;
  groups: Record<
    DiagnosticOccurrence["severity"],
    Map<string, DiagnosticOccurrence[]>
  >;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // The overlay renders through a portal. Restore focus after its own DOM
  // update when a live suppression removes the previously focused group.
  useLayoutEffect(() => {
    if (document.activeElement === document.body) closeRef.current?.focus();
  }, [groups]);
  return (
    <Dialog aria-label={title} {...stylex.props(styles.dialog)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.heading)}>{title}</h2>
        <Button
          ref={closeRef}
          slot="close"
          aria-label="Close diagnostics"
          {...stylex.props(styles.trigger)}
        >
          <Icon name="close" size={16} />
        </Button>
      </div>
      {counts.error + counts.warning === 0 && <p>No warnings or errors.</p>}
      {(["error", "warning"] as const).map(
        (severity) =>
          counts[severity] > 0 && (
            <section
              key={severity}
              aria-label={severity === "error" ? "Errors" : "Warnings"}
            >
              <h3 {...stylex.props(styles.severity)}>
                {severity === "error" ? "Errors" : "Warnings"} (
                {counts[severity]})
              </h3>
              {Array.from(groups[severity], ([type, items]) => (
                <DiagnosticGroup key={type} items={items} />
              ))}
            </section>
          ),
      )}
    </Dialog>
  );
}
