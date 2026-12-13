# Production

Use `bash scripts/runner.sh scripts/NAME.jsx 'JSON'`. Pass `compId`, a unique `compName`, or use the active comp. Start writes with `"dryRun":true`. After reviewing scope, repeat without that field to apply. Get approval before media changes, queueing, rendering, saving or exporting.

## Versions

Each row creates one duplicate with a new, unique name. Use unique, unlocked top-level layer names. Nested comps stay shared. Source text must be static. A media value is a project footage ID from project-overview search. Replacement affects only that layer on the duplicate.

- **template-fill** — `{"name":"Offer A","text":{"Headline":"New offer"},"media":{"Logo":17},"dryRun":true}`
- **localization** — `{"variants":[{"name":"HE","locale":"he","text":{"Title":"שלום"}},{"name":"EN","locale":"en","text":{"Title":"Hello"}}],"dryRun":true}`. Supply translations. Hebrew, Arabic, Persian and Urdu use RTL, other locales LTR. Override with `"direction":"rtl"` or `"ltr"`. Direction applies to all paragraphs in each edited layer on AE 24+. Check font coverage and alignment visually.
- **render-variations** — `{"variants":[{"name":"Spot A","text":{"Title":"Sale"},"output":"/Users/shared/renders/spot-a.mov"}],"dryRun":true}`. To queue the current comp without copying it, use `{"existing":true,"output":"/Users/shared/renders/current.mp4"}`. Use new absolute output paths in existing folders. Set optional top-level `renderTemplate` and `outputModule` to installed template names matching the file type. Dry run checks paths and slots. AE checks templates at queue time. Use one single-file output module with a matching filename extension. Verify the returned paths and byte counts after rendering. Defaults to queue only. Explicit `"render":true` starts rendering and requires all other queue items disabled. Prefer queue only for long renders. A runner timeout may leave AE working.

All three scripts accept either a single row or a `variants` array. On error check created comp IDs and queue state before retrying. Results include up to 25 created comps.

## Read-only checks

- **text-overflow** — `{"maxWidth":640,"maxHeight":180,"limit":20}` checks text bounds in unscaled layer pixels at the playhead. Without limits, checks paragraph box overflow only (AE 24.6+). `unsupportedBoxes` counts boxes lacking the native check.
- **asset-dependency-map** — `{"itemId":17,"limit":50}` lists direct consumers (depth 1) and their parents, each once at minimum depth. Defaults to the active footage or comp. Follows source links only.

## MOGRT

1. Preview **mogrt-builder** with `{"name":"Promo","controls":[{"layer":"Title","label":"Headline"},{"layer":"Logo","media":true,"label":"Replace logo"},{"layer":"Panel","path":["ADBE Transform Group","ADBE Opacity"],"label":"Panel opacity"}],"dryRun":true}`. The default control exposes Source Text. The scan checks reachable comps for missing footage, WebP, and expression errors in indexed and named groups. Review renderers, expressions and media compatibility in AE too.
2. Apply once. Inspect returned control names and order in Essential Graphics. Arrange groups manually. Save the approved AEP separately.
3. Export using the same comp with only `{"outputFolder":"/Users/shared/templates"}`. Requires a clean saved project, existing folder and unused filename. The script verifies the file size. Test controls and media replacement in Premiere before delivery.
