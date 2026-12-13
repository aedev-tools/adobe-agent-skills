# Action examples

Run one example at a time from the skill directory. Review previews before applying changes.

**True Comp Duplicator** — deep-clone a comp with independent sub-comps (confirm before running):
```bash
bash scripts/runner.sh scripts/true-comp-duplicator.jsx '{"compName": "Main Comp", "suffix": " COPY"}'
```

**Font Replace** — find and replace fonts across the project. Always dryRun first:
```bash
bash scripts/runner.sh scripts/font-replace.jsx '{"find": "Helvetica", "replace": "Inter-Regular", "dryRun": true}'
bash scripts/runner.sh scripts/font-replace.jsx '{"find": "Helvetica", "replace": "Inter-Regular"}'
```

**Project Cleanup** — remove unused footage, consolidate duplicate solids, remove empty folders. Always dryRun first:
```bash
bash scripts/runner.sh scripts/project-cleanup.jsx '{"dryRun": true}'
bash scripts/runner.sh scripts/project-cleanup.jsx
```

**Batch Rename** — add `"dryRun":true` to preview up to 50 names. For layers, use `"selectedOnly":true` to fail on empty selection. Otherwise an empty selection targets all layers or all comps.
```bash
bash scripts/runner.sh scripts/batch-rename.jsx '{"target": "layers", "mode": "find-replace", "find": "Layer", "replace": "Element"}'
bash scripts/runner.sh scripts/batch-rename.jsx '{"target": "layers", "mode": "prefix", "prefix": "BG_"}'
bash scripts/runner.sh scripts/batch-rename.jsx '{"target": "layers", "mode": "sequence", "base": "Card", "start": 1}'
```

**Layer Stagger** — offset selected layers in time for cascade animations:
```bash
bash scripts/runner.sh scripts/layer-stagger.jsx '{"offset": 0.1, "unit": "seconds", "direction": "forward"}'
bash scripts/runner.sh scripts/layer-stagger.jsx '{"offset": 2, "unit": "frames"}'
```

**Expression Replace** — find/replace text in expressions project-wide. Always dryRun first:
```bash
bash scripts/runner.sh scripts/expression-replace.jsx '{"find": "comp(\"Old\")", "replace": "comp(\"New\")", "dryRun": true}'
bash scripts/runner.sh scripts/expression-replace.jsx '{"find": "comp(\"Old\")", "replace": "comp(\"New\")"}'
```

**Organize Project** — auto-sort project panel items into folders by type:
```bash
bash scripts/runner.sh scripts/organize-project.jsx '{"structure": "by-type"}'
bash scripts/runner.sh scripts/organize-project.jsx '{"structure": "by-extension"}'
```

**Batch Comp Settings** — change fps, resolution, duration across multiple comps:
```bash
bash scripts/runner.sh scripts/batch-comp-settings.jsx '{"scope": "all", "fps": 25}'
bash scripts/runner.sh scripts/batch-comp-settings.jsx '{"compNames": ["Comp 1", "Comp 2"], "width": 3840, "height": 2160}'
bash scripts/runner.sh scripts/batch-comp-settings.jsx '{"scope": "nested", "fps": 30, "duration": 10}'
```

**Easing Presets** — apply professional easing or bounce/elastic expressions:
```bash
bash scripts/runner.sh scripts/easing-presets.jsx '{"preset": "smooth"}'
bash scripts/runner.sh scripts/easing-presets.jsx '{"preset": "snappy"}'
bash scripts/runner.sh scripts/easing-presets.jsx '{"preset": "bounce"}'
```

**Anchor Point Mover** — reposition anchor point with visual position compensation:
```bash
bash scripts/runner.sh scripts/anchor-point-mover.jsx '{"position": "center"}'
bash scripts/runner.sh scripts/anchor-point-mover.jsx '{"position": "bottom-left"}'
```

**Reverse Keyframes** — reverse animation on selected properties:
```bash
bash scripts/runner.sh scripts/reverse-keyframes.jsx
```

**Select Layers** — select layers by type, label, attribute, or name:
```bash
bash scripts/runner.sh scripts/select-layers.jsx '{"type": "text"}'
bash scripts/runner.sh scripts/select-layers.jsx '{"hasExpressions": true}'
bash scripts/runner.sh scripts/select-layers.jsx '{"nameContains": "BG"}'
```

**Layer Sort** — reorder layers in timeline by name, position, in-point, type, or label:
```bash
bash scripts/runner.sh scripts/layer-sort.jsx '{"sortBy": "name", "order": "ascending"}'
bash scripts/runner.sh scripts/layer-sort.jsx '{"sortBy": "position-y"}'
```

**Smart Precompose** — precompose with auto-trimmed duration:
```bash
bash scripts/runner.sh scripts/smart-precompose.jsx '{"name": "My Precomp", "trimToContent": true}'
```

**Copy Ease** — copy easing from one keyframe and paste to others:
```bash
bash scripts/runner.sh scripts/copy-ease.jsx '{"mode": "both"}'
bash scripts/runner.sh scripts/copy-ease.jsx '{"sourceLayer": "Logo", "sourceProperty": "Position", "sourceKeyIndex": 2}'
```

**Relink Footage** — batch-relink missing footage from search directories. Always dryRun first:
```bash
bash scripts/runner.sh scripts/relink-footage.jsx '{"searchPaths": ["/Volumes/Projects/footage"], "dryRun": true}'
bash scripts/runner.sh scripts/relink-footage.jsx '{"searchPaths": ["/Volumes/Projects/footage"]}'
```

**SRT Import** — create timed subtitle text layers from an SRT file:
```bash
bash scripts/runner.sh scripts/srt-import.jsx '{"srtPath": "/path/to/subs.srt", "fontSize": 48}'
```

**Text Export/Import** — export all text to CSV, edit externally, reimport:
```bash
bash scripts/runner.sh scripts/text-export-import.jsx '{"mode": "export", "csvPath": "/tmp/text.csv"}'
bash scripts/runner.sh scripts/text-export-import.jsx '{"mode": "import", "csvPath": "/tmp/text.csv"}'
```

**Batch Expression** — apply, remove, enable, or disable expressions in bulk:
```bash
bash scripts/runner.sh scripts/batch-expression.jsx '{"property": "ADBE Opacity", "expression": "wiggle(2, 10)", "mode": "apply"}'
bash scripts/runner.sh scripts/batch-expression.jsx '{"mode": "remove"}'
bash scripts/runner.sh scripts/batch-expression.jsx '{"mode": "disable"}'
```

**Randomize Properties** — apply random values to transform properties:
```bash
bash scripts/runner.sh scripts/randomize-properties.jsx '{"property": "rotation", "min": -15, "max": 15}'
bash scripts/runner.sh scripts/randomize-properties.jsx '{"property": "position", "minX": 0, "maxX": 1920, "minY": 0, "maxY": 1080}'
```

**Un-PreCompose** — extract layers from a precomp back into parent (confirm before running):
```bash
bash scripts/runner.sh scripts/un-precompose.jsx '{"precompLayerName": "Precomp 1"}'
```

**Comp from CSV** — generate comp variations from spreadsheet data (confirm before running):
```bash
bash scripts/runner.sh scripts/comp-from-csv.jsx '{"templateComp": "Lower Third", "csvPath": "/path/data.csv"}'
```

**Render Queue Batch** — add multiple comps to render queue (confirm before running):
```bash
bash scripts/runner.sh scripts/render-queue-batch.jsx '{"compNames": ["Final_16x9", "Final_9x16"], "outputPath": "~/Desktop/renders/"}'
bash scripts/runner.sh scripts/render-queue-batch.jsx '{"scope": "folder", "folderName": "Finals"}'
```

**Explode Shape Layer** — split shape groups into individual layers:
```bash
bash scripts/runner.sh scripts/explode-shape-layer.jsx '{"layerName": "AI Import"}'
```

**Incremental Save** — save project with auto-incrementing version number:
```bash
bash scripts/runner.sh scripts/incremental-save.jsx '{"comment": "before revisions"}'
```

**Purge Cache** — clear memory caches, disk cache, and free resources. dryRun to check size first:
```bash
bash scripts/runner.sh scripts/purge-cache.jsx '{"dryRun": true}'
bash scripts/runner.sh scripts/purge-cache.jsx
bash scripts/runner.sh scripts/purge-cache.jsx '{"memory": true, "disk": false}'
```

**Trim Comp to Content** — trim/extend comp duration to exactly fit layer content:
```bash
bash scripts/runner.sh scripts/trim-comp-to-content.jsx
bash scripts/runner.sh scripts/trim-comp-to-content.jsx '{"padding": 0.5}'
bash scripts/runner.sh scripts/trim-comp-to-content.jsx '{"recursive": true}'
```

**Null from Layers** — create a null at each selected layer's position, auto-parent:
```bash
bash scripts/runner.sh scripts/null-from-layers.jsx
bash scripts/runner.sh scripts/null-from-layers.jsx '{"naming": "custom", "prefix": "Driver"}'
bash scripts/runner.sh scripts/null-from-layers.jsx '{"position": "comp-center"}'
```

**Fit to Comp** — scale selected layers to fit/fill comp dimensions:
```bash
bash scripts/runner.sh scripts/fit-to-comp.jsx '{"mode": "fit"}'
bash scripts/runner.sh scripts/fit-to-comp.jsx '{"mode": "fill"}'
bash scripts/runner.sh scripts/fit-to-comp.jsx '{"mode": "stretch"}'
```

**Label Layers** — batch-set label colors on layers by type, name, or selection:
```bash
bash scripts/runner.sh scripts/label-layers.jsx '{"label": 3, "target": "selected"}'
bash scripts/runner.sh scripts/label-layers.jsx '{"label": 1, "target": "text"}'
bash scripts/runner.sh scripts/label-layers.jsx '{"label": 5, "target": "all", "nameContains": "BG"}'
```

**Blend Mode Set** — set blending mode on selected layers:
```bash
bash scripts/runner.sh scripts/blend-mode-set.jsx '{"mode": "SCREEN"}'
bash scripts/runner.sh scripts/blend-mode-set.jsx '{"mode": "MULTIPLY"}'
bash scripts/runner.sh scripts/blend-mode-set.jsx '{"mode": "ADD"}'
```

**Split Layer** — split selected layers at CTI (confirm before running — modifies layer timing):
```bash
bash scripts/runner.sh scripts/split-layer.jsx
bash scripts/runner.sh scripts/split-layer.jsx '{"time": 2.5}'
```
