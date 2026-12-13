# Custom actions

Adapt the target check for project-level tasks. Keep the includes, function scope and error handling.

```jsx
#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    app.beginUndoGroup("AE Assistant: <action description>");
    try {
        var args = readArgs();
        var comp = getActiveComp();
        if (!comp) return;

        // ... action code ...

        writeResult({ success: true, message: "<what was done>" });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch(e2) { writeError(e.toString(), "line:" + e.line); }
    } finally {
        app.endUndoGroup();
    }
})();
```

#### utils.jsx helpers available for generated scripts

| Function | Purpose |
|----------|---------|
| `writeResult(obj)` | Write JSON result to the runner |
| `writeError(msg, detail)` | Last-resort error capture when JSON.stringify fails |
| `readArgs()` | Read args from the runner |
| `getLayerType(layer)` | Returns type string: "shape", "text", "null", "precomp", etc. |
| `getBlendModeName(mode)` | BlendingMode enum → string name |
| `getActiveComp()` | Returns active comp or writes error and returns null |
| `getSelectedOrAllLayers(comp)` | Selected layers array, or all layers if none selected |
| `hexToRGB(hex)` | `"#ff0000"` → `[1, 0, 0]` |
| `getCompByName(name)` | Find comp in project items by name |
| `walkProperties(group, leafFn, path)` | Recursive property tree walker — calls `leafFn(prop, path)` on leaves |
| `bubbleSort(arr, compareFn)` | ES3-compatible in-place sort |
| `framesToSeconds(frames, comp)` | Frame count → seconds via `comp.frameDuration` |
| `appendLog(message)` | Append to `~/.ae-assistant-extendscript.log` |
