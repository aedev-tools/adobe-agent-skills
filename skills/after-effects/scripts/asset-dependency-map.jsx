// Scan reverse source links. depth 1 = direct consumers, depth 2+ = parents.
#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function () {
    try {
        var args = readArgs();
        var item = args.itemId === undefined ? app.project.activeItem : app.project.itemByID(args.itemId);
        if (!(item instanceof CompItem || item instanceof FootageItem)) throw Error("Specify a footage or comp itemId");
        var limit = args.limit === undefined ? 50 : args.limit;
        if (!validPage(0, limit)) return;
        var queue = [item], seen = {}, depth = {}, comps = [];
        seen[item.id] = true;
        depth[item.id] = 0;
        for (var i = 0; i < queue.length; i++) {
            var current = queue[i], parents = current.usedIn;
            for (var j = 0; j < parents.length; j++) {
                var parent = parents[j];
                if (seen[parent.id]) continue;
                seen[parent.id] = true;
                depth[parent.id] = depth[current.id] + 1;
                queue.push(parent);
                if (comps.length < limit) comps.push({id:parent.id, name:parent.name, depth:depth[parent.id]});
            }
        }
        writeResult({itemId:item.id, count:queue.length-1, comps:comps});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
})();
