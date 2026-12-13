# Layer batches

Use one call for related edits. Preview the same JSON with `"dryRun":true` first.

```bash
bash scripts/runner.sh scripts/batch-execute.jsx '{"target":{"type":"text"},"actions":[{"op":"animate-in","duration":0.6,"offsetY":80,"opacity":[0,100],"ease":"smooth"},{"op":"stagger","frames":3}],"dryRun":true}'
```

Omit `target` for selected layers. Otherwise choose one selector, e.g. `{"type":"text"}`, `{"names":["Title"]}`, `{"indices":[1,3]}`, `{"selected":true}` or `{"all":true}`. Names must be unique. Indices start at 1 and change on reorder. Use the active comp or pass `compId` or a unique `compName` at the top level. The engine skips locked layers and processes editable layers in timeline order.

| Action JSON | Standalone script |
| --- | --- |
| `{"op":"transform","values":{"position":[640,360],"rotation":15,"scale":[75,75]}}` | `batch-transform.jsx` |
| `{"op":"keyframes","property":"opacity","keys":[[0,0],[0.5,100]],"ease":"smooth"}` | `batch-keyframes.jsx` |
| `{"op":"effects","effects":[{"matchName":"ADBE Slider Control","params":{"ADBE Slider Control-0001":42}}]}` | `batch-effects.jsx` |
| `{"op":"animate-in-out","offsetY":60,"duration":0.4}` | `animate-in-out.jsx` |
| `{"op":"stagger","frames":3}` | `stagger.jsx` |

For a standalone script, remove `op` and pass the remaining fields alongside `target` and `dryRun`.

- Transforms and keys support position, anchorPoint, scale, rotation (Z) and opacity. Use XY for 2D, XYZ for 3D. Key times are strictly increasing comp seconds. Ease defaults to linear for keys and smooth for transitions.
- `animate-in`, `animate-out` and `animate-in-out` use layer in/out points. Duration defaults to 0.5 seconds per side. Offsets X/Y are pixel displacements from the resting position. Opacity runs between zero and the current value. Supply `opacity:[outside,inside]` or `false` for motion only.
- Write each transform once per batch. Existing keys, active expressions and separated Position block writes. Put stagger last. It shifts each layer and its animation by its editable rank times the signed frame step, starting at zero.
- Effects accept numeric or vector parameters. Add a matching 1-based `index` to update an existing effect. New effects expose parameter names only after creation. Preview checks availability and value shape. If assigning a new effect's parameters fails, the engine attempts to remove that effect.
- Results count completed layers in `modified`, locked layers in `skipped` and planned edits in `wouldModify` for previews. Validation failures leave the project untouched. A runtime failure stops the batch. With `partial:true`, inspect the failing layer and earlier changes or undo the group before retrying.
