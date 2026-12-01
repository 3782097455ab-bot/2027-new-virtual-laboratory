import test from 'node:test';
import assert from 'node:assert/strict';
import {readPlayerEvent} from '../src/lib/playerEvent.ts';

const frame = {};
const origin = 'http://127.0.0.1:4175';
const data = {type:'experiment9-player', experiment:9, run:'session-A', index:1, ready:true, metrics:{left:0, top:4, width:1280}};
const event = {origin, source:frame, data};
const read = (input, run='session-A') => readPlayerEvent(input, origin, frame, run, 71);

test('the current frame reports a ready or pending slide', () => {
  assert.equal(read(event).ready,true);
  assert.equal(read({...event,data:{...data,metrics:null}}).ready,false);
  assert.equal(read({...event,data:{...data,type:'experiment9-player-error'}}).failed,true);
});
test('a previous run, different frame, origin or experiment cannot change player state', () => {
  for(const input of [{...event,source:{}},{...event,source:null},{...event,origin:'https://example.invalid'},
    {...event,data:{...data,experiment:4}},{...event,data:{...data,run:'old'}}]) assert.equal(read(input),null);
  assert.equal(read(event,'session-B'),null);
});
test('out of range slides and incomplete geometry are ignored', () => {
  for(const delta of [{index:71},{index:-1},{index:2.5},{ready:'true'},{metrics:{width:1}},
    {metrics:{left:0,top:0,width:Infinity}},{metrics:{left:NaN,top:0,width:2}}])
    assert.equal(read({...event,data:{...data,...delta}}),null);
});
