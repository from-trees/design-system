import { useState } from "react";
import * as stylex from "@stylexjs/stylex";
import {
  Badge,
  Button,
  DataTable,
  DiagnosticIndicators,
  DocumentSection,
  List,
  Panel,
  Section,
  Select,
  SidePanel,
  type TableColumn,
  type TableQuery,
  layout,
  gap,
} from "@from-trees/ui";
import { s } from "./styles";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
const variance = (n: number) =>
  n === 0 ? "On budget" : money(Math.abs(n)) + (n > 0 ? " over" : " under");
const row = () => stylex.props(s.row, layout.between);
const stack = () => stylex.props(layout.stack, gap.md);
const wood = "Valley Lumber",
  panels = "Pacific Panels",
  fittings = "Bay Hardware";
type Offer = {
  vendor: string;
  price: number;
  pack: number;
  fee: number;
  days: number;
};
const offer = (
  vendor: string,
  price: number,
  days: number,
  pack = 1,
  fee = 0,
): Offer => ({ vendor, price, days, pack, fee });
const materials = [
  {
    name: "Rift white oak 10/4",
    quantity: 110,
    unit: "BF",
    rate: 1300,
    sources: ["Left desktop", "Right desktop"],
    offers: [offer(wood, 1600, 3), offer("Coast Timber", 1550, 6, 1, 7500)],
  },
  {
    name: "Rift white oak 4/4",
    quantity: 24,
    unit: "BF",
    rate: 900,
    sources: ["Aprons", "Stretchers"],
    offers: [offer(wood, 850, 3)],
  },
  {
    name: "Rift oak plywood ¾″",
    quantity: 3,
    unit: "sheets",
    rate: 15500,
    sources: ["Desk pedestals"],
    offers: [offer(panels, 16500, 2), offer(wood, 17500, 3)],
  },
  {
    name: "Rift oak plywood ½″",
    quantity: 1,
    unit: "sheet",
    rate: 12500,
    sources: ["Drawer bottoms"],
    offers: [offer(panels, 12500, 2)],
  },
  {
    name: "Blum TANDEM 563F 21″",
    quantity: 6,
    unit: "pairs",
    rate: 4200,
    sources: ["File drawers"],
    offers: [offer(fittings, 7800, 4, 2), offer("Case Supply", 15000, 2, 4)],
  },
];
type Material = (typeof materials)[number];
const cost = (m: Material, o: Offer) =>
  Math.ceil(m.quantity / o.pack) * o.price + o.fee;
const total = (items: { amount: number }[]) =>
  items.reduce((sum, r) => sum + r.amount, 0);
const scenarios = ["Facing desks", "Missing cost", "Blocked glue-up"];
export function PurchasePlanning() {
  const [planning, start] = useState(
    !new URLSearchParams(location.search).has("project"),
  );
  const [scenario, change] = useState(scenarios[0]);
  if (!planning)
    return (
      <Panel title="Facing desks">
        <strong>Office furniture · Rev 4</strong>
        <p {...stylex.props(s.text)}>
          Two white oak workstations with drawer pedestals.
        </p>
        <div {...row()}>
          <Button variant="primary" onPress={() => start(true)}>
            Plan purchases
          </Button>
        </div>
      </Panel>
    );
  return (
    <div {...stack()}>
      <div {...row()}>
        <h1 {...stylex.props(s.heading)}>Purchasing</h1>
        <Select
          label="Example"
          value={scenario}
          onChange={(e) => change(e.target.value)}
        >
          {scenarios.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
      </div>
      <Workspace key={scenario} scenario={scenario} />
    </div>
  );
}
function Workspace({ scenario }: { scenario: string }) {
  const [choices, choose] = useState([-1, 0, 0, 0, 0]);
  const [selected, select] = useState(new Set<string>());
  const [drafts, reserve] = useState<number[][]>([]);
  const [panel, open] = useState<number | "review" | "stock" | null>(null);
  const [query, search] = useState<TableQuery>({
    page: 1,
    pageSize: 25,
    sort: null,
    search: "",
    filters: {},
  });
  const blocked = scenario === scenarios[2];
  const rows = materials
    .map((m, i) => {
      const draft = drafts.some((batch) => batch.includes(i));
      const expected =
        scenario === scenarios[1] && i === 4 ? null : m.quantity * m.rate;
      const supplier = m.offers[choices[i]];
      const amount = supplier ? cost(m, supplier) : expected;
      const state = draft
        ? "In draft"
        : expected === null
          ? "Missing cost"
          : supplier
            ? "Ready"
            : "Needs supplier";
      return { ...m, i, supplier, draft, expected, amount, state };
    })
    .filter((r) => !blocked || r.i !== 0);
  type Row = (typeof rows)[number];
  const missing = rows.filter((r) => r.expected === null).length;
  const expected = rows.reduce((n, r) => n + (r.expected ?? 0), 0);
  const projected = rows.reduce((n, r) => n + (r.amount ?? 0), 0);
  const fallback = rows.reduce(
    (n, r) => n + (r.supplier ? 0 : (r.expected ?? 0)),
    0,
  );
  const filters = query.filters.state;
  const items = rows
    .filter(
      (r) =>
        (filters?.operator !== "in" || filters.value.includes(r.state)) &&
        [r.name, r.supplier?.vendor, r.state]
          .join(" ")
          .toLowerCase()
          .includes(query.search.toLowerCase()),
    )
    .sort((a, b) =>
      query.sort
        ? (query.sort.direction === "ascending" ? 1 : -1) *
          a.name.localeCompare(b.name)
        : 0,
    );
  const picks = rows.filter((r) => selected.has(r.name) && !r.draft);
  const eligible = picks.filter((r) => r.supplier && r.amount !== null);
  const groups = [...new Set(eligible.map((r) => r.supplier.vendor))].map((v) =>
    eligible.filter((r) => r.supplier.vendor === v),
  );
  const current = rows.find((r) => r.i === panel);
  const close = () => open(null);
  const columns: TableColumn<Row>[] = [
    {
      id: "name",
      label: "Material / required",
      kind: "text",
      sortable: true,
      value: (r) => r.name,
      metadata: (r) =>
        r.quantity +
        " " +
        r.unit +
        " · " +
        (r.draft
          ? "In draft"
          : !r.supplier
            ? "Needs supplier"
            : r.expected === null
              ? "Missing cost"
              : variance(r.amount! - r.expected)),
    },
    {
      id: "expected",
      label: "Expected",
      kind: "money",
      currency: "USD",
      value: (r) => r.expected,
    },
    {
      id: "vendor",
      label: "Supplier",
      kind: "text",
      value: (r) => r.supplier?.vendor ?? "Select supplier",
      inlineAction: (r) =>
        r.draft
          ? null
          : {
              label: "Compare suppliers for " + r.name,
              icon: "edit",
              onAction: () => open(r.i),
            },
    },
    {
      id: "amount",
      label: "Projected",
      kind: "money",
      currency: "USD",
      value: (r) => r.amount,
    },
    {
      id: "delta",
      label: "Variance",
      kind: "status",
      value: (r) =>
        r.expected === null || r.amount === null
          ? null
          : {
              label: variance(r.amount - r.expected),
              tone:
                r.amount > r.expected
                  ? "warning"
                  : r.amount < r.expected
                    ? "success"
                    : "neutral",
            },
    },
    {
      id: "state",
      label: "Status",
      kind: "text",
      value: (r) => r.state,
      metadata: (r) =>
        !r.supplier && r.expected !== null ? "Using estimate" : null,
    },
  ];
  return (
    <Panel
      title="Facing desks · Rev 4"
      actions={
        <DiagnosticIndicators
          label="Purchasing issues"
          occurrences={
            blocked
              ? [
                  {
                    id: "stock",
                    type: "stock",
                    typeLabel: "Stock fit",
                    scopeId: "desks",
                    severity: "error",
                    message:
                      "Both desktops need longer rough stock. Quantity and cost excluded.",
                    actions: [
                      {
                        id: "inspect",
                        label: "Review stock",
                        onAction: () => open("stock"),
                      },
                    ],
                  },
                ]
              : missing
                ? [
                    {
                      id: "cost",
                      type: "price",
                      typeLabel: "Expected cost",
                      scopeId: "desks",
                      severity: "warning",
                      message: "Drawer slides have no acquisition cost.",
                      actions: [
                        {
                          id: "inspect",
                          label: "Review missing cost",
                          onAction: () => open(4),
                        },
                      ],
                    },
                  ]
                : []
          }
        />
      }
    >
      <div {...row()} aria-live="polite">
        <strong>Project total{blocked || missing ? " · Partial" : ""}</strong>
        <span>Expected {money(expected)}</span>
        <span>Projected {money(projected)}</span>
        {missing || blocked ? (
          <Badge tone="warning">
            {missing ? "1 missing cost" : "2 desktops excluded"}
          </Badge>
        ) : (
          <Badge tone={projected > expected ? "warning" : "success"}>
            {variance(projected - expected)} ·{" "}
            {((Math.abs(projected - expected) * 100) / expected).toFixed(2)}%
          </Badge>
        )}
      </div>
      <p {...stylex.props(s.text)}>
        {money(fallback)} at expected rates ·{" "}
        {money(
          rows.filter((r) => r.draft).reduce((n, r) => n + (r.amount ?? 0), 0),
        )}{" "}
        in drafts · Includes known supplier fees. Filters and checks leave the
        project total unchanged.
      </p>
      {drafts.length > 0 && (
        <p>{drafts.length} vendor drafts created. Nothing issued or sent.</p>
      )}
      <div {...row()}>
        <strong>
          {picks.length
            ? picks.length + " selected · " + eligible.length + " ready"
            : "Requirements"}
        </strong>
        <div {...stylex.props(s.row)}>
          {picks.length > 0 && (
            <Button
              isDisabled={!picks.some((r) => !r.supplier)}
              onPress={() =>
                choose(
                  choices.map((v, i) =>
                    v < 0 && picks.some((r) => r.i === i) ? 0 : v,
                  ),
                )
              }
            >
              Use preferred suppliers
            </Button>
          )}
          <Button
            variant="primary"
            isDisabled={!picks.length}
            onPress={() => open("review")}
          >
            Review orders
          </Button>
        </div>
      </div>
      <DataTable
        label="Materials"
        query={query}
        onQueryChange={search}
        page={{ items, query, total: items.length }}
        columns={columns}
        getRowId={(r) => r.name}
        getRowLabel={(r) => r.name}
        onOpenRow={(r) => open(r.i)}
        selection={{
          keys: selected,
          onChange: select,
          disabled: (r) => r.draft,
        }}
        filters={[
          {
            id: "state",
            label: "Status",
            operators: ["in"],
            options: [
              "Ready",
              "Needs supplier",
              "Missing cost",
              "In draft",
            ].map((value) => ({ value, label: value })),
          },
        ]}
      />
      {panel !== null && (
        <SidePanel
          open
          title={
            current?.name ??
            (panel === "stock" ? "Desktop stock" : "Review purchase orders")
          }
          size="workflow"
          headerActions={
            panel === "review" && (
              <DiagnosticIndicators
                label="Review purchase orders"
                occurrences={picks
                  .filter((r) => !r.supplier)
                  .map((r) => ({
                    id: "supplier-" + r.i,
                    scopeId: "orders",
                    severity: "warning",
                    type: "supplier",
                    typeLabel: "Missing supplier",
                    message: r.name + " excluded · Select a supplier",
                    actions: [
                      {
                        id: "compare",
                        label: "Compare suppliers",
                        ariaLabel: "Compare suppliers for " + r.name,
                        onAction: () => open(r.i),
                      },
                    ],
                  }))}
              />
            )
          }
          onOpenChange={(v) => {
            if (!v) close();
          }}
          footer={
            panel === "review" ? (
              <Button
                variant="primary"
                isDisabled={!groups.length}
                onPress={() => {
                  reserve([...drafts, ...groups.map((g) => g.map((r) => r.i))]);
                  select(
                    new Set(
                      picks.filter((r) => !r.supplier).map((r) => r.name),
                    ),
                  );
                  close();
                }}
              >
                Create {groups.length} drafts
              </Button>
            ) : (
              <Button onPress={close}>Back to requirements</Button>
            )
          }
        >
          {panel === "stock" ? (
            <div {...stack()}>
              <strong>Left and right desktops · Rev 4</strong>
              <p>
                Each finished top measures 103.938 × 27 × 2 in. The configured
                boards are only 96 in long. Narrow boards can be edge glued, but
                each strip must span the full length plus trim.
              </p>
              <p>
                Check rough stock length and surfacing allowance before
                refreshing. No purchase quantity or price is available.
              </p>
            </div>
          ) : current ? (
            <div {...stack()}>
              <div {...row()}>
                <strong>
                  {current.quantity} {current.unit} required
                </strong>
                <Badge>{current.state}</Badge>
              </div>
              <DocumentSection
                title="Source breakdown"
                description="Facing desks · Rev 4"
                columns={[
                  { id: "part", label: "Component" },
                  { id: "qty", label: "Allocated", numeric: true },
                  { id: "cost", label: "Expected", numeric: true },
                ]}
                rows={current.sources.map((name) => ({
                  id: name,
                  cells: [
                    name,
                    current.quantity / current.sources.length +
                      " " +
                      current.unit,
                    current.expected === null
                      ? "—"
                      : money(current.expected / current.sources.length),
                  ],
                }))}
                totals={[
                  {
                    id: "total",
                    label: "Expected cost",
                    value:
                      current.expected === null
                        ? "Missing cost"
                        : money(current.expected),
                    emphasis: true,
                  },
                ]}
                note={
                  current.expected === null
                    ? "Enter an expected unit cost to establish a comparison."
                    : "Approved estimate · " +
                      money(current.rate) +
                      " per " +
                      current.unit +
                      ". Allocations share the same purchase."
                }
              />
              {current.i === 0 && (
                <Section title="Cutting details" collapsible>
                  Two edge-glued tops, 103.938 × 27 × 2 in each. Channels are
                  routed after glue-up. The allocated board feet include cutting
                  losses.
                </Section>
              )}
              <Section
                title={current.draft ? "Draft supplier" : "Compare suppliers"}
              >
                {current.offers.map((o, i) => {
                  const units = Math.ceil(current.quantity / o.pack),
                    amount = cost(current, o);
                  return current.draft && current.supplier !== o ? null : (
                    <div key={o.vendor} {...stack()}>
                      <div {...row()}>
                        <strong>
                          {o.vendor} · {money(amount)}
                        </strong>
                        {current.supplier === o ? (
                          <Badge tone="success">Selected</Badge>
                        ) : (
                          <Button
                            onPress={() => {
                              choose(
                                choices.map((v, j) =>
                                  j === current.i ? i : v,
                                ),
                              );
                              close();
                            }}
                          >
                            Choose {o.vendor}
                          </Button>
                        )}
                      </div>
                      <p {...stylex.props(s.text)}>
                        {units} × {money(o.price)}
                        {o.pack > 1
                          ? " per pack of " + o.pack
                          : " per " + current.unit}{" "}
                        · {units * o.pack} {current.unit} acquired ·{" "}
                        {money(o.fee)} fees · {o.days} days
                      </p>
                      <span>
                        Catalog ·{" "}
                        {current.expected === null
                          ? "Variance unavailable"
                          : variance(amount - current.expected)}
                      </span>
                    </div>
                  );
                })}
              </Section>
            </div>
          ) : (
            <div {...stack()}>
              <p>
                Selected lines only. Drafts reserve quantities. Issuing and
                sending are separate steps.
              </p>
              {groups.map((group) => {
                const amount = total(group.map((r) => ({ amount: r.amount! })));
                const budget = group.every((r) => r.expected !== null)
                  ? group.reduce((n, r) => n + r.expected!, 0)
                  : null;
                return (
                  <DocumentSection
                    key={group[0].supplier.vendor}
                    title={group[0].supplier.vendor}
                    description="Facing desks · Rev 4"
                    note={
                      group.some((r) => r.quantity % r.supplier.pack)
                        ? "Includes extra units from full packs. Review their allocation before issue."
                        : undefined
                    }
                    columns={[
                      { id: "name", label: "Material" },
                      { id: "expected", label: "Expected", numeric: true },
                      { id: "amount", label: "Proposed", numeric: true },
                    ]}
                    rows={group.map((r) => ({
                      id: r.name,
                      cells: [
                        r.name +
                          " · " +
                          Math.ceil(r.quantity / r.supplier.pack) +
                          (r.supplier.pack > 1 ? " packs" : " " + r.unit),
                        r.expected === null ? "Missing" : money(r.expected),
                        money(r.amount!),
                      ],
                    }))}
                    totals={[
                      {
                        id: "cost",
                        label: "Draft total",
                        value: money(amount),
                        emphasis: true,
                      },
                      {
                        id: "variance",
                        label: "Variance",
                        value:
                          budget === null
                            ? "Unavailable"
                            : variance(amount - budget),
                      },
                    ]}
                  />
                );
              })}
              <List
                label="Remaining work"
                emptyMessage="All listed requirements covered"
                items={rows
                  .filter((r) => !r.draft && !eligible.includes(r))
                  .map((r) => ({
                    id: r.name,
                    title: r.name,
                    metadata: "Still outstanding · " + r.state,
                    status: { label: r.quantity + " " + r.unit },
                  }))}
              />
            </div>
          )}
        </SidePanel>
      )}
    </Panel>
  );
}
