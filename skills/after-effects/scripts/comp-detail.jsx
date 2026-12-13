// comp-detail.jsx — Medium detail for a specific composition
// Optional: compact (names, indices and types only), offset (zero-based), limit.
// Args: { "compName": "Main Comp" } or uses active comp if no args

#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    var args = readArgs();
    var comp = queryComp(args);
    if (!comp) return;

    var result = {
        comp: comp.name,
        width: comp.width,
        height: comp.height,
        duration: comp.duration,
        fps: comp.frameRate,
        bgColor: comp.bgColor,
        layers: []
    };

    var offset = args.offset === undefined ? 0 : args.offset;
    var total = comp.numLayers;
    var limit = args.limit === undefined ? (args.compact ? 25 : Math.max(total, 1)) : args.limit;
    if (!validPage(offset, limit)) return;
    var end = Math.min(offset + limit, total);
    if (args.compact || args.limit !== undefined || args.offset !== undefined) {
        result.totalLayers = total;
        result.nextOffset = end < total ? end : null;
    }
    for (var j = offset + 1; j <= end; j++) {
        var layer = comp.layer(j);
        if (args.compact) {
            result.layers.push({index: j, name: layer.name, type: getLayerType(layer)});
            continue;
        }
        var layerInfo = {
            index: layer.index,
            name: layer.name,
            type: getLayerType(layer),
            enabled: layer.enabled,
            locked: layer.locked,
            shy: layer.shy,
            solo: layer.solo,
            inPoint: layer.inPoint,
            outPoint: layer.outPoint,
            startTime: layer.startTime,
            parent: layer.parent ? layer.parent.name : null,
            label: layer.label
        };

        // Blend mode (AVLayer only)
        if (layer instanceof AVLayer) {
            layerInfo.blendMode = getBlendModeName(layer.blendMode);
            layerInfo.trackMatteType = layer.trackMatteType;
            layerInfo.threeDLayer = layer.threeDLayer;
            layerInfo.motionBlur = layer.motionBlur;
        }

        // Effect count
        var effects = layer.property("ADBE Effect Parade");
        if (effects) {
            layerInfo.numEffects = effects.numProperties;
            layerInfo.effects = [];
            for (var e = 1; e <= effects.numProperties; e++) {
                layerInfo.effects.push({
                    name: effects.property(e).name,
                    matchName: effects.property(e).matchName,
                    enabled: effects.property(e).enabled
                });
            }
        }

        // Expression count
        var expressionCount = 0;
        function countExpressions(prop) {
            if (prop.propertyType === PropertyType.PROPERTY) {
                if (prop.expressionEnabled) expressionCount++;
            } else {
                for (var p = 1; p <= prop.numProperties; p++) {
                    countExpressions(prop.property(p));
                }
            }
        }
        countExpressions(layer);
        layerInfo.numExpressions = expressionCount;

        result.layers.push(layerInfo);
    }

    writeResult(result);
})();
