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
        var matches = [], seen = 0, more = false;
        function inspect(p, path) {
            if (!containsText(p.name, a.query) && !containsText(p.matchName, a.query)) return false;
            if (a.animated && !p.numKeys) return false;
            if (seen++ < offset) return false;
            if (matches.length >= limit) return true;
            matches.push({layer:l.name, index:l.index, path:path, matchName:p.matchName,
                keys:p.numKeys, expression:!!p.expressionEnabled});
            return false;
        }
        for (var i = 1; i <= comp.numLayers; i++) {
            var l = comp.layer(i);
            if (matchesLayer(l, a) && visitLayerProperties(l, inspect)) {
                more = true;
                break;
            }
        }
        writeResult({compId:comp.id, matches:matches, nextOffset:more ? offset + limit : null});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
