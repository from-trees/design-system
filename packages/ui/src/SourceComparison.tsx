import * as stylex from "@stylexjs/stylex";
import { Fragment, type ReactNode } from "react";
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
        selection?.side === key &&
        n >= selection.start &&
        n <= selection.end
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
          onClick={() => {
            const anchor = selection?.side === key ? selection.start : n;
            onSelect({
              side: key,
              start: Math.min(anchor, n),
              end: Math.max(anchor, n),
            });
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
    <>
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
    </>
  );
}
