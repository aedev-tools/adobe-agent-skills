# Inspect one composition

Run from the skill directory. Use the active comp or pass a numeric `compId`. For a named comp, use a unique `compName`. Page results with `offset` and `limit` (default 20) until `nextOffset` is null.

```bash
bash scripts/runner.sh --background scripts/find-layers.jsx '{"type":"text","nameContains":"title","limit":5}'
bash scripts/runner.sh --background scripts/property-search.jsx '{"layerName":"Title","query":"Opacity","animated":true}'
bash scripts/runner.sh --background scripts/contact-sheet.jsx '{"count":6,"time":0,"end":2,"maxWidth":320}'
```

- **find-layers** accepts type, nameContains, layerName, layerId, selectedOnly, enabled, locked, effect, hasExpression and expression (substring). Results include IDs on AE 22+. The offset counts layers scanned.
- **property-search** accepts the same layer filters. Query matches property name or matchName. The offset counts matches. Scans indexed groups and common named groups such as transforms and text.
- **preflight** scans nested comps once for missing footage, expression errors, empty comps and short work areas. Set expressions to false for a faster pass. Review output modules and fonts separately.
- **project-diff** captures a project baseline or just one comp if specified. Pass `{"baseline":"TOKEN"}` with the same scope to list changes. Add `"advance":true` to replace the baseline. Snapshots live in the macOS temporary directory. Tracks names, structure, timing, layer switches, effect counts, key counts and samples of position, scale, Z rotation and opacity at time zero. Changes to text content, individual effects or other frames may be invisible. Rebaseline after switching projects.
- **preview-frame** samples the playhead or `time` in seconds. **contact-sheet** samples 1–16 frames in chronological order, left to right, from time (default 0) to end (exclusive, default comp duration). Returns a temporary PNG path and sample times. maxWidth applies per tile. AE renders full frames before local downscaling. Uses the unofficial AE saveFrameToPng method, tested on AE 26.5.3.
