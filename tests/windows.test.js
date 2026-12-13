const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { execFile } = require("node:child_process");
const exec = require("node:util").promisify(execFile);
const path = require("node:path");
const os = require("node:os");
const skip = process.platform !== "win32";

test(
  "Windows CLI sends -r with isolated files and reads a delayed Unicode result",
  { skip },
  async (t) => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "mock AE "));
    t.after(() => fs.rm(dir, { recursive: true, force: true, maxRetries: 3 }));
    const env = {
      ...process.env,
      AE_EXECUTABLE: path.join(dir, "AfterFX.exe"),
    };
    // Only simulate the Adobe process boundary. The JSX itself is covered by the live suite.
    const mock = `public class Mock {
      public static int Main(string[] args) {
        if (args.Length!=2 || args[0]!="-r" || !System.IO.File.Exists(args[1])) return 1;
        var dir=System.IO.Path.GetDirectoryName(args[1]);
        System.Threading.Thread.Sleep(120);
        System.IO.File.Copy(System.IO.Path.Combine(dir,"args.json"),System.IO.Path.Combine(dir,"result.json"));
        System.IO.File.WriteAllText(System.IO.Path.Combine(dir,"done"),"");
        return 0;
      }
    }`;
    await exec(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        "Add-Type -TypeDefinition $env:MOCK_SOURCE -OutputAssembly $env:AE_EXECUTABLE -OutputType ConsoleApplication",
      ],
      { env: { ...env, MOCK_SOURCE: mock } },
    );
    const argfile = path.join(dir, "input.json");
    await fs.writeFile(argfile, JSON.stringify({ name: "שלום" }));
    const { stdout } = await exec(
      process.execPath,
      [
        "skills/after-effects/scripts/runner.mjs",
        "active-state",
        "@" + argfile,
      ],
      { env },
    );
    assert.equal(JSON.parse(stdout).name, "שלום");
  },
);
test(
  "Windows draws a PNG contact sheet with native System.Drawing",
  { skip },
  async (t) => {
    const { compose } = await import(
      "../skills/after-effects/scripts/lib/windows.mjs"
    );
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ae-frames "));
    t.after(() => fs.rm(dir, { recursive: true, force: true }));
    await exec(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        `
        Add-Type -AssemblyName System.Drawing
        $bitmap=[Drawing.Bitmap]::new(200,120)
        0..3 | ForEach-Object { $bitmap.Save((Join-Path $env:AE_DIR "frame$_.png"),[Drawing.Imaging.ImageFormat]::Png) }
        $bitmap.Dispose()`,
      ],
      { env: { ...process.env, AE_DIR: dir } },
    );
    const { path: out } = await compose(dir, {
      times: [0, 1, 2, 3],
      maxWidth: 100,
    });
    t.after(() => fs.unlink(out));
    const data = await fs.readFile(out);
    assert.equal(data.readUInt32BE(16), 200);
    assert.equal(data.readUInt32BE(20), 120);
  },
);
