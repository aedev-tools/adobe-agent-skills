// Plan every target before starting an undo group. AE cannot roll back a failed
// script automatically. Stop on the first host error and identify that layer.
function runLayerBatch(mode) {
    var result = {success:false, modified:0, skipped:0, errors:[]};
    var current = null, operation = "", applying = false;
    var transforms = {
        position:"ADBE Position", opacity:"ADBE Opacity", scale:"ADBE Scale",
        rotation:"ADBE Rotate Z", anchorPoint:"ADBE Anchor Point"
    };

    function check(ok, message) {
        if (!ok) throw new Error(message);
    }
    function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
    function array(x) { return Object.prototype.toString.call(x) === "[object Array]"; }
    function number(x) { return typeof x === "number" && isFinite(x); }
    function list(x, label) { check(array(x) && x.length, "Expected nonempty array: " + label); }
    function fields(obj, allowed) {
        check(obj && typeof obj === "object" && !array(obj), "Expected an object");
        for (var k in obj) {
            if (has(obj,k) && allowed) check((" " + allowed + " ").indexOf(" " + k + " ") >= 0, "Unexpected option: " + k);
        }
    }

    function resolveComp(args) {
        var comp = null;
        if (args.compId !== undefined) {
            check(number(args.compId) && args.compId > 0 && args.compId % 1 === 0, "Invalid compId");
            comp = app.project.itemByID(args.compId);
        } else if (args.compName !== undefined) {
            for (var i = 1; i <= app.project.numItems; i++) {
                var item = app.project.item(i);
                if (item instanceof CompItem && item.name === args.compName) {
                    check(!comp, "Duplicate comp name. Use compId.");
                    comp = item;
                }
            }
        } else comp = app.project.activeItem;
        check(comp instanceof CompItem && (args.compName === undefined || args.compName === comp.name), "Composition not found");
        return comp;
    }

    function resolveLayers(comp, target) {
        var layers = [], seen = {}, i, layer, key;
        if (target === undefined) target = {selected:true};
        fields(target, "type names indices selected all");
        var count = 0;
        for (key in target) if (has(target,key)) count++;
        check(count === 1, "Specify one layer selector");
        if (target.selected === true) {
            layers = comp.selectedLayers;
        } else if (target.indices !== undefined) {
            list(target.indices, "indices");
            for (i = 0; i < target.indices.length; i++) {
                var n = target.indices[i];
                check(number(n) && n % 1 === 0 && n >= 1 && n <= comp.numLayers && !seen[n], "Invalid or duplicate layer index");
                seen[n] = true;
                layers.push(comp.layer(n));
            }
        } else {
            if (target.names !== undefined) {
                list(target.names, "names");
                for (i = 0; i < target.names.length; i++) {
                    var name = target.names[i];
                    check(typeof name === "string" && !has(seen,"#"+name), "Invalid or duplicate layer name");
                    seen["#"+name] = 0;
                }
            } else check(target.all === true || typeof target.type === "string", "Invalid selector");
            for (i = 1; i <= comp.numLayers; i++) {
                layer = comp.layer(i);
                if (target.names) {
                    key = "#" + layer.name;
                    if (!has(seen,key)) continue;
                    check(!seen[key], "Duplicate layer name. Use indices.");
                    seen[key] = 1;
                } else if (!target.all && getLayerType(layer) !== target.type) continue;
                layers.push(layer);
            }
            if (target.names) check(layers.length === target.names.length, "Missing named layer");
        }
        check(layers.length > 0, "No matching layers");
        if (target.selected || target.indices) layers.sort(function(a,b){return a.index - b.index;});
        return layers;
    }

    function validateValue(value, expected) {
        if (number(value) && (expected === undefined || number(expected))) return;
        check(array(value) && value.length >= 1 && value.length <= 4 &&
            (expected === undefined || (array(expected) && expected.length === value.length)), "Invalid value or dimension");
        for (var i=0; i<value.length; i++) check(number(value[i]), "Expected a numeric vector");
    }

    function writable(prop) {
        check(prop && !prop.expressionEnabled && !prop.numKeys, "Missing property or existing animation/expression");
    }

    // Resolve effect references afresh after every addProperty (indexed groups
    // invalidate existing child references). Update only a verified index.
    function effectParams(effect, params, apply) {
        for (var name in params) if (has(params,name)) {
            var prop = effect.property(name);
            writable(prop);
            validateValue(params[name],prop.value);
            if (apply) prop.setValue(params[name]);
        }
    }

    function effectStep(group, spec) {
        fields(spec,"matchName params index");
        var match = spec.matchName, params = spec.params === undefined ? {} : spec.params;
        check(group && typeof match === "string" && match.length, "Effect matchName required");
        fields(params);
        if (spec.index !== undefined) {
            check(number(spec.index) && spec.index % 1 === 0 && spec.index > 0 && spec.index <= group.numProperties,
                "Invalid effect index");
            var existing = group.property(spec.index);
            check(existing.matchName === match, "Effect index does not match " + match);
            effectParams(existing,params,false);
        } else {
            check(group.canAddProperty(match), "Cannot add " + match);
            for (var key in params) if (has(params,key)) validateValue(params[key]);
        }
        return function() {
            var added = spec.index === undefined;
            var effect = added ? group.addProperty(match) : group.property(spec.index);
            try { effectParams(effect,params,true); }
            catch(e) {
                if (added) effect.remove();
                throw e;
            }
        };
    }

    function vector(value, base, flat) {
        // AE can expose a hidden third component even on a 2D text layer.
        if (flat && array(value) && value.length === 2 && array(base) && base.length === 3) {
            value = [value[0],value[1],base[2]];
        }
        validateValue(value,base);
        return value;
    }

    function transformStep(prop, value, flat) {
        value = vector(value,prop.value,flat);
        return function(){prop.setValue(value);};
    }

    function animationStep(prop, keys, ease, flat) {
        list(keys,"keys");
        check(prop.canVaryOverTime && (ease === undefined || ease === "linear" || ease === "smooth"), "Invalid animation or ease");
        var times = [], values = [], base = prop.value;
        for (var i=0; i<keys.length; i++) {
            var pair = keys[i];
            check(array(pair) && pair.length === 2 && number(pair[0]) && (!i || pair[0] > times[i-1]),
                "Keys require increasing [seconds, value] pairs");
            times.push(pair[0]);
            values.push(vector(pair[1],base,flat));
        }
        return function() {
            prop.setValuesAtTimes(times,values);
            var smooth = ease === "smooth";
            var interpolation = smooth ? KeyframeInterpolationType.BEZIER : KeyframeInterpolationType.LINEAR;
            var handles = [], dims = prop.propertyValueType === PropertyValueType.TwoD ? 2 :
                (prop.propertyValueType === PropertyValueType.ThreeD ? 3 : 1);
            if (smooth) for (var d=0; d<dims; d++) handles.push(new KeyframeEase(0,75));
            for (var k=0; k<times.length; k++) {
                var index = prop.nearestKeyIndex(times[k]);
                prop.setInterpolationTypeAtKey(index,interpolation,interpolation);
                if (smooth) prop.setTemporalEaseAtKey(index,handles,handles);
            }
        };
    }

    function transition(layer, action, take, add) {
        var dur = action.duration === undefined ? 0.5 : action.duration;
        var start = layer.inPoint, end = layer.outPoint;
        var both = action.op === "animate-in-out";
        check(number(dur) && dur > 0 && dur <= end-start && (!both || 2*dur < end-start), "Animation exceeds layer span");
        function schedule(p, outer, inner) {
            var keys = [];
            if (action.op !== "animate-out") keys.push([start,outer],[start+dur,inner]);
            if (action.op !== "animate-in") keys.push([end-dur,inner],[end,outer]);
            add(animationStep(p,keys,action.ease === undefined ? "smooth" : action.ease));
        }
        if (action.opacity !== false) {
            var opacity = take("opacity");
            var fade = action.opacity === undefined ? [0,opacity.value] : action.opacity;
            check(array(fade) && fade.length === 2, "opacity requires [outside,inside] or false");
            schedule(opacity,fade[0],fade[1]);
        }
        var dx = action.offsetX === undefined ? 0 : action.offsetX;
        var dy = action.offsetY === undefined ? 0 : action.offsetY;
        check(number(dx) && number(dy) && (dx || dy || action.opacity !== false), "Invalid transition offsets");
        if (dx || dy) {
            var pos = take("position"), inner = pos.value, outer = inner.slice(0);
            outer[0] += dx;
            outer[1] += dy;
            schedule(pos,outer,inner);
        }
    }

    function plan(layer, rank, actions, comp) {
        var steps = [], used = {}, shift = 0;
        function add(run) { steps.push({op:operation,run:run}); }
        function take(name) {
            check(has(transforms,name) && !has(used,name), "Unknown or repeated transform: " + name);
            used[name] = true;
            var prop = layer.property("ADBE Transform Group").property(transforms[name]);
            writable(prop);
            check(!prop.isSeparationLeader || !prop.dimensionsSeparated, "Separated position unsupported");
            return prop;
        }
        for (var i=0; i<actions.length; i++) {
            var a = actions[i];
            fields(a);
            operation = a.op;
            if (operation === "transform") {
                fields(a,"op values");
                fields(a.values);
                var before = steps.length;
                for (var key in a.values) if (has(a.values,key)) add(transformStep(take(key),a.values[key],!layer.threeDLayer));
                check(steps.length > before,"Empty transform");
            } else if (operation === "keyframes") {
                fields(a,"op property keys ease");
                add(animationStep(take(a.property),a.keys,a.ease,!layer.threeDLayer));
            } else if (operation === "effects") {
                fields(a,"op effects");
                list(a.effects,"effects");
                var group = layer.property("ADBE Effect Parade");
                for (var j=0; j<a.effects.length; j++) add(effectStep(group,a.effects[j]));
            } else if (operation === "animate-in" || operation === "animate-out" || operation === "animate-in-out") {
                fields(a,"op opacity offsetX offsetY duration ease");
                transition(layer,a,take,add);
            } else if (operation === "stagger") {
                fields(a,"op frames");
                check(i === actions.length-1 && number(a.frames) && a.frames % 1 === 0 && a.frames !== 0,
                    "Stagger must be last with a nonzero integer frame step");
                shift = rank * a.frames * comp.frameDuration;
                if (shift) add(function(){layer.startTime += shift;});
            } else throw new Error("Unknown batch operation: " + operation);
        }
        return steps;
    }

    try {
        var args = readArgs(), common = "compId compName target dryRun return", actions;
        fields(args);
        check(args.dryRun === undefined || typeof args.dryRun === "boolean", "dryRun must be boolean");
        check(args["return"] === undefined || args["return"] === "summary", "Only summary output supported");
        if (mode === "execute") {
            fields(args,common + " actions");
            actions = args.actions;
        } else {
            var action = {op:mode};
            check(!has(args,"op"), "Use batch-execute for custom actions");
            for (var key in args) if (has(args,key) && (" "+common+" ").indexOf(" "+key+" ") < 0) action[key] = args[key];
            actions = [action];
        }
        list(actions,"actions");
        var comp = resolveComp(args), layers = resolveLayers(comp,args.target), plans = [], rank = 0;
        for (var l=0; l<layers.length; l++) {
            current = layers[l];
            if (current.locked) { result.skipped++; continue; }
            var steps = plan(current,rank++,actions,comp);
            if (steps.length) plans.push({layer:current,steps:steps});
        }
        check(plans.length,"No editable layers or no stagger possible");
        result.dryRun = args.dryRun === true;
        if (result.dryRun) {
            result.wouldModify = plans.length;
        } else {
            app.beginUndoGroup("AE Assistant: Layer batch");
            applying = true;
            try {
                for (var p=0; p<plans.length; p++) {
                    current = plans[p].layer;
                    var pending = plans[p].steps;
                    for (var s=0; s<pending.length; s++) {
                        operation = pending[s].op;
                        pending[s].run();
                    }
                    result.modified++;
                }
            } finally { app.endUndoGroup(); }
        }
        result.success = true;
    } catch(e) {
        result.error = String(e);
        result.partial = applying;
        result.errors.push({layer:current ? current.index : null, op:operation, message:result.error});
    }
    writeResult(result);
}
