// Build controls first. Export a saved, clean project in a separate call.
#include "lib/json2.jsx"
#include "lib/utils.jsx"
#include "lib/production.jsx"
#include "lib/inspect.jsx"

(function () {
    var undo = false, added = 0;
    function checkSources(primary) {
        var stack = [primary], seen = {}, renderers = [];
        while (stack.length) {
            var comp = stack.pop();
            if (seen[comp.id]) continue;
            seen[comp.id] = true;
            renderers.push({id:comp.id, renderer:comp.renderer});
            for (var i = 1; i <= comp.numLayers; i++) {
                var layer = comp.layer(i);
                visitLayerProperties(layer, function (p) {
                    if (p.canSetExpression && p.expressionError) throw Error(comp.name + "/" + layer.name + ": " + p.expressionError);
                });
                if (!(layer instanceof AVLayer)) continue;
                var source = layer.source;
                if (source instanceof CompItem) stack.push(source);
                if (source instanceof FootageItem && (source.footageMissing || (source.file && /\.webp$/i.test(source.file.name)))) {
                    throw Error("Missing or Dynamic Link source: " + source.name);
                }
            }
        }
        return renderers;
    }

    function labels(comp) {
        var out = [];
        for (var i = 1; i <= comp.motionGraphicsTemplateControllerCount; i++) {
            out.push(comp.getMotionGraphicsTemplateControllerName(i));
        }
        return out;
    }

    function safeName(name) {
        if (typeof name !== "string" || !/\S/.test(name) || /[\\\/:]/.test(name)) throw Error("Supply a simple template name");
        return name;
    }

    try {
        var args = readArgs(), comp = productionComp(args);
        if (!comp) return;
        var renderers = checkSources(comp);
        if (args.outputFolder !== undefined) {
            if (args.controls || args.name) throw Error("Build first and export separately");
            if (!app.project.file || app.project.dirty !== false) throw Error("Save the project before exporting");
            if (!comp.motionGraphicsTemplateControllerCount) throw Error("No controls exposed");
            if (!args.outputFolder) throw Error("Specify outputFolder");
            var folder = new Folder(args.outputFolder);
            if (!folder.exists) throw Error("Missing output folder");
            var path = folder.fsName + "/" + safeName(comp.motionGraphicsTemplateName) + ".mogrt";
            if (new File(path).exists) throw Error("Output exists");
            if (args.dryRun === true) { writeResult({dryRun:true, path:path}); return; }
            if (!comp.exportAsMotionGraphicsTemplate(false, folder.fsName)) throw Error("AE rejected export");
            var saved = new File(path);
            if (!saved.exists || !saved.length) throw Error("Could not verify output");
            writeResult({path:path, bytes:saved.length});
            return;
        }

        var name = safeName(args.name), controls = args.controls;
        if (!productionList(controls) || !controls.length) throw Error("Supply controls");
        var slots = productionSlots(comp), plan = [], existing = labels(comp), used = {}, i;
        for (i = 0; i < existing.length; i++) used["$" + existing[i]] = true;
        for (i = 0; i < controls.length; i++) {
            var spec = controls[i], layer = slots(spec.layer), label = spec.label || spec.layer;
            if (typeof label !== "string" || used["$" + label]) throw Error("Invalid or duplicate control label");
            used["$" + label] = true;
            var target = layer;
            if (spec.path !== undefined) {
                if (!productionList(spec.path) || !spec.path.length) throw Error("Provide a property path array");
                for (var k = 0; k < spec.path.length; k++) target = target.property(spec.path[k]);
            } else if (spec.media !== true) target = productionText(layer);
            if (!target || !target.canAddToMotionGraphicsTemplate(comp)) throw Error("Unsupported or already exposed: " + label);
            for (var n = 0; n < plan.length; n++) {
                if (plan[n].target === target) throw Error("Repeated control: " + label);
            }
            plan.push({target:target, label:label});
        }
        if (args.dryRun === true) {
            writeResult({dryRun:true, controls:plan.length, renderers:renderers.slice(0, 25)});
            return;
        }
        app.beginUndoGroup("Build MOGRT");
        undo = true;
        comp.motionGraphicsTemplateName = name;
        for (i = plan.length - 1; i >= 0; i--) {
            if (!plan[i].target.addToMotionGraphicsTemplateAs(comp, plan[i].label)) throw Error("Rejected: " + plan[i].label);
            added++;
        }
        var actual = labels(comp);
        if (actual.length !== existing.length + added) throw Error("Unexpected controller count");
        writeResult({name:name, added:added, controls:actual});
    } catch (e) {
        writeResult({error:String(e), line:e.line, added:added});
    } finally {
        if (undo) app.endUndoGroup();
    }
})();
