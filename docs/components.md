# Public component API

Import components from `@from-trees/ui`, tokens from `@from-trees/ui/tokens.stylex`, and common compiler setup from `@from-trees/ui/vite`. The consuming app compiles StyleX; there is no CSS entry point.

| Export           | Main props                                                            | Notes                                                                                |
| ---------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| ThemeProvider    | theme, density, children                                              | forest/slate/dark; comfortable/compact; portaled descendants inherit theme           |
| Icon             | name, size                                                            | Curated Lucide vocabulary, decorative by default; label the enclosing control        |
| Button           | icon, variant, busy, isDisabled, onPress, children                    | primary/secondary/ghost/danger; React Aria button props, not native onClick-only API |
| IconButton       | label, icon, variant, busy, isDisabled, onPress                       | Accessible name and focus/hover tooltip                                              |
| MenuButton       | label, actions                                                        | Ellipsis trigger; React Aria menu, positioning and keyboard behavior                 |
| ActionGroup      | actions, primaryId, label                                             | 1–2 actions inline; 3+ collapse to a menu with optional primary                      |
| TextInput        | label, help, error, native input props                                | Label/description/error associations; controlled or uncontrolled                     |
| Select           | label, help, error, native select props, children                     | Native platform selection behavior                                                   |
| Switch           | label, selected, onChange, disabled                                   | Controlled binary choice                                                             |
| Parameters       | groups, unit                                                          | App-defined schema and order; see below                                                    |
| Panel            | title, actions, children                                              | Persistent surface with header and body                                              |
| Section          | title, collapsible, defaultOpen, modified, hasError, children         | Named grouping; optional initial expansion and status hints                          |
| Dialog           | title, size, description, open, onOpenChange, children, footer, dismissible | Default dialogs retain their opening height. Use `tall` or `workflow` for larger tasks or short initial loading states. Put actions in `footer` outside the scroller. |
| SidePanel        | same as Dialog                                                        | Contextual modal drawer; full width on narrow viewports                              |
| NavigableSidePanel | SidePanel props, pageKey, back | Multiple views in one side panel with a visible Back button |
| SegmentedControl | label, value, onChange, options                                       | Radio-group semantics for mutually exclusive modes                                   |
| Badge            | tone, children                                                        | neutral/success/warning/danger, non-announcing label                                 |
| Status | tone, children | Live operation feedback only. Danger uses alert, other tones use polite status. |
| DiagnosticIndicators | label, occurrences, scopeId? | Separate header counts for errors, warnings and information |
| DiagnosticIndicator | label, occurrences, scopeId? | Combined header count, including zero |
| DataTable        | columns, query, page, onQueryChange, rowActions, onOpenRow              | Shared formatting, search/filter/sort, pagination, loading and one Actions column    |
| parseMeasurement | raw string                                                            | Finite decimal/fraction parser; number or null                                       |

## Operation feedback and diagnostics

Use `Status` banners exclusively for live operation feedback, such as preparing an export, changes just saved, a partial upload or an immediate save failure. The operation owns the message. Clear or replace it on retry, resolution or context change. Never time out a failure.

Put every persistent or computed error, warning and informational finding in the nearest owning header with `DiagnosticIndicators`. This includes findings from live editing, restored conditions, polling results, stale data and threshold breaches. Never stack persistent banners in the body or repeat a finding in a banner and a disclosure. Keep routine facts, instructions, empty states and lifecycle labels in ordinary UI. Associate field validation with inputs. Preserve explicit confirmations, unavailable-page recovery and action gating. An occurrence can link to a relevant field, record or report.

- Give immediate feedback when an export just failed. Show a revision that remains ineligible for export in its header.
- A newly failed refresh can announce the event once. Stale retained data belongs in the header until recovery. Repeated polls update counts and details silently.

Use `Panel.actions` or the `headerActions` slot of `Dialog`, `SidePanel` or `TaskHeader`. Severity disclosures can sit beside Help. They summarize findings and do not count toward the workflow command limit.

Both controls take `DiagnosticIndicatorProps` with a short scope `label`, readonly `occurrences` and optional exact-match `scopeId`. Omit the scope to include all supplied scopes. Callers must supply only authorized messages, labels and actions. Set `suppressed: true` for dismissed occurrences. Filtering precedes all counts, accessible names and grouping.

- `DiagnosticIndicators` displays one trigger per present severity in error, warning, info order. Each opens only that severity. Empty scopes have no triggers. If an open severity disappears, focus moves to a remaining trigger or a temporary “No findings” label until focus leaves.
- `DiagnosticIndicator` keeps one combined total, including the inspectable zero state. Informational findings count and never show a clean checkmark.
- Give each `DiagnosticOccurrence` a unique stable `id`, `scopeId`, `severity` (`DiagnosticSeverity` is `"error" | "warning" | "info"`), stable `type`, shared `typeLabel` and individual `message`. Replace snapshots on refresh, keeping IDs tied to the underlying finding. Counts represent occurrences. Groups use type within severity.
- Tab to a count and use Enter or Space to open it or expand a type. Escape, Close and outside dismissal close the popover. Escape returns focus to the opener. Optional `actions` each take an `id` unique within the occurrence, `label`, optional `ariaLabel` and `onAction`. Choosing one closes the disclosure and invokes only that callback. The app owns navigation and selection.

See **Status & feedback → Code** in the catalog for the complete TSX examples.

## Actions

`Action = {id, label, icon?, onAction, disabled?, destructive?, separatorBefore?}`. Identifiers must be unique. Synchronous callbacks may start asynchronous application tasks; the application supplies disabled/pending state and local feedback. No persistence is performed by menus.

## Parameters

`Parameters({groups, unit?})` is a generic numeric parameter editor. It does not define parameter IDs, labels, groups, order, icons, units or domain-specific bounds. It renders the supplied group/field arrays in order, omitting empty groups.

`ParameterGroup = {id, label, parameters: readonly Parameter[]}`.

`Parameter = {id, label, value, onChange, validate?, icon?, reference?, help?, min?, max?, readOnly?, disabled?, unit?}`. IDs are strings chosen by the app; group IDs and field IDs within a group must be unique and stable. Units have no default. A field unit overrides the optional container unit. Values must be finite; bounds are inclusive. The component accepts decimals and fractions, commits only on blur (Enter blurs), cancels a draft on Escape and resets on external value changes. It performs no unit conversion, domain normalization or precision rounding.

Each application should provide a specific wrapper that defines its available parameters, grouping, ordering, labeling, icons, units and constraints in one place. Reuse that wrapper throughout the app. The catalog's `apps/catalog/src/CabinetParameters.tsx` is an example: its Size/Position/Orientation schema is application code, not a library preset. Another catalog example uses unrelated Gain/Duration/Samples fields and units.

```tsx
import {Parameters, type ParameterGroup} from '@from-trees/ui';
const groups: ParameterGroup[] = [
  {id: 'output', label: 'Output', parameters: [
    {id: 'duration-ms', label: 'Duration', unit: 'ms', value: duration, onChange: setDuration},
    {id: 'gain-pct', label: 'Gain', unit: '%', value: gain, onChange: setGain},
  ]},
];
<Parameters groups={groups} />
```

The 0.4.0 API replaces the former `values` record. `ParameterKey` and `parameterOrder` are removed from the UI package. Migrate domain schemas into an app wrapper; there is no library fallback to the old cabinet schema.

## Segmented choices

`options = [{value, label, icon?, disabled?}]`. Choices retain visible labels. Keyboard arrow navigation comes from radio-group semantics. Use dedicated navigation tabs rather than this control when switching distinct page panels; a dedicated shared Tabs component is tracked separately.

## Composition

Examples in the catalog demonstrate public APIs. Synthetic History & sharing is a catalog pattern, not a package export; production history, restore and links must be supplied by the application. The restore confirmation deliberately replaces the drawer while active and returns to it after completion, rather than stacking overlays.

## StyleX utilities

Import from `@from-trees/ui/utilities` (also exported from the package root). All exports are native `stylex.create` objects, composed with `stylex.props` and compiled by the consuming app.

- `gap`, `padding`, `paddingBlock`, `paddingInline`, `margin`, `marginBlock`, `marginInline`: `none`, `xs`, `sm`, `md`, `lg`, `xl`, `xxl` map to 0, 4, 8, 12, 16, 24, 32 px using the shared `space` tokens.
- `layout`: `row`, `stack`, `wrap`, `alignCenter`, `alignStart`, `alignStretch`, `between`, `grow`. Row and stack set flex direction and allow shrinking; they do not set a gap or alignment.

Prefer gap for sibling spacing and padding for surface insets. Block/inline follow the writing direction. Spacing utilities are fixed across control densities; use density-aware `metrics` for component internals. Compose component-specific styles last when intentional overrides are needed. Use local StyleX for responsive layouts or domain-specific dimensions; do not add arbitrary pixel-size utility variants. ThemeProvider supplies shared tokens, including in overlays.

```tsx
import {layout, gap, paddingInline} from '@from-trees/ui/utilities';
<div {...stylex.props(layout.row, layout.wrap, layout.alignCenter, gap.sm, paddingInline.lg, localStyles.toolbar)} />
```

## Lists

`List` owns the complete standard list composition used by History & sharing. Supply `label`, `items` and optional `emptyMessage`. It renders a semantic list with consistent row spacing, title/metadata typography, text overflow and a right-aligned status or MenuButton. Do not reconstruct the row in an app.

`ListItem = {id, title, metadata}` plus **either** `{status: {label, tone?}}` **or** `{actions?, actionLabel?}`. Title and metadata are plain strings. Status tones match Badge. Actions use the shared Action API; their default accessible menu name is `${title} actions`. A row without actions or status is informational. IDs must be unique and stable.

There are no children, row renderers, class/style overrides, inline button variants or separator variants. Even a single action stays in the row menu. Keep concise metadata on one line; full strings remain in the DOM and the native title tooltip when truncated. Detailed records belong in the inspection workflow. Applications own date formatting, navigation callbacks, permissions and restore confirmations. Use Status for refresh progress or a new failure. Keep existing rows visible and mark stale data in the owning header until recovery.

```tsx
import {List, type ListItem} from '@from-trees/ui';
const items: ListItem[] = [
  {id: '4', title: 'Revision 4', metadata: 'Team member · Nov 2', status: {label: 'Current', tone: 'success'}},
  {id: '3', title: 'Revision 3', metadata: 'Team member · Nov 2', actions: [
    {id: 'inspect', label: 'Inspect', icon: 'view', onAction: inspect},
    {id: 'restore', label: 'Restore', icon: 'history', onAction: confirmRestore},
  ]},
];
<List label="Saved revisions" items={items} />
```

The catalog's History & sharing workflow imports this component directly. Review long content, empty state, disabled actions, keyboard menus, themes and narrow layouts on the Lists page before app adoption.

## Contextual help

`InfoTooltip({label, children})` is the standalone info control. It displays the common 16px info icon in a 24px target, named `About ${label}` for assistive technology. Supply optional non-interactive explanatory content; use a dialog for actions, links or forms.

Hover opens after 350ms; keyboard focus opens immediately. The pointer can move into the tooltip without losing it. Click/tap toggles the explanation. Outside press, blur or Escape dismisses it. Escape dismisses help before its containing dialog. The portal uses its containing dialog when present, preserving modal accessibility; placement stays inside the viewport and inherits theme.

In Parameters, `reference` and `help` are combined in the info control beside the label. They do not add a visible paragraph or change row height. A hidden input description preserves that detail for assistive technology. The help button remains available when the parameter is disabled or read-only. Labels, values and units stay visible; validation errors remain inline and associated with the input. Do not hide an essential label or required action in help.

```tsx
import {InfoTooltip, Parameters} from '@from-trees/ui';
<InfoTooltip label="Wall offset">From the start of the parent wall.</InfoTooltip>
<Parameters groups={[{id: 'placement', label: 'Placement', parameters: [{
  id: 'offset', value: offset, onChange: setOffset, label: 'Offset from left',
  reference: 'From the start of the parent wall.',
  help: 'Follows the wall direction, not the screen edge.',
}]}]} />
```

This API is under catalog review. Cabinitron adoption follows user confirmation in a separate app change.

## App-owned numeric rules

`Parameter.validate(value)` optionally returns an error message for an otherwise parsed, finite value. Return `undefined` to accept it. The component shows that message inline, associates it with the input and does not call onChange for rejected values. Parsing and min/max checks run first. Keep validation synchronous and free of side effects; apps own the rule and its wording.

After a valid commit, the field displays the controlled `value`, including when an app normalizes a draft back to the same saved value. Later external-value updates still reset the field. This prevents a value such as 8.25 remaining displayed when the app snapped it back to an unchanged 8. The component does not supply a snap step, rounding rule or positive-only constraint.

```tsx
{ id: 'size', label: 'Size', value: size, onChange: setSize,
  validate: value => value > 0 ? undefined : 'Enter a size greater than zero.' }
{ id: 'offset', label: 'Offset', value: offset,
  onChange: value => setOffset(Math.round(value)) }
```

The catalog's **App-defined validation & snapping** example demonstrates these rules in app code. Review this behavior before app adoption.

Validation and normalization run only after focus leaves the input. Typing does not call validate or onChange, including empty, partial, temporary zero or out-of-range drafts. Enter blurs the input and therefore ends editing before committing. Returning to an invalid field clears its error while it is edited; validation runs again on blur. Escape restores the current value without a write. No active draft is clamped or rounded while the user types.

## Shared parameter rows and component editors

`ParameterRow` owns the same fixed label/editor columns used by numeric `Parameters`, plus optional icon, contextual `reference`/`help` and inline `error`. Use it for related property choices within an editing section, including the selects and switches in the Appearance and Construction examples. Sections organize those rows; they do not introduce another property layout. Standalone inputs remain appropriate for forms, search and other interactions that are not parameter editing. Do not rebuild the grid in app code.

Pass a component instance as its child. Shared `TextInput`, `Select` and `Switch` inherit the row label and descriptions through context, without rendering a second label. Outside a row, they retain their standalone layouts and require an accessible label. Provide disabled/read-only state to the editor itself. Optional detail belongs on the row's help control.

```tsx
<Section title="Appearance" collapsible>
  <ParameterRow label="Finish">
    <Select value={finish} onChange={e => setFinish(e.currentTarget.value)}>
      <option value="oak">Natural oak</option>
      <option value="paint">Paint</option>
    </Select>
  </ParameterRow>
</Section>
<ParameterRow label="Custom back thickness" help="Override the standard thickness.">
  <Switch selected={custom} onChange={setCustom} />
</ParameterRow>
```

For an app-specific editor, the child can be a function receiving `ParameterControlProps`: `id`, `aria-labelledby`, `aria-describedby`, and `aria-invalid`. Forward those attributes to the one editable control. The row does not inspect, clone or overwrite arbitrary component props; the custom editor owns its state, interaction, validation timing and styling within the editor slot.

```tsx
<ParameterRow label="Quality" help="App-owned quality setting.">
  {controlProps => <input {...controlProps} type="range" min="1" max="10" />}
</ParameterRow>
```

Schemas remain supported. A `CustomParameter` has the usual `id`, `label`, optional icon/help/reference/error, and a `control` containing a component instance or the same render function. Numeric entries retain `Parameter` and their existing focus-loss commit behavior. Group labels are optional when an enclosing Section already supplies the heading; applications still own group order and content.

```tsx
<Parameters groups={[{id: 'options', parameters: [
  {id: 'width', label: 'Width', value: width, onChange: setWidth, unit: 'in'},
  {id: 'enabled', label: 'Enabled', control: <Switch selected={enabled} onChange={setEnabled} />},
]}]} />
```

Keep exactly one editor in each row. The row owns layout and accessible labeling; it does not change a select or switch into a numeric input, or apply measurement parsing to custom controls. Review **Mixed parameter editors** on the Parameters page and the expanded **Appearance** and **Construction** sections on Panels & sections before app adoption.

Parameter groups accept optional `help` and `helpLabel`. The help icon sits at the right edge of the group heading, above the editor column. Use the first group for instructions shared by the whole parameter set, such as measurement syntax; keep per-property help beside its row label. The catalog app supplies that guidance, not the generic library.

## Visual choices

`SwatchPicker` is the shared single-choice visual selector. Its trigger shows the current preview and name; opening it shows a compact grid with named previews, selected checkmark, keyboard focus and disabled options. Arrow keys, Home/End and typeahead navigate; Enter selects; Escape dismisses without changing the value and returns focus to the trigger. It works inside shared overlays and native dialogs.

```tsx
<ParameterRow
  label="Material"
  help="Choose the material independently from the finish."
>
  <SwatchPicker
    value={materialId}
    options={materials.map((material) => ({
      id: material.id,
      label: material.name,
      preview: <img src={material.thumbnail} alt="" />,
      description: material.description,
      disabled: !material.available,
    }))}
    onChange={setMaterialId}
  />
</ParameterRow>
```

The picker inherits the row's label, contextual help and error description. Outside a row, supply `label`. Control the value in the caller; empty collections disable the trigger. Previews are decorative React nodes: applications own image loading/fallbacks, geometric drawings, option data, availability and persistence. Keep previews noninteractive and sized to fill the available space. Do not infer configuration or profile behavior from thumbnail geometry.

Use it for materials, colors, profiles, cabinet configurations and other choices distinguished visually. Keep ordinary selects for nonvisual choices. See **Swatches & previews** for the isolated component and **Designer sidebar** for shared-style drafts, room surfaces/crown and cabinet configurations. Catalog textures retain their CC0 provenance in `apps/catalog/public/swatches/provenance.json`; stone and finish samples are representative, not exact product or fabrication references.

## Headers and command bars

```tsx
<WorkspaceHeader
  title={document.name}
  metadata={workspace.name}
  label="Document commands"
  status={{ label: saveStatus, tone: saveFailed ? "danger" : "neutral" }}
  primary={{ id: "undo", label: "Undo", icon: "undo", disabled: !canUndo, onAction: undo }}
  menuLabel="Document actions"
  actions={documentActions}
/>
<CommandBar label="Editing commands" menuLabel="Add items" menuIcon="add" menuText="Add" actions={addActions}>
  <Select aria-label="View" value={view} onChange={changeView}>{viewOptions}</Select>
</CommandBar>
<TaskHeader title="Edit document" onCancel={discard} onSave={commit} disabled={!valid} busy={saving} error={error} />
```

`CommandBar` accepts input controls as children and owns its direct-action/menu layout. `inline` keeps its control and action groups together above 700 px, wrapping on narrow screens. `primary` extends the shared Action shape with optional `busy`. `menuIcon`/`menuText` make contextual menus discoverable; ordinary overflow uses the existing ellipsis trigger. `status` uses the existing `Badge` in a fixed-width slot aligned immediately beside the direct command. Keep its `label` concise; optional `description` carries full accessible/native-tooltip detail without moving actions. Tab reaches controls, arrow/Home/End keys move between enabled toolbar buttons, native select keys remain native, and menus retain their own focus behavior.

`WorkspaceHeader` supports title, optional metadata, heading `level` (1–3), `compact`, and the command-bar props. It places identity and commands in one desktop row and stacks them on narrow screens. Place mode choices in its children using the shared `SegmentedControl`; merge workspace commands into its action menu instead of adding another toolbar. `TaskHeader` owns exactly Cancel and Save, optional description/error and save label. A task must have one owning header; do not add it underneath the header of an existing overlay. The designer catalog prototype and its full adoption inventory live in [designer-toolbar-prototype.md](designer-toolbar-prototype.md).

## Shimmer loading placeholders

`Shimmer` is a decorative, theme-aware skeleton with `variant="line" | "block" | "circle"`, optional `width` (pixels or a CSS length) and `height` (pixels). Defaults are a full-width 14 px line, a full-width 160 px block or a 32 px circle. Compose placeholders to match the content that will replace them, keeping dimensions stable. Reduced-motion preferences disable the sweep.

```tsx
<div role="status" aria-label="Loading elevations" aria-busy="true">
  <Shimmer width="35%" height={18} />
  <Shimmer variant="block" height={160} />
</div>
```

Placeholders are hidden from assistive technology; the owning region supplies one loading announcement and busy state. Replace the entire loading region with real content when the request resolves; on an immediate failure, show `Status tone="danger"` and a retry action. Clear that result on retry and keep stale retained data diagnostics in the header. A shimmer is never proof that data exists or that a request has completed. Applications own loading, cancellation, retries and errors. See Status & feedback for the isolated shapes and Designer toolbars for the dialog composition.

The [advanced cabinet customizer inspector exploration](customizer-inspector-prototype.md) composes the existing parameter, panel, menu, list and swatch components around cabinet, part and drawer contexts. Its cabinet schema stays in the catalog; app adoption is a separate reviewed change.

## Workflow progress (0.8.0)

`WorkflowProgress` renders an app-defined sequence of steps with completion, current, upcoming and attention states. Apps provide step eligibility and authoritative status; clicking a step only calls `onSelect`. The selected view is independent of the current task. See [customer journey behavior and adoption requirements](customer-estimate-journey.md).

## Standard admin table (0.9.0)

`DataTable<T>` accepts `label`, typed `columns`, controlled `query`, `onQueryChange`, `page`, `getRowId`, `getRowLabel`, optional `rowActions`, `onOpenRow`, typed `filters`, `primaryAction`, `loading`, `error`, `onRetry`, `locale` and `timeZone`. It owns cell formatting and a single sticky Actions column; it accepts no custom cell renderers or style overrides.

`TableColumn<T>` is a text, number, money, date or status column. Each has an `id`, `label`, optional `sortable` and a typed `value(item)` getter. Text may supply metadata; money supplies its currency. Money values are integer currency minor units. Optional per-resource status labels/tones are app-owned.

`TableQuery`, `TablePage<T>`, `TableQuerySchema`, `parseTableQuery`, `tableQueryKey` and `tablePageSizes` are exported from the React entry point and the pure `@from-trees/ui/table-query` subpath. Search/filter/sort/page-size changes reset page 1. The table never performs whole-dataset operations on a received page. See [table behavior, API contract and endpoint adoption checklist](admin-tables.md) before integrating.

Table filters carry `{operator, value}` conditions. Operators are `eq`, `contains`, `in` and `noteq`; applications allowlist them per field. `in` accepts a string array and matches any selected value, while conditions on separate fields combine with AND. TableFilter supplies `id`, `label`, optional `operators` (default eq), and optional enum `options`. A shared dialog owns operator/value editing and multi-status selection. Transport types `TableFilterOperator`, `TableFilterValue` and `TableFilterSchema` are also exported. See the API contract for wire encoding and null/case semantics.


## Navigable side panels

Use `NavigableSidePanel` when a record detail opens a related record or editor inside the same panel. Supply a stable `pageKey` for the current view and use `back={{ label, onPress }}` on child views. Give Back a destination label such as “Back to project.” On a view change, the new view slides in briefly, the body starts at the top, and focus moves to the heading. Set `depth` for panels with more than two levels so the animation reverses when returning to a shallower view. By default, a view with Back is one level below the root. Reduced-motion preferences skip the slide. Closing returns focus to the opener.

The app owns the view history and draft state. Wire Back and Cancel to the previous view, discarding the draft when appropriate. Save should return to the same previous view after persistence succeeds. Keep the child view open and show local feedback when saving fails. Use the standard close behavior to dismiss the entire panel.

## Searchable object selector

Use `SearchableObjectSelector` for a single choice from an object or material library. Pass unique IDs, labels, and an optional thumbnail URL or decorative preview. The selected ID stays under application control. Within a `ParameterRow`, the trigger inherits its label, help, and error; standalone selectors require a label.

The selector searches the primary label, secondary label, metadata, and the scalar values supplied in `searchValues`. Include hidden tags, SKUs, or manufacturer names there. Terms are case- and accent-insensitive and may match across different fields. Pass special choices such as Built-in, None, and Default in `specialOptions` to keep them available while searching. Include any saved choice the user must still see even if it no longer appears in the library. The caller owns eligibility and persistence.

The list virtualizes large collections and uses lazy images with a fallback. Opening the picker focuses the search field. Arrow keys move through choices, Enter selects, and Escape closes the popup without applying the search. See **Searchable object selector** in the catalog for fixture and material examples.

## Document source and review workspace

Open **Document source** in the catalog (`#document-source`). Its Code tab contains the complete [supplier invoice example](../apps/catalog/src/DocumentSourceExample.tsx) using public imports. Choose **Review invoice**, check the supplier and open **Hinge actions → Show source**. Change Quantity from 8 to 3 and show its source. The selected row and source value still say 8. Show the total, read the previous page and return. The total is highlighted again. On phones **← Overview** returns focus to the control that opened the source. The receiving note has no evidence link.

- Pass `DocumentSource` a `title`, `pages` (an array of arrays of text lines), `page` and `onPageChange(index)`. Count pages and lines from zero, including blank rows. The parent owns the page. An invalid index falls back to the first page. An empty document renders nothing.
- Supply an optional `SourceSelection` with `page`, `line`, `label`, `original` and `proposed`. Keep the original immutable and derive the proposal from the current edit. Only a valid selection on the visible page is highlighted. Increment `jumpId` for repeated jumps to the same row. Use `actions` for contextual controls such as opening the original file.
- Pass the form to `ReviewWorkspace.overview` and the reader as children. Control visibility with `showCompanion` and `onCompanionChange`. Set `companionLabel` to name the toggle and source region. Omit children without evidence. Pass Help through `headerActions` and workflow actions through `footer`. Set `dismissible={false}` to guard Escape, outside clicks and Close. Provide an explicit way to finish the task.
- Without controlled props the Code View toggle still owns its state. The desktop overview starts at 33% and resizes from 24% to 55%, with a 300px minimum. Set `overviewMinWidth` in pixels for a smaller form or use zero for a proportional split. At 800px and below only one side is visible. Switching sides keeps the form mounted.
- A split `MenuButton` normally lists only alternatives. Use `includeDefaultInMenu` when the disclosure must list every review command, including its current disabled state. The invoice footer demonstrates this opt-in. The direct button and menu item share one action. Standard busy, locked and status behavior still applies.

The application owns access, extraction, record identity, edits, persistence and any image or PDF preview. Pass only authorized plain text. Omit jumps without a known location.

### Recovery and release

The original local design-system commit was `c91c61f5499edaa04edd7602334995d7a013b55d`. Its viewer, workspace and index matched the sources in `from-trees-ui-0.18.0-c91c61f.tgz` byte for byte (SHA-256 `275e17e577810253550c445821a3e086c96079e8d01f7e57f1233875e5efe0d9`). That archive and the separate 0.18.0 main line had different exports. The restored source includes table selection and both diagnostic APIs. See [automatic DateVer releases](../README.md#automatic-ui-releases) for the current numbering scheme. Confirm catalog behavior and verify a stable release from reviewed main before adoption. Local packs and CI artifacts are for testing only.

## Universal search

Open `/?example=universal-search` in the catalog. Use `UniversalSearch` from `@from-trees/ui` for a workspace-wide search. Keep table filters local. The app controls `open`, `query` and `category` through their matching change callbacks. An undefined category means All. Provide `results` with:

- `categories` containing unique string IDs, labels, icon keys and total counts before pagination. Map keys to decorative icons with `renderIcon(key)`.
- `bestMatches` in rank order across categories. Up to five appear above the tabs.
- `groups` with one entry per category ID and its ordered items. Tabs filter these groups. Keep category metadata available even for empty groups.
- `important` with contextual actions and optional reasons. These remain available across tabs.

Each item carries `id`, `categoryId`, `title`, `href` and optional `subtitle` and `reason`. Use a unique category and ID pair within each list. Extend the item type with application metadata as needed. The app owns access checks, ranking, request cancellation, navigation and dismissal after `onSelect(item)`. Validate destinations before navigation. Set `loading` while awaiting results and clear `error` when retrying via `onRetry`. Both states hide stale actions.

Enter from the input selects the first visible result. Up and Down move through records. Left, Right, Home and End move between tabs. Escape dismisses the dialog.

Compare the [desktop dialog](review/universal-search/desktop.png) and [phone layout](review/universal-search/phone.png) with the same sample records.
