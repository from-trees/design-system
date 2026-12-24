import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  Button,
  Dialog,
  DocumentSource,
  IconButton,
  MenuButton,
  Panel,
  ReviewWorkspace,
  TextInput,
  type SourceSelection,
} from "@from-trees/ui";
import { gap, layout } from "@from-trees/ui/utilities";

const pages = [
  [
    "Sierra Hardware",
    "Invoice   SH-1047",
    "Issued    14 May 2026",
    "",
    "Ship to   Cedar Workshop",
    "Order     PO-208",
    "",
    "Item                   Qty   Unit",
    "H-110   Clip hinge       8 $12.00",
    "P-240   Mounting plate   8  $2.00",
    "",
    "Terms     Net 30",
    "See page 2 for totals.",
  ],
  [
    "Sierra Hardware   /   SH-1047",
    "",
    "Packing record",
    "Order     PO-208",
    "Route     Cedar Workshop",
    "Service   Ground",
    "",
    "Carton    H-110 / P-240",
    "Tracking  SH1047-CEDAR-WORKSHOP-208-GROUND-05142026",
    "",
    "Delivery instructions",
    "Receive at the side entrance.",
    "Leave packing slip with the order.",
    "",
    "Payment terms",
    "Due within 30 days of issue.",
    "Reference SH-1047 with payment.",
    "",
    "Hardware       $112.00",
    "Delivery        $12.00",
    "Total          $124.00",
  ],
];
const supplier = {
  label: "Supplier",
  page: 0,
  line: 0,
  original: "Sierra Hardware",
};
const item = { label: "Item", page: 0, line: 8, original: "Clip hinge" };
const quantity = { label: "Quantity", page: 0, line: 8, original: "8" };
const total = {
  label: "Total",
  page: 1,
  line: pages[1].length - 1,
  original: "$124.00",
};
type Evidence = Omit<SourceSelection, "proposed">;

// Synthetic invoice. The app supplies authorized text and exact field locations.
export function DocumentSourceExample() {
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [expanded, show] = useState(false);
  const [page, go] = useState(0);
  const [point, select] = useState<Evidence>();
  const [jumpId, setJumpId] = useState(0);
  const [value, edit] = useState(quantity.original);
  function jump(next: Evidence) {
    select(next);
    go(next.page);
    setJumpId((id) => id + 1);
    show(true);
  }
  function source(field: Evidence) {
    return (
      <Button variant="ghost" onPress={() => jump(field)}>
        Show source for {field.label.toLowerCase()}
      </Button>
    );
  }
  const close = () => setOpen(false);
  return (
    <>
      <Panel title="Sierra Hardware">
        <div>Invoice SH-1047 · 2 pages · $124.00</div>
        <Button variant="primary" onPress={() => setOpen(true)}>
          Review invoice
        </Button>
      </Panel>
      <ReviewWorkspace
        open={open}
        title="Invoice SH-1047"
        onClose={close}
        headerActions={
          <IconButton
            icon="help"
            label="Review help"
            onPress={() => setHelp(true)}
          />
        }
        companionLabel="Original"
        showCompanion={expanded}
        onCompanionChange={show}
        overviewMinWidth={270}
        overview={
          <div {...stylex.props(layout.stack, gap.lg)}>
            <Panel title="Supplier">
              <div>{supplier.original}</div>
              {source(supplier)}
            </Panel>
            <Panel
              title="H-110 · Clip hinge"
              actions={
                <MenuButton
                  label="Hinge actions"
                  actions={[
                    {
                      id: "source",
                      label: "Show source",
                      onAction: () => jump(item),
                    },
                  ]}
                />
              }
            >
              <TextInput
                label="Quantity"
                inputMode="numeric"
                value={value}
                onChange={(event) => edit(event.target.value)}
              />
              {source(quantity)}
            </Panel>
            <Panel title="Invoice total">
              <div>{total.original}</div>
              {source(total)}
            </Panel>
            <TextInput label="Receiving note" help="Manual entry" />
          </div>
        }
        footer={
          <MenuButton
            label="Document actions"
            defaultActionId="done"
            includeDefaultInMenu
            variant="primary"
            actions={[
              { id: "done", label: "Done", onAction: close },
              {
                id: "reset",
                label: "Reset quantity",
                onAction: () => edit(quantity.original),
              },
            ]}
          />
        }
      >
        <DocumentSource
          title="Source text"
          pages={pages}
          page={page}
          onPageChange={go}
          jumpId={jumpId}
          selection={
            point && {
              ...point,
              proposed: point === quantity ? value : point.original,
            }
          }
        />
      </ReviewWorkspace>
      <Dialog title="Review help" open={help} onOpenChange={setHelp}>
        Choose Show source to find the original line. Change the quantity from 8
        to 3. Your edit only changes the proposal. The receiving note is a
        manual entry.
      </Dialog>
    </>
  );
}
