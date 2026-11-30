import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(),"forge-gate-"));
  const files = [];
  const directories = new Set();
  t.after(() => {
    files.forEach((file) => unlinkSync(file));
    [...directories].sort((a,b) => b.length-a.length).forEach((directory) => rmdirSync(directory));
    rmdirSync(root);
  });
  return {
    write(relative, content) {
      const file = join(root,relative);
      const parent = dirname(file);
      mkdirSync(parent,{ recursive: true });
      for (let directory = parent; directory !== root; directory = dirname(directory)) directories.add(directory);
      if (!files.includes(file)) files.push(file);
      writeFileSync(file,content);
    },
    run(script) {
      const command = fileURLToPath(new URL(script,import.meta.url));
      return spawnSync(process.execPath,[command],{cwd:root,encoding:"utf8"});
    },
  };
}

test("the dependency gate rejects an AI package even without an import", (t) => {
  const project = fixture(t);
  project.write("package.json",JSON.stringify({ dependencies: { clsx: "1.0.0" } }));
  assert.equal(project.run("./check-no-ai.mjs").status,0);
  project.write("package.json",JSON.stringify({ dependencies: { openai: "1.0.0" } }));
  const denied = project.run("./check-no-ai.mjs");
  assert.equal(denied.status,1);
  assert.match(denied.stderr,/prohibited AI\/ML dependency/);
});

test("the public copy gate rejects unfinished labels and bare hash links", (t) => {
  const project = fixture(t);
  project.write("packages/ui/src/copy-catalogue.json","{}");
  project.write("app/src/app/gyms/page.tsx","<a href=\"/gyms\">Find gyms</a>");
  assert.equal(project.run("./check-copy.mjs").status,0);
  project.write("app/src/app/gyms/page.tsx","<a href=\"#\">Coming soon</a>");
  const denied = project.run("./check-copy.mjs");
  assert.equal(denied.status,1);
  assert.match(denied.stderr,/unfinished public copy or dead link/);
});
