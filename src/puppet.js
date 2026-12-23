// Mr. Noon. All dimensions are in metres. Separate batches move at the string joints.
import * as THREE from 'three';

const {sin, cos, PI, pow, abs, sqrt, exp, max, min, atan2, acos} = Math;
const tau = PI * 2;
const clamp = x => max(0, min(1, x));
const topLip = x => -.284 + .19 * x * x;
const lowerLip = x => topLip(x) - .39 * pow(max(0, 1 - x * x), .66);
const mouthWidth = .654;

function randomStream(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

// Baked paint is projected onto the sculpt, so worn edges, cracks and enamel
// details remain attached even at steep angles.
function makeMap(n, paint) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d', {willReadFrequently:true});
  const random = randomStream(4491);
  paint(c, random, n);
  const pixels = c.getImageData(0, 0, n, n);
  const data=pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const luma = (random() - .5) * 30;
    data[i]+=luma;
    data[i+1]+=luma;
    data[i+2]+=luma;
  }
  c.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function mottling(c, random, n, amount = 1) {
  for (let i = 0; i < n * 2; i++) {
    const x = random() * n, y = random() * n;
    const r = random() ** 4 * n * .082 + 2;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 3 ? '#30160d' : '#fffff3');
    g.addColorStop(1, i % 3 ? '#30160d00' : '#fffff300');
    c.globalAlpha = random() * .22 * amount;
    c.fillStyle = g;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  c.globalAlpha = 1;
}

function maskPaint(c, random, n) {
  c.save();
  c.translate(n/2,n/2);
  c.scale(n/2,-n/2);
  const disk = (x, y, rx, ry, color) => {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,tau);
    c.fillStyle = color;
    c.fill();
  };
  const enamel = c.createRadialGradient(-.08,.22,.17,0,0,1.02);
  enamel.addColorStop(0,'#fff2cc');
  enamel.addColorStop(.69,'#f1d89e');
  enamel.addColorStop(.92,'#c6965b');
  enamel.addColorStop(1,'#543022');
  c.fillStyle = enamel;
  c.fillRect(-1,-1,2,2);
  for (let sign of [-1,1]) {
    c.save();
    c.scale(sign,1);
    const soot = c.createRadialGradient(.379,.185,.183,.37,.19,.36);
    soot.addColorStop(0,'#170e0c');
    soot.addColorStop(.26,'#432519db');
    soot.addColorStop(.51,'#79412b8c');
    soot.addColorStop(1,'#7b332000');
    disk(.37,.19,.36,.38,soot);
    disk(.377,.18,.216,.252,'#140f0d');
    // Old varnish trails under both eyes.
    for (let i=0;i<43;i++) {
      const x = .245 + .24 * random(), len = random()**2 * .39;
      c.beginPath();
      c.moveTo(x,.1);
      c.lineTo(x+random()*.025,-len);
      c.lineWidth = .018 * random();
      c.strokeStyle = '#220e0a20';
      c.stroke();
    }
    c.beginPath();
    c.moveTo(.243,.613);
    c.bezierCurveTo(.334,.743,.54,.668,.594,.507);
    c.bezierCurveTo(.484,.604,.389,.642,.243,.613);
    c.fillStyle = '#37211b';
    c.fill();
    const blush = c.createRadialGradient(.715,-.089,0,.715,-.089,.165);
    blush.addColorStop(0,'#a42212');
    blush.addColorStop(.73,'#ad2d19d2');
    blush.addColorStop(.79,'#ba2e14fc');
    blush.addColorStop(.9,'#85271ac2');
    blush.addColorStop(1,'#95231100');
    disk(.715,-.073,.218,.217,blush);
    c.restore();
  }
  const shadow = c.createRadialGradient(0,-.067,.072,0,-.067,.213);
  shadow.addColorStop(0,'#170c09f2');
  shadow.addColorStop(1,'#46190e00');
  disk(0,-.067,.22,.22,shadow);
  c.beginPath();
  for (let i=-80;i<=80;i++) c.lineTo(i/80*mouthWidth,topLip(i/80));
  for (let i=80;i>=-80;i--) c.lineTo(i/80*mouthWidth,lowerLip(i/80));
  c.closePath();
  c.lineJoin='round';
  for(let [width,color] of [[.11,'#6f211b5b'],[.067,'#57160e'],[.037,'#210e0a']]){
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  c.fillStyle='#0b0406';
  c.fill();
  // Fine splinter cracks and old staples holding together a broken mask.
  const fissure = (x,y,theta,len,width,depth) => {
    const p=new Path2D();
    p.moveTo(x,y);
    const steps = Math.ceil(len/.021);
    for(let i=0;i<steps;i++){
      const a = theta + random()*1.24 - .62;
      x+=len/steps*cos(a);
      y+=len/steps*sin(a);
      p.lineTo(x,y);
      if(depth && random()<.115) fissure(x,y,theta+(random()<.5?-1:1)*.92,len*.35,width*.43,depth-1);
      if(random()<.14) {
        disk(x,y,.009,.012,'#391d0dc4');
        disk(x+.006,y-.011,.014,.007,'#3617078d');
      }
      if (width>.009 && i%8===4 && i>5) {
        c.save();
        c.translate(x,y);
        c.rotate(theta-PI/2+random()*.22);
        c.fillStyle='#170e09';
        c.fillRect(-.039,-.008,.078,.019);
        c.fillStyle='#bf8f5a';
        c.fillRect(-.032,-.003,.064,.008);
        c.restore();
      }
    }
    c.strokeStyle = '#fff5bfad';
    c.lineWidth=width*1.5;
    c.stroke(p);
    c.strokeStyle='#20120d';
    c.lineWidth=width;
    c.stroke(p);
  };
  for(let i=0;i<22;i++){
    const a=random()*tau;
    fissure(cos(a),sin(a),PI+a+random()-.5,random()*.33,.002+random()*.004,1);
  }
  c.globalAlpha=.38;
  for(let i=0;i<162;i++){
    const a=random()*tau;
    fissure(random()*2-1,random()*2-1,a,.06+random()*.35,.001+random()*.003,1);
  }
  c.globalAlpha=1;
  fissure(.05,1.04,-1.16,.76,.013,2);
  fissure(-.83,-.64,.93,.64,.0095,2);
  fissure(.78,-.74,1.99,.45,.005,1);
  fissure(-.64,.83,-1.19,.49,.006,1);
  c.restore();
  mottling(c,random,n,1.38);
  for(let i=0;i<9600;i++){
    const x=random()*n,y=random()*n;
    c.fillStyle=i%3===0?'#fff6c67b':'#2d170a56';
    c.fillRect(x,y,.6+random()**4*3,.6+random()**5*7);
  }
}

function textiles(c, random, n) {
  c.fillStyle='#fff5e7';
  c.fillRect(0,0,n,n);
  // Top-left swatch is velvet brocade, top right woven wool, bottom
  // left tarnished leather and bottom right bone or brass.
  c.fillStyle='#324965';
  c.fillRect(0,0,n/2,n/2);
  for(let j=0;j<9;j++)for(let i=0;i<16;i++){
    const x=(i+.3+.4*(j%2))*n/32,y=(j+.5)*n/18;
    c.save();
    c.translate(x,y);
    c.rotate(random()*.8-.4);
    c.fillStyle=(i+j*2)%4===0?'#dda95b':'#89bdba';
    c.beginPath();
    for(let t=0;t<10;t++){
      const r=(t%2?.34:1)*((i+j*2)%4?3.5:14.25)*n/1024;
      c.lineTo(sin(PI*t/5)*r,-cos(PI*t/5)*r);
    }
    c.closePath();
    c.fill();
    c.restore();
  }
  for(let i=0;i<n;i+=3) {
    c.fillStyle='#17090332';
    c.fillRect(i,0,1,n/2);
    c.fillStyle='#1f15111d';
    c.fillRect(0,i,n,1);
  }
  for(let i=0;i<n*n/88;i++) {
    const x=random()*n,y=random()*n;
    c.fillStyle=i%2?'#ffffff5c':'#220f0947';
    c.fillRect(x,y,random()*5,random()*2);
  }
  mottling(c,random,n,1.3);
}

const teal=0, wool=1, leather=2, bone=3;
const white=0xfff1d5, dark=0x362727, gilt=0xf2ac42, blue=0xe2efff;
function swatch(kind,u,v) {
  return [(kind%2)*.5+.006+u*.488,(kind<2?.5:0)+.006+v*.488];
}

function joint(parent,x=0,y=0,z=0) {
  const node=new THREE.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}

// Assemble indexed surfaces directly into a batch per moving part.
class Batch {
  constructor() { this.positions=[]; this.colors=[]; this.uv=[]; this.tris=[]; }
  surface(nx,ny,color,kind,sample,wrap=true,inside=false) {
    const rgb=new THREE.Color(color);
    const offset=this.positions.length/3;
    for (let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny;
      const [x,y,z,light=1,s=u,t=v]=sample((u-.5)*tau,v,u);
      this.positions.push(x,y,z);
      this.colors.push(rgb.r*light,rgb.g*light,rgb.b*light);
      this.uv.push(...(kind===null?[s,t]:swatch(kind,s,t)));
      if(!i||!j) continue;
      const a=offset+j*(nx+1)+i,b=a-nx-1;
      if(inside)this.tris.push(b-1,a-1,b,b,a-1,a);
      else this.tris.push(b-1,b,a-1,b,a,a-1);
    }
    if(wrap) {
      this.seams ??= [];
      for(let j=0;j<=ny;j++)this.seams.push([offset+j*(nx+1),offset+j*(nx+1)+nx]);
    }
  }
  sphere(x,y,z,rx,ry,rz,color,kind=bone,res=12) {
    this.surface(res,res/2,color,kind,(a,v)=>{
      const b=(v-.5)*PI;
      return [x+rx*sin(a)*cos(b),y+ry*sin(b),z+rz*cos(a)*cos(b),.68+.32*v];
    });
  }
  // A turned profile, ordered from the base to the top.
  lathe(x,z,profile,color,kind,folds=0,res=20) {
    this.surface(res,profile.length-1,color,kind,(a,v)=>{
      const [y,rx,rz=rx,shade=1,dz=0]=profile[Math.round(v*(profile.length-1))];
      const wave = folds*(sin(8*a+v*.95)+.43*sin(5*a-v*2)+.35*sin(2*a+v*12));
      return [x+sin(a)*rx*(1+wave),y,z+dz+cos(a)*rz*(1+wave),shade*(1+wave*1.9)];
    });
  }
  build(parent,material) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.tris);
    g.computeVertexNormals();
    const n=g.attributes.normal;
    const vec=new THREE.Vector3(),other=new THREE.Vector3();
    for(const [a,b] of this.seams||[]) {
      vec.fromBufferAttribute(n,a).add(other.fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,vec.x,vec.y,vec.z);
      n.setXYZ(b,vec.x,vec.y,vec.z);
    }
    const m=new THREE.Mesh(g,material);
    m.castShadow=true;
    m.receiveShadow=true;
    parent.add(m);
    return m;
  }
}

const radius=.54;
function depth(x,y) {
  const base=.353*sqrt(max(0,1-x*x-y*y));
  const eye=Math.hypot((abs(x)-.377)/.233,(y-.18)/.26);
  const brow=exp(-((y-.488)**2/.015+(abs(x)-.39)**2/.073));
  const cheek=exp(-((y+.10)**2/.036+(abs(x)-.664)**2/.027));
  const nose=exp(-(y*y/.013+x*x/.013));
  const s=x/mouthWidth;
  const gap=min(topLip(s)-y,y-lowerLip(s),(1-abs(s))*.5);
  return base-.085*exp(-(eye**4))+.025*brow+.028*cheek+.018*nose
    -.080*clamp((gap+.012)/.071)+.014*exp(-((gap+.028)**2/.00043));
}

function headDetails(head,cloth) {
  const face=new Batch(),sewn=new Batch(),eyes=new Batch(),dots=new Batch();
  // Render only the front half in painted enamel. The reverse is fabric.
  face.surface(104,76,0xffffff,null,(a,v)=>{
    const lat=(v-.5)*PI;
    const x=sin(a*.5)*cos(lat),y=sin(lat);
    return [radius*x,radius*y,depth(x,y),1,.5+x*.5,.5+y*.5];
  },false);
  face.build(head,new THREE.MeshStandardMaterial({
    map:makeMap(1024,maskPaint),roughness:.53,vertexColors:true
  }));
  sewn.sphere(0,0,-.071,.543,.543,.264,0xc58a40,wool,40);
  sewn.sphere(0,-.015,.378,.076,.075,.074,0xe09b32,bone,24);
  for (let side of [-1,1]) {
    const x=.377*side*radius;
    eyes.sphere(x,.18*radius,.264,.106,.117,.097,0x0d090a,bone,32);
    dots.sphere(x-side*.015,.093,.359,.010,.011,.008,0xfff0d9,bone,12);
  }
  eyes.build(head,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29}));
  dots.build(head,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})).castShadow=false;

  // Tapered enamel teeth follow the smile arc. Darken the roots as they
  // disappear into the mask. The lower row is several millimetres deeper.
  const random=randomStream(477);
  for (const upper of [true,false]) {
    const count=upper?14:13;
    const toothWidth=1.92/count;
    for(let i=0;i<count;i++){
      const center=(i-(count-1)/2)*toothWidth;
      const size=.91+.09*random();
      const broken=upper?i===4:i===10;
      const tilt=(random()-.5)*.028;
      const signedPow=x=>Math.sign(x)*pow(abs(x),.64);
      sewn.surface(10,7,broken?0xb28556:0xffebba,bone,(a,v)=>{
        const b=(v-.5)*PI, w=upper?1-v:v;
        const x=center+tilt*w+signedPow(sin(a)*cos(b))*toothWidth*.46*(1-.035*w);
        const gap=topLip(x)-lowerLip(x);
        const len=gap*(upper?.491:.43)*size*(broken?.54:1);
        const y=upper?topLip(x)-len*(.5+.5*signedPow(-sin(b))):lowerLip(x)+len*(.5+.5*signedPow(sin(b)));
        const z=.353*sqrt(max(0,1-(x*mouthWidth)**2-y*y))-(upper?.021:.026)+signedPow(cos(a)*cos(b))*.018;
        return [radius*x*mouthWidth,radius*y,z,.28+.92*clamp(w*2)];
      });
    }
  }

  // Padded, crooked rays of the festival sun. Dark seams run along the sides.
  for(let i=0;i<12;i++) {
    const theta=i*tau/12;
    const len=(i%2?.33:.405)+random()*.048;
    const bend=random()*.16-.08;
    sewn.surface(16,10,i%2?0xe9983d:0xffc14f,wool,(a,v)=>{
      const shape=pow(1-v,.82)*(.83+.53*sin(PI*min(1,v*1.75)));
      const across=.166*sin(a)*shape+bend*v*v*.68;
      const r=.406+v*len;
      const piping = abs(cos(a))<.02;
      const light=(.56+.49*sin(2.95*v))*(piping?.56:1);
      return [r*sin(theta)+across*cos(theta),r*cos(theta)-across*sin(theta),
        -.132+cos(a)*shape*.117+v*v*.07*sin(theta*4),light];
    });
  }
  sewn.build(head,cloth);
}

function collar(b) {
  for(let i=0;i<2;i++){
    b.surface(120,7,i?white:0xd5a470,wool,(a,v)=>{
      const wave=cos(a*19+i*.25);
      const flounce=pow(v,.86);
      const r=.11+v*(i?.336:.351)+.008*sin(a*5)+.048*wave*flounce;
      const y=1.091-.068*(1-i)-.29*v*v+.041*flounce*wave+.018*cos(a*4);
      const rim=v>.98;
      return [sin(a)*r,y,cos(a)*r,.58+.43*wave+(rim?-.12:0)+.22*v];
    },true,true);
  }
}

function makeTrunk(body,cloth) {
  const b=new Batch();
  b.lathe(0,0,[[-.105,.053],[-.078,.2,.15,.56],[.028,.239,.181],
    [.182,.219,.164],[.34,.197,.16],[.564,.245,.18],[.688,.297,.185],
    [.735,.336,.163],[.8,.31,.15,.65],[.852,.13,.11,.28]],blue,teal,.027,40);
  b.lathe(0,0,[[.748,.125],[.808,.13],[1.07,.118]],0x674338,leather);
  b.lathe(0,0,[[.065,.23,.186],[.086,.252,.199],[.132,.248,.19],[.14,.222,.18]],0xa56836,leather);
  for(let i=0;i<3;i++){
    const y=.283+i*.176,z=[.165,.173,.19][i];
    b.sphere(0,y,z,.054,.054,.027,dark);
    b.sphere(0,y,z+.01,.045,.045,.027,gilt);
    b.sphere(0,y,z+.019,.032,.032,.023,0xad6e36);
    for (let s of [-1,1]) b.sphere(s*.011,y,.041+z,.006,.008,.004,dark,bone,6);
  }
  collar(b);
  b.build(body,cloth);
}

function cuff(b,y,r) {
  b.lathe(0,0,[[y-.012,r*.81],[y,r*1.12],[y+.034,r*1.09],[y+.043,r*.86]],gilt,leather);
}

// Match the painted rings to the tapered wooden limbs.
function rings(b,profile,count,start,spacing) {
  b.lathe(0,0,profile,0xa2683d,leather);
  const radiusAt=y=>{
    const index=profile.findIndex(([h])=>h>=y);
    const [base,r1]=profile[index-1], [top,r2]=profile[index];
    return r1+(r2-r1)*((y-base)/(top-base))+.003;
  };
  for(let i=0;i<count;i++) {
    const y=start+i*spacing;
    b.lathe(0,0,[[y,radiusAt(y)],[y+.037,radiusAt(y+.037)]],dark,leather);
  }
}

function makeArm(body,cloth,side) {
  const upper=joint(body,side*.31,.716);
  const elbow=joint(upper,0,-.682,0);
  const wrist=joint(elbow,0,-.674,0);
  const sleeve=new Batch(),forearm=new Batch(),glove=new Batch();
  sleeve.lathe(0,0,[[-.65,.04],[-.605,.076],[-.543,.081],[-.29,.088],[-.22,.113],
    [-.15,.161],[-.054,.166],[.033,.116],[.078,.058],[.079,.002]],blue,teal,.049,28);
  cuff(sleeve,-.601,.083);
  cuff(sleeve,-.26,.116);
  sleeve.sphere(0,-.665,0,.074,.08,.072,dark);
  sleeve.sphere(side*.068,-.677,0,.013,.032,.032,gilt);
  sleeve.build(upper,cloth);

  rings(forearm,[[-.657,.045],[-.577,.062],[-.419,.057],[-.173,.075],[-.044,.068],[-.005,.044]],6,-.515,.084);
  forearm.lathe(0,0,[[-.667,.053],[-.636,.124],[-.601,.106],[-.549,.067]],white,wool,.102,32);
  cuff(forearm,-.575,.093);
  forearm.sphere(0,-.672,0,.064,.065,.066,dark);
  forearm.build(elbow,cloth);

  glove.sphere(0,-.107,0,.072,.134,.107,white,wool,16);
  glove.sphere(-side*.047,-.135,.093,.045,.075,.042,white,wool);
  glove.sphere(-side*.078,-.185,.112,.035,.056,.037,white,wool);
  for(let i=0;i<4;i++){
    const offset=(i-1.5)*.047;
    const len=[.126,.168,.188,.153][i];
    glove.surface(8,8,white,wool,(a,v)=>{
      const s=1-v;
      const r=.026*min(1.15,sqrt(v)*3.1)*(1+.12*cos(v*4*PI));
      return [-side*(.049*s**3+.011*i*s)+sin(a)*r,-.166-len*s,
        offset*(1+.31*s)+cos(a)*r,.55+.32*v+.1*cos(v*4*PI)];
    });
  }
  glove.build(wrist,cloth);
  return {upper,elbow,wrist,side};
}

function makeLeg(hips,cloth,side) {
  const upper=joint(hips,side*.139,0,0);
  const knee=joint(upper,0,-.535,0);
  const ankle=joint(knee,0,-.535,0);
  const thigh=new Batch(),shin=new Batch(),shoe=new Batch();
  thigh.lathe(0,0,[[-.508,.073],[-.454,.091],[-.397,.111],[-.332,.153],[-.23,.167],[-.118,.143],[.024,.12],[.054,.055]],blue,teal,.06,32);
  cuff(thigh,-.48,.105);
  thigh.sphere(0,-.535,0,.092,.088,.095,dark);
  thigh.sphere(side*.08,-.532,0,.018,.045,.047,gilt);
  thigh.build(upper,cloth);

  rings(shin,[[-.524,.071],[-.421,.073],[-.304,.087],[-.177,.104],[-.074,.086],[-.034,.062]],5,-.39,.071);
  cuff(shin,-.455,.095);
  shin.build(knee,cloth);
  shoe.lathe(0,0,[[-.112,0,0,1,.067],[-.102,.119,.213,.7,.075],
    [-.077,.124,.217,1,.076],[-.013,.119,.21,1,.073],[.03,.094,.153,.7,.035],
    [.064,.086,.097],[.097,.102,.105],[.099,0]],0x633531,leather);
  shoe.lathe(0,0,[[-.12,.123,.218,.65,.074],[-.101,.126,.218,1,.074],
    [-.083,.126,.218,1,.074]],dark,leather);
  shoe.sphere(0,.004,.252,.054,.055,.052,gilt,wool);
  shoe.build(ankle,cloth);
  return {upper,knee,ankle,side};
}

export function createPuppet() {
  const root=new THREE.Group();
  root.name='Mr. Noon';
  const hips=joint(root);
  const body=joint(hips);
  const head=joint(body,0,1.535,.059);
  const cloth=new THREE.MeshStandardMaterial({
    map:makeMap(768,textiles),roughness:.85,side:THREE.DoubleSide,vertexColors:true,
  });
  headDetails(head,cloth);
  makeTrunk(body,cloth);
  const arms=[-1,1].map(s=>makeArm(body,cloth,s));
  const legs=[-1,1].map(s=>makeLeg(hips,cloth,s));

  function update(t,run=0,look=0) {
    const step=t*8.62;
    const breath=sin(t*1.87);
    const twitch=pow(max(0,cos(1.56*t)),36)*sin(47*t);
    const lurch=sin(step)*run;
    const idle=1-run;
    hips.position.set(.014*sin(t*1.81)+.044*lurch,
      1.087+.017*breath-.098*run+.051*cos(step*2-.57)*run,0);
    body.rotation.set(.058+.28*run+.016*breath+.048*run*sin(2*step),
      .073*sin(t*.7)+lurch*.26,-.022*sin(t*.98)+lurch*.066,'YXZ');
    head.rotation.set(.127-.175*run+.032*sin(t*2.2)+twitch*.061,
      look-body.rotation.y+.036*sin(1.31*t),
      idle*(.167*sin(t*.92)-.071)+.121*twitch-.065*lurch,'YXZ');
    for(const {upper,elbow,wrist,side} of arms) {
      const swing=side*lurch;
      upper.rotation.set(.091+.062*sin(2*t+side)+.62*swing-.3*run,side*.082,
        side*(.195+.075*sin(1.64*t+side)+.19*run+.07*swing));
      elbow.rotation.set(-.236-.95*run-.24*swing+.098*sin(t*2.2-side),0,-side*.16);
      wrist.rotation.set(.13+.126*side+.38*run+.14*sin(t*2+side),-.33*side,side*(.04-.191*run));
    }
    // Two-link solve keeps the supporting foot planted through the bob.
    for(const {upper,knee,ankle,side} of legs) {
      const lift=max(0,side*cos(step))*run;
      const h=hips.position.y-.12-.326*lift;
      const stride=.052*idle*side+.48*lurch*side;
      const bend=acos(clamp(Math.hypot(h,stride)/1.07));
      const angle=atan2(-stride,h);
      upper.rotation.x=angle-bend;
      knee.rotation.x=2*bend;
      ankle.rotation.set(-angle-bend+.59*lift,.11*side,0);
    }
  }
  update(0);
  return {root,update};
}
