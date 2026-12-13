import type { ReactNode } from "react";
import * as stylex from "@stylexjs/stylex";
import { color } from "./tokens.stylex";
import { Badge } from "./Feedback";

export type DiscussionActor =
  | { kind: "Human"; name: string }
  | { kind: "Agent"; name: string; initiator?: string; execution?: string }
  | { kind: "System"; name: string };
const s = stylex.create({
  entry: { display: "grid", gap: 6, minWidth: 0, overflowWrap: "anywhere" },
  byline: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 },
  meta: { fontSize: 12, color: color.muted },
});
/** Render only server-attributed identity. The host supplies safe formatted content. */
export function DiscussionEntry({
  actor,
  dateTime,
  revision,
  children,
  actions,
  addressed,
}: {
  actor: DiscussionActor;
  dateTime: string;
  revision?: string;
  children: ReactNode;
  actions?: ReactNode;
  addressed?: boolean;
}) {
  return (
    <div {...stylex.props(s.entry)}>
      <div {...stylex.props(s.byline)}>
        <strong>{actor.name}</strong>
        <Badge tone={actor.kind === "Agent" ? "warning" : "neutral"}>
          {actor.kind}
        </Badge>
        <time dateTime={dateTime} {...stylex.props(s.meta)}>
          {new Date(dateTime).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
        {revision && <span {...stylex.props(s.meta)}>{revision}</span>}
      </div>
      {actor.kind === "Agent" && (actor.initiator || actor.execution) && (
        <span {...stylex.props(s.meta)}>
          {[
            actor.initiator && "Started by " + actor.initiator,
            actor.execution && "Run " + actor.execution,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      )}
      {addressed && (
        <div>
          <Badge>Reported addressed</Badge>
        </div>
      )}
      <div>{children}</div>
      {actor.kind !== "System" && actions}
    </div>
  );
}
