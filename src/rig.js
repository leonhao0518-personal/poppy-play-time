import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos } = Math;
const V = THREE.Vector3;
const axial = new V(0, 0, -1);
const clamp = THREE.MathUtils.clamp;

// Part dimensions are in mm. Shared assemblies are batched once, then reused
// on each side of the camera using separate enamel colours.
const rubber = [0x151b20, .055];
const black = [0x080b0e, .03];
const iron = [0x343d41, .36];
const steel = [0x889295, .65];
const brass = [0xc98547, .56];
const enamel = [0xffffff, .31, 1];
const lamp = [0xffffff, .22, 2];
const caution = [0xffb929, .15, 3];
const wire = [0x171d21, .24, 4];
const plate = [0x202328, .09, 5];

function batch(draw) {
  let frame = new THREE.Matrix4();
  const shapes = [];
  function add(geo, finish, x, y, z, rx=0, ry=0, rz=0) {
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz))
      .setPosition(x,y,z).premultiply(frame));
    const n = geo.attributes.position.count, attrs = new Float32Array(n*4);
    const c = new THREE.Color(finish[0]);
    for (let i=0;i<n;i++) {
      c.toArray(attrs, i*4);
      attrs[i*4+3] = (finish[2] || 0) + finish[1];
    }
    geo.setAttribute('finish',new THREE.BufferAttribute(attrs,4));
    shapes.push(geo.index ? geo.toNonIndexed() : geo);
  }
  function block(mat, x,y,z, w,h,d,r=0,rx=0,ry=0,rz=0) {
    add(r>1.9 ? new RoundedBoxGeometry(w,h,d,1,r) : new THREE.BoxGeometry(w,h,d),
      mat,x,y,z,rx,ry,rz);
  }
  function drum(mat,rad,len,z,x=0,y=0,rx=PI/2,ry=0,rz=0,n=rad>30?32:10) {
    add(new THREE.CylinderGeometry(rad,rad,len,n),mat,x,y,z,rx,ry,rz);
  }
  function rim(mat,radius,tube,z) {
    add(new THREE.TorusGeometry(radius,tube,5,32),mat,0,0,z);
  }
  function around(angle,fn) {
    const prev = frame;
    frame = prev.clone().multiply(new THREE.Matrix4().makeRotationZ(angle));
    fn();
    frame = prev;
  }
  draw({add,block,drum,rim,around});
  return mergeGeometries(shapes).scale(.001,.001,.001);
}

function barrelGeometry() {
  return batch(({add,block,drum,rim,around}) => {
    // Ribbed coupling to the coat sleeve.
    drum(rubber,61,210,303);
    for(let k=0;k<8;k++) drum(iron,65-k*.7,8,228+k*12);
    drum(black,74,15,216);
    rim(steel,72,2,213);
    drum(iron,78,39,190);
    drum(caution,79,23,190);
    rim(rubber,78,3,204);
    rim(rubber,78,3,175);
    // Scalloped casing and trigger rails.
    drum(rubber,75,120,113);
    drum(enamel,77,85,119);
    rim(enamel,76,4,161);
    rim(iron,74,3,170);
    rim(black,76,3,74);
    for (let k=0;k<4;k++) around(k*PI/2,()=>{
      block(iron,0,75,116,24,13,101,4);
      block(rubber,0,81,117,15,4,82,2);
      block(brass,0,84,114,5,4,70,2);
      for(const z of [77,155]) drum(steel,4,3,z,0,82,0,0,0,6);
    });
    // Radial level meters. A printed bezel sits on the face nearest the eye.
    around(.77,()=>{
      block(black,0,74,119,82,23,112,9);
      block(iron,0,84,119,80,17,109,8);
      block(rubber,0,92,119,62,5,95,4);
      block(black,0,95,95,58,2,33,1);
      for (let i=0;i<5;i++) {
        block(i===4 ? iron : lamp, (i-2)*10.5,96,95,7.4,2,21,1);
      }
      add(new THREE.PlaneGeometry(57,51),plate,0,94.7,139,-PI/2);
      for(const x of [-34,34]) for(const z of [79,159]) {
        drum(steel,3.8,2,z,x,92,0);
        block(black,x,93.1,z,6,.4,1.8,0,0,(x+z)*2);
      }
    });
    around(2.33,()=>{
      block(rubber,0,73,116,49,17,103,6);
      for (const x of [-11,11]) {
        drum(brass,7,93,117,x,82);
        for(const z of [82,151]) drum(steel,9,11,z,x,82);
      }
    });
    // Cable spool, steel flanges and concentric socket.
    drum(iron,72,60,42);
    for(let i=0;i<4;i++) rim(rubber,71,3.5,39+i*8);
    drum(enamel,80,13,68);
    rim(enamel,77,4,63);
    drum(steel,75,6,36);
    drum(black,76,10,28);
    drum(lamp,77,5,28);
    drum(enamel,79,16,14);
    rim(enamel,76,4,19);
    rim(iron,76,3,5);
    drum(iron,69,10,4);
    rim(steel,57,4,0);
    drum(rubber,49,10,0);
    drum(brass,24,13,-1);
    drum(black,16,19,-1);
    for (let k=0;k<8;k++) around(k*PI/4,()=>{
      block(iron,0,77,10,20,10,24,3);
      drum(steel,5,3,10,0,82,0,0,0,6);
    });
  });
}

function hubGeometry() {
  return batch(({drum,rim,block,around})=>{
    drum(rubber,28,30,-8);
    rim(brass,24,4,3);
    drum(iron,55,31,-24);
    rim(steel,52,4,-12);
    drum(enamel,58,14,-25);
    drum(black,49,10,-41);
    rim(lamp,39,2,-46);
    for(let i=0;i<3;i++) around(i*2*PI/3,()=>{
      block(rubber,0,54,-34,43,30,38,6);
      block(steel,0,59,-32,36,22,29,5);
      block(iron,0,60,-26,28,21,23,4);
    });
  });
}

function hinge(drum,y,size) {
  drum(iron,size,44,0,0,y,0,0,PI/2,16);
  for(const s of [-1,1]) {
    drum(steel,size*.8,3,0,s*22,y,0,0,PI/2,16);
    drum(brass,size*.53,5,0,s*23,y,0,0,PI/2,6);
    drum(rubber,size*.26,6,0,s*23.2,y,0,0,PI/2,6);
  }
}

function lowerFinger() {
  return batch(({block,drum})=>{
    hinge(drum,0,18);
    block(iron,0,37,0,34,66,30,10);
    block(rubber,0,38,3,39,57,31,9);
    block(enamel,0,38,8,42,58,28,10);
    block(black,0,38,22,21,32,2,1);
    block(lamp,0,38,23,9,25,3,1);
    for(const x of [-10,10]) {
      drum(brass,5,55,-13,x,35,0);
      drum(steel,6,24,-13,x,25,0);
    }
  });
}
function upperFinger() {
  return batch(({block,drum})=>{
    hinge(drum,0,17);
    block(iron,0,39,0,35,72,29,10);
    block(enamel,0,41,7,39,71,27,10);
    block(rubber,0,50,-7,36,60,23,8);
    for(let i=0;i<5;i++) {
      block(iron,0,30+i*10,-18,30,6,5,2);
    }
    block(steel,0,72,-3,34,19,34,7);
    block(black,0,75,-11,32,16,25,6);
    for(const y of [27,34,41]) block(rubber,0,y,20,24,3,2,1);
    block(lamp,0,60,20,21,4,2,1);
  });
}

// Paint chips, brushed scratches and stamped IDs share a pair of small canvases.
function surfaceMaps() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  let seed = 321;
  const rand = ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pixels = ctx.createImageData(512,512);
  for(let i=0;i<pixels.data.length;i+=4) {
    pixels.data[i] = 255*rand();
    pixels.data[i+1] = rand()<.017 ? 255 : 0;
    pixels.data[i+3] = 255;
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<2800;i++){
    const x=rand()*512, y=rand()*512, a=rand()*PI, len=rand()**6*89+1;
    ctx.strokeStyle = 'rgba(96,255,0,'+rand()+')';
    ctx.lineWidth = rand()**3*1.3+.18;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+len*cos(a),y+len*sin(a)); ctx.stroke();
  }
  const noise = new THREE.CanvasTexture(canvas);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  const id = document.createElement('canvas');
  id.width=512; id.height=256;
  const pen = id.getContext('2d');
  pen.fillStyle='#171a1b'; pen.fillRect(0,0,512,256);
  pen.fillStyle='#ebdec2'; pen.textAlign='center';
  for(let i=0;i<2;i++) {
    pen.font='bold 152px sans-serif';
    pen.fillText(i?'02':'01',128+i*256,144);
    pen.fillRect(28+i*256,164,200,6);
    pen.font='bold 31px monospace';
    pen.fillText(i?'R / PULSE':'L / PULSE',128+i*256,209);
  }
  const marks = new THREE.CanvasTexture(id);
  marks.colorSpace = THREE.SRGBColorSpace;
  return { noise:{value:noise}, marks:{value:marks} };
}

// The tools use a camera-relative lighting rig. Compact the near portion of
// the depth range so a wrist never disappears through a wall. Beyond arm's
// reach both cable and claw return to the ordinary world depth.
function casingMaterial(maps, side) {
  return new THREE.ShaderMaterial({
    uniforms:{
      ...maps, tint: {value:new THREE.Color(side<0 ? 0x0acfd2 : 0xff6716)},
      sideSign:{value:side}, pulse:{value:1}
    },
    vertexShader:`
      attribute vec4 finish;
      varying vec4 paint;
      varying vec3 nView, local, toEye;
      varying vec2 tex;
      void main() {
        vec4 p=modelViewMatrix*vec4(position,1.);
        nView=normalMatrix*normal;
        local=position;
        tex=uv;
        toEye=-p.xyz;
        paint=finish;
        p.xyz *= mix(.31,1.,smoothstep(.71,1.95,-p.z));
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      uniform sampler2D noise, marks;
      uniform vec3 tint;
      uniform float sideSign, pulse;
      varying vec4 paint;
      varying vec3 nView, local, toEye;
      varying vec2 tex;
      void main() {
        vec3 n=normalize(nView), v=normalize(toEye);
        vec2 grain=vec2(local.z+.20*(local.x-local.y), .64*local.y+.77*local.x)*5.;
        vec2 grit=texture2D(noise,grain).rg;
        float dust=texture2D(noise,2.*(local.xy+local.z*vec2(.68,-.64))).r;
        float mode=floor(paint.a);
        float gloss=fract(paint.a);
        vec3 base=paint.rgb;
        if(mode==1.) base=tint;
        if(mode==3.) base*=mix(.025,1.,step(.5,fract(tex.x*11.+tex.y*.48)));
        if(mode==4.) base=mix(base,tint*.68,step(.78,fract(tex.x*4.+tex.y*8.)));
        if(mode==5.) base=texture2D(marks,vec2(.5+.5*sideSign*tex.x,tex.y)).rgb;
        float scratch=smoothstep(.055,.54,grit.g);
        base=mix(base,vec3(.13,.109,.09),scratch*.8);
        base*=.50+.54*grit.r+.32*dust;
        vec3 l=normalize(vec3(-.35,1.,.67));
        vec3 r=reflect(-v,n);
        float edge=pow(1.-clamp(dot(v,n),0.,1.),3.);
        float lambert=max(0.,dot(n,l));
        vec3 paintLight=vec3(.11,.145,.17)+vec3(.91,.94,.96)*lambert;
        float shine=pow(max(dot(r,l),0.),22.)*.93
          + pow(max(dot(r,normalize(vec3(.75,.31,-.72))),0.),9.)*.6
          + smoothstep(.9,1.,r.y)*.24;
        vec3 colour=base*paintLight+gloss*(shine+edge*.44)*vec3(.84,.93,1.);
        colour+=max(0.,-.14-n.z)*tint*.085;
        colour *= mix(1.,.48,smoothstep(.18,.35,toEye.y));
        if(mode==2.) colour=(tint*1.65+vec3(.46,.45,.36))*pulse;
        colour*=mix(1.,.48,smoothstep(1.,6.,length(toEye)));
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }
    `
  });
}

// Dynamic swept cross section for the flexible lead. UVs follow the reel.
function cableGeometry() {
  const geo = new THREE.CylinderGeometry(1,1,1,8,20,true);
  const f = new Float32Array(geo.attributes.position.count*4);
  const color=new THREE.Color(wire[0]);
  for(let i=0;i<f.length;i+=4) {
    color.toArray(f,i);
    f[i+3]=wire[2]+wire[1];
  }
  geo.setAttribute('finish',new THREE.BufferAttribute(f,4));
  for(const name of ['normal','position','uv']) geo.attributes[name].setUsage(THREE.DynamicDrawUsage);
  return geo;
}

function drawCable(geo, start, end, length) {
  const {position,normal,uv}=geo.attributes;
  const side = new V().subVectors(end,start).cross(new V(0,1,0)).normalize();
  if(side.lengthSq()<.001) side.set(1,0,0);
  const tangent=new V(), up=new V(), point=new V(), radial=new V();
  const droop=Math.min(.36,length*.14);
  for(let i=0;i<=20;i++) {
    const t=i/20;
    point.lerpVectors(start,end,t);
    point.y-=4*droop*t*(1-t);
    tangent.subVectors(end,start);
    tangent.y-=4*droop*(1-2*t);
    up.crossVectors(side,tangent).normalize();
    for(let k=0;k<=8;k++) {
      const j=i*9+k, a=k*PI/4;
      radial.copy(side).multiplyScalar(cos(a)).addScaledVector(up,sin(a));
      normal.setXYZ(j,radial.x,radial.y,radial.z);
      radial.multiplyScalar(.013).add(point);
      position.setXYZ(j,radial.x,radial.y,radial.z);
      uv.setXY(j,k/8,t*length);
    }
  }
  normal.needsUpdate=position.needsUpdate=uv.needsUpdate=true;
}

export function createRig(camera) {
  const root=new THREE.Group();
  root.name='Pulse launchers';
  camera.add(root);
  const maps=surfaceMaps();
  const body=barrelGeometry(), hub=hubGeometry(), proximal=lowerFinger(), distal=upperFinger();
  const hands=[-1,1].map(side=>{
    const mat=casingMaterial(maps,side);
    const launcher=new THREE.Mesh(body,mat);
    const head=new THREE.Mesh(hub,mat);
    const cable=new THREE.Mesh(cableGeometry(),mat);
    cable.frustumCulled=false;
    root.add(launcher,head,cable);
    const fingers=[];
    for(let k=0;k<3;k++) {
      const joint=new THREE.Group();
      joint.rotation.z=k*PI*2/3;
      head.add(joint);
      const lower=new THREE.Mesh(proximal,mat);
      const upper=new THREE.Mesh(distal,mat);
      lower.position.set(0,.057,-.036);
      upper.position.set(0,.071,0);
      joint.add(lower);
      lower.add(upper);
      fingers.push({lower,upper});
    }
    return {side, launcher, head, cable, mat, fingers, rest:new V(), grip:0};
  });

  let phase=0, last=0;
  const end=new V(), dir=new V(), axis=new V(), rotation=new THREE.Quaternion();
  function update(t,pace=0,targets=[]) {
    const dt=clamp(t-last,0,.06);
    phase+=dt*(pace*8.3+1.5);
    last=t;
    const view=clamp(camera.aspect/1.778,.29,1.56);
    // Compensate for the wider vertical view on a portrait tablet.
    const framing = Math.tan(camera.fov * PI / 360) / Math.tan(34 * PI / 180);
    const scale=clamp(view**.64,.51,1.22) * Math.sqrt(framing);
    hands.forEach((hand,i)=>{
      const {side,launcher,head,cable,mat,fingers,rest}=hand;
      const step=sin(phase)*side;
      launcher.position.set(
        side*.369*view + .005*sin(t*1.3)+.009*pace*cos(phase),
        -.193+.004*sin(t*1.8+side*.32)+pace*(.01*step-.012)-.042*Math.max(0,1-view),
        -.50+.017*step*pace
      );
      launcher.position.x *= framing;
      launcher.position.y *= framing;
      launcher.rotation.set(.095+pace*step*.022,side*.14*view,side*(.04+.022*sin(t)));
      launcher.scale.set(side*scale,scale,scale);
      axis.copy(axial).applyQuaternion(launcher.quaternion);
      rest.copy(launcher.position).addScaledVector(axis,.155*scale);
      head.quaternion.copy(launcher.quaternion);
      head.rotateZ(.065*sin(1.7*t+side));
      head.scale.set(side*scale,scale,scale);
      head.position.copy(launcher.position);
      let reach=0;
      if(targets[i]) {
        root.worldToLocal(end.copy(targets[i]));
        dir.subVectors(end,launcher.position);
        const len=dir.length();
        reach=Math.max(0,len-.155*scale);
        if (reach>.0001) {
          dir.normalize();
          head.quaternion.premultiply(rotation.setFromUnitVectors(axis,dir));
          head.position.addScaledVector(dir,reach);
          drawCable(cable.geometry,launcher.position,head.position,reach);
        }
      }
      cable.visible=reach>.0001;
      const grip=hand.grip=THREE.MathUtils.damp(hand.grip,clamp(reach*2.4,0,1),12,dt);
      mat.uniforms.pulse.value=.93+.07*sin(t*3.8)+grip*.45;
      fingers.forEach(({lower,upper},k)=>{
        lower.rotation.x=-.68+.045*sin(2.6*t+side+k)-.42*grip;
        upper.rotation.x=-1.41+.035*sin(2.9*t+k)-.08*grip;
      });
    });
  }
  function getRest(i,out=new V()) {
    return root.localToWorld(out.copy(hands[i].rest));
  }
  update(0);
  return {root,update,getRest};
}

// Reuse the real barrel and finger meshes for the equipment rack.
export function createDisplayRig(rig) {
  const group=new THREE.Group();
  const [left,lh,,right,rh]=rig.root.children;
  for(const [i,parts] of [[-1,[left,lh]],[1,[right,rh]]]){
    for(const part of parts){
      const obj=part.clone();
      obj.position.set(i*.57,.33,.03);
      obj.rotation.set(Math.PI/2,0,i*.08);
      obj.scale.set(i*2.66,2.66,2.66);
      group.add(obj);
    }
  }
  return group;
}
