// Build a list of validated edits first, then apply it under a single undo group.
function runDesign(operation, plan) {
    var opened = false, done = 0, edits = [], output = {};
    function check(ok, message) {
        if (!ok) throw new Error(message);
    }
    function number(v, fallback, min, max) {
        if (v === undefined) v = fallback;
        check(typeof v === "number" && isFinite(v) && v >= min && v <= max,
            "Expected a number between " + min + " and " + max);
        return v;
    }
    function array(v) {
        return Object.prototype.toString.call(v) === "[object Array]";
    }
    function layersFor(comp, names) {
        var layers = [], i, byName = {}, key;
        if (names === undefined) layers = comp.selectedLayers;
        else {
            check(array(names), "layerNames must be an array");
            for (i = 1; i <= comp.numLayers; i++) {
                var layer = comp.layer(i);
                key = ":" + layer.name;
                byName[key] = byName[key] === undefined ? layer : null;
            }
            for (i = 0; i < names.length; i++) {
                key = ":" + names[i];
                check(typeof names[i] === "string" && byName[key], "Missing or duplicate layer: " + names[i]);
                layers.push(byName[key]);
                byName[key] = null;
            }
        }
        check(layers.length, "Select layers or provide layerNames");
        for (i = 0; i < layers.length; i++) check(!layers[i].locked, "Locked: " + layers[i].name);
        return layers;
    }
    function transform(layer, name) {
        return layer.property("ADBE Transform Group").property("ADBE " + name);
    }
    function writable(p, keyed) {
        check(p && !p.expression && !(p.isSeparationLeader && p.dimensionsSeparated),
            "Property unavailable, separated or already driven by an expression");
        check(keyed || !p.numKeys, "Would overwrite keyframes");
        return p;
    }
    function color(hex) {
        check(typeof hex === "string" && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex), "Invalid RGB hex");
        return hexToRGB(hex);
    }
    function set(p, v) { edits.push(function() { p.setValue(v); }); }
    function link(p, source) {
        p.expression = source;
        if (p.expressionError) throw new Error(p.expressionError);
    }
    try {
        var a = readArgs();
        check(a.dryRun === undefined || typeof a.dryRun === "boolean", "dryRun must be boolean");
        var all = operation === "color-replace" && a.scope === "project";
        var comp = null, layers = [];
        if (all) {
            check(a.dryRun || a.confirmProject === true, "Preview first, then confirmProject:true");
            check(a.layerNames === undefined && a.compName === undefined && a.compId === undefined,
                "Project scope cannot be combined with local targets");
            output.skippedLocked = 0;
            for (var i = 1; i <= app.project.numItems; i++) {
                var item = app.project.item(i);
                if (!(item instanceof CompItem)) continue;
                for (var j = 1; j <= item.numLayers; j++) {
                    var layer = item.layer(j);
                    if (layer.locked) output.skippedLocked++;
                    else layers.push(layer);
                }
            }
        } else {
            check(a.scope === undefined || a.scope === "selected", "Unknown scope");
            comp = queryComp(a);
            if (!comp) return;
            if (operation !== "responsive-layout") layers = layersFor(comp, a.layerNames);
        }
        plan(a, comp, layers, {
            check: check, number: number, array: array, transform: transform,
            writable: writable, color: color, set: set, link: link, output: output,
            add: function(edit) { edits.push(edit); }
        });
        if (edits.length && !a.dryRun) {
            app.beginUndoGroup("AE: " + operation);
            opened = true;
            for (; done < edits.length; done++) edits[done]();
        }
        output.success = true;
        output.dryRun = !!a.dryRun;
        output.planned = edits.length;
        output.completed = done;
        writeResult(output);
    } catch (e) {
        writeResult({error: e.toString(), line: e.line, completed: done, partial: opened});
    } finally {
        if (opened) app.endUndoGroup();
    }
}

// Position visible centers in comp space, accounting for anchor, signed scale and rotation.
function designLayout(a, comp, layers, d, grid) {
    var mode = a.mode, boxes = [], i;
    var xAxis = mode === "center-x" || mode === "distribute-x";
    var spread = mode === "distribute-x" || mode === "distribute-y";
    var cols = d.number(a.columns, Math.ceil(Math.sqrt(layers.length)), 1, 10000);
    var rows = Math.ceil(layers.length / cols);
    d.check(grid || xAxis || mode === "center-y" || mode === "center" || spread, "Unknown alignment");
    d.check(!spread || grid || layers.length >= 3, "Select at least three layers");
    d.check(cols % 1 === 0, "Expected integer columns");
    for (i = 0; i < layers.length; i++) {
        var l = layers[i];
        d.check(!l.parent && !l.threeDLayer && l.sourceRectAtTime, "Layout requires unparented 2D layers");
        var r = l.sourceRectAtTime(comp.time, false);
        var anchor = d.transform(l, "Anchor Point").value;
        var scale = d.transform(l, "Scale").value;
        var angle = d.transform(l, "Rotate Z").value * Math.PI / 180;
        var dx = (r.left + r.width/2 - anchor[0]) * scale[0]/100;
        var dy = (r.top + r.height/2 - anchor[1]) * scale[1]/100;
        var p = d.writable(d.transform(l, "Position"));
        var x = p.value[0] + dx*Math.cos(angle) - dy*Math.sin(angle);
        var y = p.value[1] + dx*Math.sin(angle) + dy*Math.cos(angle);
        boxes.push({p:p, x:x, y:y, axis:xAxis ? x : y});
    }
    if (spread && !grid) boxes.sort(function(left, right) { return left.axis - right.axis; });
    for (i = 0; i < boxes.length; i++) {
        var b = boxes[i], tx = b.x, ty = b.y;
        if (grid) {
            tx = (i % cols + 0.5) * comp.width / cols;
            ty = (Math.floor(i / cols) + 0.5) * comp.height / rows;
        } else if (spread) {
            if (i === 0 || i === boxes.length - 1) continue;
            var t = boxes[0].axis + (boxes[boxes.length-1].axis - boxes[0].axis) * i/(boxes.length-1);
            if (xAxis) tx = t;
            else ty = t;
        } else {
            if (mode !== "center-y") tx = comp.width/2;
            if (mode !== "center-x") ty = comp.height/2;
        }
        d.set(b.p, [b.p.value[0]+tx-b.x, b.p.value[1]+ty-b.y]);
    }
}
