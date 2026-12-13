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
        if (!result.error) files.createFileAtPathContentsAttributes(dir + '/ok', $.NSData.data, $({}));
        return JSON.stringify(result);
    } catch (e) {
        return JSON.stringify({error:String(e)});
    }
}
