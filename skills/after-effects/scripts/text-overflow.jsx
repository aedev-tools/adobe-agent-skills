// Current frame, layer-space pixel limits. No changes to the project.
#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/production.jsx"

(function () {
    try {
        var args = readArgs(), comp = productionComp(args);
        if (!comp) return;
        var limit = args.limit === undefined ? 25 : args.limit;
        if (!validPage(0, limit)) return;
        function dimension(d) {
            if (d !== undefined && !(typeof d === "number" && d > 0)) throw Error("Use positive pixel limits");
        }
        dimension(args.maxWidth);
        dimension(args.maxHeight);
        var issues = [], count = 0, checked = 0, unsupported = 0, time = comp.time;
        for (var i = 1; i <= comp.numLayers; i++) {
            var layer = comp.layer(i);
            if (!(layer instanceof TextLayer)) continue;
            var doc = productionText(layer).value;
            var overflow = doc.boxText && doc.boxOverflow;
            if (doc.boxText && overflow === undefined) unsupported++;
            if (!args.maxWidth && !args.maxHeight && (!doc.boxText || overflow === undefined)) continue;
            checked++;
            var rect = layer.sourceRectAtTime(time, false);
            if (overflow || rect.width > args.maxWidth || rect.height > args.maxHeight) {
                count++;
                if (issues.length < limit) issues.push({index:i, name:layer.name, boxOverflow:overflow,
                    width:rect.width, height:rect.height});
            }
        }
        writeResult({time:time, checked:checked, unsupportedBoxes:unsupported, count:count, issues:issues});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
