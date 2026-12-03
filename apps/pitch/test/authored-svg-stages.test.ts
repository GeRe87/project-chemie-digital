import test from 'node:test';
import assert from 'node:assert/strict';
import {svgStageContract} from '../src/authored-svg-stages.ts';
import {safeSvgAttribute} from '../src/teaching-svg-runtime.ts';
test('authored stages accept only a bounded inert drawing contract',()=>{
 assert.deepEqual(svgStageContract('3','cumulative'),{count:3,mode:'cumulative'});
 for(const count of [null,'','0','11','Infinity','2.5'])assert.equal(svgStageContract(count,'exclusive'),undefined);
 assert.equal(svgStageContract('2','arbitrary'),undefined);
 assert.deepEqual(svgStageContract('5','exclusive'),{count:5,mode:'exclusive'});
 assert.deepEqual(svgStageContract('10','exclusive'),{count:10,mode:'exclusive'});
 assert.equal(safeSvgAttribute('data-svg-stage','10'),true);
 assert.equal(safeSvgAttribute('data-svg-stage','11'),false);
 assert.equal(safeSvgAttribute('data-teaching-stage-count','5'),true);
 assert.equal(safeSvgAttribute('data-teaching-tilt','319,230'),true);
 assert.equal(safeSvgAttribute('data-teaching-tilt','url(test)'),false);
 assert.equal(safeSvgAttribute('data-tilt-layer','appear'),true);
 assert.equal(safeSvgAttribute('data-teaching-stage-count','40'),false);
 assert.equal(safeSvgAttribute('data-teaching-stage-mode','cumulative'),true);
 assert.equal(safeSvgAttribute('data-teaching-stage-group','regression-repeats'),true);
 for(const value of ['','two groups','url(https://example.invalid)']) {
  assert.equal(safeSvgAttribute('data-teaching-stage-group',value),false);
 }
 assert.equal(safeSvgAttribute('onclick','doSomething()'),false);
});

test('authored stage motion accepts only built-in presets', () => {
  for (const preset of ['stir', 'warm', 'clock', 'deplete', 'sample', 'spray', 'evaporate', 'transfer', 'esi-drop', 'esi-vapor', 'esi-ion', 'liquid', 'particle', 'feed', 'measure-focus', 'measure-trace', 'slice-sweep', 'slice-low', 'slice-high', 'factor-column', 'stage-note']) {
    assert.equal(safeSvgAttribute('data-stage-motion', preset), true);
  }
  for (const value of ['spin', 'stir warm', 'stir; color:red', 'url(https://example.invalid)']) {
    assert.equal(safeSvgAttribute('data-stage-motion', value), false);
  }
});
