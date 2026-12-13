#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("color-replace", function(a, comp, layers, d) {
    var from = d.color(a.from), to = d.color(a.to);
    var tolerance = d.number(a.tolerance, 0, 0, 255);
    function matches(rgb) {
        if (!rgb) return false;
        for (var c = 0; c < 3; c++) {
            if (Math.abs(Math.round(rgb[c]*255) - Math.round(from[c]*255)) > tolerance) return false;
        }
        return true;
    }
    function replaceSolid(p) {
        if (p.propertyValueType !== PropertyValueType.COLOR || p.numKeys || p.expression) return;
        var rgb = p.value;
        if (matches(rgb)) d.set(p, [to[0],to[1],to[2],rgb[3]]);
    }
    function replaceText(p) {
        if (p.numKeys || p.expression) return;
        var doc = p.value;
        var range = doc.characterRange && doc.text.length ? doc.characterRange(0, -1) : doc;
        var fill = doc.applyFill && matches(range.fillColor);
        var stroke = doc.applyStroke && matches(range.strokeColor);
        if (!fill && !stroke) return;
        d.add(function() {
            if (fill) doc.fillColor = to;
            if (stroke) doc.strokeColor = to;
            p.setValue(doc);
        });
    }
    for (var i = 0; i < layers.length; i++) {
        var l = layers[i];
        if (l.matchName === "ADBE Text Layer") {
            replaceText(l.property("ADBE Text Properties").property("ADBE Text Document"));
        }
        if (l.matchName === "ADBE Vector Layer") walkProperties(l.property("ADBE Root Vectors Group"), replaceSolid);
        var effects = l.property("ADBE Effect Parade");
        if (effects) walkProperties(effects, replaceSolid);
    }
});
