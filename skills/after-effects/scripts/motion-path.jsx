#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/design.jsx"

runDesign("motion-path", function(a, comp, layers, d) {
    var points = a.points, times = [], i;
    d.check(d.array(points) && points.length >= 2, "Provide at least two [x,y] points");
    var start = d.number(a.start, comp.time, 0, comp.duration);
    var duration = d.number(a.duration, 1, 0, comp.duration - start);
    d.check(duration > 0, "Positive duration required");
    for (i = 0; i < points.length; i++) {
        d.check(d.array(points[i]) && points[i].length === 2, "Use [x,y] points");
        d.number(points[i][0], undefined, -1000000, 1000000);
        d.number(points[i][1], undefined, -1000000, 1000000);
        times.push(start + duration * i / (points.length - 1));
    }
    function animate(p) {
        d.add(function() { p.setValuesAtTimes(times, points); });
    }
    for (i = 0; i < layers.length; i++) {
        d.check(!layers[i].threeDLayer && !layers[i].parent, "Requires unparented 2D layers");
        animate(d.writable(d.transform(layers[i], "Position")));
    }
});
