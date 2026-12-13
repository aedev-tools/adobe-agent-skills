// active-state.jsx — Returns current AE working state
// Optional: limit caps each list and includes selection totals for the active comp.

#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    var args = readArgs();
    var limit = args.limit === undefined ? Infinity : args.limit;
    if (args.limit !== undefined && !validPage(0, limit)) return;
    var result = {
        aeVersion: app.version,
        activeComp: null,
        selectedLayers: [],
        selectedProperties: [],
        currentTime: null,
        workAreaStart: null,
        workAreaEnd: null
    };

    var comp = app.project.activeItem;
    if (comp && comp instanceof CompItem) {
        result.activeComp = {
            name: comp.name,
            duration: comp.duration,
            fps: comp.frameRate,
            width: comp.width,
            height: comp.height,
            numLayers: comp.numLayers
        };
        result.currentTime = comp.time;
        result.workAreaStart = comp.workAreaStart;
        result.workAreaEnd = comp.workAreaStart + comp.workAreaDuration;

        var sel = comp.selectedLayers;
        for (var i = 0; i < Math.min(limit, sel.length); i++) {
            result.selectedLayers.push({
                index: sel[i].index,
                name: sel[i].name,
                type: getLayerType(sel[i])
            });
        }

        var selProps = comp.selectedProperties;
        if (args.limit !== undefined) {
            result.selectedLayerCount = sel.length;
            result.selectedPropertyCount = selProps.length;
        }
        for (var j = 0; j < Math.min(limit, selProps.length); j++) {
            result.selectedProperties.push({
                name: selProps[j].name,
                matchName: selProps[j].matchName
            });
        }
    }

    writeResult(result);
})();
