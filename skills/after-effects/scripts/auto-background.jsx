#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("auto-background", function(a, comp, layers, d) {
    var padding = d.number(a.padding, 16, 0, 10000);
    var rgb = d.color(a.color || "#222222");
    function background(layer) {
        d.check(layer.matchName === "ADBE Text Layer" && !layer.threeDLayer, "Use 2D text");
        d.add(function() {
            var bg = comp.layers.addShape();
            bg.name = layer.name + " background";
            bg.moveAfter(layer);
            bg.inPoint = layer.inPoint;
            bg.outPoint = layer.outPoint;
            bg.setParentWithJump(layer);
            d.transform(bg, "Position").setValue([0,0]);
            d.transform(bg, "Anchor Point").setValue([0,0]);
            var root = bg.property("ADBE Root Vectors Group");
            var rect = root.addProperty("ADBE Vector Shape - Rect");
            var bounds = "var r = thisLayer.parent.sourceRectAtTime(time,false); ";
            d.link(rect.property("ADBE Vector Rect Size"), bounds +
                "[r.width+" + 2*padding + ",r.height+" + 2*padding + "]");
            d.link(rect.property("ADBE Vector Rect Position"), bounds +
                "[r.left+r.width/2,r.top+r.height/2]");
            root.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color")
                .setValue([rgb[0],rgb[1],rgb[2],1]);
        });
    }
    for (var i = 0; i < layers.length; i++) background(layers[i]);
});
