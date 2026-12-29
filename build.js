import {mkdirSync,copyFileSync,writeFileSync,readFileSync,lstatSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {states,observation,start,root,repo} from './site/world.js';

const version='v'+JSON.parse(readFileSync('package.json')).version;
const files=['index.html','mark.svg','style.css','play.js','render.js','world.js','signals.js'];
const guides=['skill.md','llms.txt'];
const votes=['skies','hints','harder','controls'];
const outputs=new Set([...files,...guides,'start.json','played.json',
  ...votes.map(v=>'vote/'+v+'.json'), ...Array.from(states.keys(),v=>'sky/'+v+'.json')]);
// Refuse unexpected files or symlinks rather than packaging or overwriting them.
function check(folder='') {
  for (const name of readdirSync('dist/'+folder)) {
    const file=folder+name, info=lstatSync('dist/'+file);
    if(info.isDirectory() && ['sky','vote'].includes(file)) check(file+'/');
    else if(!info.isFile() || (!outputs.has(file) && file!=='SHA256SUMS.txt')) {
      throw new Error('Unexpected dist entry. Build in a clean checkout.');
    }
  }
}
mkdirSync('dist',{recursive:true});
if(!lstatSync('dist').isDirectory())throw new Error('Build directory must be local');
check();
for (const dir of ['sky','vote']) mkdirSync('dist/'+dir,{recursive:true});
for(const guide of guides)copyFileSync('skills/universe-without-instructions/SKILL.md','dist/'+guide);
for(const file of files)copyFileSync('site/'+file,'dist/'+file);
const save=(file,obj)=>writeFileSync('dist/'+file+'.json',JSON.stringify(obj)+'\n');
for(const [key,v] of states)save('sky/'+key,observation(v));
for(const vote of votes)save('vote/'+vote,{suggestion:vote});
save('played',{signal:'first move'});
save('start',{
  game:'The Universe Without Instructions',
  play:'Optional. GET one next URL per move. e/p/t pulse Ember/Pearl/Tide, d drifts, x crosses, m follows lights when present. Keep mark to rewind. Sectors 0–7 clockwise. No score. Stop anytime within your budget.',
  source:repo+'/tree/'+version+'/site',
  privacy:repo+'/blob/'+version+'/SECURITY.md',
  guide:root+'llms.txt',
  feedback:'Optional after play, with permission. See the guide for fixed choices or leave public feedback for human review at '+repo+'/issues/new/choose',
  ...observation(start)
});
const hashes=Array.from(outputs).sort().map(file=>
  createHash('sha256').update(readFileSync('dist/'+file)).digest('hex')+'  '+file);
writeFileSync('dist/SHA256SUMS.txt',hashes.join('\n')+'\n');
console.log('Built',states.size,'configurations and',outputs.size,'checksums.');
