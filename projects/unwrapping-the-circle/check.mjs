import assert from 'node:assert/strict';
import {project, phase, matter, impulses, seam, packet, superpose, tau} from './model.mjs';
import {diagrams} from './diagrams.mjs';
const close = (a,b,eps=1e-10) => assert.ok(Math.abs(a-b)<eps, a+' vs '+b);
for (let i=0;i<=200;i++) {
  const turns=i/100;
  const [x,y]=project(turns,0,7.5);
  close(Math.hypot(x,y),1);
  const [u,v]=project(turns,90,7.5);
  close(u,7.5*(turns/2-.5));
  close(v,Math.sin(tau*turns));
  for (const tilt of [0,30,58,90]) {
    const [a,b,c]=project(turns,tilt,7.5);
    close(a*a+b*b+c*c,1+u*u);
    close(b,y);
  }
}
for(let momentum=1;momentum<=4;momentum+=.25) {
  for(let i=0;i<=40;i++){
    const x=i/10, wave=matter(momentum,x), next=matter(momentum,x+wave.wavelength);
    close(wave.density,1);
    close(next.real,wave.real);
    close(next.imaginary,wave.imaginary);
    close(momentum*wave.wavelength,4);
  }
}
for(let i=20;i<=120;i++)assert.equal(seam(i/20).match,i%20===0);
close(seam(2.5).gap,2);
close(phase(2.5)[1],0);
close(phase(2.5)[0],-1);
// Compare the geometric sum to a driven oscillator advanced one kick at a time.
for(let j=50;j<=150;j++){
  const interval=j/100;
  const angle=interval*tau;
  let speed=0, pos=0;
  for(let k=1;k<=12;k++){
    [speed,pos]=[speed*Math.cos(angle)-pos*Math.sin(angle)+1,
                 speed*Math.sin(angle)+pos*Math.cos(angle)];
    const {amplitude,path}=impulses(interval,k);
    close(path[k][0],speed);
    close(path[k][1],pos);
    close(amplitude,Math.hypot(speed,pos));
    if(j===100)close(amplitude,k);
    if(j===50)close(amplitude,k%2);
  }
}
// Recover probability and variance independently by integration.
for(const s of [.25,.38,.6,1,1.24,2]){
  const {position,momentum,sigmaX,sigmaP}=packet(s);
  close(sigmaX*sigmaP,.5);
  for(const [pdf,width] of [[position,sigmaX],[momentum,sigmaP]]){
    let norm=0,variance=0;
    for(let i=-16000;i<=16000;i++){
      const x=i/1000;
      norm+=pdf(x)/1000;
      variance+=x*x*pdf(x)/1000;
    }
    close(norm,1,1e-8);
    close(variance,width**2,1e-8);
  }
}
for(let n=1;n<=9;n++){
  close(superpose(n,0).density,n);
  if(n>1)close(superpose(n,1/n).density,0);
  close(superpose(n,-.5).density,superpose(n,.5).density);
  let total=0;
  for(let i=0;i<1000;i++)total+=superpose(n,(i-500)/1000).density;
  close(total/1000,1);
}
const cases = {
  helix:[{tilt:0,turn:0},{tilt:32,turn:.625},{tilt:90,turn:2}],
  phase:[{momentum:1,point:0},{momentum:4,point:4}],
  resonance:[{beats:.5,count:2},{beats:1,count:12},{beats:.85,count:6}],
  ring:[{winding:2.5},{winding:6}],
  combine:[{waves:1,probe:0},{waves:5,probe:.2},{waves:9,probe:.5}],
  packet:[{spread:.25},{spread:2}]
};
for(const w of [220,256,320,470,720,1090]){
  for(const [name,examples] of Object.entries(cases)){
    for(const values of examples){
      const {h,svg,desc}=diagrams[name](w,values);
      assert.ok(h>0&&desc.length>10&&svg.includes('<path'));
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    }
  }
}
console.log('PASS · projections, plane waves, ring boundary, 1,212 impulse sequences, Gaussian integrals and 9 normalized ring sums and 90 diagram cases');
