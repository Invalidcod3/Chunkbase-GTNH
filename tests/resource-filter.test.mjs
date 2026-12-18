import test from 'node:test';
import assert from 'node:assert/strict';
import {limitResourceText,resourceFilterDraft,resourceRangeError,resourceTextLimit} from '../dist/resource-filter.js';

const current={id:'',text:'',minimum:3,minY:25,maxY:128,excludedIds:['tin']};

test('resource text respects the DOM limit without splitting supplementary characters',()=>{
  assert.equal(resourceTextLimit,512);
  for(const [text,expected] of [['🪨'.repeat(257),'🪨'.repeat(256)],['a'.repeat(511)+'🪨','a'.repeat(511)]])
    assert.equal(limitResourceText(text),expected);
});

test('switching layers keeps only accepted numeric values for the hidden group',()=>{
  const fluid=resourceFilterDraft('FLUID',current,{text:'oil',minimum:10,id:'',minY:150,maxY:140});
  assert.deepEqual(fluid,{...current,minimum:10,text:'oil'});
  assert.equal(resourceRangeError(fluid),undefined);
  const ore=resourceFilterDraft('ORES',fluid,{text:'copper',minimum:-1,minY:44,maxY:255,excludedIds:[]});
  assert.deepEqual(ore,{...fluid,minY:44,maxY:255,text:'copper',excludedIds:[]});
  assert.equal(resourceRangeError(ore),undefined);
  assert.deepEqual(current.excludedIds,['tin']);
});

test('an invalid active range cannot commit resource search or checkbox changes',()=>{
  for(const [mode,changes,error] of [
    ['FLUID',{minimum:-1},'minimum'],['FLUID',{minimum:429497},'minimum'],['FLUID',{minimum:NaN},'minimum'],
    ['ORES',{minY:129},'height'],['ORES',{maxY:256},'height'],['ORES',{minY:2.5},'height'],
  ]){
    const before=structuredClone(current);
    const draft=resourceFilterDraft(mode,current,{...current,text:'oil',excludedIds:['silver'],...changes});
    assert.equal(resourceRangeError(draft),error);
    assert.deepEqual(current,before);
  }
  assert.equal(resourceRangeError({minY:0,maxY:255,minimum:429496}),undefined);
});
