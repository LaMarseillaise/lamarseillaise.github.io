// Rigid rotations only: the icosahedron never changes its edge lengths.
export const RAD = Math.PI / 180;
export const RADIUS_KM = 6371.0088;
export const clamp = (x,a=-1,b=1) => Math.max(a,Math.min(b,x));
export const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit = a => {const n=Math.hypot(...a);if(n<1e-14)throw Error('A direction needs a nonzero vector.');return a.map(x=>x/n);};
export const vector = ([lon,lat]) => [Math.cos(lat*RAD)*Math.cos(lon*RAD),Math.cos(lat*RAD)*Math.sin(lon*RAD),Math.sin(lat*RAD)];
export const lonlat = v => [Math.atan2(v[1],v[0])/RAD,Math.asin(clamp(unit(v)[2]))/RAD];
export const conjugate = q => [q[0],-q[1],-q[2],-q[3]];
export const multiply = (a,b) => [a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
export const axisAngle = (axis,degrees) => {const v=unit(axis),s=Math.sin(degrees*RAD/2);return [Math.cos(degrees*RAD/2),...v.map(x=>x*s)];};
export const rotate = (q,v) => multiply(multiply(q,[0,...v]),conjugate(q)).slice(1);
export function fromTo(a,b){a=unit(a);b=unit(b);const d=clamp(dot(a,b));if(d < -1+1e-12){return axisAngle(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]),180);}return unit([1+d,...cross(a,b)]);}
// D3 spherical rotation is Rx(gamma) Ry(-phi) Rz(lambda).
export const fromEuler = ([l,p,g=0]) => unit(multiply(multiply(axisAngle([1,0,0],g),axisAngle([0,1,0],-p)),axisAngle([0,0,1],l)));
export function toEuler(q){const x=rotate(q,[1,0,0]),y=rotate(q,[0,1,0]),z=rotate(q,[0,0,1]);const cp=Math.hypot(x[0],y[0]),p=Math.atan2(-z[0],cp);return cp>1e-10?[Math.atan2(-y[0],x[0])/RAD,p/RAD,Math.atan2(-z[1],z[2])/RAD]:[Math.atan2(x[1],y[1])/RAD,p/RAD,0];}
export const DEFAULT_Q = conjugate(fromEuler([-83.65929,25.44458,-87.45184]));
const theta=Math.atan(.5)/RAD;
export const VERTICES = [[0,90],[0,-90],...Array.from({length:10},(_,i)=>[(i*36+180)%360-180,i%2?theta:-theta])].map(vector);
export const FACES = [[0,3,11],[0,5,3],[0,7,5],[0,9,7],[0,11,9],[2,11,3],[3,4,2],[4,3,5],[5,6,4],[6,5,7],[7,8,6],[8,7,9],[9,10,8],[10,9,11],[11,2,10],[1,2,4],[1,4,6],[1,6,8],[1,8,10],[1,10,2]];
export const EDGES = [...new Set(FACES.flatMap(f=>f.map((v,i)=>[v,f[(i+1)%3]].sort((a,b)=>a-b).join(','))))].map(s=>s.split(',').map(Number));
export const anchorVector = key => {const [kind,n]=key.split(':');const i=Number(n);if(kind==='v'&&VERTICES[i])return VERTICES[i];if(kind==='e'&&EDGES[i])return unit(EDGES[i].map(j=>VERTICES[j]).reduce((a,b)=>a.map((v,k)=>v+b[k])));throw Error('Unknown anchor.');};
export const moveAnchor = (q,key,target) => unit(multiply(fromTo(rotate(q,anchorVector(key)),vector(target)),q));
export const twistAnchor = (q,key,angle) => unit(multiply(axisAngle(rotate(q,anchorVector(key)),angle),q));
export function validPoint(lon,lat){return Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lon)<=180&&Math.abs(lat)<=90;}
export function haversine(a,b,r=RADIUS_KM){if(!validPoint(...a)||!validPoint(...b)||!Number.isFinite(r)||r<=0)throw Error('Enter valid longitude, latitude, and radius.');const p1=a[1]*RAD,p2=b[1]*RAD,dp=p2-p1,dl=(b[0]-a[0])*RAD;const h=clamp(Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2,0,1);const angle=2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));return{h,angle,distance:r*angle};}
