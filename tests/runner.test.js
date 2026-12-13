const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const win = () => import("../skills/after-effects/scripts/lib/windows.mjs");

test("Windows finds installed copies and requires a choice when ambiguous", async (t) => {
  const { discover } = await win();
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "ae-mock-"));
  t.after(() => fs.rm(root, { force: true, recursive: true }));
  async function install(year) {
    const dir = path.join(
      root,
      "Adobe",
      "Adobe After Effects " + year,
      "Support Files",
    );
    await fs.mkdir(dir, { recursive: true });
    const exe = path.join(dir, "AfterFX.exe");
    await fs.writeFile(exe, "");
    return exe;
  }
  const one = await install(2026);
  assert.equal(await discover({ ProgramFiles: root }), one);
  await install(2027);
  await assert.rejects(discover({ ProgramFiles: root }), /AE_EXECUTABLE/);
  assert.equal(await discover({ AE_EXECUTABLE: one }), one);
});
test("Windows wrapper preserves spaces and Unicode and restores AE globals", async () => {
  const { wrapper } = await win();
  const dir = "C:/Temp/Test Folder",
    script = "C:/User/שלום/example.jsx";
  let ran = false,
    done = false;
  const $ = {
    global: { __aeAssistantDir: "prior" },
    evalFile(file) {
      assert.equal(file.name, script);
      assert.equal($.global.__aeAssistantDir, dir);
      ran = true;
    },
  };
  function File(name) {
    this.name = name;
    this.open = () => true;
    this.write = () => {};
    this.close = () => {
      done = true;
    };
  }
  vm.runInNewContext(wrapper(dir, script), { $, File });
  assert.equal($.global.__aeAssistantDir, "prior");
  assert.ok(ran && done);
});
test("Windows snapshot isolates scopes and reports changes", async () => {
  const { diff } = await win();
  const before = { project: "Main", scope: 1, entries: { a: ["old"] } };
  const { baseline } = await diff({}, before);
  assert.equal(
    (await diff({ baseline }, { ...before, entries: { a: ["new"] } })).total,
    1,
  );
  await assert.rejects(diff({ baseline }, { ...before, scope: 2 }), /scope/);
  await assert.rejects(diff({ baseline: "../a" }, before), /baseline/);
  await fs.unlink(path.join(os.tmpdir(), "aedev-" + baseline + ".json"));
});
