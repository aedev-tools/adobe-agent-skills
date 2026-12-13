# After Effects Agent Skill for macOS

Control Adobe After Effects from a coding agent. Find layers, animate a selection, preview frames and generate localized versions using local ExtendScript. No extra AE panel is required.

```bash
npx skills add aedev-tools/adobe-agent-skills --skill after-effects
```

## What's new in 2.0

- [Layer batches](skills/after-effects/references/batch.md) validate a set of edits before applying them in one undo group.
- [Inspection](skills/after-effects/references/inspect.md) includes layer and property search, snapshot comparisons, preflight checks, frame previews and contact sheets.
- [Motion design](skills/after-effects/references/design.md) covers typography, layout, paths, controllers, colors and loops.
- [Production](skills/after-effects/references/production.md) covers template versions, RTL text, overflow, dependencies, render variants and MOGRT export.

Try “Preview a fade and 80 px upward entrance for every text layer in the active comp. Stagger by three frames. Show the count before applying.”

```bash
cd skills/after-effects
bash scripts/runner.sh scripts/batch-execute.jsx '{"target":{"type":"text"},"actions":[{"op":"animate-in","duration":0.6,"offsetY":80,"ease":"smooth"},{"op":"stagger","frames":3}],"dryRun":true}'
```

Remove `dryRun` to apply after review. One undo group covers the batch. A runtime failure may leave partial changes. Renders, exported files and cache purges can’t be undone with Cmd+Z.

[See ten live queries and their token counts](docs/benchmark.md) · [aedev.tools](https://aedev.tools)

![AE Skills Demo](assets/demo.gif)

## Example prompts

```
"Animate the table rows in one by one with a slide-up and fade, staggered 0.12s apart"
```

```
"Add a drop shadow to every text layer in this comp and set them all to multiply"
```

```
"Create a lower-third with a background bar, text, and a line accent — animate it sliding in from the left"
```

```
"Find all missing footage in this project and tell me which comps are affected"
```

```
"Precompose all the icon layers into a single comp and loop them"
```

```
"Add expression controls to this null so I can drive all the text colors from one place"
```

## Setup

1. **Install the skill:**

   ```bash
   npx skills add aedev-tools/adobe-agent-skills
   ```

2. **Enable scripting in After Effects:**

   Preferences > Scripting & Expressions > **"Allow Scripts to Write Files and Access Network"**

3. **Start prompting.** Open your AE project, open your coding agent, and describe what you want.

## Requirements

- Adobe After Effects (any recent version)
- macOS
- A coding agent that supports [Agent Skills](https://agentskills.io) (Claude Code, Cursor, etc.)

## What's inside

The skill includes domain knowledge and tooling across the full After Effects scripting API:

| Domain | Coverage |
|---|---|
| Layers | Create, delete, duplicate, reorder, parent, configure |
| Keyframes & Animation | Set keyframes, easing, interpolation, temporal/spatial control |
| Expressions | Write, link, and debug expressions |
| Effects | Add and configure effects by matchName |
| Compositions | Create, precompose, nest, configure |
| Assets & Footage | Import, replace, organize footage |
| Rendering | Render queue, output modules, export |
| Batch Operations | Bulk modifications across layers and comps |

**32 original built-in actions** that handle common tasks without generating code:

| Script | What it does |
|---|---|
| Trim Comp to Content | Fit comp duration to layer content |
| Null from Layers | Create controller nulls, auto-parent |
| Fit to Comp | Scale layers to fit/fill/stretch to comp |
| Label Layers | Batch-set label colors by type or name |
| Blend Mode Set | Set blend mode on selected layers |
| Split Layer | Split layers at the playhead |
| Layer Stagger | Stagger layers in time |
| Batch Rename | Bulk rename layers, comps, or items |
| Easing Presets | Apply smooth, snappy, or bounce easing |
| Smart Precompose | Precompose with auto-trimmed duration |
| True Comp Duplicator | Deep-clone comps with independent sub-comps |
| …and 21 more | Anchor points, expressions, fonts, rendering, cleanup, etc. |

## Small queries

From `skills/after-effects`, run just the query you need. The runner prints JSON to stdout. Each call has private temporary files. Exit 1 indicates failure. Exit 2 lists installed versions so you can put one full name in `~/.ae-assistant-config`.

```bash
# Find up to ten matching comps
bash scripts/runner.sh --background scripts/project-overview.jsx '{"mode":"search","type":"comp","nameContains":"Main","limit":10}'

# Read layer names and types without walking effects or expressions
bash scripts/runner.sh --background scripts/comp-detail.jsx '{"compact":true,"limit":10}'
```

Pass `nextOffset` as `offset` for another page. Existing calls without these options still return full detail. For custom scripts, use [readArgs and writeResult](skills/after-effects/references/custom-jsx.md) instead of fixed temporary paths.

Run `node --test tests/queries.test.js` for simulated project tests. On a Mac with AE configured, `bash tests/live.sh` checks concurrent reads and errors.

## Feedback & Issues

Found a bug? Have a feature request or idea?
[Open an issue](https://github.com/aedev-tools/adobe-agent-skills/issues) — let's build this together.

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=aedev-tools/adobe-agent-skills&type=date&legend=top-left)](https://www.star-history.com/)

## License

Apache 2.0 — see [LICENSE](LICENSE) for details.

---

**Made by [aedev.tools](https://aedev.tools)**
