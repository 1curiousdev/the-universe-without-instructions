import {skies,verbs,keys,gate,start,id,reading,pathFrom,step} from './world.js';
import {renderer} from './render.js';

const $ = s=>document.querySelector(s);
const show=renderer();
let {path,moves}=pathFrom(location.hash);
let cursor=path.length-1, replay, older=false, notification;
function announce(message){
  clearTimeout(notification);
  $('#toast').textContent=message;
  notification=setTimeout(()=>$('#toast').textContent='',2400);
}
const label=n=>String(n).padStart(3,'0');
const hash=i=>'#'+id(path[0])+(i?'.'+moves.slice(0,i):'');
function draw(){
  const v=path[cursor], {note,title}=reading(v);
  $('#coord').textContent='Sky 0'+(v[0]+1);
  $('#name').textContent=skies[v[0]];
  $('#sector').textContent='Signal '+id(v).toUpperCase();
  $('#ticks').textContent='Turn '+label(cursor);
  $('#tag').textContent=gate(v)?'Passage open':'Observation';
  $('#event').textContent=title; $('#note').textContent=note;
  $('#spoken').textContent=skies[v[0]]+' · Ember, Pearl, Tide at '+v.slice(1).join(', ');
  document.querySelectorAll('#pulses span').forEach((node,i)=>node.textContent='0'+v[i+1]);
  $('#cross').hidden=!gate(v);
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
    anchor.setAttribute('aria-label','Return to turn '+i+', '+rec.title);
    const fields=[label(i),verbs[keys.indexOf(moves[i-1])],s.slice(1).join(' · '),skies[s[0]],rec.title];
    fields.forEach((field,j)=>{
      const node=document.createElement(j===1||j===4?'b':'span');
      node.textContent=field;anchor.append(node);
    });
    row.append(anchor); $('#log').append(row);
  }
  show(v);
  if(!replay) history.replaceState(null,'',hash(cursor));
}
function truncate(){
  clearInterval(replay);replay=null;path.length=cursor+1;moves=moves.slice(0,cursor);
}
function act(k) {
  if(k==='x'&&!gate(path[cursor]))return;
  truncate();
  if(cursor===1024){path.shift();moves=moves.slice(1);cursor--}
  path.push(step(path[cursor],k));moves+=k;cursor++;draw();
}
document.querySelectorAll('[data-key]').forEach(button=>button.onclick=()=>act(button.dataset.key));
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
  ({path,moves}=pathFrom(location.hash));cursor=path.length-1;draw();
});
async function copy(text,confirmation) {
  try{await navigator.clipboard.writeText(text);announce(confirmation)}
  catch{
    const input=$('#manual textarea');input.value=text;
    $('#manual').showModal();input.select();
  }
}
$('#share').onclick=()=>copy(location.href.split('#')[0]+hash(cursor),'Path copied');
$('#copy').onclick=async()=>{
  $('#agents').close();await copy($('#invite').textContent,'Invitation copied');
};
document.querySelectorAll('[data-dialog]').forEach(button=>{
  button.onclick=()=>$('#'+button.dataset.dialog).showModal();
});
draw();
