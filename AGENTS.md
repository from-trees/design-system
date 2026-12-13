# From Trees design-system instructions

- Use native React and StyleX sources for our shared stack; do not introduce authored CSS files or a precompiled library CSS import.
- Build shared components, tokens, utilities and behavior in the design system and catalog first. Obtain the user's confirmation of the catalog behavior before implementing app adoption. Keep design-system changes and app adoption in separate changes and reviews; do not work on them in parallel. Passing tests alone is not confirmation.
- Existing confirmed components may be adopted without reopening design exploration. New reusable changes discovered during integration return here for catalog review first.
- Apps own business data, authorization, geometry, persistence and navigation.
- Create a GitHub PR for every completed change. Do not self-approve or merge. Main publishes the catalog automatically.
- Run checks appropriate to code changes. Documentation-only changes do not require the component test suite or builds.

- Keep Parameters generic: applications define their schemas, grouping, order, labels, units and bounds in specific reusable app components. Do not add domain parameter presets or canonical parameter keys to the shared UI package.

- Before introducing or changing UI, developers and coding agents must inspect the existing components, catalog and [Panel Composition and Action Hierarchy](docs/conventions.md#panel-composition-and-action-hierarchy). Reuse established layouts and controls. Preserve panel anatomy and action hierarchy, group secondary workflow actions behind familiar disclosures and avoid redundant controls. Explore new interactions in the catalog before application integration. Verify desktop, mobile, touch, keyboard, focus and accessible names. Explain any intentional departure and its rationale in the review.
