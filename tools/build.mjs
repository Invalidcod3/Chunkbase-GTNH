import { readFile, mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { zipStore } from "../dist/export.js";
import { releaseFiles, sourceDirectories, sourceFiles as rootFiles } from "./release-runtime.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const check = spawnSync(
  process.execPath,
  [path.join(root, "tools/check.mjs")],
  { stdio: "inherit", cwd: root },
);
if (check.status !== 0) process.exit(check.status || 1);
async function collect(directory, prefix = "") {
  const files = [];
  for (const name of await releaseFiles(directory)) {
    files.push([prefix + name, new Uint8Array(await readFile(path.join(directory, name)))]);
  }
  return files.sort(([a], [b]) => a.localeCompare(b));
}
const files = await collect(path.join(root, "dist"));
const out = path.join(root, "artifacts");
await mkdir(out, { recursive: true });
const target = path.join(out, "amidst-gtnh-web-static.zip");
const buffer = Buffer.from(await zipStore(files).arrayBuffer());
await writeFile(target, buffer);
await writeFile(
  path.join(out, "SHA256SUMS.txt"),
  `${createHash("sha256").update(buffer).digest("hex")}  amidst-gtnh-web-static.zip\n`,
);
console.log(
  `Packaged ${files.length} files (${Math.round(buffer.length / 1024)} KiB): artifacts/amidst-gtnh-web-static.zip`,
);
const sourceFiles = [];
for (const name of sourceDirectories)
  sourceFiles.push(...await collect(path.join(root, name), name + "/"));
for (const name of rootFiles)
  sourceFiles.push([
    name,
    new Uint8Array(await readFile(path.join(root, name))),
  ]);
const source = Buffer.from(await zipStore(sourceFiles).arrayBuffer());
await writeFile(path.join(out, "amidst-gtnh-web-source.zip"), source);
await writeFile(
  path.join(out, "SHA256SUMS.txt"),
  `${createHash("sha256").update(buffer).digest("hex")}  amidst-gtnh-web-static.zip\n${createHash("sha256").update(source).digest("hex")}  amidst-gtnh-web-source.zip\n`,
);
console.log(
  `Packaged source (${Math.round(source.length / 1024)} KiB): artifacts/amidst-gtnh-web-source.zip`,
);
