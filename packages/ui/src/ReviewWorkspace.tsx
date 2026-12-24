import * as stylex from "@stylexjs/stylex";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { color } from "./tokens.stylex";
import { SidePanel } from "./Overlay";
import { Button } from "./Button";

const phone = "@media (max-width: 800px)";
const s = stylex.create({
  mobile: { display: { default: "none", [phone]: "flex" } },
  body: { display: "flex", height: "100%" },
  panel: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    width: "100%",
  },
  overview: (width: number, minimum: number) => ({
    width: { default: `max(${minimum}px, ${width}%)`, [phone]: "100%" },
    flexShrink: 0,
    display: { default: "flex", [phone]: "none" },
  }),
  hidden: { display: "none" },
  divider: {
    display: { default: "block", [phone]: "none" },
    width: 9,
    flexShrink: 0,
    cursor: "col-resize",
    touchAction: "none",
    backgroundColor: {
      default: color.subtle,
      ":hover": color.border,
      ":focus-visible": color.focus,
    },
  },
  heading: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    overflowWrap: "anywhere",
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: color.border,
  },
});
export function ReviewWorkspace({
  open,
  onClose,
  companionLabel,
  headerActions,
  dismissible = true,
  showCompanion,
  onCompanionChange,
  overviewMinWidth = 300,
  overview,
  children,
  title,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  overview: ReactNode;
  children?: ReactNode;
  companionLabel?: string;
  headerActions?: ReactNode;
  dismissible?: boolean;
  showCompanion?: boolean;
  onCompanionChange?: (value: boolean) => void;
  /** Desktop minimum in pixels. Use zero for a fully proportional split. */
  overviewMinWidth?: number;
  title: string;
  footer: ReactNode;
}) {
  const [local, setLocal] = useState(false);
  const available = children != null && typeof children !== "boolean";
  const expanded = available && (showCompanion ?? local);
  function setExpanded(value: boolean) {
    if (showCompanion === undefined) setLocal(value);
    onCompanionChange?.(value);
  }

  const companion = useRef<HTMLElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!open) {
      origin.current = null;
      return;
    }
    const media = window.matchMedia?.("(max-width: 800px)");
    function syncFocus() {
      const region = companion.current;
      if (!region) return;
      const back = region.querySelector("header button");
      if (expanded && media?.matches) {
        if (back instanceof HTMLElement) back.focus();
      } else if (
        (!expanded && region.contains(document.activeElement)) ||
        (back && back === document.activeElement)
      ) {
        origin.current?.focus({ preventScroll: true });
      }
    }
    syncFocus();
    media?.addEventListener("change", syncFocus);
    return () => media?.removeEventListener("change", syncFocus);
  }, [open, expanded]);
  const [width, setWidth] = useState(33);
  const resize = (value: number) => setWidth(Math.max(24, Math.min(55, value)));
  const toggle = (
    <Button
      aria-pressed={expanded}
      variant={expanded ? "primary" : "secondary"}
      onPress={() => setExpanded(!expanded)}
    >
      {companionLabel ?? "Code View"}
    </Button>
  );
  return (
    <SidePanel
      open={open}
      title={title}
      size="workflow"
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
      dismissible={dismissible}
      headerActions={
        available ? (
          <>
            {headerActions}
            {toggle}
          </>
        ) : (
          headerActions
        )
      }
      footer={footer}
      workspace={{
        expanded,
        render: (panel) => (
          <div {...stylex.props(s.body)}>
            <section
              aria-label="Overview"
              onFocusCapture={(event) => {
                // Portaled menu items disappear after selection. Keep the trigger.
                if (event.currentTarget.contains(event.target))
                  origin.current = event.target;
              }}
              {...stylex.props(
                s.panel,
                expanded && s.overview(width, overviewMinWidth),
              )}
            >
              {panel}
            </section>
            {expanded && (
              <div
                role="separator"
                aria-label="Resize overview"
                aria-orientation="vertical"
                aria-valuemin={24}
                aria-valuemax={55}
                aria-valuenow={width}
                tabIndex={0}
                {...stylex.props(s.divider)}
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    resize(Math.round((100 * e.clientX) / window.innerWidth));
                }}
                onKeyDown={(e) => {
                  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                    e.preventDefault();
                    resize(width + (e.key === "ArrowLeft" ? -2 : 2));
                  }
                }}
              />
            )}
            <section
              ref={companion}
              aria-label={companionLabel ?? "Code review"}
              {...stylex.props(s.panel, !expanded && s.hidden)}
            >
              <header {...stylex.props(s.heading, s.mobile)}>
                <Button onPress={() => setExpanded(false)}>← Overview</Button>
                <strong>{companionLabel ?? "Code View"}</strong>
                {dismissible && (
                  <Button variant="ghost" onPress={onClose}>
                    Close
                  </Button>
                )}
              </header>
              {children}
            </section>
          </div>
        ),
      }}
    >
      {overview}
    </SidePanel>
  );
}
