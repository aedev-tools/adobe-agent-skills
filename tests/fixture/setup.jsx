#include "../../skills/after-effects/scripts/lib/json2.jsx"
#include "../../skills/after-effects/scripts/lib/utils.jsx"
(function () {
    var a = readArgs(), p = app.project;
    if (p.file || p.numItems || p.dirty || p.renderQueue.numItems) {
        writeResult({error:"Requires a new, clean, empty project",dirty:p.dirty});
        return;
    }
    var root = new Folder(a.directory);
    if (!root.exists || root.getFiles().length) return writeResult({error:"Need an empty test directory"});
    var comp = p.items.addComp("AE Test", 640, 360, 1, 3, 25);
    for (var i=0;i<3;i++) {
        var t=comp.layers.addText(["Title","Subtitle","Third"][i]);
        t.name=["Title","Subtitle","Third"][i];
        var source=t.property("ADBE Text Properties").property("ADBE Text Document");
        var doc=source.value;
        doc.fontSize=42;
        doc.applyFill=true;
        doc.fillColor=[1,1,1];
        source.setValue(doc);
        t.property("ADBE Transform Group").property("ADBE Position").setValue([90,100+i*70]);
    }
    comp.openInViewer();
    p.save(new File(root.fsName+"/fixture.aep"));
    writeResult({id:comp.id,path:p.file.fsName,version:app.version});
})();
