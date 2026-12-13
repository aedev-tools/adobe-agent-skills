#include "../../skills/after-effects/scripts/lib/json2.jsx"
#include "../../skills/after-effects/scripts/lib/utils.jsx"
(function(){
    var p = app.project, a = readArgs();
    if (!p.file || p.file.fsName !== a.path || !/\/aedev-live\.[a-zA-Z0-9]+\/fixture\.aep$/.test(a.path))
        return writeResult({error:"Wrong fixture"});
    p.save();
    writeResult({saved:p.file.fsName, revision:p.revision});
})();
