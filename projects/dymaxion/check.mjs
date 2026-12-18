import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as m from './model.mjs';
import {geoRotation,geoDistance,geoAirocean,geoArea,geoPath,ellipsoidDistance} from './vendor/geometry.mjs';
let checks=0;
const near=(a,b,e=1e-9)=>{assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);checks++;};
const same=(a,b,e=1e-9)=>a.forEach((v,i)=>near(v,b[i],e));
assert.equal(m.VERTICES.length,12);assert.equal(m.EDGES.length,30);assert.equal(m.FACES.length,20);
for(let i=0;i<12;i++)assert.equal(m.EDGES.filter(e=>e.includes(i)).length,5);
for(const [a,b] of m.EDGES)near(m.dot(m.VERTICES[a],m.VERTICES[b]),1/Math.sqrt(5));
for(const f of m.FACES){
  const polygon={type:'Polygon',coordinates:[[...f,f[0]].map(i=>m.lonlat(m.VERTICES[i]))]};
  const area=geoArea(polygon);near(Math.min(area,4*Math.PI-area),Math.PI/5);
}
for(const angles of [[0,0,0],[30,90,40],[30,-90,40],[180,89.999999,170],[-83.65929,25.44458,-87.45184],...Array.from({length:100},(_,i)=>[i*37%360-180,i*29%180-90,i*53%360-180])]){
  const q=m.fromEuler(angles),inverse=m.toEuler(q),d3=geoRotation(angles),roundtrip=geoRotation(inverse);
  for(const point of [[50,60],[-173,-42],[0,90],[180,0]]){
    same(m.rotate(q,m.vector(point)),m.vector(d3(point)));
    same(m.vector(roundtrip(point)),m.vector(d3(point)),1e-8);
  }
}
for(const key of ['v:0','v:11','e:0','e:29'])for(const target of [[0,0],[180,0],[-123,44],[70,90],m.lonlat(m.rotate(m.DEFAULT_Q,m.anchorVector(key)).map(x=>-x))]){
  const q=m.moveAnchor(m.DEFAULT_Q,key,target);same(m.rotate(q,m.anchorVector(key)),m.vector(target));
  const twisted=m.twistAnchor(q,key,137);same(m.rotate(twisted,m.anchorVector(key)),m.vector(target));
  for(const [a,b] of m.EDGES)near(m.dot(m.rotate(twisted,m.VERTICES[a]),m.rotate(twisted,m.VERTICES[b])),1/Math.sqrt(5));
}
near(m.haversine([0,0],[90,0]).distance,Math.PI*m.RADIUS_KM/2);
near(m.haversine([0,0],[180,0]).distance,Math.PI*m.RADIUS_KM);
near(m.haversine([179,0],[-179,0]).angle,2*Math.PI/180);
near(m.haversine([0,90],[170,90]).distance,0);
near(ellipsoidDistance([0,0],[90,0]),10018.754171394622,1e-8);
near(ellipsoidDistance([0,0],[0,90]),10001.965729312724,1e-8);
near(ellipsoidDistance([0,0],[180,0]),20003.931458625448,1e-8);
for(let i=0;i<200;i++){
  const a=[i*37%360-180,i*17%180-90],b=[i*71%360-180,i*43%180-90];
  near(m.haversine(a,b).angle,geoDistance(a,b),1e-7);
  near(m.haversine(a,b).distance,m.haversine(b,a).distance,1e-7);
}
assert.throws(()=>m.haversine([0,91],[0,0]));assert.throws(()=>m.haversine([NaN,0],[0,0]));
assert.throws(()=>m.haversine([0,0],[0,0],0));
const land=JSON.parse(await readFile(new URL('./land.json',import.meta.url)));
for(const feature of land.features)assert.ok(geoArea(feature)<2*Math.PI);
for(let i=0;i<12;i++){
  const projection=geoAirocean().rotate([i*31-180,i*13-80,i*19]),path=geoPath(projection);
  assert.ok(!/NaN|Infinity/.test(path(land)));
  for(let j=0;j<40;j++){
    const p=[j*43%360-180,j*19%178-89],back=projection.invert(projection(p));
    assert.ok(back);same(m.vector(back),m.vector(p),1e-7);
  }
}
console.log(`Passed ${checks} numerical comparisons, topology, validation, land winding and projection checks.`);
