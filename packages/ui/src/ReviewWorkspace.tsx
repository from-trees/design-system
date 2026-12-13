import * as stylex from "@stylexjs/stylex";
import { useState, type ReactNode } from "react";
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
  overview: (width: number) => ({
    width: { default: `max(300px, ${width}%)`, [phone]: "100%" },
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
  overview,
  children,
  title,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  overview: ReactNode;
  children: ReactNode;
  title: string;
  footer: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const [width, setWidth] = useState(33);
  const resize = (value: number) => setWidth(Math.max(24, Math.min(55, value)));
  const toggle = (
    <Button
      aria-pressed={expanded}
      variant={expanded ? "primary" : "secondary"}
      onPress={() => setExpanded(!expanded)}
    >
      Code View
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
      headerActions={toggle}
      footer={footer}
      workspace={{
        expanded,
        render: (panel) => (
          <div {...stylex.props(s.body)}>
            <section
              aria-label="Overview"
              {...stylex.props(s.panel, expanded && s.overview(width))}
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
              aria-label="Code review"
              {...stylex.props(s.panel, !expanded && s.hidden)}
            >
              <header {...stylex.props(s.heading, s.mobile)}>
                <Button onPress={() => setExpanded(false)}>← Overview</Button>
                <strong>Code View</strong>
                <Button variant="ghost" onPress={onClose}>
                  Close
                </Button>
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
