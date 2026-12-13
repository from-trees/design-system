import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  Button,
  MenuButton,
  Section,
  Select,
  SidePanel,
  Status,
  type SidePanelProps,
} from "@from-trees/ui";
import { layout, gap } from "@from-trees/ui/utilities";

export function PanelDemo() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<SidePanelProps["size"]>("workflow");
  const [fullscreen, setFullscreen] = useState(false);
  const [state, setState] = useState("Ready");
  const [message, setMessage] = useState("");
  const loading = state === "Loading";
  const disabled = state === "Disabled";
  return (
    <Section title="Panel Composition and Action Hierarchy">
      <div
        {...stylex.props(layout.row, layout.wrap, layout.alignCenter, gap.md)}
      >
        <Select
          label="Presentation"
          value={size}
          onChange={(e) => setSize(e.target.value as SidePanelProps["size"])}
        >
          <option value="workflow">Standard</option>
          <option value="wide-workflow">Expanded</option>
          <option value="fullscreen">Full screen</option>
        </Select>
        <Select
          label="Example state"
          value={state}
          onChange={(e) => setState(e.target.value)}
        >
          {["Ready", "Loading", "Disabled", "Empty", "Error"].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        <Button
          onPress={() => {
            setMessage("");
            setFullscreen(size === "fullscreen");
            setOpen(true);
          }}
        >
          Open panel
        </Button>
      </div>
      Scroll the list, expand a room, then try the footer with Tab, Enter and
      Escape. Keep room details beside the room. Repeating Save under every room
      would push the list out of view.
      <SidePanel
        title="Finish schedule"
        open={open}
        onOpenChange={setOpen}
        size={
          fullscreen ? "fullscreen" : size === "fullscreen" ? "workflow" : size
        }
        headerActions={
          <Button onPress={() => setFullscreen(!fullscreen)}>
            {fullscreen ? "Restore" : "Full screen"}
          </Button>
        }
        footer={
          <MenuButton
            label="Schedule actions"
            variant="primary"
            defaultActionId="save"
            busy={loading}
            isDisabled={disabled}
            actions={[
              {
                id: "save",
                label: "Save schedule",
                disabled: state !== "Ready",
                onAction: () => setMessage("Schedule saved"),
              },
              {
                id: "draft",
                label: "Save draft",
                onAction: () => setMessage("Draft saved"),
              },
              {
                id: "discard",
                label: "Discard draft",
                destructive: true,
                separatorBefore: true,
                onAction: () => setMessage("Draft discarded"),
              },
            ]}
          />
        }
      >
        <div {...stylex.props(layout.stack, gap.lg)}>
          {message && <Status tone="success">{message}</Status>}
          {loading ? (
            <Status>Loading rooms…</Status>
          ) : state === "Error" ? (
            <>
              <Status tone="danger">Could not load the schedule.</Status>
              <Button onPress={() => setState("Ready")}>Retry</Button>
            </>
          ) : state === "Empty" ? (
            <Status>No rooms have been added.</Status>
          ) : (
            <>
              {disabled && <Status>Read only. Editing is disabled.</Status>}
              {Array.from({ length: 24 }, (_, i) => (
                <Section
                  key={i}
                  collapsible
                  title={`Room ${i + 1} · ${["Kitchen", "Bath", "Library"][i % 3]}`}
                >
                  {
                    [
                      "White oak · Clear matte",
                      "Maple · Satin",
                      "Walnut · Natural oil",
                    ][i % 3]
                  }
                </Section>
              ))}
            </>
          )}
        </div>
      </SidePanel>
    </Section>
  );
}
