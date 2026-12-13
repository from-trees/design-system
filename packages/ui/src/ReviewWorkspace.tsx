import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { color } from "./tokens.stylex";
import { Button } from "./Button";

const phone = "@media (max-width: 800px)";
const s = stylex.create({
  shell: {
    position: "fixed",
    inset: 0,
    marginBlock: 0,
    marginInlineStart: "auto",
    marginInlineEnd: 0,
    padding: 0,
    borderWidth: 0,
    width: "min(100%, 480px)",
    maxWidth: "100%",
    height: "100dvh",
    maxHeight: "100dvh",
    backgroundColor: color.surface,
    color: color.ink,
    overflow: "hidden",
    transitionProperty: "width",
    transitionDuration: {
      default: "220ms",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    "::backdrop": { backgroundColor: color.overlay },
  },
  wide: { width: "100%" },
  body: { display: "flex", height: "100%" },
  panel: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    width: "100%",
  },
  overview: (width: number) => ({
    width: { default: width + "%", [phone]: "100%" },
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
  scroll: {
    overflow: "auto",
    overscrollBehavior: "contain",
    flexGrow: 1,
    minHeight: 0,
  },
});
export function ReviewWorkspace({
  open,
  onClose,
  overview,
  children,
  title,
}: {
  open: boolean;
  onClose: () => void;
  overview: ReactNode;
  children: ReactNode;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [width, setWidth] = useState(33);
  const resize = (value: number) => setWidth(Math.max(24, Math.min(55, value)));
  useEffect(() => {
    const dialog = ref.current!;
    if (open) dialog.showModal();
    else dialog.close();
    return () => dialog.close();
  }, [open]);
  const show = (value: boolean) => {
    setExpanded(value);
    requestAnimationFrame(() =>
      ref.current
        ?.querySelector<HTMLButtonElement>(
          value ? "[data-collapse]" : "[data-expand]",
        )
        ?.focus(),
    );
  };
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (expanded) show(false);
        else onClose();
      }}
      {...stylex.props(s.shell, expanded && s.wide)}
    >
      <div {...stylex.props(s.body)}>
        <section
          aria-label="Overview"
          {...stylex.props(s.panel, expanded && s.overview(width))}
        >
          <header {...stylex.props(s.heading)}>
            <strong>{title}</strong>
            <Button variant="ghost" onPress={onClose}>
              Close
            </Button>
          </header>
          <div {...stylex.props(s.scroll)}>{overview}</div>
          {!expanded && (
            <footer {...stylex.props(s.heading)}>
              <Button
                data-expand=""
                variant="primary"
                onPress={() => show(true)}
              >
                Review code
              </Button>
            </footer>
          )}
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
          <header {...stylex.props(s.heading)}>
            <Button data-collapse="" onPress={() => show(false)}>
              ← Overview
            </Button>
            <strong>Code review</strong>
            <Button variant="ghost" onPress={onClose}>
              Close
            </Button>
          </header>
          {children}
        </section>
      </div>
    </dialog>
  );
}
