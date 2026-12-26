import assert from 'node:assert/strict';
import {createViewportScan} from '../../dist/viewport-scan.js';

// Supply only the page callbacks that the test observes.
export function testViewportScan(options) {
  return createViewportScan({
    onBusy() {}, onBatch() {}, onComplete() {}, onError:assert.fail,
    holdRefinement:assert.fail, ...options,
  });
}
