import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,step,states,id,reading,root,observation,pathFrom,skies,gate} from './site/world.js';
import {readFileSync} from 'node:fs';

test('every link resolves, every state is reachable, and every sky has an exit',()=>{
  const routes=new Map([[id(start),'']]), exits=new Set(), seen=new Set();
  assert.equal(states.size,1536);
  assert.equal(id(start),'0c6');
  for(const [label,route] of routes) {
    const v=states.get(label), body=observation(v);
    assert.deepEqual(JSON.parse(readFileSync('dist/sky/'+label+'.json')),body);
    assert.deepEqual(pathFrom('#0c6.'+route).path.at(-1),v);
    assert.equal(body.view,root+'#'+label);
    assert.ok(JSON.stringify(body).length<670);
    if(gate(v))exits.add(body.sky);
    seen.add(reading(v).title);
    for(const [move,url] of Object.entries(body.next)){
      assert.ok(url.startsWith(root+'sky/'));
      const n=url.slice(-8,-5);
      assert.deepEqual(states.get(n),step(v,move));
      if(!routes.has(n))routes.set(n,route+move);
    }
  }
  assert.equal(seen.size,18);
  assert.deepEqual(exits,new Set(skies));
  assert.equal(routes.size,states.size);
});
test('first observation and invalid replay links',()=>{
  const intro=JSON.parse(readFileSync('dist/start.json'));
  assert.deepEqual(intro.next,observation(start).next);
  assert.throws(()=>step(start,'x'));
  assert.deepEqual(pathFrom('#zzzz.x').path,[start]);
  assert.equal(pathFrom('#0c6.pe<t').moves,'pe');
  assert.equal(pathFrom('#0c6.'+'d'.repeat(1500)).moves.length,1024);
});

test('guide and static graph agree, cycles can be explored in either direction',()=>{
  const guide=readFileSync('skills/universe-without-instructions/SKILL.md','utf8');
  for(const file of ['llms.txt','skill.md'])assert.equal(readFileSync('dist/'+file,'utf8'),guide);
  const intro=JSON.parse(readFileSync('dist/start.json'));
  assert.ok(guide.includes(root+'start.json'));
  assert.ok(guide.includes(intro.view));
  for(const v of states.values())for(const key of 'eptd'){
    let next=v;
    for(let i=0;i<8;i++)next=step(next,key);
    assert.deepEqual(next,v);
  }
});
