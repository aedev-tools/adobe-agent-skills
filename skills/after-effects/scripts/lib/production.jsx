// Production scripts require an unambiguous template and uniquely named slots.
function productionComp(args) {
    if (args.compId !== undefined || args.compName === undefined) return queryComp(args);
    var comp = null;
    for (var i = 1; i <= app.project.numItems; i++) {
        var item = app.project.item(i);
        if (item instanceof CompItem && item.name === args.compName) {
            if (comp) throw Error("Duplicate comp name. Use compId.");
            comp = item;
        }
    }
    if (!comp) throw Error("Composition not found");
    return comp;
}

function productionSlots(comp) {
    var slots = {};
    for (var i = 1; i <= comp.numLayers; i++) {
        var layer = comp.layer(i), key = "$" + layer.name;
        slots[key] = slots[key] === undefined ? layer : null;
    }
    return function (name) {
        var target = slots["$" + name];
        if (!target || target.locked) throw Error("Missing, ambiguous or locked layer: " + name);
        return target;
    };
}

function productionText(layer) {
    if (!(layer instanceof TextLayer)) throw Error("Expected a text layer: " + layer.name);
    return layer.property("ADBE Text Properties").property("ADBE Text Document");
}

function productionList(a) {
    return Object.prototype.toString.call(a) === "[object Array]";
}
