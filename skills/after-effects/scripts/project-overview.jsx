// project-overview.jsx — Smart project structure dump
// Search: {"mode":"search","nameContains":"Main","type":"comp","limit":25,"offset":0}
// Default: summary mode — shows folder tree with item counts, lists comps, summarizes footage
// Args: { "mode": "full" } for the old full listing (use sparingly on large projects)
//       { "mode": "folder", "folderName": "Images" } to list contents of a specific folder

#include "lib/json2.jsx"
#include "lib/utils.jsx"

(function() {
    var args = readArgs();
    var mode = args.mode || "summary";

    var result = {
        projectName: app.project.file ? app.project.file.name : "(unsaved)",
        projectPath: app.project.file ? app.project.file.fsName : null,
        totalItems: app.project.numItems,
        mode: mode
    };

    if (mode === "search") {
        // Offset counts project items examined, including non-matches.
        var offset = args.offset === undefined ? 0 : args.offset;
        var limit = args.limit === undefined ? 25 : args.limit;
        if (!validPage(offset, limit)) return;
        var needle = String(args.nameContains || "").toLowerCase();
        result.items = [];
        while (offset < result.totalItems && result.items.length < limit) {
            var candidate = app.project.item(++offset);
            var kind = candidate instanceof CompItem ? "comp" :
                (candidate instanceof FolderItem ? "folder" : "footage");
            if (args.type && kind !== args.type) continue;
            if (needle && candidate.name.toLowerCase().indexOf(needle) < 0) continue;
            result.items.push({id: candidate.id, name: candidate.name, type: kind,
                folder: candidate.parentFolder === app.project.rootFolder ? "(root)" : candidate.parentFolder.name});
        }
        result.nextOffset = offset < result.totalItems ? offset : null;
    } else if (mode === "summary") {
        var totalFootage = 0, totalSolids = 0, totalFolders = 0, totalMissing = 0;
        var extCounts = {};
        result.compositions = [];
        for (var i = 1; i <= result.totalItems; i++) {
            var item = app.project.item(i);
            if (item instanceof CompItem) {
                result.compositions.push({
                    name: item.name, width: item.width, height: item.height,
                    duration: item.duration, fps: item.frameRate, numLayers: item.numLayers,
                    folder: item.parentFolder === app.project.rootFolder ? "(root)" : item.parentFolder.name
                });
            } else if (item instanceof FolderItem) {
                totalFolders++;
            } else if (item instanceof FootageItem) {
                var source = item.mainSource;
                if (source instanceof SolidSource) {
                    totalSolids++;
                    continue;
                }
                totalFootage++;
                if (item.footageMissing) totalMissing++;
                if (source instanceof FileSource && source.file) {
                    var fileName = source.file.name;
                    var dotIdx = fileName.lastIndexOf(".");
                    var ext = dotIdx > 0 ? fileName.substring(dotIdx).toLowerCase() : "(no ext)";
                    extCounts[ext] = (extCounts[ext] || 0) + 1;
                }
            }
        }

        result.summary = {
            compositions: result.compositions.length,
            footageFiles: totalFootage,
            solids: totalSolids,
            folders: totalFolders,
            missingFootage: totalMissing
        };

        // Build folder tree with counts (NOT individual items)
        function summarizeFolder(folder, depth) {
            var info = {
                name: folder.name || "(root)",
                subfolders: [],
                counts: { comps: 0, footage: 0, solids: 0, other: 0, total: 0 }
            };

            for (var f = 1; f <= folder.numItems; f++) {
                var fi = folder.item(f);
                info.counts.total++;
                if (fi instanceof FolderItem) {
                    info.subfolders.push(summarizeFolder(fi, depth + 1));
                } else if (fi instanceof CompItem) {
                    info.counts.comps++;
                } else if (fi instanceof FootageItem) {
                    if (fi.mainSource instanceof SolidSource) info.counts.solids++;
                    else info.counts.footage++;
                } else {
                    info.counts.other++;
                }
            }
            return info;
        }

        result.folderTree = summarizeFolder(app.project.rootFolder, 0);

        result.footageByType = extCounts;
    }

    // --- FOLDER MODE ---
    // List contents of a specific folder

    else if (mode === "folder") {
        var targetName = args.folderName;
        var targetFolder = null;

        if (!targetName || targetName === "(root)") {
            targetFolder = app.project.rootFolder;
        } else {
            for (var fi2 = 1; fi2 <= app.project.numItems; fi2++) {
                var item2 = app.project.item(fi2);
                if (item2 instanceof FolderItem && item2.name === targetName) {
                    targetFolder = item2;
                    break;
                }
            }
        }

        if (!targetFolder) {
            writeResult({ error: "Folder not found: " + targetName });
            return;
        }

        result.folder = targetName || "(root)";
        result.items = [];
        for (var fi3 = 1; fi3 <= targetFolder.numItems; fi3++) {
            var fItem = targetFolder.item(fi3);
            var entry = { name: fItem.name };

            if (fItem instanceof FolderItem) {
                entry.type = "folder";
                entry.numItems = fItem.numItems;
            } else if (fItem instanceof CompItem) {
                entry.type = "comp";
                entry.width = fItem.width;
                entry.height = fItem.height;
                entry.duration = fItem.duration;
                entry.fps = fItem.frameRate;
                entry.numLayers = fItem.numLayers;
            } else if (fItem instanceof FootageItem) {
                if (fItem.mainSource instanceof SolidSource) {
                    entry.type = "solid";
                } else if (fItem.mainSource instanceof FileSource) {
                    entry.type = "footage";
                    entry.filePath = fItem.mainSource.file.fsName;
                    entry.footageMissing = fItem.footageMissing;
                } else {
                    entry.type = "placeholder";
                }
            }
            result.items.push(entry);
        }
    }

    // --- FULL MODE ---
    // Original full dump — use sparingly on large projects

    else if (mode === "full") {
        function processFolder(folder, depth) {
            var items = [];
            for (var i = 1; i <= folder.numItems; i++) {
                var item = folder.item(i);
                var entry = {
                    name: item.name,
                    id: item.id
                };

                if (item instanceof FolderItem) {
                    entry.type = "folder";
                    entry.children = processFolder(item, depth + 1);
                } else if (item instanceof CompItem) {
                    entry.type = "comp";
                    entry.width = item.width;
                    entry.height = item.height;
                    entry.duration = item.duration;
                    entry.fps = item.frameRate;
                    entry.numLayers = item.numLayers;
                } else if (item instanceof FootageItem) {
                    entry.type = "footage";
                    entry.hasVideo = item.hasVideo;
                    entry.hasAudio = item.hasAudio;
                    entry.duration = item.duration;
                    if (item.mainSource instanceof FileSource) {
                        entry.filePath = item.mainSource.file.fsName;
                    } else if (item.mainSource instanceof SolidSource) {
                        entry.type = "solid";
                        entry.color = item.mainSource.color;
                        entry.width = item.width;
                        entry.height = item.height;
                    } else if (item.mainSource instanceof PlaceholderSource) {
                        entry.type = "placeholder";
                    }
                    entry.footageMissing = item.footageMissing;
                }

                items.push(entry);
            }
            return items;
        }

        result.items = processFolder(app.project.rootFolder, 0);
    }

    writeResult(result);
})();
