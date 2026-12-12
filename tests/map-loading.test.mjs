import test from 'node:test';
import assert from 'node:assert/strict';
import {mapHarness} from './helpers/map-view.mjs';

const settle = () => new Promise(resolve => setImmediate(resolve));
function singleTile(t, request) {
  const {map} = mapHarness(t, {width:1, height:1, request});
  map.restorePosition({x:0.5, z:0.5, level:-16});
  map.setWorld('0','overworld');
  map.progressive = false;
  return map;
}

for (const synchronous of [false,true]) {
  test(`a ${synchronous ? 'synchronous' : 'rejected'} tile failure recovers after 500 ms`, async t => {
    t.mock.timers.enable({apis:['setTimeout','Date']});
    let calls = 0;
    const map = singleTile(t, () => {
      if (++calls > 1) return Promise.resolve(null);
      const error = Error('temporary');
      if (synchronous) throw error;
      return Promise.reject(error);
    });
    const errors = [];
    map.onError = e => errors.push(e.message);
    map.ensureTiles();
    await settle();
    assert.deepEqual(errors,['temporary']);
    assert.equal(map.tiles.size,0);
    assert.equal(map.isFullyLoaded(),false);
    t.mock.timers.tick(499);
    map.ensureTiles();
    assert.equal(calls,1);
    map.dirty = false;
    t.mock.timers.tick(1);
    assert.equal(map.dirty,true);
    map.ensureTiles();
    await settle();
    assert.equal(calls,2);
    assert.equal(map.isFullyLoaded(),true);
  });
}

for (const late of ['resolve','reject']) {
  test(`old world ${late} cannot disturb the new world's request for the same tile`, async t => {
    const jobs = [], errors = [];
    const map = singleTile(t, (_action,q,{signal}) => {
      const job = Promise.withResolvers();
      jobs.push({...job,seed:q.seed,signal});
      return job.promise;
    });
    map.onError = e => errors.push(e);
    map.ensureTiles();
    map.setWorld('1','overworld');
    map.ensureTiles();
    assert.deepEqual(jobs.map(j => j.seed),['0','1']);
    assert.equal(jobs[0].signal.aborted,true);
    jobs[0][late](late === 'reject' ? Error('obsolete') : null);
    await settle();
    assert.equal(map.tiles.size,0);
    assert.deepEqual(errors,[]);
    map.ensureTiles();
    assert.equal(jobs.length,2);
    jobs[1].resolve(null);
    await settle();
    assert.equal(map.isFullyLoaded(),true);
  });
}

test('third failure stops automatic retries until the user retries the failed tile', async t => {
  t.mock.timers.enable({apis:['setTimeout','Date']});
  let calls = 0, status;
  const map = singleTile(t, async () => {
    if (++calls <= 3) throw Error('failed');
    return null;
  });
  map.onMapProgress = value => { status = value; };
  for (const delay of [500,1000]) {
    map.ensureTiles();
    await settle();
    const before = calls;
    t.mock.timers.tick(delay - 1);
    map.ensureTiles();
    assert.equal(calls,before);
    assert.equal(status.failed,0);
    t.mock.timers.tick(1);
  }
  map.ensureTiles();
  await settle();
  t.mock.timers.tick(60000);
  map.ensureTiles();
  assert.equal(calls,3);
  assert.deepEqual(status,{total:1,remaining:1,previews:0,failed:1});
  map.retryFailedTiles();
  map.ensureTiles();
  await settle();
  map.ensureTiles();
  assert.equal(calls,4);
  assert.deepEqual(status,{total:1,remaining:0,previews:0,failed:0});
});

test('leaving a failed tile cancels its scheduled redraw', async t => {
  t.mock.timers.enable({apis:['setTimeout','Date']});
  const map = singleTile(t, async (_action,q) => {
    if (q.x === 0) throw Error('temporary');
    return null;
  });
  map.ensureTiles();
  await settle();
  map.goto(128.5,0.5);
  map.ensureTiles();
  await settle();
  assert.equal(map.isFullyLoaded(),true);
  map.dirty = false;
  t.mock.timers.tick(500);
  assert.equal(map.dirty,false);
});
