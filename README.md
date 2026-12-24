# From Trees design system

Native React + StyleX components, tokens and build integration for our common application stack. Cabinitron is the first adopter; this repository contains no Cabinitron data or backend logic.

- Catalog: https://from-trees.github.io/design-system/
- Package: `@from-trees/ui`
- Styling: consuming apps compile library and app StyleX sources in one pipeline.
- No precompiled library CSS, CSS import, global reset or third-party compatibility layer.

## Develop

```sh
npm ci
npm run dev
npm run check
```

The catalog imports the native source package. Changes to library components have normal Vite hot reload; no library build step is needed to see them. Checks cover lint, types, catalog production build, interaction tests and source package contents.

## Install in our stack

Choose the exact version from a successful [Release UI package](https://github.com/from-trees/design-system/actions/workflows/package.yml) run. [Authenticate to GitHub Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages) with package read access and map the `@from-trees` scope to `https://npm.pkg.github.com`. Keep credentials out of source control. Set `UI_VERSION` to the verified stable version.

```sh
pnpm add --save-exact @stylexjs/stylex@0.19.1 "@from-trees/ui@${UI_VERSION}"
pnpm add -D @stylexjs/unplugin@0.19.1
```

Use the shared compiler configuration:

```ts
import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import {fromTreesStylex} from '@from-trees/ui/vite';

export default defineConfig(({mode}) => ({
  plugins: fromTreesStylex({
    rootDir: fileURLToPath(new URL('.', import.meta.url)),
    prefix: 'cabinitron',
    test: mode === 'test',
  }),
}));
```

The helper compiles both app and library, handles Vite development CSS updates, and loads compiler-generated production CSS even when an app has no CSS inputs. Tests use the compilation adapter without development-server timers. The helper currently targets our Vite HTML-entry apps; other hosts require their own integration before adoption.

```tsx
import {ThemeProvider, Button} from '@from-trees/ui';
import {color, space} from '@from-trees/ui/tokens.stylex';
import * as stylex from '@stylexjs/stylex';

const styles = stylex.create({content: {color: color.ink, padding: space.lg}});

export function App() {
  return <ThemeProvider density="compact">
    <div {...stylex.props(styles.content)}>
      <Button icon="save" variant="primary" onPress={save}>Save</Button>
    </div>
  </ThemeProvider>;
}
```

Never import `@from-trees/ui/styles.css`; that entry point was removed in 0.2.0. The package ships TypeScript/TSX and `.stylex.ts` token sources. The app owns compilation, generated CSS, geometry adapters, permissions, persistence and unsaved changes.

## Standard lists

Use `List` from `@from-trees/ui` for title/metadata rows with a right-aligned status or action menu. The component owns the row markup, spacing and typography; applications supply plain item data and callbacks. The catalog's History & sharing example uses it directly. See the [list API](docs/components.md#lists). Introduced in 0.3.0; use a confirmed, versioned artifact for app adoption.

## Generic parameters

`Parameters` receives ordered app-defined groups and numeric fields. Applications own the specific schema in a reusable wrapper, including parameter IDs, labels, order, icons and units. The catalog's CabinetParameters is app code, not a library preset. Version 0.4.0 replaces the old values-record API and removes ParameterKey/parameterOrder. See the [API](docs/components.md#parameters).

## Optional contextual help

`InfoTooltip` supplies the shared info button and explanation on hover, keyboard focus or tap. Parameters use it for `reference` and `help`; errors remain inline. See [API](docs/components.md#contextual-help) and the Contextual help catalog page. Version 0.4.0 is under review; app adoption follows confirmation and a versioned release.

## Shared spacing and layout

```tsx
import {layout, gap, padding} from '@from-trees/ui/utilities';

<div {...stylex.props(layout.stack, gap.lg, padding.xl)}>
  <div {...stylex.props(layout.row, layout.wrap, gap.sm)}>…</div>
</div>
```

Apps should compose these shared classes instead of repeating spacing and flex definitions. See the Foundations catalog and [utility API](docs/components.md#stylex-utilities).

## Operation feedback and diagnostics

Use `Status` banners exclusively for live operation feedback, such as preparing an export, changes just saved, a partial upload or an immediate save failure. The operation owns the message. Clear or replace it on retry, resolution or context change. Never time out a failure.

Put every persistent or computed error, warning and informational finding in the nearest owning header with `DiagnosticIndicators`. This includes findings from live editing, restored conditions, polling results, stale data and threshold breaches. Never stack persistent banners in the body or repeat a finding in a banner and a disclosure. Keep routine facts, instructions, empty states and lifecycle labels in ordinary UI. Associate field validation with inputs. Preserve explicit confirmations, unavailable-page recovery and action gating. An occurrence can link to a relevant field, record or report.

- Give immediate feedback when an export just failed. Show a revision that remains ineligible for export in its header.
- A newly failed refresh can announce the event once. Stale retained data belongs in the header until recovery. Repeated polls update counts and details silently.

See the [feedback API](docs/components.md#operation-feedback-and-diagnostics) and [catalog examples](https://from-trees.github.io/design-system/#feedback).

## Conventions and review

More than two adjacent actions use ActionGroup/MenuButton. Prefer recognizable icons and concise labels. Parameters follow stable size/position ordering. Keep common controls visible and uncommon settings in named sections. Use contextual side panels/dialogs instead of distant page updates.

Build shared UI changes in this repository and explore their behavior in the catalog first. Obtain the user's confirmation before implementing adoption in any app. App adoption is a separate change and review; do not develop both stages in parallel. See [adoption](docs/adoption.md).

All changes require a PR with screenshots and behavior evidence where relevant. Main publishes the catalog automatically. Confirm the catalog behavior before adopting a shared change.

## Automatic UI releases

Every push to `main`, including the merge enabling this workflow, queues [Release UI package](.github/workflows/package.yml). The read-only verification job runs `npm ci` and `npm run check`. Pull requests run verification only. A separate job with package write access publishes the exact verified archive to GitHub Packages, downloads it again and checks SHA-512. The job summary records the source commit, package version, registry URL and integrity. A catalog deployment or verification artifact alone cannot establish a release.

Versions use DateVer with three numeric fields. The year comes first, followed by the month times 100 plus the day, then a daily sequence starting at 1. For example, two merges on December 24 produce `2026.1224.1` and `2026.1224.2`. The first merge on January 5 produces `2027.105.1`. This keeps calendar order without leading zeroes.

The date comes from the Git committer timestamp in UTC. Count first-parent commits on that date starting with the merge that enables releases. Feature branch commits do not add to the count. A retry keeps its original version even after midnight. Skipped builds or a push containing multiple main commits can leave gaps.

No manual version bumps are needed. The checked-in workspace versions and lockfile use `0.0.0-dev` for local development. After the frozen install, automation sets the root, UI and catalog versions and the catalog's UI dependency in the runner checkout. The catalog and package use the same calculation. PR builds exercise the calculation on the test merge commit. Only main can publish.

Retry a failed run on the same commit or dispatch the workflow on main. Matching registry bytes make a retry a verification-only operation. A different archive at the same version, a registry error or an attempted downgrade fails the run. Investigate any collision before merging a correction. Never replace a published version.

Look for the `verify` PR check in `Verify components`; `Publish catalog` publishes the catalog on matching path changes pushed to `main` or a manual run.

See [API](docs/components.md), [conventions](docs/conventions.md), [adoption](docs/adoption.md), and [roadmap](docs/roadmap.md).

### Standard admin tables (0.9.0 catalog review)

The Tables catalog page exercises `DataTable`: search/filter, sortable typed columns, one action column, keyboard navigation, numbered pagination and row-shaped Shimmer loading. A pure `@from-trees/ui/table-query` entry point provides the shared request/response types and strict parser for app-owned endpoints. Review [the behavior and API contract](docs/admin-tables.md) before adoption. Cabinitron integration remains a separate change after catalog confirmation.

### Grouped workspaces (0.10.0 catalog review)

The Workspace navigation example composes native `WorkspaceLayout`, `GroupedNavigation`, `Breadcrumbs`, DataTable and contextual overlays. Work, Customers, Libraries and Settings replace the flat tab strip in the exploration. Customers reflects the landed Cabinitron directory: lifecycle/archive visibility, multiple contacts and addresses, and links to exact saved documents, design projects and inquiries.

Open `#workspace-navigation` in the catalog, or `?example=workspace-navigation#workspace-navigation` for a full-size exploration. The example uses a business-scoped hash path so direct links survive refresh on GitHub Pages. Applications own their router and may use normal business-scoped path routes. This PR does not adopt the navigation in Cabinitron; behavior confirmation precedes a separate app review.

### Customer estimate choices (catalog review)

`DocumentSection` and `DocumentChoiceGroup` provide section tables, footers and native option selection. Open `#estimate-options` or `?example=estimate-options#estimate-options` to compare four sample designs, narrow an initial price range and save choices. See [the behavior and adoption contract](docs/estimate-options.md). Cabinitron adoption follows behavior confirmation in a separate review.


## Document email composer

`SendEmailDialog` provides fixed To/reply-to, editable optional Cc recipients, subject and introductory message, app-owned summaries/notices, pending protection and retryable errors. The catalog's **Send email** example switches between estimate, design-approval and invoice configurations and simulates success/failure without sending mail.

Applications supply a controlled `EmailDraft` and an asynchronous `onSend(draft)` callback. They own recipient authorization, document readiness, immutable queue payloads and idempotency keys. Normalize and validate recipients on the server as well. Retries must preserve their original envelope; edits after an ambiguous attempt require an explicit new delivery identity. Verification codes and automatic receipt recipients follow their own server-owned policies.
