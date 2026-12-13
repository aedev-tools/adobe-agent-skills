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
        var seen = {}, issues = [], count = 0, comps = 0, layers = 0;
        function issue(c, l, message) {
            if (count++ >= offset && issues.length < limit)
                issues.push({comp:c.name, layer:l ? l.name : null, message:message});
        }
        function check(c) {
            if (seen[c.id]) return;
            seen[c.id] = true;
            comps++;
            if (!c.numLayers) issue(c, null, "Empty composition");
            if (c.workAreaDuration < c.frameDuration) issue(c, null, "Work area shorter than one frame");
            for (var i = 1; i <= c.numLayers; i++) {
                var l = c.layer(i), src = l.source;
                layers++;
                if (src instanceof CompItem) check(src);
                else if (src && src.footageMissing) issue(c, l, "Missing footage");
                if (a.expressions !== false) visitLayerProperties(l, function (p, path) {
                    if (p.canSetExpression && p.expression && p.expressionError)
                        issue(c, l, path + ": " + p.expressionError);
                });
            }
        }
        check(comp);
        writeResult({compId:comp.id, comps:comps, layers:layers, issueCount:count, issues:issues,
            nextOffset:offset + limit < count ? offset + limit : null});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
