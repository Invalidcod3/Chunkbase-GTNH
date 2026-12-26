import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { isBuiltin } from "node:module";
import vm from "node:vm";
import { parse } from "./vendor/acorn/acorn.mjs";

// Parse and link the whole browser graph in one Node process. No module is
// evaluated, so DOM, Worker and provider startup side effects cannot run.
if (!vm.SourceTextModule) {
  const flag = "--experimental-vm-modules";
  if (process.execArgv.includes(flag)) throw Error("Node VM modules unavailable");
  const child = spawnSync(process.execPath, [flag,"--no-warnings",...process.argv.slice(1)], {stdio:"inherit"});
  if (child.error) throw child.error;
  process.exit(child.status ?? 1);
}
const root = fileURLToPath(new URL("../", import.meta.url)),
  dist = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "dist");
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(target)));
    else files.push(target);
  }
  return files;
}
const files = await walk(dist), names = new Set(files), errors = [];
const modules = new Map(), edges = new Map();
const relative = file => path.relative(dist,file).split(path.sep).join("/");
const generation = file => relative(file).match(/^r\/([^/]+)\//)?.[1];
function checkLink(from, reference, kind="import") {
  const absolute=reference.startsWith("/");
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference)) return;
  if (kind==="import" && !absolute && !/^\.{1,2}\//.test(reference)) return;
  const url=absolute ? new URL("."+reference,pathToFileURL(dist+path.sep)) : new URL(reference,pathToFileURL(from));
  if (url.pathname.endsWith("/")) return;
  const target=fileURLToPath(url);
  // Check spelling against the directory listing even on Windows.
  if (!names.has(target)) errors.push(relative(from) + " → " + reference);
  // index.html chooses the generation. Shared images may live at the root,
  // but a retained page must use its own modules, workers and data files.
  else if (/\.m?js$/i.test(from) && /\.(?:m?js|json)$/i.test(target) && generation(from)!==generation(target))
    errors.push("Cross-generation reference: " + relative(from) + " → " + reference);
  return target;
}

function literal(node) {
  if (node?.type==="Literal" && typeof node.value==="string") return node.value;
  if (node?.type==="TemplateLiteral" && !node.expressions.length) return node.quasis[0].value.cooked;
}
function importMetaURL(node) {
  return node?.type==="MemberExpression" && node.object.type==="MetaProperty" &&
    node.object.meta.name==="import" && node.object.property.name==="meta" &&
    (node.computed ? literal(node.property) : node.property.name)==="url";
}
// The VM linker only sees static imports. Read the other literal paths from
// the syntax tree without evaluating expressions in the inspected module.
function checkLazyLinks(file,source) {
  if (!source.includes("import")) return;
  const pending=[parse(source,{ecmaVersion:"latest",sourceType:"module"})];
  while (pending.length) {
    const node=pending.pop();
    if (node.type==="ImportExpression") {
      const path=literal(node.source);
      if (path!==undefined) checkLink(file,path);
    } else if (node.type==="NewExpression" && node.callee.type==="Identifier" &&
        node.callee.name==="URL" && importMetaURL(node.arguments[1])) {
      const path=literal(node.arguments[0]);
      if (path!==undefined) checkLink(file,path,"url");
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child?.type) pending.push(child);
      } else if (value?.type) pending.push(value);
    }
  }
}
for (const file of files) {
  if (/\.m?js$/.test(file)) {
    const source = await readFile(file, "utf8");
    let module;
    try {
      module = new vm.SourceTextModule(source,{identifier:file});
    } catch (error) {
      // Keep the line and column diagnostic on invalid source.
      const result = spawnSync(process.execPath,["--check",file],{encoding:"utf8"});
      errors.push(result.stderr || relative(file) + ": " + error.message);
      continue;
    }
    modules.set(file,module);
    const imports = module.moduleRequests?.map(r=>r.specifier) ?? module.dependencySpecifiers;
    const dependencies = [];
    for (const specifier of imports) {
      if (relative(file)==="start-local.mjs" && isBuiltin(specifier)) continue;
      const target = checkLink(file,specifier);
      if (target) dependencies.push(target);
      else errors.push(relative(file) + ": unsupported browser import " + specifier);
    }
    edges.set(file,dependencies);
    try {checkLazyLinks(file,source);}
    catch (error) {errors.push(relative(file) + ": " + error.message);}
  } else if (file.endsWith(".json")) JSON.parse(await readFile(file, "utf8"));
}
const html = await readFile(path.join(dist, "index.html"), "utf8");
for (const match of html.matchAll(/(?:src|href)="(\.\/[^"?#]+)"/g))
  checkLink(path.join(dist, "index.html"), match[1]);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
if (ids.length !== new Set(ids).size) errors.push("Duplicate HTML IDs");
const appEntry = html.match(/<script\b[^>]*\bsrc="(\.\/(?:[^"]+\/)?app\.js)"/)?.[1];
if (!appEntry) throw new Error("Missing map entry in index.html");
const entry = path.join(dist,appEntry), current = path.dirname(entry);
const app = await readFile(entry, "utf8");
for (const match of app.matchAll(/\$\(['"]([^'"]+)['"]\)/g))
  if (!ids.includes(match[1])) errors.push("Missing DOM target: " + match[1]);
for (const match of app.matchAll(/:\s*['"]([a-z0-9_]+)['"]/g)) {
  if (
    match[1].includes("hee_") ||
    match[1].includes("galacticraft_") ||
    match[1].includes("galaxyspace_")
  )
    checkLink(path.join(dist, "app.js"), "./assets/" + match[1] + ".png");
}
const visited = new Set(), stack = [];
function visit(file) {
  const cycle = stack.indexOf(file);
  if (cycle !== -1) {
    errors.push("Static import cycle: " + [...stack.slice(cycle),file].map(relative).join(" → "));
    return;
  }
  if (visited.has(file)) return;
  visited.add(file);
  stack.push(file);
  for (const dependency of edges.get(file) ?? []) visit(dependency);
  stack.pop();
}
visit(entry);
const startupCount = visited.size;
// Apply current design rules only to the generation selected by index.html.
// Old releases predate the optional catalog loader. Still link every file.
if (names.has(path.join(current,"ui-catalog.js"))) {
  for (const name of ["data/vegetation-catalog.js","assets/vegetation/catalog.js","assets/resources/catalog.js"]) {
    if (visited.has(path.join(current,name))) errors.push("Startup loads optional catalog: " + name);
  }
}
for (const file of modules.keys()) if (file.startsWith(current + path.sep)) visit(file);
if (!errors.length) {
  for (const [file,module] of modules) {
    if (module.status !== "unlinked" || relative(file)==="start-local.mjs") continue;
    try {
      await module.link((specifier,from) => {
        const target = checkLink(from.identifier,specifier);
        if (!modules.has(target)) throw Error("Not a JavaScript module: " + specifier);
        return modules.get(target);
      });
    } catch (error) {
      errors.push(relative(file) + ": " + error.message);
    }
  }
}
if (files.some((file) => /\.(jar|class|zip|properties|cfg)$/i.test(file)))
  errors.push("Private runtime material present in static output");
if (errors.length) throw new Error(errors.join("\n"));
console.log(
  `Validated ${files.length} static files, ${modules.size} modules (${startupCount} at startup), imports and local references.`,
);
