import {tau, phase, project, matter, seam, impulses, packet, superpose} from './model.mjs';

// SVG in local pixel coordinates. Recompute the geometry on resize so labels
// keep their size, even when a figure is only a few hundred pixels wide.
const mint = 'var(--mint)', gold = 'var(--gold)', mist = 'var(--mist)';
const seq = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
const fmt = n => (Math.abs(n)<.00001?0:n).toFixed(2);
const point = ([x,y]) => fmt(x)+' '+fmt(y);
const path = (d, color=mint, width=2, more='') =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const line = (a,b,...style) => path('M'+point(a)+'L'+point(b),...style);
const guide = (a,b) => line(a,b,mist,1,'opacity=".32" stroke-dasharray="3 5"');
const dot = (p,color=gold,r=4) => `<circle cx="${p[0]}" cy="${p[1]}" fill="${color}" r="${r}"/>`;
const text = (x,y,label,cls='',anchor='middle') =>
  `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${label}</text>`;
const trace = (fn,n=240) => seq(n+1,i => (i?'L':'M')+point(fn(i/n)));
const circle = ([x,y],r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${mist}" stroke-opacity=".6"/>`;
function arrow(a,b,ink=mint,width=2.4){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const len=Math.min(9,Math.hypot(b[0]-a[0],b[1]-a[1])*.43);
  const end=offset=>[b[0]-len*Math.cos(angle+offset),b[1]-len*Math.sin(angle+offset)];
  return line(a,b,ink,width)+path('M'+point(end(-.5))+'L'+point(b)+'L'+point(end(.5)),ink,width);
}

function helix(w,{turn,tilt}) {
  const h=Math.min(325,Math.max(170,w*.32)), mid=h/2;
  const length=7.5, angle=tilt*tau/360;
  const r=Math.min(mid-23,(w-32)/(length*Math.sin(angle)+2*Math.cos(angle)));
  const at=(t,radius=1,phi=t)=>{
    const [x,y,z]=project(t,tilt,length,radius,phi);
    return [w/2+x*r,mid-y*r,z];
  };
  const ring=(t)=>trace(s=>at(t,1,s),88);
  const p=at(turn), origin=at(turn,0);
  const pen=tilt===0?'Circle':tilt===90?'Sine wave':'Helix';
  // Draw the far side first, then the near side. Each half-turn has its own stroke.
  let svg=seq(9,i=>line([0,mid+(i-4)*r/4],[w,mid+(i-4)*r/4],mist,1,'opacity=".085"'));
  svg+=guide([0,mid],[w,mid]);
  svg+=seq(12,i=>line(at(0,1,i/12),at(2,1,i/12),mist,.8,'opacity=".19"'));
  svg+=seq(9,i=>path(ring(i/4),mist,1,`opacity="${i%8===0?.52:.14}"`));
  const pieces=[0,.25,.75,1.25,1.75,2];
  for (const front of [false,true]) {
    for(let i=1;i<pieces.length;i++){
      const a=pieces[i-1], b=pieces[i];
      if((Math.cos((a+b)*Math.PI)>0)!==front)continue;
      const curve=trace(s=>at(a+(b-a)*s),90);
      svg+=path(curve,mint,10,'opacity=".055"');
      svg+=path(curve,mint,front?4:3.3,`opacity="${front||tilt>78?1:.62}"`);
    }
  }
  svg+=path(ring(turn),gold,1.1,'opacity=".6" stroke-dasharray="4 5"');
  svg+=line(origin,p,gold,2.8)+dot(origin,mist,3)+dot(p,gold,10).replace(' r=', ' opacity=".23" r=')+dot(p,gold,5.3);
  return {h,svg,badge:pen,readout:'Height '+fmt(Math.sin(tau*turn))+' radii',
    desc:`${pen} at ${tilt} degrees. The selected point has completed ${turn} turns and has height ${fmt(Math.sin(tau*turn))} radii. Tilting the view preserves its height.`};
}

function wave(w,{momentum,point:x}) {
  const {wavelength,real,imaginary,density}=matter(momentum,x);
  const r=Math.min(74,w*.15), cx=r+6, cy=r+53, right=w-12, left=2*r+Math.min(52,w*.105);
  const span=right-left, pos=left+span*x/4, y=cy-imaginary*r, u=cx+real*r;
  let svg=text(cx,20,'Phase','bright')+text((left+right)/2,20,'Wave components','bright');
  svg+=circle([cx,cy],r)+guide([cx-r,cy],[cx+r,cy])+guide([cx,cy-r],[cx,cy+r]);
  for(const a of [-1,0,1])svg+=guide([left,cy+a*r],[right,cy+a*r]);
  const bottom=cy+r+13;
  for(let i=0;i<=4;i++){
    const px=left+i*span/4;
    svg+=guide([px,cy-r],[px,bottom])+text(px,bottom+16,i);
  }
  svg+=text((left+right)/2,bottom+40,'Position (nm)');
  svg+=line([pos,cy-r-5],[pos,bottom],mist,1.3)+guide([u,y],[pos,y]);
  svg+=path(trace(t=>[left+span*t,cy-r*Math.cos(tau*momentum*t)]));
  svg+=path(trace(t=>[left+span*t,cy-r*Math.sin(tau*momentum*t)]),gold,2.3,'stroke-dasharray="6 4"');
  svg+=line([cx,cy],[u,cy],mint,3)+line([u,cy],[u,y],gold,3)+arrow([cx,cy],[u,y],'white',1.8);
  svg+=dot([u,y],'white',3)+dot([pos,cy-real*r],mint,4)+dot([pos,y],gold,4);
  svg+=text(cx,bottom+16,fmt(real),'cool')+text(cx,bottom+36,fmt(imaginary),'warm');
  return {h:bottom+51,svg,badge:'λ = '+fmt(wavelength)+' nm',readout:'Relative probability density · '+fmt(density)+' everywhere',
    desc:`At ${x} nm the real component is ${fmt(real)} and the imaginary component is ${fmt(imaginary)}. One full turn spans ${fmt(wavelength)} nm. The arrow length is constant.`};
}

function resonance(w,{beats,count}) {
  const {path:points,amplitude}=impulses(beats,count);
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
  const unit=Math.min((w-40)/(maxX-minX),120/Math.max(1,maxY-minY),70);
  const view=([x,y])=>[w/2+(x-(minX+maxX)/2)*unit,84-(y-(minY+maxY)/2)*unit];
  const start=view(points[0]), end=view(points.at(-1));
  let svg=guide([0,start[1]],[w,start[1]])+guide([start[0],0],[start[0],161]);
  if(amplitude>.00001)svg+=line(start,end,gold,7,'opacity=".84"');
  for(let i=1;i<points.length;i++)svg+=arrow(view(points[i-1]),view(points[i]),mint,2.1);
  svg+=dot(start,'white',4.7)+dot(end,gold,3.6);
  svg+=text(4,190,'Amplitude after each push','bright','start');
  const dx=(w-12)/count;
  svg+=line([6,261],[w-6,261],mist,1,'opacity=".45"');
  for(let i=1;i<=count;i++){
    const h=58*Math.hypot(...points[i])/count, x=6+(i-.5)*dx;
    const width=Math.min(dx*.6,36);
    svg+=`<rect x="${x-width/2}" y="${261-h}" width="${width}" height="${h}" rx="2" fill="${gold}"/>`+text(x,280,i);
  }
  const readout=amplitude<1e-6?'Back at rest after the final push.':Math.abs(amplitude-count)<1e-6?
    'Every push reinforces the motion.':'The pushes partly cancel one another.';
  return {h:288,svg,badge:fmt(amplitude)+'× one push',readout,
    desc:`After ${count} pushes spaced ${beats} periods apart, amplitude is ${fmt(amplitude)} times that of one push. ${readout}`};
}

function ring(w,{winding}) {
  const cx=w*.29, r=Math.min(w*.195,89), h=Math.max(228,2.7*r+42), cy=h/2+4;
  const d=Math.min(36,w*.095), x=.8*w;
  const locus=t=>{
    const [a,b]=phase(t), radius=r*(1+.26*Math.cos(tau*winding*t));
    return [cx+radius*b,cy-radius*a];
  };
  let svg=circle([cx,cy],r)+guide([cx,cy],[cx,cy-r*1.36]);
  svg+=path(trace(locus,480),mint,2.8);
  svg+=line(locus(0),locus(1),gold,2.5,'stroke-dasharray="3 4"');
  svg+=dot(locus(0),gold)+dot(locus(1),gold);
  svg+=text(cx,cy+4,'Track');
  for(const i of [0,1]){
    const y=h*(i?.765:.265)+7;
    const [a,b]=phase(i*winding);
    svg+=text(x,y-d-9,i?'After one lap':'At start','bright');
    svg+=circle([x,y],d)+guide([x-d,y],[x+d,y])+guide([x,y-d],[x,y+d]);
    svg+=arrow([x,y],[x+d*a,y-d*b],gold)+dot([x,y],gold,2.6);
  }
  const match=seam(winding).match;
  const readout=match?'Both components match. This wave fits.':
    'The final arrow is '+Math.round((winding%1)*360)+'° past its starting angle.';
  return {h,svg,badge:match?'Allowed':'Mismatch',readout,
    desc:`${winding} phase turns around the ring. ${readout}`};
}

function combine(w,{waves,probe}) {
  const {arrows,density}=superpose(waves,probe);
  const xs=arrows.map(p=>p[0]), ys=arrows.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const unit=Math.min(65,(w-28)/(x1-x0),112/(y1-y0));
  const view=([x,y])=>[w/2+unit*(x-(x0+x1)/2),67-unit*(y-(y0+y1)/2)];
  const first=view(arrows[0]), last=view(arrows.at(-1));
  let svg=guide([0,first[1]],[w,first[1]]);
  if(density>1e-10)svg+=line(first,last,gold,7,'opacity=".84"');
  for(let i=1;i<arrows.length;i++)svg+=arrow(view(arrows[i-1]),view(arrows[i]),mint,2.1);
  svg+=dot(first,'white',4.7)+dot(last,gold,3.6);
  const px=x=>16+(x+.5)*(w-32), py=d=>273-10.8*d;
  svg+=text(4,158,'Relative probability density','bright','start');
  svg+=guide([16,py(1)],[w-16,py(1)])+line([16,273],[w-16,273],mist,1,'opacity=".6"');
  svg+=path(trace(t=>[px(t-.5),py(superpose(waves,t-.5).density)],400),mint,2.5);
  svg+=line([px(probe),172],[px(probe),273],gold,1.3,'stroke-dasharray="3 4"');
  svg+=dot([px(probe),py(density)],gold,4.5);
  svg+=text(16,294,'−½ lap','','start')+text(w/2,294,'Home')+text(w-16,294,'+½ lap','','end');
  const readout=waves===1?'One arrow gives a uniform density.':
    density<1e-10?'The arrows close. Density is zero here.':
    probe===0?'All the arrows line up at home.':'Density here is '+fmt(density)+'× the average.';
  return {h:302,svg,badge:fmt(density)+'× average',readout,
    desc:`At an offset of ${probe} lap, ${waves} waves give a relative density of ${fmt(density)}. ${readout}`};
}

function uncertainty(w,{spread}) {
  const {sigmaX,sigmaP,position,momentum}=packet(spread);
  let svg='';
  for(const [offset,label,fn,sigma,color,unit] of [[0,'Position',position,sigmaX,mint,'nm'],[158,'Momentum',momentum,sigmaP,gold,'ħ/nm']]){
    const mid=w/2, scale=(w-30)/12, base=offset+116;
    const curve=t=>[mid+12*(t-.5)*scale,base-53*fn(12*(t-.5))];
    const start=.5-sigma/12, end=.5+sigma/12;
    svg+=text(0,offset+17,label+' ('+unit+')','bright','start')+text(w,offset+17,'σ = '+fmt(sigma),offset?'warm':'cool','end');
    svg+=`<path d="M${mid-sigma*scale} ${base}L${trace(t=>curve(start+(end-start)*t),90).slice(1)}L${mid+sigma*scale} ${base}Z" fill="${color}" opacity=".23"/>`;
    for(const sign of [-1,1]){
      const x=mid+sign*sigma*scale;
      svg+=guide([x,base],[x,base-53*fn(sigma)]);
    }
    svg+=line([15,base],[w-15,base],mist,1,'opacity=".6"')+path(trace(curve,360),color,2.5);
    for(const x of [-6,-3,0,3,6])svg+=text(mid+x*scale,base+18,x);
  }
  return {h:302,svg,badge:'Δx Δp = ħ/2',readout:'Momentum spread · '+fmt(sigmaP)+' ħ/nm',
    desc:`The position standard deviation is ${fmt(sigmaX)} nanometers. The momentum standard deviation is ${fmt(sigmaP)} h-bar per nanometer. Their product is always half h-bar.`};
}
export const diagrams = {helix,phase:wave,resonance,ring,combine,packet:uncertainty};
