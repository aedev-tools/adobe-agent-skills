---
name: after-effects
description: >
  Automate Adobe After Effects via ExtendScript. Use when the user asks to
  create, modify, or query anything in an After Effects project — layers,
  keyframes, expressions, effects, compositions, assets, rendering, batch
  operations. Generate JSX or run local scripts on Windows and macOS.
metadata:
  author: aedev-tools
  version: "2.0.2"
---

# After Effects

Enable “Allow Scripts to Write Files and Access Network” in AE Preferences > Scripting & Expressions. Run commands from the directory containing this file. Use the script that answers the request directly. Read JSON from stdout once. Skip project discovery for self-contained actions, code questions and known targets.

## Choose a query

Use `node scripts/runner.mjs NAME 'JSON'` on Windows or macOS (Node 22+). Omit JSON or pass `"@args.json"` for a UTF-8 file. Translate Bash examples below and in references to that command on Windows. Mac without Node can use `bash scripts/runner.sh --background scripts/NAME.jsx 'JSON'`. Start with one query.

| Need | Script and arguments |
| --- | --- |
| Playhead, active comp, selection | `active-state` with `{"limit":10}` caps each selection list and reports totals |
| Find project items | `project-overview` with `{"mode":"search","type":"comp","nameContains":"Main","limit":10}`. Both filters optional. Types are comp, folder, footage. |
| Layer names and types | `comp-detail` with `{"compact":true,"limit":25}`. Add `compName` for a named comp. |
| Timing, effects, expression counts | `comp-detail` with `{"offset":0,"limit":5}` |
| Properties and keys | `layer-detail` with `{"layerNames":["Logo"]}` or omit for selection. For values and key counts only, add `"transformOnly":["ADBE Opacity"],"includeKeys":false`. |
| Structure or folder contents | `project-overview` for summary or `{"mode":"folder","folderName":"Images"}`. Reserve full mode for exhaustive requests. |
| Diagnostics | `expression-errors` (optional `compName`), `font-inventory`, or `project-audit` with e.g. `{"checks":["missing"]}` |

For search and comp pages, pass a non-null `nextOffset` back as `offset` with the same filters. Stop when answered. A sample is not the entire selection. For duplicate comp names, pass the search result ID as `compId` to comp-detail or layer-detail. Verify edit targets separately. Refresh targets after edits or user changes.

## Shortcuts

- [Inspection](references/inspect.md) — find-layers, property-search, project-diff, preflight. Use preview-frame or contact-sheet for visual checks. Open the returned PNG.
- [Batch](references/batch.md) — batch-execute combines transforms, keys, effects, animate-in/out and stagger in one undo group. Start with dryRun and a narrow target. Never replay partial work.
- [Design](references/design.md) — text-animator, align-distribute, grid-layout, responsive-layout, auto-background, motion-path, controller-builder, color-replace, loop-builder.
- [Production](references/production.md) — template-fill, localization, text-overflow, asset-dependency-map, render-variations, mogrt-builder. Review variants before queueing. Ask before saves and exports.

## Actions

Prefer an existing script. Check its argument comments or the relevant section of [action examples](references/actions.md). Do not load scripting rules for built-ins.

- Layers: batch-rename, select-layers, label-layers, layer-sort, layer-stagger, split-layer, null-from-layers, anchor-point-mover, fit-to-comp, blend-mode-set, explode-shape-layer.
- Animation: easing-presets, copy-ease, reverse-keyframes, randomize-properties, batch-expression, expression-replace.
- Comps: smart-precompose, un-precompose, true-comp-duplicator, batch-comp-settings, trim-comp-to-content, comp-from-csv.
- Project: organize-project, project-cleanup, relink-footage, incremental-save, render-queue-batch, purge-cache, font-replace, text-export-import, srt-import.

Run reads and requested additive edits directly. Show the proposed command or custom code and ask before deletion, replacement, removing keys or expressions, cleanup, purging, rendering, splitting, un-precomposing, deep duplication, CSV generation or unexpected changes. Check scope first. Some scripts target everything when selection is empty.

Preview batch-rename, font-replace, expression-replace, relink-footage, project-cleanup and purge-cache with `dryRun:true` first. Review counts and samples before applying. For example, preview a selection-only rename in one call:

```bash
bash scripts/runner.sh scripts/batch-rename.jsx '{"selectedOnly":true,"mode":"prefix","prefix":"BG_","dryRun":true}'
```

## Custom JSX

Use [the template](references/custom-jsx.md) for unsupported tasks. Write a uniquely named JSX file beside the scripts using the file editor. Keep relative includes. Run with the same runner. Batch related edits in one undo group, validate targets before mutation and return counts or a small sample via writeResult. Use ES3, var, matchNames, 1-based item/layer access and 0-based selection arrays.

Consult only the relevant section of [fundamentals](rules/extendscript-fundamentals.md), [layers](rules/layer-manipulation.md), [keyframes](rules/keyframes-animation.md), [expressions](rules/expressions.md), [comps](rules/composition-management.md), [effects](rules/effects.md), [footage](rules/assets-footage.md), [rendering](rules/rendering.md), [batch operations](rules/batch-operations.md) or [API versions](references/ae-api-versions.md).

## Recovery

Exit 2 lists installations. Ask which to use. Set AE_EXECUTABLE to AfterFX.exe on Windows or save the Mac app name in `~/.ae-assistant-config`. On failure inspect the error and AE scripting permissions. After a timeout or partial edit, check state before retrying. Never replay a mutation blindly. The Bash runner logs script names and status in `~/.ae-assistant-log`.
