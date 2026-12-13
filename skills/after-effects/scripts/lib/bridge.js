// macOS JavaScript for Automation. Pass paths as data, even for quoted filenames.
ObjC.import('Foundation');

function readText(path) {
    var text = $.NSString.stringWithContentsOfFileEncodingError(path, $.NSUTF8StringEncoding, null);
    return ObjC.unwrap(text);
}

function run(argv) {
    var dir = argv[3];
    try {
        var args = JSON.parse(readText(dir + '/args.json'));
        if (!args || typeof args !== 'object' || Array.isArray(args)) {
            throw Error('Expected a JSON object');
        }
        if ('dryRun' in args && typeof args.dryRun !== 'boolean') {
            throw Error('dryRun must be a boolean');
        }
        var ae = Application(argv[0]);
        if (argv[1] !== 'true') ae.activate();
        // evalFile preserves the original script's relative #include paths.
        var source = '(function(){var prev=$.global.__aeAssistantDir;try{' +
            '$.global.__aeAssistantDir=' + JSON.stringify(dir) + ';' +
            '$.evalFile(new File(' + JSON.stringify(argv[2]) + '));' +
            '}finally{$.global.__aeAssistantDir=prev;}})();';
        ae.doscript(source);
        var path = dir + '/result.json';
        var files = $.NSFileManager.defaultManager;
        var deadline = Date.now() + (argv[1] === 'true' ? 15000 : 0);
        while (!files.fileExistsAtPath(path) && Date.now() < deadline) delay(0.1);
        if (!files.fileExistsAtPath(path)) {
            throw Error('No result. Check AE scripting file permissions and JSX errors before retrying.');
        }
        var raw = readText(path);
        var result = JSON.parse(raw);
        if (!result.error && /\/project-diff\.jsx$/.test(argv[2])) result = snapshot(args, result);
        if (!result.error && /\/(contact-sheet|preview-frame)\.jsx$/.test(argv[2]))
            result = composePreview(dir, result);
        if (!result.error) files.createFileAtPathContentsAttributes(dir + '/ok', $.NSData.data, $({}));
        return JSON.stringify(result);
    } catch (e) {
        return JSON.stringify({error:String(e)});
    }
}

// Composite locally using macOS AppKit. Only the final downscaled PNG survives.
function composePreview(dir, result) {
    ObjC.import('AppKit');
    var n = result.times.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    var bitmap, w, h;
    for (var i = 0; i < n; i++) {
        var path = dir + '/frame' + i + '.png';
        // saveFrameToPng may return before AE finishes the last frame.
        var image, deadline = Date.now() + 5000;
        do {
            image = $.NSImage.alloc.initWithContentsOfFile(path);
            if (image.isValid) break;
            delay(0.05);
        } while (Date.now() < deadline);
        if (!image.isValid) throw Error('AE did not export frame ' + i);
        var size = image.size;
        if (!i) {
            var scale = Math.min(1, result.maxWidth / size.width, 1080 / size.height,
                3840 / (cols * size.width), 3840 / (rows * size.height));
            w = Math.max(1, Math.round(size.width * scale));
            h = Math.max(1, Math.round(size.height * scale));
            bitmap = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
                null, w * cols, h * rows, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
            $.NSGraphicsContext.saveGraphicsState;
            $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(bitmap));
        }
        var dest = $.NSMakeRect(i % cols * w, (rows - 1 - Math.floor(i / cols)) * h, w, h);
        image.drawInRectFromRectOperationFraction(dest, $.NSZeroRect, $.NSCompositeCopy, 1);
    }
    $.NSGraphicsContext.restoreGraphicsState;
    var png = bitmap.representationUsingTypeProperties($.NSPNGFileType, $({}));
    var out = ObjC.unwrap($.NSTemporaryDirectory()) + 'aedev-' + ObjC.unwrap($.NSUUID.UUID.UUIDString) + '.png';
    if (!png.writeToFileAtomically(out, true)) throw Error('Could not write PNG');
    return {path:out, compId:result.compId, times:result.times, columns:cols};
}

function changes(before, after, limit) {
    var out = {total:0, changes:[]};
    function add(id, kind, record) {
        out.total++;
        if (out.changes.length < limit) out.changes.push({id:id, change:kind, name:record[0]});
    }
    Object.keys(after).forEach(function (id) {
        if (!before[id]) add(id, 'added', after[id]);
        else if (JSON.stringify(before[id]) !== JSON.stringify(after[id])) add(id, 'modified', after[id]);
    });
    Object.keys(before).forEach(function (id) {
        if (!after[id]) add(id, 'removed', before[id]);
    });
    return out;
}

function snapshot(args, current) {
    var id = args.baseline || ObjC.unwrap($.NSUUID.UUID.UUIDString);
    if (typeof id !== 'string' || !/^[A-F0-9-]{36}$/.test(id)) throw Error('Invalid baseline token');
    var path = ObjC.unwrap($.NSTemporaryDirectory()) + 'aedev-' + id + '.json';
    var out = {captured:Object.keys(current.entries).length};
    if (args.baseline) {
        if (!$.NSFileManager.defaultManager.fileExistsAtPath(path)) throw Error('Baseline expired');
        var old = JSON.parse(readText(path));
        if (old.project !== current.project || old.scope !== current.scope) throw Error('Different project or scope');
        out = changes(old.entries, current.entries, args.limit || 20);
    }
    if (!args.baseline || args.advance === true) {
        if (!$(JSON.stringify(current)).writeToFileAtomicallyEncodingError(path,true,$.NSUTF8StringEncoding,null))
            throw Error('Cannot store baseline');
    }
    out.baseline = id;
    return out;
}
