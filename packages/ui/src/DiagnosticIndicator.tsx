import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button, Dialog, DialogTrigger, Popover } from "react-aria-components";
import * as stylex from "@stylexjs/stylex";
import { Button as ActionButton } from "./Button";
import { gap, layout, marginBlock } from "./utilities";
import { Icon } from "./Icon";
import { useThemeStyles } from "./theme";
import { color, space } from "./tokens.stylex";

const severities = ["error", "warning", "info"] as const;
export type DiagnosticSeverity = (typeof severities)[number];

const presentation = {
  error: {
    icon: "error",
    singular: "error",
    plural: "errors",
    heading: "Errors",
  },
  warning: {
    icon: "warning",
    singular: "warning",
    plural: "warnings",
    heading: "Warnings",
  },
  info: {
    icon: "info",
    singular: "info item",
    plural: "info items",
    heading: "Information",
  },
} as const;

export type DiagnosticOccurrence = {
  id: string;
  severity: DiagnosticSeverity;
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
    flexShrink: 0,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    minHeight: { default: 24, "@media (pointer: coarse)": 40 },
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
  info: { color: color.accent },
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
    minHeight: { default: 32, "@media (pointer: coarse)": 40 },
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
                  {...stylex.props(
                    layout.row,
                    layout.wrap,
                    gap.xs,
                    marginBlock.xs,
                  )}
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

type Level = {
  severity: DiagnosticSeverity;
  count: number;
  groups: Map<string, DiagnosticOccurrence[]>;
};

function visibleLevels({ occurrences, scopeId }: DiagnosticIndicatorProps) {
  const levels = new Map<DiagnosticSeverity, Level>();
  for (const severity of severities)
    levels.set(severity, { severity, count: 0, groups: new Map() });

  for (const item of occurrences) {
    if (item.suppressed || (scopeId !== undefined && item.scopeId !== scopeId))
      continue;
    const level = levels.get(item.severity)!;
    const group = level.groups.get(item.type);
    if (group) group.push(item);
    else level.groups.set(item.type, [item]);
    level.count++;
  }
  return Array.from(levels.values()).filter((level) => level.count > 0);
}

/** Combined total, including the inspectable zero state. */
export function DiagnosticIndicator(props: DiagnosticIndicatorProps) {
  const levels = visibleLevels(props);
  const count = levels.reduce((sum, level) => sum + level.count, 0);
  const title = props.label + " diagnostics";
  return (
    <Disclosure
      combined
      title={title}
      name={
        title + ", " + count + (count === 1 ? " occurrence" : " occurrences")
      }
      count={count}
      levels={levels}
    />
  );
}

/** Each present severity opens just its own groups in the owning header. */
export function DiagnosticIndicators(props: DiagnosticIndicatorProps) {
  const levels = visibleLevels(props);
  const group = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<DiagnosticSeverity>();
  const lostTrigger =
    active !== undefined && !levels.some((l) => l.severity === active);

  // Aria normally restores focus to the trigger. If a refresh removed it,
  // keep the keyboard position here until the user leaves the header.
  useEffect(() => {
    if (!lostTrigger) return;
    const next = group.current?.querySelector("button");
    if (next) {
      setActive(undefined);
      next.focus();
    } else group.current?.focus();
  }, [lostTrigger, levels.length]);

  if (!levels.length && !active) return null;
  return (
    <span
      ref={group}
      role="group"
      aria-label={props.label + " diagnostics"}
      tabIndex={-1}
      onBlur={(event) => {
        if (event.target === event.currentTarget) setActive(undefined);
      }}
      {...stylex.props(layout.row, layout.wrap, layout.alignCenter, gap.xs)}
    >
      {!levels.length && "No findings"}
      {levels.map((level) => {
        const { severity, count } = level;
        const { singular, plural, heading } = presentation[severity];
        return (
          <Disclosure
            key={severity}
            title={props.label + " · " + heading}
            name={
              props.label +
              ", " +
              count +
              " " +
              (count === 1 ? singular : plural)
            }
            count={count}
            levels={[level]}
            onOpenChange={(open) => setActive(open ? severity : undefined)}
          />
        );
      })}
    </span>
  );
}

function Disclosure({
  combined = false,
  title,
  name,
  count,
  levels,
  onOpenChange,
}: {
  combined?: boolean;
  title: string;
  name: string;
  count: number;
  levels: Level[];
  onOpenChange?: (open: boolean) => void;
}) {
  const theme = useThemeStyles();
  const severity = levels[0]?.severity;
  // Keep the original triangle for the combined error/warning total.
  const icon = !severity
    ? "check"
    : combined && severity === "error"
      ? "warning"
      : presentation[severity].icon;
  return (
    <DialogTrigger onOpenChange={onOpenChange}>
      <Button
        aria-label={name}
        {...stylex.props(
          styles.trigger,
          severity === "error" && styles.error,
          severity === "warning" && styles.warning,
          severity === "info" && styles.info,
        )}
      >
        <Icon name={icon} size={16} />
        {count}
      </Button>
      <Popover
        placement="bottom end"
        offset={6}
        {...stylex.props(theme, styles.popover)}
      >
        <DiagnosticDetails title={title} levels={levels} combined={combined} />
      </Popover>
    </DialogTrigger>
  );
}

function DiagnosticDetails({
  combined,
  title,
  levels,
}: {
  combined: boolean;
  title: string;
  levels: Level[];
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // The overlay renders through a portal. Restore focus after its own DOM
  // update when a live suppression removes the previously focused group.
  useLayoutEffect(() => {
    if (document.activeElement === document.body) closeRef.current?.focus();
  }, [levels]);
  return (
    <Dialog aria-label={title} {...stylex.props(styles.dialog)}>
      <div {...stylex.props(styles.header)}>
        <h2 {...stylex.props(styles.heading)}>
          {title}
          {!combined && " (" + levels[0].count + ")"}
        </h2>
        <Button
          ref={closeRef}
          slot="close"
          aria-label="Close diagnostics"
          {...stylex.props(styles.trigger)}
        >
          <Icon name="close" size={16} />
        </Button>
      </div>
      {!levels.length && <p>No warnings or errors.</p>}
      {levels.map(({ severity, count, groups }) => (
        <section key={severity} aria-label={presentation[severity].heading}>
          {combined && (
            <h3 {...stylex.props(styles.severity)}>
              {presentation[severity].heading} ({count})
            </h3>
          )}
          {Array.from(groups, ([type, items]) => (
            <DiagnosticGroup key={type} items={items} />
          ))}
        </section>
      ))}
    </Dialog>
  );
}
