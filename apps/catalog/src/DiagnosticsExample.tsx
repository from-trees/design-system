import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  Button,
  DiagnosticIndicator,
  DiagnosticIndicators,
  Dialog,
  IconButton,
  Panel,
  Status,
  type DiagnosticOccurrence,
} from "@from-trees/ui";
import { gap, layout } from "@from-trees/ui/utilities";

// Pass only findings the viewer may inspect.
export function RevisionChecks() {
  const [help, showHelp] = useState(false);
  const [report, showReport] = useState(false);
  const findings: DiagnosticOccurrence[] = [
    {
      id: "r4-sheet-2",
      scopeId: "r4",
      severity: "error",
      type: "missing-sheet",
      typeLabel: "Export eligibility",
      message: "Revision 4 cannot be exported until sheet 2 is restored.",
      actions: [
        {
          id: "report",
          label: "View sheet report",
          onAction: () => showReport(true),
        },
      ],
    },
    {
      id: "r4-selection",
      scopeId: "r4",
      severity: "warning",
      type: "revision",
      typeLabel: "Revision selection",
      message:
        "Check the selected revision before exporting. Revision 5 is newer.",
    },
    {
      id: "r4-font",
      scopeId: "r4",
      severity: "info",
      type: "font",
      typeLabel: "Font substitution",
      message: "Sheet 1 uses the fallback font for dimensions.",
    },
    {
      id: "r4-scale",
      scopeId: "r4",
      severity: "warning",
      suppressed: true,
      type: "scale",
      typeLabel: "Scale",
      message: "Sheet 1 has a custom scale.",
    },
    {
      id: "r5-links",
      scopeId: "r5",
      severity: "error",
      type: "links",
      typeLabel: "Links",
      message: "Revision 5 has a broken link.",
    },
  ];
  return (
    <>
      <Panel
        title="Revision 4"
        actions={
          <div
            {...stylex.props(
              layout.row,
              layout.alignCenter,
              layout.wrap,
              gap.sm,
            )}
          >
            <DiagnosticIndicators
              label="Revision 4"
              scopeId="r4"
              occurrences={findings}
            />
            <IconButton
              icon="help"
              label="Export help"
              onPress={() => showHelp(true)}
            />
          </div>
        }
      >
        {report ? (
          <>
            Sheet report · Sheet 1 available · Sheet 2 missing
            <Button onPress={() => showReport(false)}>Back to revision</Button>
          </>
        ) : (
          "Kitchen elevations · PDF"
        )}
      </Panel>
      <Dialog title="Export help" open={help} onOpenChange={showHelp}>
        Open a count and expand a check to inspect the selected revision.
      </Dialog>
      <Panel
        title="Finishes"
        actions={
          <DiagnosticIndicators
            label="Finishes"
            scopeId="finishes"
            occurrences={findings}
          />
        }
      >
        White oak · Clear satin
      </Panel>
    </>
  );
}

// Simulate a partial result, retry and a new batch. No network requests.
export function UploadExample() {
  const [uploaded, setUploaded] = useState(0);
  return (
    <Panel title="Drawing upload">
      {uploaded === 1 && (
        <Status tone="warning">1 of 2 uploaded. Elevation.pdf failed.</Status>
      )}
      {uploaded === 2 && (
        <Status tone="success">Both drawings uploaded.</Status>
      )}
      <div>
        {uploaded === 0 ? (
          <Button onPress={() => setUploaded(1)}>Upload two drawings</Button>
        ) : uploaded === 1 ? (
          <Button onPress={() => setUploaded(2)}>Retry Elevation.pdf</Button>
        ) : (
          <Button onPress={() => setUploaded(0)}>New batch</Button>
        )}
      </div>
    </Panel>
  );
}

export type CIWindow = {
  id: string;
  label: string;
  runs: number;
  p95?: number | null;
  setupP95?: number | null;
};

const windows: CIWindow[] = [
  { id: "24h", label: "24 hours", runs: 36, p95: 872, setupP95: 90 },
  { id: "7d", label: "7 days", runs: 214, p95: 872, setupP95: 90 },
];
const metrics = [
  { key: "p95", label: "Run p95", limit: 300 },
  { key: "setupP95", label: "Setup p95", limit: 60 },
] as const;

function duration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  return Math.floor(seconds / 60) + "m " + (seconds % 60) + "s";
}

export function ciWarnings(samples: readonly CIWindow[]) {
  const findings: DiagnosticOccurrence[] = [];
  for (const sample of samples) {
    if (!sample.runs) continue;
    for (const { key, label, limit } of metrics) {
      const value = sample[key];
      if (value == null || !Number.isFinite(value) || value <= limit) continue;
      findings.push({
        id: key + "-" + sample.id,
        scopeId: "ordinary",
        severity: "warning",
        type: key,
        typeLabel: label,
        message: `${sample.label} · ${duration(value)} (limit ${limit / 60} min)`,
      });
    }
  }
  return findings;
}

export function OrdinaryDiffCI({
  samples = windows,
}: {
  samples?: readonly CIWindow[];
}) {
  return (
    <Panel
      title="Ordinary diff CI"
      actions={
        <DiagnosticIndicators
          label="Ordinary diff CI"
          scopeId="ordinary"
          occurrences={ciWarnings(samples)}
        />
      }
    >
      <div {...stylex.props(layout.row, layout.wrap, gap.xl)}>
        {samples.map((sample) => (
          <div
            key={sample.id}
            {...stylex.props(layout.stack, gap.xs, layout.grow)}
          >
            <strong>
              {sample.label} · {sample.runs}{" "}
              {sample.runs === 1 ? "run" : "runs"}
            </strong>
            {metrics.map(({ key, label }) => (
              <span key={key}>
                {label} · {duration(sample.runs ? sample[key] : null)}
              </span>
            ))}
          </div>
        ))}
        {!samples.length && "No runs recorded."}
      </div>
    </Panel>
  );
}

export function DiagnosticsExample() {
  return (
    <>
      <RevisionChecks />
      <OrdinaryDiffCI />
      <UploadExample />
      <Panel
        title="Hardware"
        actions={
          <DiagnosticIndicator
            label="Hardware"
            occurrences={Array.from({ length: 142 }, (_, i) => ({
              id: "screw-" + i,
              scopeId: "hardware",
              severity: "warning",
              type: "screw",
              typeLabel: "Mounting screws",
              message: "Cabinet " + (i + 1) + " requires a screw selection.",
            }))}
          />
        }
      >
        Combined count for the cabinet run
      </Panel>
    </>
  );
}
