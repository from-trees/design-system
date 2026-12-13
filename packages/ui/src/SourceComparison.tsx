import * as stylex from "@stylexjs/stylex";
import { Fragment, useState, useRef, type ReactNode } from "react";
import { color } from "./tokens.stylex";

export type SourceLine = {
  number: number;
  content: ReactNode;
  comments?: number;
};
export type SourcePair = {
  original?: SourceLine;
  proposed?: SourceLine;
  unchanged?: boolean;
};
export type SourceRange = {
  side: "original" | "proposed";
  start: number;
  end: number;
};

const touch = "@media (pointer: coarse)";
const s = stylex.create({
  pair: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    columnGap: 1,
    backgroundColor: color.border,
  },
  cell: {
    display: "flex",
    alignItems: "stretch",
    minWidth: 0,
    backgroundColor: color.surface,
    minHeight: { default: 26, [touch]: 44 },
  },
  empty: { backgroundColor: color.subtle },
  add: { backgroundColor: color.successSurface },
  remove: { backgroundColor: color.dangerSurface },
  selected: {
    backgroundColor: color.warningSurface,
    boxShadow: `inset 3px 0 ${color.warning}`,
  },
  gutter: {
    width: { default: 42, [touch]: 48 },
    flexShrink: 0,
    textAlign: "right",
    paddingInline: 6,
    cursor: "pointer",
    touchAction: "none",
    userSelect: "none",
    fontFamily: "monospace",
    fontSize: 12,
    borderWidth: 0,
    backgroundColor: { default: "transparent", ":hover": color.hovered },
    color: color.muted,
  },
  marked: { fontWeight: 700, color: color.accent },
  text: {
    alignSelf: "center",
    whiteSpace: "pre",
    overflowX: "auto",
    fontFamily: "ui-monospace, monospace",
    fontSize: 13,
    lineHeight: 1.6,
    flexGrow: 1,
    tabSize: 2,
  },
  sign: {
    alignSelf: "center",
    width: 18,
    flexShrink: 0,
    textAlign: "center",
    color: color.muted,
  },
});

export function SourceComparison({
  rows,
  mode,
  selection,
  onSelect,
  afterRow,
}: {
  rows: SourcePair[];
  mode: "split" | "unified";
  selection?: SourceRange;
  onSelect: (range: SourceRange) => void;
  afterRow?: (row: SourcePair) => ReactNode;
}) {
  // Preview locally so the composer cannot shift rows under an active pointer.
  const [preview, setPreview] = useState<SourceRange>();
  const drag = useRef<{ pointer: number; last: number }>();
  const skipClick = useRef(false);
  const active = preview ?? selection;
  function range(side: SourceRange["side"], a: number, b: number) {
    return { side, start: Math.min(a, b), end: Math.max(a, b) };
  }
  function cell(pair: SourcePair, side: SourceRange["side"], both = false) {
    const line = pair[side];
    const added = side === "proposed";
    const sides: SourceRange["side"][] = both
      ? ["original", "proposed"]
      : [side];
    const selected = sides.some((key) => {
      const n = pair[key]?.number;
      return (
        n !== undefined &&
        active?.side === key &&
        n >= active.start &&
        n <= active.end
      );
    });
    function gutter(key: SourceRange["side"]) {
      const source = pair[key];
      if (!source) return <span key={key} {...stylex.props(s.gutter)} />;
      const n = source.number;
      return (
        <button
          key={key}
          type="button"
          aria-label={
            key +
            " line " +
            n +
            (source.comments ? ", " + source.comments + " comments" : "")
          }
          {...stylex.props(s.gutter, !!source.comments && s.marked)}
          data-source-side={key}
          data-source-line={n}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            skipClick.current = false;
            drag.current = { pointer: e.pointerId, last: n };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const gesture = drag.current;
            if (!gesture || gesture.pointer !== e.pointerId) return;
            // Project onto the starting gutter even if the pointer drifts sideways.
            const rect = e.currentTarget.getBoundingClientRect();
            const hit = e.currentTarget.ownerDocument.elementFromPoint(
              rect.left + rect.width / 2,
              e.clientY,
            );
            if (
              !(hit instanceof HTMLElement) ||
              hit.dataset.sourceSide !== key ||
              hit.closest("[data-comparison]") !==
                e.currentTarget.closest("[data-comparison]")
            )
              return;
            const end = Number(hit.dataset.sourceLine);
            if (!Number.isInteger(end) || end === gesture.last) return;
            gesture.last = end;
            setPreview(range(key, n, end));
          }}
          onPointerUp={(e) => {
            const gesture = drag.current;
            if (gesture?.pointer !== e.pointerId) return;
            drag.current = undefined;
            setPreview(undefined);
            if (gesture.last !== n) {
              skipClick.current = true;
              onSelect(range(key, n, gesture.last));
            }
          }}
          onLostPointerCapture={(e) => {
            if (drag.current?.pointer === e.pointerId) {
              drag.current = undefined;
              setPreview(undefined);
            }
          }}
          onClick={(e) => {
            if (e.detail && skipClick.current) {
              skipClick.current = false;
              return;
            }
            onSelect(
              range(key, selection?.side === key ? selection.start : n, n),
            );
          }}
        >
          {source.comments ? "●" : ""}
          {n}
        </button>
      );
    }
    return (
      <div
        {...stylex.props(
          s.cell,
          !line && s.empty,
          !!line && !pair.unchanged && (added ? s.add : s.remove),
          selected && s.selected,
        )}
      >
        {mode === "unified" && !both && added && (
          <span {...stylex.props(s.gutter)} />
        )}
        {sides.map(gutter)}
        {mode === "unified" && !both && !added && (
          <span {...stylex.props(s.gutter)} />
        )}
        <span aria-hidden {...stylex.props(s.sign)}>
          {line && !pair.unchanged ? (added ? "+" : "−") : ""}
        </span>
        <code {...stylex.props(s.text)}>{line?.content}</code>
      </div>
    );
  }
  return (
    <div data-comparison="">
      {rows.map((pair) => (
        <Fragment key={pair.original?.number + "-" + pair.proposed?.number}>
          {mode === "split" ? (
            <>
              <div {...stylex.props(s.pair)}>
                {cell(pair, "original")}
                {cell(pair, "proposed")}
              </div>
              {afterRow?.(pair)}
            </>
          ) : pair.unchanged ? (
            <>
              {cell(pair, "proposed", true)}
              {afterRow?.(pair)}
            </>
          ) : (
            <>
              {pair.original && (
                <>
                  {cell(pair, "original")}
                  {afterRow?.({ original: pair.original })}
                </>
              )}
              {pair.proposed && (
                <>
                  {cell(pair, "proposed")}
                  {afterRow?.({ proposed: pair.proposed })}
                </>
              )}
            </>
          )}
        </Fragment>
      ))}
    </div>
  );
}
