// Resolve all rows first. Only top-level layers of duplicates are changed.
function runVariants(mode) {
    var queue = mode === "render-variations", undo = false, created = [], jobs = [];
    var args, slots, paths = {}, names = {}, outputs = [];

    function canonical(path) {
        return path.replace(/^\/private\/tmp\//, "/tmp/");
    }

    function extension(file) {
        var ext = file && /\.([a-z0-9]+)$/i.exec(file.fsName);
        return ext ? ext[1].toLowerCase() : "";
    }

    function checkOutput(job, plan, rendered) {
        var target = job.outputModule(1).file;
        if (!target || canonical(target.fsName) !== canonical(plan.path)) {
            throw Error("Output path changed from " + plan.path + " to " + (target ? target.fsName : "(unset)") +
                ". Choose an outputModule matching the requested format.");
        }
        var actual = new File(target.fsName);
        if (!rendered && actual.exists) throw Error("Output already exists: " + target.fsName);
        if (rendered && (!actual.exists || !(actual.length > 0))) throw Error("Missing or empty output: " + target.fsName);
        return {path:target.fsName, bytes:rendered ? actual.length : 0};
    }


    function planRow(row) {
        var existing = queue && row && row.existing === true;
        if (existing && (row.name || row.media || row.text || row.locale)) throw Error("Existing comp cannot have edits");
        if (!existing && (!row || typeof row.name !== "string" || !/\S/.test(row.name) || names["$" + row.name])) {
            throw Error("Supply a unique new comp name per variant");
        }
        if (row !== args && (row.dryRun !== undefined || row.render !== undefined)) {
            throw Error("Set dryRun and render at the top level");
        }
        if (!existing) names["$" + row.name] = true;
        if (mode === "localization" && !row.locale) throw Error("Specify a locale");
        var direction = row.direction;
        if (direction === undefined && row.locale) {
            direction = /^(he|ar|fa|ur)([-_]|$)/i.test(row.locale) ? "rtl" : "ltr";
        }
        if (direction !== undefined && direction !== "rtl" && direction !== "ltr") throw Error("Invalid direction");
        if (direction && typeof ParagraphDirection === "undefined") throw Error("Direction requires AE 24.0+");
        var edits = [], layer, key;
        function checkMap(map) {
            if (map !== undefined && (!map || typeof map !== "object" || productionList(map))) {
                throw Error("Expected a layer name map");
            }
        }
        checkMap(row.text);
        checkMap(row.media);
        var texts = row.text || {}, media = row.media || {};
        for (key in texts) {
            if (!Object.prototype.hasOwnProperty.call(texts, key)) continue;
            layer = slots(key);
            var prop = productionText(layer);
            if (prop.numKeys || prop.expressionEnabled || typeof texts[key] !== "string") {
                throw Error("Use static source text and a string value: " + key);
            }
            edits.push({index: layer.index, text: texts[key], direction: direction});
        }
        if (mode === "localization" && !edits.length) throw Error("Supply translated text");
        for (key in media) {
            if (!Object.prototype.hasOwnProperty.call(media, key)) continue;
            layer = slots(key);
            var item = app.project.itemByID(media[key]);
            if (!(item instanceof FootageItem) || item.footageMissing || !(layer instanceof AVLayer) || !layer.source) {
                throw Error("Expected an existing media layer and available footage item ID: " + key);
            }
            edits.push({index: layer.index, source: item});
        }
        if (!edits.length && !existing) throw Error("Supply text or media slots");
        var plan = {existing:existing, name: row.name, edits: edits};
        if (queue) {
            if (typeof row.output !== "string" || !/^(?:\/|[a-z]:[\\/]).+\.[a-z0-9]+$/i.test(row.output)) {
                throw Error("Specify an absolute output filename with extension");
            }
            plan.output = new File(row.output);
            plan.path = plan.output.fsName;
            var path = "$" + canonical(plan.path).toLowerCase();
            if (paths[path] || plan.output.exists || !plan.output.parent.exists) {
                throw Error("Output exists, is duplicated or folder is missing: " + row.output);
            }
            paths[path] = true;
        }
        return plan;
    }

    function applyRow(comp, plan) {
        var copy = comp;
        if (!plan.existing) {
            copy = comp.duplicate();
            created.push({id:copy.id, name:plan.name});
            copy.name = plan.name;
        }
        for (var i = 0; i < plan.edits.length; i++) {
            var edit = plan.edits[i], layer = copy.layer(edit.index);
            if (edit.source) {
                layer.replaceSource(edit.source, false);
            } else {
                var prop = productionText(layer), doc = prop.value;
                doc.text = edit.text.replace(/\r?\n/g, "\r");
                if (edit.direction) {
                    var rtl = edit.direction === "rtl";
                    doc.direction = rtl ? ParagraphDirection.DIRECTION_RIGHT_TO_LEFT : ParagraphDirection.DIRECTION_LEFT_TO_RIGHT;
                }
                prop.setValue(doc);
            }
        }
        if (queue) {
            var job = app.project.renderQueue.items.add(copy);
            jobs.push(job);
            if (args.renderTemplate) job.applyTemplate(args.renderTemplate);
            var output = job.outputModule(1);
            if (args.outputModule) output.applyTemplate(args.outputModule);
            // AE may silently substitute the encoder suffix at render time.
            if (job.numOutputModules !== 1) throw Error("Use a single output module");
            var defaultFile = job.outputModule(1).file;
            var suffix = extension(defaultFile);
            if (!suffix || suffix !== extension(plan.output) || /\[#+\]/.test(defaultFile.fsName)) {
                throw Error("Output format mismatch for " + plan.path + ". Module target: " +
                    (defaultFile ? defaultFile.fsName : "(unset)") + ". Choose a matching single-file outputModule.");
            }
            job.outputModule(1).file = plan.output;
        }
    }

    try {
        args = readArgs();
        var comp = productionComp(args);
        if (!comp) return;
        slots = productionSlots(comp);
        var rows = args.variants === undefined ? [args] : args.variants;
        if (!productionList(rows) || !rows.length) throw Error("Supply at least one variant");
        var rq = app.project.renderQueue, i, j;
        if (queue) {
            if (rq.rendering) throw Error("Render queue is busy");
            for (i = 1; i <= rq.numItems; i++) {
                var other = rq.item(i);
                if (args.render === true && (other.status !== RQItemStatus.DONE && (other.render || other.status === RQItemStatus.QUEUED))) {
                    throw Error("Disable other queued renders first");
                }
                for (j = 1; j <= other.numOutputModules; j++) {
                    var file = other.outputModule(j).file;
                    if (file) paths["$" + canonical(file.fsName).toLowerCase()] = true;
                }
            }
        }
        for (i = 1; i <= app.project.numItems; i++) {
            var item = app.project.item(i);
            if (item instanceof CompItem) names["$" + item.name] = true;
        }
        var plans = [];
        for (i = 0; i < rows.length; i++) plans.push(planRow(rows[i]));
        if (args.dryRun === true) {
            writeResult({dryRun:true, variants:plans.length, queue:queue, render:queue && args.render === true});
            return;
        }
        app.beginUndoGroup("AE " + mode);
        undo = true;
        for (i = 0; i < plans.length; i++) applyRow(comp, plans[i]);
        for (i = 0; i < jobs.length; i++) outputs.push(checkOutput(jobs[i], plans[i], false));
        app.endUndoGroup();
        undo = false;
        if (queue && args.render === true) {
            rq.render();
            for (i = 0; i < jobs.length; i++) {
                if (jobs[i].status !== RQItemStatus.DONE) throw Error("Incomplete render: " + plans[i].name);
                outputs[i] = checkOutput(jobs[i], plans[i], true);
            }
        }
        writeResult({count: plans.length, created: created.slice(0, 25), queued: jobs.length,
            outputs:outputs, rendered: args.render === true ? jobs.length : 0});
    } catch (e) {
        // Never leave partially configured jobs enabled for a future render.
        if (undo) {
            for (var k = jobs.length - 1; k >= 0; k--) {
                try {
                    jobs[k].remove();
                    jobs.splice(k, 1);
                } catch (removeError) {
                    try { jobs[k].render = false; } catch (disableError) {}
                }
            }
        }
        writeResult({error: String(e), line: e.line, created: created.slice(0, 25), queued: jobs.length});
    } finally {
        if (undo) app.endUndoGroup();
    }
}
