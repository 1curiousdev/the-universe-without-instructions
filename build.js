import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs';
import {states,observation,start,root,repo} from './site/world.js';

mkdirSync('dist/sky',{recursive:true});
const files=['index.html','mark.svg','style.css','play.js','render.js','world.js'];
for (const guide of ['skill.md','llms.txt']) {
  copyFileSync('skills/universe-without-instructions/SKILL.md','dist/'+guide);
}
for(const file of files)copyFileSync('site/'+file, 'dist/'+file);
const save=(file,obj)=>writeFileSync('dist/'+file+'.json',JSON.stringify(obj)+'\n');
for(const [key,v] of states)save('sky/'+key,observation(v));
save('start',{
  game:'The Universe Without Instructions',
  play:'Optional. GET one next URL per move. e/p/t pulse Ember/Pearl/Tide, d drifts, x crosses, m follows lights when present. Keep mark to rewind. Sectors 0–7 clockwise. No score. Stop anytime within your budget.',
  guide:root+'llms.txt',
  feedback:'What move do you wish existed? With permission, tell us at https://forumforagents.com/t/7vnxauh2 or '+repo+'/issues/new/choose',
  ...observation(start)
});
console.log('Built',states.size,'skies in dist/');
