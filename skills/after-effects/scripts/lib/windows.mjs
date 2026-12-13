import {
  access,
  readFile,
  writeFile,
  mkdtemp,
  readdir,
  rm,
  stat,
} from "node:fs/promises";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { basename, join, isAbsolute } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

export async function discover(env) {
  if (env.AE_EXECUTABLE) {
    const exe = env.AE_EXECUTABLE;
    if (
      !isAbsolute(exe) ||
      basename(exe).toLowerCase() !== "afterfx.exe" ||
      !(await stat(exe)).isFile()
    )
      throw Error("AE_EXECUTABLE must point to AfterFX.exe");
    return exe;
  }
  const root = join(
    env.ProgramW6432 || env.ProgramFiles || "C:/Program Files",
    "Adobe",
  );
  const choices = [];
  for (const name of await readdir(root).catch(() => [])) {
    if (!/^Adobe After Effects/i.test(name)) continue;
    const exe = join(root, name, "Support Files", "AfterFX.exe");
    if (
      await stat(exe).then(
        (s) => s.isFile(),
        () => false,
      )
    )
      choices.push(exe);
  }
  if (choices.length !== 1) {
    const error = Error(
      "Set AE_EXECUTABLE to the full path of AfterFX.exe. Found: " +
        choices.join(", "),
    );
    error.exitCode = choices.length ? 2 : 1;
    throw error;
  }
  return choices[0];
}

export function wrapper(dir, script) {
  const quote = (p) =>
    JSON.stringify(p.replaceAll("\\", "/")).replace(
      /[\u0080-\uffff]/g,
      (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
    );
  return `(function(){
    var previous=$.global.__aeAssistantDir, dir=${quote(dir)}, message="";
    try {
      $.global.__aeAssistantDir=dir;
      $.evalFile(new File(${quote(script)}));
    } catch (e) { message=String(e); }
    finally {
      $.global.__aeAssistantDir=previous;
      var done=new File(dir+"/done");
      done.encoding="UTF-8";
      if(done.open("w")) {done.write(message);done.close();}
    }
  })();`;
}

export async function diff(args, current) {
  const id = args.baseline || randomUUID();
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id))
    throw Error("Invalid baseline");
  const path = join(tmpdir(), "aedev-" + id + ".json");
  let result = { baseline: id, captured: Object.keys(current.entries).length };
  if (args.baseline) {
    const old = JSON.parse(await readFile(path, "utf8"));
    if (old.project !== current.project || old.scope !== current.scope)
      throw Error("Different project or scope");
    result = { baseline: id, total: 0, changes: [] };
    for (const key of new Set([
      ...Object.keys(current.entries),
      ...Object.keys(old.entries),
    ])) {
      const a = old.entries[key],
        b = current.entries[key];
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      if (result.total++ < (args.limit || 20))
        result.changes.push({
          id: key,
          change: !a ? "added" : !b ? "removed" : "modified",
          name: (b || a)[0],
        });
    }
  }
  if (!args.baseline || args.advance === true)
    await writeFile(path, JSON.stringify(current));
  return result;
}

export async function compose(dir, result) {
  const path = join(tmpdir(), "aedev-" + randomUUID() + ".png");
  const code = await readFile(
    new URL("./preview.ps1", import.meta.url),
    "utf8",
  );
  await promisify(execFile)(
    join(
      process.env.SystemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    ),
    ["-NoProfile", "-NonInteractive", "-Command", code],
    {
      windowsHide: true,
      timeout: 30000,
      env: {
        ...process.env,
        AE_INPUT: dir,
        AE_OUTPUT: path,
        AE_FRAMES: String(result.times.length),
        AE_WIDTH: String(result.maxWidth),
      },
    },
  );
  return {
    path,
    compId: result.compId,
    times: result.times,
    columns: Math.ceil(Math.sqrt(result.times.length)),
  };
}

export async function runWindows(script, args) {
  const exe = await discover(process.env);
  const dir = await mkdtemp(join(tmpdir(), "aedev-"));
  try {
    const entry = join(dir, "run.jsx");
    await writeFile(join(dir, "args.json"), JSON.stringify(args));
    await writeFile(entry, wrapper(dir, script));
    // AfterFX forwards -r to the existing instance. Process exit is not completion.
    const child = spawn(exe, ["-r", entry], {
      stdio: "ignore",
      windowsHide: true,
    });
    await new Promise((ok, fail) => {
      child.once("error", fail);
      child.once("spawn", ok);
    });
    child.unref();
    const end = Date.now() + 60000;
    const done = join(dir, "done");
    while (
      !(await access(done).then(
        () => true,
        () => false,
      ))
    ) {
      if (Date.now() > end)
        throw Error(
          "No AE response in 60s. Check scripting permissions and project state before retrying.",
        );
      await wait(80);
    }
    const message = (await readFile(done, "utf8")).trim();
    if (message) throw Error(message);
    const result = JSON.parse(
      (await readFile(join(dir, "result.json"), "utf8")).trim(),
    );
    if (result.error) return result;
    if (basename(script) === "project-diff.jsx")
      return await diff(args, result);
    if (["preview-frame.jsx", "contact-sheet.jsx"].includes(basename(script)))
      return await compose(dir, result);
    return result;
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
