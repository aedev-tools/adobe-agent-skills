#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("responsive-layout", function(a, comp, layers, d) {
    var w = d.number(a.width, undefined, 4, 30000);
    var h = d.number(a.height, undefined, 4, 30000);
    d.check(!(w % 1 || h % 1), "Integer dimensions required");
    d.check(!a.mode || a.mode === "fit" || a.mode === "fill", "Use fit or fill");
    var scale = 100 * (a.mode === "fill" ? Math.max(w/comp.width,h/comp.height) :
        Math.min(w/comp.width,h/comp.height));
    var name = a.name || comp.name + " " + w + "x" + h;
    d.check(!getCompByName(name), "Output comp already exists");
    d.output.name = name;
    d.add(function() {
        var dest = app.project.items.addComp(name, w, h, comp.pixelAspect, comp.duration, comp.frameRate);
        dest.parentFolder = comp.parentFolder;
        var nested = dest.layers.add(comp);
        d.transform(nested, "Scale").setValue([scale,scale]);
        d.transform(nested, "Position").setValue([w/2,h/2]);
        d.output.compId = dest.id;
    });
});
