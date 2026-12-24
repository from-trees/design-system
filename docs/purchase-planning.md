# Purchase planning

Open **Patterns → Purchase planning**. The full example at `?example=purchase-planning&project=desks` starts at the synthetic project. Choose **Plan purchases**, open the 10/4 lumber and compare both offers. The lower unit price costs more after freight. Select the header checkbox, review the three vendor groups, then create drafts. Reload to reset. Switch examples for missing costs and insufficient stock.

The header acts on available rows on this page only. Opening a row preserves checks, including hidden rows. Use arrow keys to move into a checkbox, Space to toggle and Escape to return from the side panel. On phones, scroll the table horizontally for secondary columns or tap a material for the breakdown. The project summary stays fixed in scope. Review totals include eligible checks only.

## Capability assessment

| Workflow | Class | Decision |
| --- | --- | --- |
| Project context, direct destinations, saved filters, history, contextual help | A | WorkspaceNavigation, SearchableObjectSelector, DataTable query, application routes and help menus. Keep all six destinations visible in the navigation hierarchy. |
| Requirement search, sorting, pagination, status and supplier edit trigger | A | DataTable text, metadata, money, status, inline action and filters. |
| Row checks independent of opening, page selection, disabled rows | B | Extend DataTable with controlled stable keys. No implicit selection of other pages. |
| Bulk assignment, scope of selected totals and exclusions | C | Check rows, apply preferred offers, review eligible groups, retain unresolved checks. |
| Hierarchy and source detail | A | Open a SidePanel with DocumentSection and collapsible Section. Avoid nested grids. Literal expandable grid rows would be B and are unnecessary here. |
| Project projection, partial totals and signed variance | C | Show named scope, excluded count, fallback and direction in text. Suppress comparisons across incomplete totals. |
| Comparing suppliers, packs, fees, lead times and applying an offer | C | Open comparison from the material or inline edit action. Preview projected spend immediately. |
| Generation review and separation from issuance | C | Group selected products by vendor in one panel. One footer action creates drafts. |
| Existing PO, checkout, RFQ, quote, vendor, product, manual and reconciliation workflows | A | Keep established forms, menus, document sections, workflow progress and source comparison. Preserve the existing application pin for document review until the newer source navigation is reconciled with shared main. |
| Compact diagnostics and contextual actions | A | DiagnosticIndicators with scoped occurrences. Expand the header count and type to review a missing cost or stock fit. Review stock separately from valid requirements. |

The catalog demonstrates interaction with local sample data. It does not persist orders, calculate fabrication demand, allocate excess, send documents or define business permissions. New application behavior requires separate verification. Run the built catalog with Vite preview on port 5277 and run `node scripts/check-purchasing.mjs` with Chrome installed.
