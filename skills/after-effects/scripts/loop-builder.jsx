#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("loop-builder", function(a, comp, layers, d) {
    var type = a.type || "cycle";
    d.check(/^(cycle|pingpong|offset|continue)$/.test(type) && typeof type === "string", "Invalid loop type");
    var props = {position:"Position", rotation:"Rotate Z", scale:"Scale", opacity:"Opacity"};
    d.check(typeof a.property === "string" && props.hasOwnProperty(a.property), "Invalid transform property");
    function attach(p) {
        d.check(p.canSetExpression && p.numKeys >= 2, "Loop needs at least two keys");
        d.add(function() { d.link(p, 'loopOut("' + type + '")'); });
    }
    for (var i = 0; i < layers.length; i++) {
        attach(d.writable(d.transform(layers[i], props[a.property]), true));
    }
});
