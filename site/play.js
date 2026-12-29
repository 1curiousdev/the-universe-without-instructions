import {skies,verbs,keys,gate,start,id,reading,decode,encode,canFollow,step,shareURL} from './world.js';
import {signals} from './signals.js';
import {renderer} from './render.js';

const $ = s=>document.querySelector(s);
const show=renderer();
const local=new URLSearchParams(location.search).has('local');
const counter=signals({request:(...args)=>fetch(...args), local,
  doNotTrack:navigator.doNotTrack, globalPrivacyControl:navigator.globalPrivacyControl});
if(counter.paused) $('#privacy').textContent='First-move counting is off for this page.';
if(local) $('#suggest').hidden=true;
const choices=document.querySelectorAll('[data-vote]');
choices.forEach(button=>button.onclick=async event=>{
  if(!event.isTrusted)return;
  choices.forEach(b=>b.disabled=true);
  const ok=await counter.vote(button.dataset.vote,true);
  if(ok){
    button.classList.add('chosen');
    $('#receipt').textContent='Request sent. Thank you for playing.';
  }else{
    $('#receipt').textContent='Could not send. Try again or keep playing.';
    choices.forEach(b=>b.disabled=false);
  }
});
let {path,moves,mark,clipped}=decode(location.hash);
let cursor=path.length-1, replay, older=false, notification;
function announce(message){
  clearTimeout(notification);
  $('#toast').textContent=message;
  notification=setTimeout(()=>$('#toast').textContent='',2400);
}
const label=n=>String(n).padStart(3,'0');
const hash=i=>encode({path,moves:moves.slice(0,i)},mark);
const snapshot=()=>({path:path.slice(0,cursor+1),moves:moves.slice(0,cursor)});
function compare(v) {
  $('#comparison').hidden=!mark;
  $('#mark').disabled=!!replay;
  $('#mark').textContent=mark?'Update mark':'＋ Mark sky';
  if (!mark) return;
  const ref=mark.path.at(-1);
  for (const [name,route,state] of [['marked',mark,ref],['current',snapshot(),v]]) {
    $('#'+name).textContent=skies[state[0]]+' · '+state.slice(1).join(' / ');
    $('#'+name+'-path').textContent=encode(route).slice(1);
  }
  const sameSky=v[0]===ref[0];
  const n=v.slice(1).filter((a,i)=>a!==ref[i+1]).length;
  const identical=encode(mark)===encode(snapshot());
  $('#match').textContent=identical?'Moment marked. Try another move.':
    !sameSky?'Different skies. Compare the same pulse.':
    !n?'Different paths, identical sky.':
    n===1?'One moon moved.':n===2?'Two moons moved.':'All three moons moved.';
  $('#swap').disabled=$('#return').disabled=!!replay||identical;
}
function restore(swap) {
  const active=snapshot();
  path=mark.path.slice(); moves=mark.moves; cursor=moves.length;
  if(swap) mark=active;
  draw();
}
$('#mark').onclick=()=>{mark=snapshot();draw();announce('Sky marked')};
$('#clear').onclick=()=>{mark=null;draw()};
$('#return').onclick=()=>restore(false);
$('#swap').onclick=()=>restore(true);
function draw(){
  const v=path[cursor], {note,title}=reading(v);
  $('#coord').textContent='Sky 0'+(v[0]+1);
  $('#name').textContent=skies[v[0]];
  $('#sector').textContent='Signal '+id(v).toUpperCase();
  $('#ticks').textContent='Turn '+label(cursor);
  $('#tag').textContent=gate(v)?'Passage open':canFollow(v)?'A trail appears':'Observation';
  $('#event').textContent=title; $('#note').textContent=note;
  $('#spoken').textContent=skies[v[0]]+' · Ember, Pearl, Tide at '+v.slice(1).join(', ');
  document.querySelectorAll('#pulses span').forEach((node,i)=>node.textContent='0'+v[i+1]);
  $('#cross').hidden=!gate(v);
  $('#follow').hidden=!canFollow(v);
  compare(v);
  $('#undo').disabled=!cursor||!!replay;
  $('#reset').disabled=!cursor&&id(path[0])===id(start)&&!replay;
  $('#replay').disabled=!moves.length;
  $('#replay').textContent=replay?'Stop replay':'▷ Replay path';
  $('#hint').textContent=cursor?'Select an entry to return to that moment. Copy path keeps a link to this journey.':'Try a pulse. Watch which moons respond. Leave whenever you like.';
  const limit=older?cursor:6;
  $('#more').hidden=cursor<=6;
  $('#more').textContent=older?'Show recent turns':'Show earlier turns';
  $('#log').replaceChildren();
  for(let i=cursor;i>Math.max(0,cursor-limit);i--){
    const s=path[i], rec=reading(s);
    const row=document.createElement('li'), anchor=document.createElement('a');
    anchor.href=hash(i);
    const fields=[label(i),verbs[keys.indexOf(moves[i-1])],s.slice(1).join(' · '),skies[s[0]],rec.title];
    anchor.setAttribute('aria-label','Return to turn '+fields.join(', '));
    fields.forEach((field,j)=>{
      const node=document.createElement(j===1||j===4?'b':'span');
      node.textContent=field;anchor.append(node);
    });
    row.append(anchor); $('#log').append(row);
  }
  show(v,mark?.path.at(-1));
  if(!counter.paused)$('#optout').href='?local=1'+hash(cursor);
  if(clipped){announce('Invalid path. Showing the last valid sky.');clipped=false}
  if(!replay) history.replaceState(null,'',hash(cursor));
}
function truncate(){
  clearInterval(replay);replay=null;path.length=cursor+1;moves=moves.slice(0,cursor);
}
function act(k) {
  if((k==='x'&&!gate(path[cursor]))||(k==='m'&&!canFollow(path[cursor])))return;
  truncate();
  if(cursor===1024){path.shift();moves=moves.slice(1);cursor--}
  path.push(step(path[cursor],k));moves+=k;cursor++;draw();
}
document.querySelectorAll('[data-key]').forEach(button=>button.onclick=event=>{act(button.dataset.key);counter.move(event.isTrusted)});
$('#undo').onclick=()=>{if(cursor){cursor--;truncate();draw()}};
$('#reset').onclick=()=>{cursor=0;path=[start];truncate();draw()};
$('#more').onclick=()=>{older=!older;draw()};
$('#replay').onclick=()=>{
  if(replay){cursor=path.length-1;truncate();draw();return}
  cursor=0;
  replay=setInterval(()=>{
    cursor++;
    if(cursor===path.length-1)truncate();
    draw();
  },1250);
  draw();
};
addEventListener('hashchange',()=>{
  clearInterval(replay);replay=null;
  ({path,moves,mark,clipped}=decode(location.hash));cursor=path.length-1;draw();
});
async function copy(text,confirmation) {
  try{await navigator.clipboard.writeText(text);announce(confirmation)}
  catch{
    const input=$('#manual textarea');input.value=text;
    $('#manual').showModal();input.select();
  }
}
$('#share').onclick=()=>copy(shareURL(location,hash(cursor)),'Path copied');
$('#demo').onclick=()=>{$('#about').close();location.hash='0c6.ep~0c6.pe'};
$('#copy').onclick=async()=>{
  $('#agents').close();await copy($('#invite').textContent,'Invitation copied');
};
document.querySelectorAll('[data-dialog]').forEach(button=>{
  button.onclick=()=>$('#'+button.dataset.dialog).showModal();
});
draw();
