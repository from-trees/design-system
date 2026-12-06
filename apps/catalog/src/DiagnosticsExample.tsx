import {
  DiagnosticIndicator,
  Panel,
  type DiagnosticOccurrence,
} from "@from-trees/ui";

const occurrences: DiagnosticOccurrence[] = [
  ...Array.from({ length: 142 }, (_, i) => ({
    id: "screw-" + i,
    scopeId: "hardware",
    severity: "warning" as const,
    type: "axilo-screw",
    typeLabel: "AXILO screw configuration",
    message: "Cabinet " + (i + 1) + " requires a screw selection.",
  })),
  {
    id: "height",
    scopeId: "hardware",
    severity: "error",
    type: "clearance",
    typeLabel: "Insufficient clearance",
    message: "Cabinet 7 exceeds the available mounting height.",
  },
  {
    id: "hinge",
    scopeId: "hardware",
    severity: "warning",
    type: "hinge",
    typeLabel: "Hinge selection",
    message: "Cabinet 3 needs a hinge selection.",
  },
  {
    id: "hidden",
    scopeId: "hardware",
    severity: "warning",
    type: "axilo-screw",
    typeLabel: "AXILO screw configuration",
    message: "Previously dismissed screw warning.",
    suppressed: true,
  },
];

export function DiagnosticsExample() {
  return (
    <>
      <Panel
        title="Hardware"
        actions={
          <DiagnosticIndicator
            label="Hardware"
            scopeId="hardware"
            occurrences={occurrences}
          />
        }
      >
        Mounting and clearance checks for this cabinet run.
      </Panel>
      <Panel
        title="Finishes"
        actions={
          <DiagnosticIndicator
            label="Finishes"
            scopeId="finishes"
            occurrences={occurrences}
          />
        }
      >
        Finish checks for the same run.
      </Panel>
    </>
  );
}
