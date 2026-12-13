// batch-rename.jsx — Rename layers, comps, or project items in bulk
// Args: {
//   "dryRun": true,         — preview only (default false)
//   "selectedOnly": true,   — fail if no layers selected (default false)
//   "target": "layers",     — "layers" (selected or all in active comp), "comps", "items"
//   "mode": "find-replace", — "find-replace", "prefix", "suffix", "sequence", "trim"
//   "find": "old text",     — for find-replace mode
//   "replace": "new text",  — for find-replace mode
//   "prefix": "BG_",        — for prefix mode
//   "suffix": "_v2",        — for suffix mode
//   "base": "Layer",        — for sequence mode (e.g., "Layer 1", "Layer 2")
//   "start": 1,             — for sequence mode, starting number
//   "trimStart": 0,         — for trim mode, characters to remove from start
//   "trimEnd": 0            — for trim mode, characters to remove from end
// }

#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    app.beginUndoGroup("AE Assistant: Batch Rename");
    try {
        var args = readArgs();
        if (args.dryRun !== undefined && typeof args.dryRun !== "boolean") {
            writeResult({error: "dryRun must be a boolean"});
            return;
        }
        var dryRun = args.dryRun === true;
        var target = args.target || "layers";
        var mode = args.mode || "find-replace";

        var sequence = args.start === undefined ? 1 : args.start;
        if (mode === "sequence" && (typeof sequence !== "number" || sequence % 1 !== 0)) {
            writeResult({error: "start must be an integer"});
            return;
        }
        var renamedCount = 0;
        var renamed = [];

        function applyRename(oldName) {
            var newName = oldName;

            if (mode === "find-replace") {
                if (!args.find) return oldName;
                // Replace all occurrences
                newName = oldName.split(args.find).join(args.replace || "");
            } else if (mode === "prefix") {
                newName = (args.prefix || "") + oldName;
            } else if (mode === "suffix") {
                newName = oldName + (args.suffix || "");
            } else if (mode === "trim") {
                var trimS = args.trimStart || 0;
                var trimE = args.trimEnd || 0;
                var endIdx = oldName.length - trimE;
                if (endIdx < trimS) endIdx = trimS;
                newName = oldName.substring(trimS, endIdx);
            }
            // sequence mode is handled separately

            return newName;
        }

        function renameItem(obj, compName) {
            var oldName = obj.name;
            var newName;

            if (mode === "sequence") {
                var base = args.base || "Item";
                newName = base + " " + String(sequence++);
            } else {
                newName = applyRename(oldName);
            }

            if (newName !== oldName) {
                if (!dryRun) {
                    var locked = compName !== undefined && obj.locked;
                    try {
                        if (locked) obj.locked = false;
                        obj.name = newName;
                    } finally {
                        if (locked) obj.locked = true;
                    }
                }
                renamedCount++;
                if (renamed.length < 50) {
                    var entry = { old: oldName, new: newName };
                    if (compName) entry.comp = compName;
                    renamed.push(entry);
                }
            }
        }

        if (target === "layers") {
            var comp = app.project.activeItem;
            if (!comp || !(comp instanceof CompItem)) {
                writeResult({ error: "No active composition" });
                return;
            }

            var layers = args.selectedOnly ? comp.selectedLayers : getSelectedOrAllLayers(comp);
            if (args.selectedOnly && !layers.length) {
                writeResult({error: "Select at least one layer"});
                return;
            }
            for (var i = 0; i < layers.length; i++) {
                renameItem(layers[i], comp.name);
            }
        } else if (target === "comps") {
            // Rename all comps or selected comps
            var sel = app.project.selection;
            if (sel.length > 0) {
                for (var c = 0; c < sel.length; c++) {
                    if (sel[c] instanceof CompItem) {
                        renameItem(sel[c]);
                    }
                }
            } else {
                for (var ci = 1; ci <= app.project.numItems; ci++) {
                    var cItem = app.project.item(ci);
                    if (cItem instanceof CompItem) {
                        renameItem(cItem);
                    }
                }
            }
        } else if (target === "items") {
            // Rename selected project items
            var items = app.project.selection;
            for (var pi = 0; pi < items.length; pi++) {
                renameItem(items[pi]);
            }
        }

        writeResult({
            success: true,
            dryRun: dryRun,
            message: (dryRun ? "Would rename " : "Renamed ") + renamedCount + " items",
            count: renamedCount,
            renamed: renamed
        });
    } catch (e) {
        try { writeResult({ error: e.toString(), line: e.line, fileName: e.fileName }); }
        catch (e2) { writeError(e.toString(), "line:" + e.line); }
    } finally {
        app.endUndoGroup();
    }
})();
