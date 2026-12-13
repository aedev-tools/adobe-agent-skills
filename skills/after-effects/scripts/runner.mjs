// Optional common CLI for agents on Windows and macOS. No npm packages needed.
import { readFile, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWindows } from "./lib/windows.mjs";

async function main() {
  const [name, raw = "{}", ...extra] = process.argv.slice(2);
  if (!name || extra.length || !/^[a-zA-Z0-9_-]+(?:\.jsx)?$/.test(name))
    throw Error("Use node scripts/runner.mjs NAME [JSON or @file.json]");
  const file = name.endsWith(".jsx") ? name : name + ".jsx";
  const script = await realpath(fileURLToPath(new URL(file, import.meta.url)));
  const input = raw.startsWith("@")
    ? await readFile(resolve(raw.slice(1)), "utf8")
    : raw;
  const args = JSON.parse(input.replace(/^\uFEFF/, ""));
  if (!args || typeof args !== "object" || Array.isArray(args))
    throw Error("Expected a JSON object");
  if ("dryRun" in args && typeof args.dryRun !== "boolean")
    throw Error("dryRun must be boolean");
  if (process.platform === "darwin") {
    const runner = fileURLToPath(new URL("./runner.sh", import.meta.url));
    const child = spawnSync(
      "/bin/bash",
      [runner, "--background", script, JSON.stringify(args)],
      { stdio: "inherit" },
    );
    if (child.error) throw child.error;
    process.exitCode = child.status ?? 1;
  } else if (process.platform === "win32") {
    const value = await runWindows(script, args);
    console.log(JSON.stringify(value));
    if (value.error || value.success === false) process.exitCode = 1;
  } else
    throw Error("Live execution needs After Effects on a Windows PC or Mac.");
}
main().catch((error) => {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = error.exitCode || 1;
});
