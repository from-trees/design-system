import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import { color } from "./tokens.stylex";
import { TextInput } from "./Field";
import { Badge } from "./Feedback";

export type ReviewFile = {
  path: string;
  status: "Added" | "Modified" | "Deleted" | "Renamed";
  added: number;
  removed: number;
  unresolved: number;
  reviewed: boolean;
};
const s = stylex.create({
  tree: {
    display: "grid",
    gap: 8,
    padding: 12,
    overflow: "auto",
    backgroundColor: color.canvas,
  },
  group: { paddingInlineStart: 12 },
  folder: { cursor: "pointer", paddingBlock: 8, fontWeight: 600 },
  file: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    padding: 8,
    borderRadius: 6,
    width: "100%",
    textAlign: "left",
    borderWidth: 0,
    backgroundColor: { default: "transparent", ":hover": color.hovered },
    color: color.ink,
    font: "inherit",
    cursor: "pointer",
  },
  active: { backgroundColor: color.hovered },
  name: { flexGrow: 1, overflowWrap: "anywhere" },
  plus: { color: color.success },
  minus: { color: color.danger },
});
export function ReviewFiles({
  files,
  value,
  onChange,
}: {
  files: ReviewFile[];
  value: string;
  onChange: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  function group(items: ReviewFile[], prefix: string): React.ReactNode {
    const folders = new Map<string, ReviewFile[]>();
    const leaves = items.filter((item) => {
      const relative = item.path.slice(prefix.length);
      if (!relative.includes("/")) return true;
      const dir = relative.split("/")[0];
      if (!folders.has(dir)) folders.set(dir, []);
      folders.get(dir)!.push(item);
      return false;
    });
    return (
      <>
        {Array.from(folders, ([dir, nodes]) => (
          <details key={dir} open {...stylex.props(s.group)}>
            <summary {...stylex.props(s.folder)}>{dir}/</summary>
            {group(nodes, prefix + dir + "/")}
          </details>
        ))}
        {leaves.map((file) => (
          <button
            type="button"
            key={file.path}
            aria-current={value === file.path ? "true" : undefined}
            onClick={() => onChange(file.path)}
            {...stylex.props(s.file, value === file.path && s.active)}
          >
            <span {...stylex.props(s.name)}>
              {file.reviewed ? "✓ " : ""}
              {file.path.slice(prefix.length)}
            </span>
            <Badge>{file.status}</Badge>
            <span {...stylex.props(s.plus)}>+{file.added}</span>
            <span {...stylex.props(s.minus)}>−{file.removed}</span>
            {!!file.unresolved && (
              <Badge tone="warning">{file.unresolved} open</Badge>
            )}
          </button>
        ))}
      </>
    );
  }
  const matches = files.filter((file) =>
    file.path.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <nav aria-label="Changed files" {...stylex.props(s.tree)}>
      <TextInput
        aria-label="Search files"
        placeholder="Search files"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {matches.length ? (
        <div key={query}>{group(matches, "")}</div>
      ) : (
        "No matching files"
      )}
    </nav>
  );
}
