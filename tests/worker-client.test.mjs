import test from "node:test";
import assert from "node:assert/strict";
import { WorkerClient } from "../dist/engine/worker-client.js";
import { biomeRegistry } from "../dist/engine/catalog.js";
import { packOreDisplay } from "../dist/engine/ore-display.js";
function fixture() {
  const worker = {
    messages: [],
    postMessage(message) {
      this.messages.push(message);
    },
    terminate() {
      this.terminated = true;
    },
  };
  let creations = 0;
  const client = new WorkerClient(() => {
    creations++;
    return worker;
  });
  return { worker, client, creations: () => creations };
}
test('ore replies retain display variants, optional fields and terrain status across the worker boundary',async()=>{
  const {worker,client}=fixture();
  const base={id:'same',name:'ore',color:'#efefef',icon:'iVBORw0KGgoA',display:'custom',x:0};
  const rows=[base,{...base,x:1},{...base,x:2,icon:'iVBORw0KGgoB'},{...base,x:3,materials:undefined}];
  for (const result of [rows,{items:rows,terrainFallback:'test'}]) {
    const packed=packOreDisplay(result);
    assert.equal(packed.oreDisplays.length,3);
    const response=client.request('predictResources',{mode:'ORES'});
    const message=worker.messages.at(-1);
    assert.equal(message.oreDisplayProtocol,1);
    worker.onmessage({data:{...message,...structuredClone(packed)}});
    assert.deepEqual(await response,result);
  }
  for (const result of [null,[],[base],{items:null},{basis:'seed',options:[null,base]},[{...base,materials:[]},base]])
    assert.equal(packOreDisplay(result),undefined);
  for (const query of [{mode:'FLUID'},{mode:'ORES',verifyPoint:true}]) {
    const response=client.request('predictResources',query);
    const message=worker.messages.at(-1);
    assert.equal(message.oreDisplayProtocol,undefined);
    worker.onmessage({data:{...message,result:null}});
    assert.equal(await response,null);
  }
  client.close();
});
test("switching worlds keeps one worker and discards delayed responses", async () => {
  const { client, worker, creations } = fixture();
  const old = client.request("predictStructures", { dimension: "moon" });
  const rejected = assert.rejects(old, /CANCELLED/);
  const previous = worker.messages.at(-1);
  client.reset();
  await rejected;
  const current = client.request("predictStructures", { dimension: "end" });
  const message = worker.messages.at(-1);
  worker.onmessage({
    data: { id: previous.id, epoch: previous.epoch, result: ["old"] },
  });
  worker.onmessage({
    data: { id: message.id, epoch: message.epoch, result: ["new"] },
  });
  assert.deepEqual(await current, ["new"]);
  for (let i = 0; i < 20; i++) client.reset();
  assert.equal(creations(), 1);
  assert.equal(worker.terminated, undefined);
});
test("reordered worker palette is mapped by namespace, not numeric position", async () => {
  const { client, worker } = fixture();
  const result = client.request("sampleBiomes", {});
  const message = worker.messages.at(-1);
  const palette = [
    "amidst:hee_enchanted_island",
    "amidst:central_end",
    "amidst:end_void",
  ];
  worker.onmessage({
    data: { ...message, result: new Uint16Array([0, 2, 1, 0]), palette },
  });
  assert.deepEqual(
    [...(await result)].map((index) => biomeRegistry.at(index).key),
    [palette[0], palette[2], palette[1], palette[0]],
  );
});
test("incompatible palette fails explicitly instead of producing a blank tile", async () => {
  const { client, worker } = fixture();
  for (const payload of [
    { result: new Uint16Array([0]) },
    { result: new Uint16Array([0]), palette: ["unknown:biome"] },
    { result: new Uint16Array([5]), palette: ["amidst:end_void"] },
  ]) {
    const response = client.request("sampleBiomes", {});
    const check = assert.rejects(response, /刷新|未声明/);
    worker.onmessage({ data: { ...worker.messages.at(-1), ...payload } });
    await check;
  }
});
test("unsupported maps return null and a worker failure rejects pending and new work", async () => {
  const { client, worker } = fixture();
  const missing = client.request("sampleBiomes", {});
  worker.onmessage({ data: { ...worker.messages.at(-1), result: null } });
  assert.equal(await missing, null);
  const pending = client.request("predictStructures", {});
  const rejected = assert.rejects(pending, /刷新/);
  worker.onerror();
  await rejected;
  await assert.rejects(client.request("predictStructures", {}), /刷新/);
});

test("a worker palette survives cancelled jobs and is reused until the worker announces a new version", async () => {
  const { client, worker } = fixture();
  const controller = new AbortController();
  const first = client.request("sampleBiomes", {}, { signal: controller.signal });
  const cancelled = assert.rejects(first, /CANCELLED/);
  assert.equal(worker.messages.at(-1).paletteProtocol, 1);
  controller.abort();
  await cancelled;
  const keys = ["amidst:end_void", "amidst:central_end"];
  const announce = (version, keys) => worker.onmessage({ data: { type: "biomePalette", version, keys } });
  const sample = (version, values) => {
    const response = client.request("sampleBiomes", {});
    worker.onmessage({ data: { ...worker.messages.at(-1), result: values, paletteVersion: version } });
    return response;
  };
  announce(2, keys);
  client.reset();
  for (let i = 0; i < 2; i++) {
    const buffer = new Uint16Array([1, 0]);
    assert.equal(await sample(2, buffer), buffer);
    assert.deepEqual([...buffer], keys.slice().reverse().map(key => biomeRegistry.get(key).index));
  }
  await assert.rejects(sample(3, new Uint16Array([0])), /刷新/);
  await assert.rejects(sample(2, new Uint16Array([90])), /未声明/);
  announce(3, [...keys, "amidst:hee_enchanted_island"]);
  assert.deepEqual([...(await sample(3, new Uint16Array([2])))], [biomeRegistry.get("amidst:hee_enchanted_island").index]);
});
