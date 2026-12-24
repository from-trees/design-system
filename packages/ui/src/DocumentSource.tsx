import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as stylex from "@stylexjs/stylex";
import { gap, layout } from "./utilities";
import { color, metrics, space } from "./tokens.stylex";
import { Button } from "./Button";
import { Panel } from "./Panel";

const styles = stylex.create({
  body: {
    overflow: "hidden",
    minHeight: 0,
    padding: metrics.panelPadding,
    backgroundColor: color.canvas,
    flexGrow: 1,
    overflowWrap: "anywhere",
  },
  paper: {
    paddingBlock: space.md,
    backgroundColor: color.surface,
    minHeight: 0,
    flexGrow: 1,
    lineHeight: 1.7,
  },
  title: {
    paddingInline: space.lg,
    maxHeight: "30%",
    overflow: "auto",
    flexShrink: 0,
  },
  text: {
    paddingInline: space.lg,
    overflow: "auto",
    overscrollBehavior: "contain",
    flexGrow: 1,
    minHeight: 0,
    whiteSpace: "pre-wrap",
    fontFamily: "ui-monospace, monospace",
  },
  line: {
    minHeight: "1lh",
    // Keep the final blank row of a block visible after a trailing newline.
    "::after": { content: '"\\200b"' },
  },
  detail: { flexShrink: 0, maxHeight: "30%", overflow: "auto" },
  toolbar: { flexShrink: 0, maxHeight: "30%", overflow: "auto" },
  large: { fontSize: "1.5em" },
  focus: {
    borderLeftWidth: 4,
    borderLeftStyle: "solid",
    borderLeftColor: color.focus,
    marginLeft: -12,
    paddingLeft: space.sm,
    backgroundColor: color.successSurface,
    fontWeight: 700,
  },
});

export type SourceSelection = {
  label: string;
  original: string;
  proposed: string;
  page: number;
  line: number;
};

/** Text evidence only. Pages and lines are zero-based, including empty lines. */
export function DocumentSource({
  title,
  pages,
  page,
  onPageChange,
  selection,
  jumpId,
  actions,
}: {
  title: string;
  pages: readonly (readonly string[])[];
  page: number;
  onPageChange: (index: number) => void;
  selection?: SourceSelection;
  /** Increment to reveal the same line again without resetting zoom. */
  jumpId?: number;
  actions?: ReactNode;
}) {
  const [zoom, scale] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const current = Number.isInteger(page) && pages[page] ? page : 0;
  const lines = pages[current];
  const selected =
    selection?.page === current && lines?.[selection.line] !== undefined
      ? selection
      : undefined;
  useLayoutEffect(() => {
    const paper = body.current;
    const row = target.current;
    if (!paper) return;
    if (!row) {
      paper.scrollTop = 0;
      return;
    }
    // Reopening a hidden companion or resizing the split can reflow the page.
    const reveal = () => row.scrollIntoView({ block: "nearest" });
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(paper);
    return () => observer.disconnect();
  }, [current, selected?.line, selected?.label, jumpId, zoom]);
  if (!lines) return null;
  return (
    <div {...stylex.props(styles.body, layout.stack, gap.md)}>
      <div {...stylex.props(styles.toolbar, layout.row, layout.wrap, gap.md)}>
        {pages.length > 1 && (
          <>
            <Button
              isDisabled={current === 0}
              onPress={() => onPageChange(current - 1)}
            >
              Previous page
            </Button>
            <Button
              isDisabled={current === pages.length - 1}
              onPress={() => onPageChange(current + 1)}
            >
              Next page
            </Button>
          </>
        )}
        <Button aria-pressed={zoom} onPress={() => scale(!zoom)}>
          {zoom ? "Fit page" : "Enlarge text"}
        </Button>
        {actions}
      </div>
      <article
        aria-label={title}
        {...stylex.props(styles.paper, layout.stack, gap.md)}
      >
        <span aria-live="polite" {...stylex.props(styles.title)}>
          {title} · {current + 1} of {pages.length}
        </span>
        {/* Bound the DOM even when a page contains thousands of empty rows. */}
        <div
          tabIndex={0}
          ref={body}
          role="region"
          aria-label={`${title} page ${current + 1}`}
          {...stylex.props(styles.text, zoom && styles.large)}
        >
          {selected ? (
            <>
              {selected.line > 0 && (
                <div {...stylex.props(styles.line)}>
                  {lines.slice(0, selected.line).join("\n")}
                </div>
              )}
              <div
                ref={target}
                aria-current="true"
                {...stylex.props(styles.line, styles.focus)}
              >
                {lines[selected.line]}
              </div>
              {selected.line < lines.length - 1 && (
                <div {...stylex.props(styles.line)}>
                  {lines.slice(selected.line + 1).join("\n")}
                </div>
              )}
            </>
          ) : (
            <div {...stylex.props(styles.line)}>{lines.join("\n")}</div>
          )}
        </div>
      </article>
      {selected && (
        <div {...stylex.props(styles.detail)}>
          <Panel title={selected.label}>
            Source value · {selected.original} / Proposed · {selected.proposed}
          </Panel>
        </div>
      )}
    </div>
  );
}
