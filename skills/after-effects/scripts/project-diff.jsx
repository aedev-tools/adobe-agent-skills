#include "lib/json2.jsx"
#include "lib/utils.jsx"

// Compare structure, timing and transform samples. The bridge keeps snapshots off stdout.
(function () {
    try {
        var a = readArgs(), p = app.project, entries = {};
        if (a.limit !== undefined && !validPage(0, a.limit)) return;
        var single = a.compId !== undefined || a.compName !== undefined;
        var only = single ? queryComp(a) : null;
        if (single && !only) return;
        var count = single ? 1 : p.numItems;
        var names = ["ADBE Position", "ADBE Scale", "ADBE Rotate Z", "ADBE Opacity"];
        for (var i = 1; i <= count; i++) {
            var item = only || p.item(i);
            var info = [item.name, item.parentFolder.id];
            entries["item:" + item.id] = info;
            if (!(item instanceof CompItem)) continue;
            info.push(item.width, item.height, item.duration, item.frameRate, item.numLayers);
            for (var j = 1; j <= item.numLayers; j++) {
                var l = item.layer(j), fx = l.property("ADBE Effect Parade");
                var record = [l.name, j, l.inPoint, l.outPoint, l.startTime, l.enabled,
                    l.locked, l.parent ? l.parent.index : 0, fx ? fx.numProperties : 0];
                if (l.source) record.push(l.source.id);
                var xf = l.property("ADBE Transform Group");
                for (var k = 0; xf && k < names.length; k++) {
                    var prop = xf.property(names[k]);
                    if (prop) record.push(prop.numKeys, prop.valueAtTime(0, true));
                }
                entries["layer:" + item.id + ":" + (l.id || j)] = record;
            }
        }
        writeResult({project:p.file ? p.file.fsName : null, scope:only ? only.id : "project", entries:entries});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
