#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("text-animator", function(a, comp, layers, d) {
    var units = {characters:1, words:3, lines:4};
    var unit = a.unit || "characters";
    d.check(units.hasOwnProperty(unit), "Expected characters, words or lines");
    var duration = d.number(a.duration, 0.6, 0, comp.duration);
    function reveal(layer) {
        d.check(layer.matchName === "ADBE Text Layer", "Select text layers");
        var start = d.number(a.start, layer.inPoint, layer.inPoint, layer.outPoint);
        d.check(duration > 0 && start + duration <= layer.outPoint, "Reveal exceeds layer duration");
        d.add(function() {
            var group = layer.property("ADBE Text Properties").property("ADBE Text Animators");
            var animator = group.addProperty("ADBE Text Animator");
            animator.name = "Reveal " + unit;
            animator.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
            var selector = animator.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            selector.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(units[unit]);
            selector.property("ADBE Text Percent Start").setValuesAtTimes([start, start + duration], [0,100]);
        });
    }
    for (var i = 0; i < layers.length; i++) reveal(layers[i]);
});
