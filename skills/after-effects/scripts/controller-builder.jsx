#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("controller-builder", function(a, comp, layers, d) {
    var name = a.name || "Design Controls";
    d.check(typeof name === "string" && name.length && !comp.layer(name), "Choose a unique controller name");
    var controls = {opacity:"Opacity", rotation:"Rotate Z", scale:"Scale", color:"Color"};
    var key = a.property || "opacity";
    d.check(controls.hasOwnProperty(key), "Use opacity, rotation, scale or color");
    var props = [], texts = [], i;
    var rgb = key === "color" ? d.color(a.color) : null;
    function collect(p) {
        d.writable(p, !rgb);
        d.check(p.canSetExpression, "Cannot link " + p.name);
        props.push(p);
    }
    function collectFill(p) {
        if (p.matchName === "ADBE Vector Fill Color") collect(p);
    }
    for (i = 0; i < layers.length; i++) {
        var l = layers[i];
        if (!rgb) collect(d.transform(l, controls[key]));
        else if (l.matchName === "ADBE Text Layer") texts.push(l);
        else {
            d.check(l.matchName === "ADBE Vector Layer", "Use text or shape layers for color");
            var before = props.length;
            walkProperties(l.property("ADBE Root Vectors Group"), collectFill);
            d.check(props.length > before, "No solid fill on " + l.name);
        }
    }
    d.add(function() {
        var controller = comp.layers.addNull(comp.duration);
        controller.name = name;
        controller.startTime = 0;
        var effect = controller.property("ADBE Effect Parade").addProperty(
            rgb ? "ADBE Color Control" : "ADBE Slider Control");
        effect.name = controls[key] + (rgb ? " fill" : (key === "rotation" ? " offset" : " %"));
        if (key === "color") {
            var rgba = [rgb[0], rgb[1], rgb[2], 1];
            effect.property("ADBE Color Control-0001").setValue(rgba);
        } else {
            effect.property("ADBE Slider Control-0001").setValue(key === "rotation" ? 0 : 100);
        }
        var source = "thisComp.layer(" + JSON.stringify(controller.name) + ").effect(" +
            JSON.stringify(effect.name) + ")(1)";
        var expr = rgb ? source : (key === "rotation" ? "value+" + source : "value*(" + source + "/100)");
        var j;
        for (j = 0; j < props.length; j++) d.link(props[j], expr);
        for (j = 0; j < texts.length; j++) {
            var group = texts[j].property("ADBE Text Properties").property("ADBE Text Animators");
            var anim = group.addProperty("ADBE Text Animator");
            anim.name = "Linked fill";
            anim.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            d.link(anim.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color"), source);
        }
        d.output.linked = props.length + texts.length;
    });
});
