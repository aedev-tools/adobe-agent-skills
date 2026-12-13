# Motion design

Run one script from the skill directory. Use the active comp or pass `compId`. Layer tools use the selection or explicit unique `layerNames`. Supply names if another operation may change the selection. Add `"dryRun":true` to validate and count edits. A host error during application can leave partial changes in one undo group.

```bash
bash scripts/runner.sh scripts/grid-layout.jsx '{"layerNames":["A","B","C","D"],"columns":2}'
```

| Script | Example arguments | Behavior |
|---|---|---|
| text-animator | `{"unit":"words","duration":0.6}` | Reveal characters, words or lines. Start at each text layer’s in-point or set `start` in comp seconds. |
| align-distribute | `{"mode":"center-x"}` | Center visible bounds at the playhead. Use center, center-x, center-y, distribute-x or distribute-y. Distribution spaces centers and keeps endpoints. |
| grid-layout | `{"columns":3}` | Place visible centers in equal cells in target order. Both layout tools need unparented 2D layers with static position. |
| responsive-layout | `{"width":1080,"height":1920,"mode":"fill"}` | Create a new comp nesting the full source. Default fit leaves margins, fill crops. This scales the frame as a unit. |
| auto-background | `{"padding":20,"color":"#202030"}` | Add a shape behind each 2D text layer. Expressions follow text bounds. |
| motion-path | `{"points":[[0,0],[100,50],[200,0]],"start":0,"duration":1}` | Set evenly timed position keys on unparented 2D layers. Default start is the playhead. Requires static position. |
| controller-builder | `{"property":"opacity","name":"Global Fade"}` | Link a null slider to opacity or scale (percent multiplier) or rotation (offset). Use `{"property":"color","color":"#3355aa"}` for a shared text and shape fill override. |
| color-replace | `{"from":"#fff","to":"#ffeedd","dryRun":true}` | Replace static text fills and strokes, shape and effect colors. Optional tolerance from 0 to 255 per channel. Mixed text colors are skipped on hosts with character ranges. |
| loop-builder | `{"property":"position","type":"pingpong"}` | Add loopOut to position, scale, rotation or opacity with two or more keys. Types are cycle, pingpong, offset and continue. Match endpoints for a seamless cycle. |

For project-wide color replacement, omit comp and layer targets and add `"scope":"project","dryRun":true`. Review planned writes and skipped locked layers. Ask before replacing. Apply with the same colors and scope, `"confirmProject":true` and `"dryRun":false`.
