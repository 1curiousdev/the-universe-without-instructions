// All scenery is procedural. The expensive star field and planet are cached.
import {reading} from './world.js';

const TAU = Math.PI*2;
const palettes = [
  ['#ff9a53','#feb465','#136c83','#281729'],
  ['#5de9ef','#b7fff1','#3650af','#152940'],
  ['#c787ff','#ffd1df','#5e4caa','#3b1633'],
  ['#6dfcb9','#f0ffb8','#086f70','#07394a']
];
const lights = ['#ff9057','#ffebc6','#63ede6'];
const clamp = x => Math.max(0,Math.min(1,x));
function seed(n) {
  return () => (n = n * 16807 % 2147483647) / 2147483647;
}
function dot(g,x,y,r,fill) {
  g.beginPath(); g.arc(x,y,r,0,TAU); g.fillStyle=fill; g.fill();
}
function oval(g,x,y,rx,ry,color,stroke=1,angle=0) {
  g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU);
  g.strokeStyle=color; g.lineWidth=stroke; g.stroke();
}
function line(g,x,y,X,Y,ink,width=1) {
  g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); g.strokeStyle=ink;g.lineWidth=width;g.stroke();
}
function glow(g,x,y,r,c,opacity=1) {
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,c); grad.addColorStop(.25,c+'77'); grad.addColorStop(1,c+'00');
  g.save(); g.globalAlpha*=opacity; dot(g,x,y,r,grad);g.restore();
}

export function renderer() {
  const bg = document.querySelector('#stars'), fg = document.querySelector('#space');
  const b = bg.getContext('2d'), g = fg.getContext('2d');
  let w,h,x,y,r,ellipse,sky,origin,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame, begin, time=0, last=0, state, mark, pos=[];
  const point = (s,d) => [x+Math.sin(s*TAU/8)*r*d,y-Math.cos(s*TAU/8)*r*d*ellipse];

  function backdrop() {
    const [warm,flame,cool,violet]=palettes[sky], rand=seed(369+sky);
    b.fillStyle='#040912';b.fillRect(0,0,w,h);
    glow(b,w*.2,h*.76,w*.59,cool,.35);
    glow(b,w*.84,h*.24,w*.57,violet,.75);
    b.globalCompositeOperation='lighter';
    for(let i=0;i<210;i++) {
      const X=rand()*w, Y=h*(.89-.74*X/w+(rand()+rand()-1)*.32);
      glow(b,X,Y,r*(.05+rand()*.39),rand()<.66?cool:warm,rand()*.042);
    }
    for(let i=0;i<w*h/130;i++) {
      const X=rand()*w, Y=i%2?rand()*h:h*(.87-.7*X/w+(rand()+rand()-1)*.42);
      const sz=.16+rand()**7*1.15;
      b.globalAlpha=rand()*.82+.15;
      dot(b,X,Y,sz,rand()<.74?'#c0ddff':flame);
      if(sz>1.2 && rand()<.6) {
        glow(b,X,Y,sz*6,'#72bcff',.48);
        line(b,X-4,Y,X+4,Y,'#adcfff99',.65);
        line(b,X,Y-5,X,Y+5,'#adcfff99',.65);
      }
    }
    b.globalAlpha=1;
    if(sky===3){
      // Thin curtains of light, reflected on either side of the equator.
      for(let i=0;i<w;i+=1.7){
        const u=i/w, wave=Math.sin(u*TAU*2.3)+.32*Math.sin(u*TAU*6.8);
        const far=h*(.25+.12*wave)*(.79+rand()*.34);
        const band=b.createLinearGradient(0,y-far,0,y+far);
        band.addColorStop(0,warm+'00');band.addColorStop(.35,warm+'29');
        band.addColorStop(.5,cool+'00');band.addColorStop(.65,warm+'23');
        band.addColorStop(1,warm+'00');
        b.fillStyle=band;b.fillRect(i,y-far,1.9,2*far);
      }
    }
    for(const a of [.31,.56,.78,1]) oval(b,x,y,r*a,r*a*ellipse,'#adcbec54',.85);
    for(let i=0;i<64;i++) {
      const a=i/8;
      if (i%8===0) {
        line(b,...point(a,.4),...point(a,1.025),'#abcae733',.7);
        dot(b,...point(a,1),1.7,'#91adc6');
        b.fillStyle='#a3b9d0';b.font='11px monospace';b.textAlign='center';b.textBaseline='middle';
        b.fillText(String(a), ...point(a,1.112));
      } else line(b,...point(a,1.01),...point(a,1.028),'#abcae75c',.85);
    }
    // A thin accretion disk, solar corona and irregular arcs of plasma.
    const rad=r*.312;
    glow(b,x,y,rad*2.25,warm,.67);
    glow(b,x,y,rad*1.42,warm,1);
    b.save();b.translate(x,y);b.rotate(-.23);
    for(let i=0;i<95;i++) {
      const size = rad*(1+rand()**2*1.18);
      b.globalAlpha=.015+rand()*.13;
      oval(b,0,0,size,size*(.105+rand()*.05),flame,.15+rand()*1.25);
    }
    b.restore();
    for(let i=0;i<1400;i++){
      const angle=rand()*TAU, length=rad*(1+rand()**3*.5);
      b.globalAlpha=.12+rand()*.39;
      dot(b,x+Math.sin(angle)*length,y+Math.cos(angle)*length,rand()**4*1.4+.1,flame);
    }
    b.globalAlpha=1; b.globalCompositeOperation='source-over';
    const core=b.createRadialGradient(x+rad*.18,y+rad*.23,0,x,y,rad);
    core.addColorStop(0,'#050912'); core.addColorStop(.66,'#060912');core.addColorStop(.87,violet);
    core.addColorStop(.935,warm+'88');core.addColorStop(.995,flame);core.addColorStop(1,'#fff4ea');
    dot(b,x,y,rad,core);
    b.save(); b.beginPath(); b.arc(x,y,rad*.982,0,TAU); b.clip();
    b.translate(x,y); b.rotate(-.23);
    for(let i=0;i<530;i++) {
      const yy=rand()*rad*2-rad, xx=(rand()-.5)*rad*2;
      b.globalAlpha=rand()*.09;
      b.beginPath();
      b.moveTo(xx,yy);b.quadraticCurveTo(xx+rad*.34,yy+rad*.12,xx+rad*.9,yy+rad*.1);
      b.strokeStyle=i%3?'#000111':flame;b.lineWidth=rand()**2*1.45;b.stroke();
    }
    b.restore();
    b.globalCompositeOperation='lighter';
    for (const sign of [-1,1]) {
      const X=x+sign*rad*.972,Y=y-sign*rad*.228;
      glow(b,X,Y,rad*.54,warm,.84);glow(b,X,Y,rad*.17,flame);
    }
    b.globalCompositeOperation='source-over';
  }

  function paint(now) {
    const progress=paused?1:clamp((now-begin)/680);
    const f = progress*progress*(3-2*progress);
    pos=origin.map((a,i) => a+(((state[i+1]-a)%8+12)%8-4)*f);
    const {type}=reading(state);
    const [warm,flame,cool]=palettes[sky];
    g.clearRect(0,0,w,h);
    const t=time/1000, nodes=pos.map((a,i)=>point(a,[.56,.78,1][i]));
    g.globalCompositeOperation='lighter';
    for(let i=0;i<36;i++){
      const a=i*.623+t*.02, u=r*(.32+.055*(.5+.5*Math.sin(i*12+t*.5)));
      dot(g,x+Math.sin(a)*u,y+Math.cos(a)*u,.8,flame+'8a');
    }
    if (progress===1 && type===0) {
      for(let i=0;i<4;i++){
        const a=(t*.21+i*.25)%1;
        g.globalAlpha=1-a;oval(g,x,y,r*(.10+a*.24),r*(.10+a*.24),flame,1.4);
      }
      g.globalAlpha=1;glow(g,x,y,r*.31,warm);dot(g,x,y,3,'white');
    }
    if(progress===1 && [1,2,4,0].includes(type)){
      for(let i=0;i<3;i++)line(g,...nodes[i],...nodes[(i+1)%3],flame+'88',.9);
    }
    if(sky===3) {
      const band=g.createLinearGradient(0,0,w,0);
      band.addColorStop(0,warm+'00');band.addColorStop(.5,flame+'c9');band.addColorStop(1,warm+'00');
      line(g,0,y,w,y,band,1.4);
      for(let i=0;i<32;i++){
        const a=i*.197+t*.09;
        const X=x+Math.sin(a*2)*r*.86, Y=y+Math.cos(a)*r*.14;
        line(g,X,Y,X+r*.052,Y,'#abffe073');
      }
      for(const [X,Y] of nodes){
        const V=2*y-Y;
        glow(g,X,V,r*.10,warm,.29);
        for(let k=-3;k<=3;k++) {
          const len=(4-Math.abs(k))*r*.012;
          const start=X+Math.sin(3*k+t)*r*.013;
          line(g,start-len,V+k*2,start+len,V+k*2,warm+'72');
        }
      }
    }
    if(mark && mark[0]===sky) {
      g.save();g.setLineDash([3,3]);
      for(let i=0;i<3;i++) {
        const [X,Y]=point(mark[i+1],[.56,.78,1][i]);
        const size=(i===1?.031:.04)*r+6;
        oval(g,X,Y,size,size,lights[i]+'b8',1.3);
      }
      g.restore();
    }
    if(type===3){
      for(let i=0;i<56;i++){
        const X=(w*(i*.612%1)),Y=h*(1-(t*.16+i*.773)%1);
        line(g,X,Y,X-8,Y+12,flame+'99',1);
      }
    }
    for(let i=0;i<3;i++) {
      const [X,Y]=nodes[i], c=lights[i], sz=(i===1?.031:.04)*r+2;
      glow(g,X,Y,sz*(3.5+Math.sin(t*1.3+i)*.24),c,.76);
      if(progress<1) oval(g,X,Y,sz*(1+f*2),sz*(1+f*2),c+'70');
      g.globalCompositeOperation='source-over';
      const grad=g.createRadialGradient(X-sz*.37,Y-sz*.42,0,X,Y,sz);
      grad.addColorStop(0,'#fffbf4');grad.addColorStop(.45,c);grad.addColorStop(.93,'#24212e');grad.addColorStop(1,c);
      dot(g,X,Y,sz,grad);
      g.globalCompositeOperation='lighter';
    }
    g.globalCompositeOperation='source-over';
  }

  function animate(now) {
    if(!paused && !document.hidden) frame=requestAnimationFrame(animate);
    if(!paused && now-last<31 && last!==0) return;
    time+=paused?0:Math.min(now-last,60);
    last=now;paint(now);
  }
  function resize() {
    w=fg.clientWidth; h=fg.clientHeight;
    const pixel=Math.min(devicePixelRatio,2);
    for (const c of [bg,fg]){
      c.width=w*pixel;c.height=h*pixel;c.getContext('2d').scale(pixel,pixel);
    }
    x=w/2;y=h/2;r=Math.min(w*.402,h*.54);ellipse=Math.min(.90,h*.409/r);
    if(state){backdrop();paint(performance.now())}
  }
  function show(v,snap=false) {
    const changed=sky!==v[0];
    state=v;sky=v[0];
    begin=performance.now();
    if(snap||changed) pos=v.slice(1);
    origin=[...pos];
    if(changed)backdrop();
    paint(begin);
  }
  const toggle=document.querySelector('#pause');
  function refresh() {
    toggle.textContent=paused?'▷':'Ⅱ';
    toggle.title=paused?'Resume ambient motion':'Pause ambient motion';
    toggle.setAttribute('aria-label',toggle.title);
    cancelAnimationFrame(frame);
    if(state) animate(performance.now());
  }
  toggle.onclick=()=>{paused=!paused;refresh()};
  document.addEventListener('visibilitychange',refresh);
  resize();new ResizeObserver(resize).observe(fg);
  refresh();
  return (v,reference)=>{mark=reference;const first=!state;show(v);if(first)refresh()};
}
