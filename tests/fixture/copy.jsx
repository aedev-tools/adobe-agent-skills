#include "../../skills/after-effects/scripts/lib/json2.jsx"
#include "../../skills/after-effects/scripts/lib/utils.jsx"
(function () {
    var a = readArgs(), p = app.project;
    if (!p.file || p.file.fsName !== a.path || !/\/aedev-live\.[a-zA-Z0-9]+\/fixture\.aep$/.test(a.path))
        return writeResult({error:"Wrong fixture"});
    var source = p.itemByID(a.id);
    if (!source || source.name !== "AE Test") return writeResult({error:"Unexpected source"});
    var copy = source.duplicate();
    copy.name = a.name;
    writeResult({id:copy.id});
})();
