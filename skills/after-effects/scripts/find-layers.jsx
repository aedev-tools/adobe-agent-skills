#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/inspect.jsx"

(function () {
    try {
        var a = readArgs(), comp = queryComp(a);
        if (!comp) return;
        var offset = a.offset === undefined ? 0 : a.offset;
        var limit = a.limit === undefined ? 20 : a.limit;
        if (!validPage(offset, limit)) return;
        var matches = [], total = comp.numLayers;
        while (offset < total && matches.length < limit) {
            var l = comp.layer(++offset);
            if (matchesLayer(l, a)) matches.push({id:l.id, index:offset, name:l.name, type:getLayerType(l)});
        }
        writeResult({compId:comp.id, matches:matches, nextOffset:offset < total ? offset : null});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
