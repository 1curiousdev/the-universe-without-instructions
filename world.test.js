import {test} from 'node:test';
import assert from 'node:assert/strict';
import {start,step,states,id,reading,root,observation,pathFrom,encode,decode,skies,gate,canFollow} from './site/world.js';
import {readFileSync} from 'node:fs';

test('every link resolves, every state is reachable, and every sky has an exit',()=>{
  const routes=new Map([[id(start),'']]), exits=new Set(), seen=new Set();
  assert.equal(states.size,2048);
  assert.equal(id(start),'0c6');
  for(const [label,route] of routes) {
    const v=states.get(label), body=observation(v);
    assert.deepEqual(JSON.parse(readFileSync('dist/sky/'+label+'.json')),body);
    assert.deepEqual(pathFrom('#0c6.'+route).path.at(-1),v);
    assert.equal(body.view,root+'#'+label);
    assert.equal(body.mark,root+'sky/'+label+'.json');
    assert.equal(Boolean(body.next.m),canFollow(v));
    assert.equal(Boolean(body.next.x),gate(v));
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
  assert.equal(seen.size,24);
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
    const period=v[0]===3?(key==='d'?24:2):8;
    for(let i=0;i<period;i++)next=step(next,key);
    assert.deepEqual(next,v);
  }
});

test('every state can reach the start again, including from the new sky',()=>{
  const reverse=new Map([...states.keys()].map(k=>[k,[]]));
  for (const [from,state] of states) {
    for(const key of Object.keys(observation(state).next)) {
      reverse.get(id(step(state,key))).push(from);
    }
  }
  const seen=new Set([id(start)]);
  for(const k of seen)for(const from of reverse.get(k))seen.add(from);
  assert.equal(seen.size,states.size);
});

test('first release addresses, routes and agent playtest are preserved',()=>{
  for (const [label,[s,a,b,c]] of states)if (s<3) {
    assert.equal(label,((s*512+a*64+b*8+c)*1063%1536).toString(36).padStart(3,'0'));
  }
  for (const [path,end] of [['etxdx','0et'],['etxdxpppppttx','10i'],['ddeptteeexdx','110']]) {
    assert.equal(id(pathFrom('#0c6.'+path).path.at(-1)),end);
  }
  assert.deepEqual(pathFrom('#0ET').path[0],states.get('0et'));
});
test('compare links restore both branches and tolerate malformed input',()=>{
  const both=decode('#0C6.DDDMEP~0C6.DDDMPE');
  assert.ok(!both.clipped);
  assert.equal(encode(both,both.mark),'#0c6.dddmep~0c6.dddmpe');
  assert.deepEqual(both.path.at(-1),[3,4,0,6]);
  assert.deepEqual(both.mark.path.at(-1),[3,4,0,0]);
  assert.equal(decode('#0c6~invalid').mark,null);
  assert.equal(decode('#0c6~0c6.m').clipped,true);
  assert.equal(decode('#0c6.DDDMjunk').moves,'dddm');
  assert.equal(decode('#0c6.pe~0c6.ep').path.at(-1).join(),decode('#0c6.ep').path.at(-1).join());
});
