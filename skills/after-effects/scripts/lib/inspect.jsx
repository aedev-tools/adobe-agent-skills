// Some AE versions expose the same group through both named and indexed access.
function visitLayerProperties(layer, visit) {
    var named = {};
    function descend(group, path) {
        if (!group) return false;
        var n = group.numProperties;
        for (var j = 1; j <= n; j++) {
            var p = group.property(j);
            if (!p || (path === "" && named["$"+p.matchName])) continue;
            if (p.propertyType === PropertyType.PROPERTY) {
                if (visit(p, path + p.name)) return true;
            } else if (descend(p, path + p.name + " / ")) return true;
        }
        return false;
    }
    var groups = ["ADBE Transform Group", "ADBE Text Properties", "ADBE Root Vectors Group",
        "ADBE Camera Options Group", "ADBE Light Options Group", "ADBE Material Options Group",
        "ADBE Audio Group", "ADBE Layer Styles"];
    for (var i = 0; i < groups.length; i++) {
        var group = layer.property(groups[i]);
        if (group) named["$"+group.matchName] = true;
        if (group && descend(group, group.name + " / ")) return true;
    }
    return descend(layer, "");
}

function containsText(value, term) {
    return !term || String(value).toLowerCase().indexOf(String(term).toLowerCase()) >= 0;
}

function matchesLayer(l, a) {
    if (a.type && getLayerType(l) !== a.type) return false;
    if (!containsText(l.name, a.nameContains)) return false;
    if (a.layerName && l.name !== a.layerName) return false;
    if (a.layerId !== undefined && l.id !== a.layerId) return false;
    if (a.selectedOnly && !l.selected) return false;
    if (a.enabled !== undefined && l.enabled !== a.enabled) return false;
    if (a.locked !== undefined && l.locked !== a.locked) return false;
    if (a.effect) {
        var fx = l.property("ADBE Effect Parade"), found = false;
        if (fx) for (var i = 1; i <= fx.numProperties; i++) {
            var p = fx.property(i);
            if (containsText(p.name, a.effect) || containsText(p.matchName, a.effect)) {
                found = true;
                break;
            }
        }
        if (!found) return false;
    }
    if (a.expression || a.hasExpression !== undefined) {
        var has = visitLayerProperties(l, function (p) {
            return p.canSetExpression && !!p.expression && containsText(p.expression, a.expression);
        });
        if (has !== (a.hasExpression !== false)) return false;
    }
    return true;
}
