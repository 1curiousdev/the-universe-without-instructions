import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {decode,encode,shareURL,repo} from './site/world.js';
import {signals} from './site/signals.js';

const read=file=>readFileSync('dist/'+file,'utf8');
test('replays stay bounded, including a mark, and copies omit all search parameters',()=>{
  const full='0c6.'+'d'.repeat(1024);
  const fragment='#'+full+'~'+full;
  const route=decode(fragment);
  assert.equal(route.clipped,false);
  assert.equal(encode(route,route.mark),fragment);
  const clipped=decode(fragment+'t'.repeat(250000));
  assert.equal(clipped.clipped,true);
  assert.equal(clipped.mark,null);
  assert.equal(decode('#0c6.d~0c6.p~0c6.e').mark,null);
  assert.equal(decode('#0c6.'+'d'.repeat(2048)).moves.length,1024);
  assert.equal(decode('#0c6.edd%20unrelated').moves,'edd');
  const page=new URL('https://example.org/universe/?local=1&ref=unrelated#0c6');
  assert.equal(shareURL(page,'#0c6.d'),'https://example.org/universe/#0c6.d');
});
test('a trusted first move makes at most one fixed, same-origin request',async()=>{
  const calls=[];
  const counter=signals({request:async(...args)=>{calls.push(args);return {ok:true}}});
  assert.equal(calls.length,0);
  await counter.move(false);
  assert.equal(calls.length,0);
  await Promise.all([counter.move(true),counter.move(true)]);
  assert.deepEqual(calls,[['played.json',{mode:'same-origin',credentials:'omit',
    redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'}]]);
  assert.equal(await counter.vote('other',true),false);
  assert.equal(await counter.vote('skies',false),false);
  assert.equal(await counter.vote('hints',true),true);
  assert.equal(await counter.vote('harder',true),false);
  assert.equal(calls.length,2);
  assert.equal(calls[1][0],'vote/hints.json');
  assert.deepEqual(calls[1][1],calls[0][1]);
});
test('privacy preferences suppress the play signal and network failures stay local',async()=>{
  let count=0;
  const request=async()=>{count++;throw new Error('offline')};
  for (const opts of [{local:true},{doNotTrack:'1'},{globalPrivacyControl:true}]) {
    const session=signals({request,...opts});
    assert.equal(session.paused,true);
    await session.move(true);
  }
  assert.equal(count,0);
  const session=signals({request});
  assert.equal(await session.move(true),false);
  assert.equal(await session.vote('controls',true),false);
  assert.equal(count,2);
});
test('versioned source, local assets and release checksums agree',()=>{
  const version='v'+JSON.parse(readFileSync('package.json')).version;
  const intro=JSON.parse(read('start.json'));
  const html=read('index.html');
  for(const link of [repo+'/tree/'+version+'/site',repo+'/blob/'+version+'/SECURITY.md']){
    assert.ok(html.includes(link));
    assert.ok(read('llms.txt').includes(link));
    assert.ok([intro.source,intro.privacy].includes(link));
  }
  assert.match(html,/default-src 'none'/);
  assert.doesNotMatch(html,/<(?:script|iframe|img)[^>]+src="https?:/i);
  for(const file of readdirSync('site'))assert.equal(read(file),readFileSync('site/'+file,'utf8'));
  const list=read('SHA256SUMS.txt').trim().split('\n');
  assert.equal(list.length,2063);
  for(const line of list){
    const [hash,file]=line.split('  ');
    assert.match(file,/^(?:(?:vote|sky)\/)?[a-z0-9]+\.[a-z]+$/);
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),hash);
  }
});
