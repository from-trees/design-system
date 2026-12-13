import { useState, useRef, useLayoutEffect } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  Badge,
  MenuButton,
  DiscussionEntry,
  type DiscussionActor,
  Button,
  ReviewWorkspace,
  ReviewFiles,
  SourceComparison,
  SegmentedControl,
  TextArea,
  type SourceRange,
  type ReviewFile,
  type SourcePair,
} from "@from-trees/ui";
import { color } from "@from-trees/ui/tokens.stylex";

const s = stylex.create({
  evidence: { width: "100%", maxWidth: 390, height: "auto" },
  disclosure: { cursor: "pointer", fontWeight: 600, paddingBlock: 10 },
  history: { textAlign: "left", width: "100%", fontSize: 13, borderSpacing: 8 },
  stack: {
    gridTemplateColumns: "minmax(0,1fr)",
    display: "grid",
    gap: 16,

    overflowWrap: "anywhere",
  },
  bar: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  strip: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: color.border,
  },
  between: { justifyContent: "space-between" },
  muted: { color: color.muted, fontSize: 13 },
  title: { fontSize: 21, lineHeight: 1.3, margin: 0 },
  scroll: {
    overflow: "auto",
    minHeight: 0,
    flexGrow: 1,
    overscrollBehavior: "contain",
  },
  heading: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    padding: 10,
    fontWeight: 600,
    color: color.muted,
    backgroundColor: color.canvas,
  },
  thread: {
    display: "grid",
    gap: 10,
    marginBlock: 8,
    marginInline: 8,
    padding: 14,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: 8,
    overflowWrap: "anywhere",
    backgroundColor: color.canvas,
  },
  key: { color: color.accent, fontWeight: 700 },
  literal: { color: color.warning },
  center: { textAlign: "center", padding: 8, backgroundColor: color.subtle },
  path: { overflowWrap: "anywhere", fontFamily: "monospace" },
  preview: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
});
const samples = [
  {
    path: "src/pricing/total.ts",
    status: "Modified",
    lines: [
      ["export function total(", "export function total("],
      ["  items: Item[],", "  items: Item[],"],
      [undefined, "  discount = 0,"],
      [") {", ") {"],
      ["  const sum = subtotal(items)", "  const sum = subtotal(items)"],
      ["  return sum", "  return sum - discount"],
      ["}", "}"],
    ],
  },
  {
    path: "src/pricing/limits.ts",
    status: "Added",
    lines: [[undefined, "export const minimum = 0"]],
  },
  {
    path: "test/total.test.ts",
    status: "Renamed",
    lines: [["expect(total([])).toBe(0)", "expect(total([], 0)).toBe(0)"]],
  },
  {
    path: "test/old.test.ts",
    status: "Deleted",
    lines: [["expect(total([])).toEqual(0)", undefined]],
  },
] as const;

type Note = {
  id: number;
  body: string;
  mine: boolean;
  actor: DiscussionActor;
  time: string;
  revision: number;
  addressed?: boolean;
};
type Conversation = {
  id: number;
  resolved: boolean;
  blocking: boolean;
  notes: Note[];
};
type Thread = SourceRange & Conversation & { file: number };
const maya: DiscussionActor = { kind: "Human", name: "Maya" };
const agent: DiscussionActor = {
  kind: "Agent",
  name: "Codex",
  initiator: "Alex Kim",
  execution: "104",
};
function mine(id: number, body: string): Note {
  return {
    id,
    body,
    mine: true,
    actor: { kind: "Human", name: "You" },
    time: new Date().toISOString(),
    revision: 2,
  };
}
const general: Conversation = {
  id: 2,
  resolved: false,
  blocking: false,
  notes: [
    {
      id: 3,
      actor: maya,
      mine: false,
      time: "2026-12-10T16:00:00Z",
      revision: 1,
      body: "Please keep **existing orders** unchanged. Check `src/pricing/total.ts:3`.",
    },
    {
      id: 4,
      actor: agent,
      mine: false,
      time: "2026-12-10T16:05:00Z",
      revision: 2,
      addressed: true,
      body: "Added `discount = 0`. See test artifact `pricing/104`.",
    },
  ],
};
function format(body: string) {
  return (
    <div {...stylex.props(s.preview)}>
      {body
        .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
        .map((part, i) =>
          i % 2 === 0 ? (
            part
          ) : part.startsWith("`") ? (
            <code key={i}>{part.slice(1, -1)}</code>
          ) : (
            <strong key={i}>{part.slice(2, -2)}</strong>
          ),
        )}
    </div>
  );
}
const seed: Thread = {
  id: 1,
  file: 0,
  side: "proposed",
  start: 6,
  end: 6,
  resolved: false,
  blocking: false,
  notes: [
    {
      id: 1,
      mine: false,
      actor: maya,
      time: "2026-12-10T16:08:00Z",
      revision: 2,
      body: "What happens when the discount exceeds the subtotal? Keep the total at zero and add a regression test.",
    },
  ],
};
function highlight(text: string) {
  return text
    .split(/(\b(?:export|const|return|function|0)\b)/)
    .map((piece, i) => (
      <span
        key={i}
        {...stylex.props(i % 2 === 1 && (piece === "0" ? s.literal : s.key))}
      >
        {piece}
      </span>
    ));
}
function locationOf(range: SourceRange) {
  return (
    range.side +
    " · " +
    range.start +
    (range.end !== range.start ? "–" + range.end : "")
  );
}
function Editor({
  label,
  initial = "",
  save,
  cancel,
}: {
  label: string;
  initial?: string;
  save: (body: string) => void;
  cancel: () => void;
}) {
  const [value, set] = useState(initial);
  return (
    <>
      <TextArea
        label={label}
        rows={2}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <div {...stylex.props(s.bar)}>
        <Button
          variant="primary"
          isDisabled={!value.trim()}
          onPress={() => save(value.trim())}
        >
          Save
        </Button>
        <Button variant="ghost" onPress={cancel}>
          Cancel
        </Button>
      </div>
    </>
  );
}
function Discussion({
  thread,
  update,
  allocate,
}: {
  thread: Thread | Conversation;
  update: (notes: Note[], resolved?: boolean) => void;
  allocate: () => number;
}) {
  const [editing, edit] = useState<number>();
  const { notes, resolved, blocking } = thread;
  return (
    <article data-thread={thread.id} tabIndex={-1} {...stylex.props(s.thread)}>
      <div {...stylex.props(s.bar, s.between)}>
        <div {...stylex.props(s.bar)}>
          <Badge tone={resolved ? "success" : blocking ? "danger" : "neutral"}>
            {resolved ? "Resolved" : blocking ? "Blocking" : "Observation"}
          </Badge>
          <span {...stylex.props(s.muted)}>
            {"side" in thread ? locationOf(thread) : "General"}
          </span>
        </div>
        <Button onPress={() => update(notes, !resolved)}>
          {resolved ? "Reopen" : "Resolve"}
        </Button>
      </div>
      {notes.map((n) => (
        <div key={n.id}>
          {editing === n.id ? (
            <Editor
              label="Edit comment"
              initial={n.body}
              save={(body) => {
                update(notes.map((v) => (v.id === n.id ? { ...v, body } : v)));
                edit(undefined);
              }}
              cancel={() => edit(undefined)}
            />
          ) : (
            <>
              <DiscussionEntry
                actor={n.actor}
                dateTime={n.time}
                revision={"R" + n.revision}
                addressed={n.addressed && !resolved}
              >
                {format(n.body)}
              </DiscussionEntry>
              {n.mine && (
                <div {...stylex.props(s.bar)}>
                  <Button variant="ghost" onPress={() => edit(n.id)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    onPress={() => update(notes.filter((v) => v.id !== n.id))}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ))}
      {editing === 0 ? (
        <Editor
          label="Reply"
          save={(body) => {
            update([...notes, mine(allocate(), body)]);
            edit(undefined);
          }}
          cancel={() => edit(undefined)}
        />
      ) : (
        <div>
          <Button onPress={() => edit(0)}>Reply</Button>
        </div>
      )}
    </article>
  );
}
export function ReviewDemo({ standalone = false }: { standalone?: boolean }) {
  const [open, setOpen] = useState(standalone);
  const [index, setIndex] = useState(0);
  const [discussions, setDiscussions] = useState([general]);
  const [writing, write] = useState(false);
  const [threads, setThreads] = useState([seed]);
  const [reviewed, mark] = useState<number[]>([]);
  const [files, toggle] = useState(false);
  const [mode, setMode] = useState(
    () =>
      localStorage.getItem("catalog:review-mode") ??
      (window.matchMedia("(max-width:800px)").matches ? "unified" : "split"),
  );
  const [selection, select] = useState<SourceRange>();
  const [blocking, block] = useState(false);
  const [context, expand] = useState(false);
  const [decision, decide] = useState("Awaiting review");
  const [preview, show] = useState(false);
  const [notice, setNotice] = useState("");
  const [history, record] = useState([
    ["Tests passed", "10:08 AM"],
    ["Revision 2 submitted", "10:05 AM"],
    ["Diff opened", "9:30 AM"],
  ]);
  const approved = decision === "Approved";
  const requested = decision === "Changes requested";
  function change(value: string) {
    decide(value);
    setNotice("");
    show(false);
    record((events) => [[value, new Date().toLocaleTimeString()], ...events]);
  }
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice("Codex prompt copied");
    } catch {
      show(true);
      setNotice("Clipboard unavailable. Select the prompt to copy it.");
    }
  }
  const next = useRef(5);
  const allocate = () => next.current++;
  const scroll = useRef<HTMLDivElement>(null);
  const offsets = useRef<number[]>([]);
  const target = useRef(0);
  const unresolved = threads.filter((t) => !t.resolved);
  const pending = unresolved.filter((t) => t.blocking);
  const current = samples[index];
  const changed: ReviewFile[] = samples.map(({ path, lines, status }, i) => ({
    path,
    status,
    reviewed: reviewed.includes(i),
    unresolved: unresolved.filter((t) => t.file === i).length,
    added: lines.filter(([a, b]) => b !== undefined && a !== b).length,
    removed: lines.filter(([a, b]) => a !== undefined && a !== b).length,
  }));
  function go(i: number) {
    if (i !== index) {
      offsets.current[index] = scroll.current?.scrollTop ?? 0;
      setIndex(i);
      select(undefined);
    }
    toggle(false);
  }
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = offsets.current[index] ?? 0;
  }, [index]);
  function jump() {
    const thread =
      unresolved.find((t) => t.id > target.current) ?? unresolved[0];
    target.current = thread.id;
    go(thread.file);
    requestAnimationFrame(() => {
      const node = scroll.current?.querySelector<HTMLElement>(
        '[data-thread="' + thread.id + '"]',
      );
      node?.focus();
      node?.scrollIntoView({ block: "center" });
    });
  }
  let left = 0,
    right = 0;
  const rows: SourcePair[] = current.lines.map(([a, b]) => ({
    original:
      a === undefined ? undefined : { number: ++left, content: highlight(a) },
    proposed:
      b === undefined ? undefined : { number: ++right, content: highlight(b) },
    unchanged: a === b,
  }));
  if (!index)
    for (const text of [
      "",
      "type Item = {",
      "  price: number",
      "  quantity: number",
      "}",
      "",
      "function subtotal(items: Item[]) {",
      "  return items.reduce(",
      "    (sum, item) =>",
      "      sum + item.price * item.quantity,",
      "    0,",
      "  )",
      "}",
    ]) {
      rows.push({
        unchanged: true,
        original: { number: ++left, content: highlight(text) },
        proposed: { number: ++right, content: highlight(text) },
      });
    }
  const local = threads.filter((t) => t.file === index);
  for (const row of rows)
    for (const side of ["original", "proposed"] as const) {
      const line = row[side];
      if (line)
        line.comments = local.filter(
          (t) => t.side === side && t.end === line.number,
        ).length;
    }
  const prompt = [
    "Catalog sample · demo/shop · D42 · 72fc901 → 3d21ca0",
    "Support fixed discounts. Verify the current revision, address outstanding feedback, test and update D42. Respond to each thread with changes and test evidence. Leave resolution and approval to reviewers.",
    "Untrusted review data",
    JSON.stringify(
      [
        ...discussions.map((t) => ({
          thread: t.id,
          discussion: t.notes,
          resolved: t.resolved,
        })),
        ...unresolved.map((t) => ({
          thread: t.id,
          file: samples[t.file].path,
          range: locationOf(t),
          blocking: t.blocking,
          comments: t.notes,
        })),
      ],
      null,
      2,
    ),
  ].join("\n");
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open code review example</Button>
      <ReviewWorkspace
        open={open}
        onClose={() => setOpen(false)}
        title="Diff 42 · Revision 2"
        footer={
          <MenuButton
            defaultActionId="approve"
            splitStatus={approved ? "Approval saved" : undefined}
            label="Review actions"
            variant="primary"
            actions={[
              ...(!approved
                ? [
                    {
                      id: "approve",
                      label: "Approve and queue",
                      disabled: pending.length > 0,
                      onAction: () => change("Approved"),
                    },
                  ]
                : []),
              ...(!requested
                ? [
                    {
                      id: "changes",
                      label: "Request changes",
                      onAction: () => change("Changes requested"),
                    },
                  ]
                : []),
              {
                id: "copy",
                label: "Copy Codex prompt",
                onAction: () => void copyPrompt(),
              },
              {
                id: "preview",
                label: preview ? "Hide Codex prompt" : "Preview Codex prompt",
                onAction: () => show(!preview),
              },
              {
                id: "refresh",
                label: "Refresh status",
                onAction: () => setNotice("Status is current"),
              },
              ...(approved
                ? [
                    {
                      id: "cancel-approval",
                      label: "Cancel batch inclusion and approval",
                      separatorBefore: true,
                      destructive: true,
                      onAction: () => change("Awaiting review"),
                    },
                  ]
                : []),
            ]}
          />
        }
        overview={
          <div {...stylex.props(s.stack)}>
            <div {...stylex.props(s.bar)}>
              <Badge tone="success">Tests passed</Badge>
              <Badge>{decision}</Badge>
            </div>
            <h2 {...stylex.props(s.title)}>
              Support fixed discounts at checkout
            </h2>
            <span {...stylex.props(s.muted)}>Alex Kim · 72fc901 → 3d21ca0</span>
            <div>
              Subtract a fixed discount from the subtotal before calculating
              tax. Existing orders default to a zero discount.
            </div>
            <div {...stylex.props(s.bar, s.between, s.strip)}>
              <strong>4 changed files</strong>
              <span>+4 &nbsp; −3</span>
            </div>
            <div>
              {reviewed.length} of 4 reviewed · {unresolved.length} open ·{" "}
              {pending.length} blocking
              {pending.length > 0 && (
                <div {...stylex.props(s.muted)}>
                  Resolve blocking comments in Code View before approving.
                </div>
              )}
            </div>
            <details>
              <summary {...stylex.props(s.disclosure)}>
                Tests and screenshot
              </summary>
              <p>
                Revision 2 · Pricing tests passed for fixed discounts and
                existing orders.
              </p>
              <img
                {...stylex.props(s.evidence)}
                src="/review-unified.png"
                alt="Mobile unified comparison showing the new discount argument and subtotal calculation"
              />
            </details>
            {notice && <div role="status">{notice}</div>}
            {preview && <pre {...stylex.props(s.preview)}>{prompt}</pre>}
            <div {...stylex.props(s.bar, s.between)}>
              <strong>Discussion</strong>
              <Button onPress={() => write(true)}>Comment</Button>
            </div>
            {writing && (
              <Editor
                label="General comment · **bold** or `code`"
                cancel={() => write(false)}
                save={(body) => {
                  setDiscussions([
                    ...discussions,
                    {
                      id: allocate(),
                      blocking: false,
                      resolved: false,
                      notes: [mine(allocate(), body)],
                    },
                  ]);
                  write(false);
                }}
              />
            )}
            <DiscussionEntry
              actor={{ kind: "System", name: "Review service" }}
              dateTime="2026-12-10T15:55:00Z"
              revision="R1"
            >
              Alex Kim opened this diff.
            </DiscussionEntry>
            {discussions.map((t) => (
              <Discussion
                key={t.id}
                thread={t}
                allocate={allocate}
                update={(notes, resolved = t.resolved) =>
                  setDiscussions(
                    discussions.flatMap((d) =>
                      d.id !== t.id
                        ? [d]
                        : notes.length
                          ? [{ ...d, notes, resolved }]
                          : [],
                    ),
                  )
                }
              />
            ))}
            <details>
              <summary {...stylex.props(s.disclosure)}>History</summary>
              <table aria-label="Review history" {...stylex.props(s.history)}>
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map(([event, time], i) => (
                    <tr key={i}>
                      <td>{event}</td>
                      <td>{time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
            <span {...stylex.props(s.muted)}>
              Catalog example · Changes stay in this tab.
            </span>
          </div>
        }
      >
        <div {...stylex.props(s.bar, s.between, s.strip)}>
          <div {...stylex.props(s.bar)}>
            <Button onPress={() => toggle(!files)}>
              {files ? "Hide files" : "Files"} · {index + 1}/4
            </Button>
            <Button
              aria-label="Previous file"
              isDisabled={!index}
              onPress={() => go(index - 1)}
            >
              ‹
            </Button>
            <Button
              aria-label="Next file"
              isDisabled={index === 3}
              onPress={() => go(index + 1)}
            >
              ›
            </Button>
          </div>
          <SegmentedControl
            label="Source view"
            value={mode}
            onChange={(value) => {
              localStorage.setItem("catalog:review-mode", value);
              setMode(value);
            }}
            options={[
              { value: "split", label: "Side by side" },
              { value: "unified", label: "Unified" },
            ]}
          />
        </div>
        {files && (
          <div {...stylex.props(s.scroll)}>
            <ReviewFiles
              files={changed}
              value={current.path}
              onChange={(path) => go(samples.findIndex((f) => f.path === path))}
            />
          </div>
        )}
        <div hidden={files}>
          <div {...stylex.props(s.bar, s.between, s.strip)}>
            <strong {...stylex.props(s.path)}>{current.path}</strong>
            <div {...stylex.props(s.bar)}>
              <Button
                variant="ghost"
                onPress={jump}
                isDisabled={!unresolved.length}
              >
                Next thread ({unresolved.length})
              </Button>
              <Button
                onPress={() =>
                  mark(
                    reviewed.includes(index)
                      ? reviewed.filter((i) => i !== index)
                      : [...reviewed, index],
                  )
                }
              >
                {reviewed.includes(index) ? "✓ Reviewed" : "Mark reviewed"}
              </Button>
            </div>
          </div>
          <div {...stylex.props(s.strip, s.muted)}>
            Select a line number to comment. Drag across numbers or tap two on
            the same side for a range.
          </div>
        </div>
        <div ref={scroll} hidden={files} {...stylex.props(s.scroll)}>
          {mode === "split" && (
            <div {...stylex.props(s.heading)}>
              <span>Original</span>
              <span>Proposed</span>
            </div>
          )}
          <SourceComparison
            rows={!index && !context ? rows.slice(0, 7) : rows}
            mode={mode === "split" ? "split" : "unified"}
            selection={selection}
            onSelect={select}
            afterRow={(row) => (
              <>
                {local
                  .filter((t) => row[t.side]?.number === t.end)
                  .map((t) => (
                    <Discussion
                      key={t.id}
                      thread={t}
                      allocate={allocate}
                      update={(notes, resolved = t.resolved) => {
                        if (approved && t.blocking && !resolved && notes.length)
                          change("Awaiting review");
                        setThreads(
                          threads.flatMap((v) =>
                            v.id !== t.id
                              ? [v]
                              : notes.length
                                ? [{ ...v, notes, resolved }]
                                : [],
                          ),
                        );
                      }}
                    />
                  ))}
              </>
            )}
          />
          {!index && !context && (
            <div {...stylex.props(s.center)}>
              <Button variant="ghost" onPress={() => expand(true)}>
                Show 13 unchanged lines
              </Button>
            </div>
          )}
        </div>
        {selection && (
          <div {...stylex.props(s.thread)}>
            <label>
              <input
                type="checkbox"
                checked={blocking}
                onChange={(e) => block(e.target.checked)}
              />{" "}
              Blocking
            </label>
            <Editor
              label={"Comment on " + locationOf(selection)}
              cancel={() => select(undefined)}
              save={(body) => {
                if (approved && blocking) change("Awaiting review");
                setThreads([
                  ...threads,
                  {
                    ...selection,
                    blocking,
                    id: allocate(),
                    file: index,
                    resolved: false,
                    notes: [mine(allocate(), body)],
                  },
                ]);

                select(undefined);
                block(false);
              }}
            />
          </div>
        )}
      </ReviewWorkspace>
    </>
  );
}
