function exportPreview(sheet) {
    try {
        var a = readArgs(), c = queryComp(a);
        if (!c) return;
        var n = sheet ? (a.count === undefined ? 6 : a.count) : 1;
        if (typeof n !== "number" || n % 1 !== 0 || n < 1 || n > 16)
            throw Error("count must be an integer from 1 to 16");
        var width = a.maxWidth === undefined ? (sheet ? 320 : 720) : a.maxWidth;
        if (typeof width !== "number" || width % 1 !== 0 || width < 32 || width > 1920)
            throw Error("maxWidth must be an integer from 32 to 1920");
        var start = a.time === undefined ? (sheet ? 0 : c.time) : a.time;
        var end = a.end === undefined ? c.duration : a.end;
        if (typeof start !== "number" || typeof end !== "number" || start < 0 ||
            start >= end || end > c.duration) throw Error("Invalid preview range in seconds");
        var times = [];
        for (var i = 0; i < n; i++) {
            var t = start + (n === 1 ? 0 : Math.max(0, end - start - c.frameDuration) * i / (n - 1));
            times.push(Math.round(t * 10000) / 10000);
            c.saveFrameToPng(t, assistantFile("frame" + i + ".png"));
        }
        writeResult({times:times, maxWidth:width, compId:c.id});
    } catch (e) { writeResult({error:String(e), line:e.line}); }
}
