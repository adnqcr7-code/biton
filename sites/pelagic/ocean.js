import * as T from '/sites/onyx-audio/three.module.js';

// Parametric surfaces share one clock. u follows the circumference or width,
// v travels from crown to rim, or from the mouth down an arm.
const vertex = `
varying vec3 eye;
varying vec2 st;
varying float seed;
attribute float strand;
uniform float clock, type;
const float tau=6.283185;
float wave(float v){return sin(clock*1.75-v*1.65);}
vec3 bell(float a,float v){
 float theta=v*(type==1.?1.92:1.72);
 float notch=cos(a*(type==2.?16.:8.));
 float w=wave(v);
 float r=sin(theta)*(1.+.046*w*v+.026*notch*v*v+.006*sin(48.*a+v*3.)*v);
 float h=(1.+cos(theta))*(type==1.?.76:.57)-.48;
 h+=.058*w+.042*v*v*(notch+.16*sin(a*48.+clock));
 if(type==1.)r*=.78;
 if(type==2.)h*=.81;
 return vec3(r*cos(a),h,r*sin(a));
}
void main(){
 float u=uv.x,v=uv.y;
 st=uv;seed=strand;
 float a=tau*u;
 vec3 p;
 #ifdef HOOD
 p=bell(a,v);
 #endif
 #ifdef RING
 float angle=strand*1.570796;
 float arc=(u-.5)*5.15;
 vec2 q=vec2(.34+.141*cos(arc),.122*sin(arc))*(1.+.055*sin(clock));
 q+=vec2(cos(arc),sin(arc))*(v-.5)*.095;
 q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
 p=vec3(q.x,.39+.06*wave(.3)-dot(q,q)*.31+.003*sin(arc*23.+v)+.52*q.y,q.y);
 #endif
 #ifdef ARM
 float k=strand*1.570796;
 float l=(type==1.?2.95:type==2.?1.45:1.92)+.2*sin(4.*k+strand*14.);
 float t=v*l;
 float b=k+1.8*t+.25*sin(4.*t+clock);
 float radius=.092+.23*sqrt(v)+.065*sin(6.*t+k-clock);
 vec2 xz=vec2(cos(k+t*.9),sin(k+t*.9))*radius;
 float e=u*2.-1.;
 float f=7.6*t+strand+.4*sin(t*4.+clock);
 float folds=sin(4.*f+e*3.)+.28*sin(8.*f-e*4.)+.07*sin(16.*f+e*6.);
 float width=(.078+.14*sin(2.86*v))*(1.-pow(v,8.))*(1.+.24*sin(f));
 xz+=width*e*vec2(cos(b),sin(b)) + vec2(-sin(b),cos(b))*folds*e*e*width*.32;
 float h=.185-t+.027*sin(f*2.)*e+.04*wave(.8);
 p=vec3(xz.x,h,xz.y);
 #endif
 #ifdef THREAD
 float k=type==2.?strand*tau/8.:strand*2.399963;
 p=bell(k,1.);
 if(type==2.&&strand>=8.)p.y=100.;
 float ran=fract(strand*7.41543);
 float l=type==0.?.23+.56*ran:((type==1.?3.1:2.35)*(.22+.85*ran));
 float t=v*l;
 float b=k+sin(t*3.3+clock+strand)*.13*t;
 p.xz*=1.-.087*sin(2.4*t)-t*.12;
 p.xz+=t*.09*vec2(cos(b*3.+2.*t),sin(4.*b+t));
 p.y-=t;
 p.x+=(u-.5)*(type==0.?.007:.009);
 #endif
 float depth=max(0.,-p.y);
 p.x+=depth*(.10*sin(2.8*depth-clock*1.06)+.019*sin(7.*depth-clock)-.2);
 p.z+=depth*.14*cos(depth*3.-clock*.83);
 vec4 world=modelViewMatrix*vec4(p,1.);
 eye=world.xyz;
 gl_Position=projectionMatrix*world;
}`;
const fragment=`
varying vec3 eye;
varying vec2 st;
varying float seed;
uniform vec3 tint,edge;
uniform float clock,type;
float hash(vec2 p){return fract(sin(dot(p,vec2(23.34,57.39)))*4567.32);}
float vein(float x,float w){return 1.-smoothstep(w,w+fwidth(x)*1.05,abs(fract(x+.5)-.5));}
void main(){
 float u=st.x,v=st.y,a=u*6.283185;
 vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
 float rim=1.-abs(n.z);
 float shine=pow(abs(dot(n,normalize(vec3(.52,.76,.32)))),7.);
 float grain=hash(floor(st*vec2(1850.,720.)));
 vec3 color=vec3(0.);
 #ifdef HOOD
 float path=u*16.+.032*sin(12.*a+v*5.)+.035*sin(17.*v+8.*a);
 float branches=vein(path,.013)+.5*vein(path*2.+.28*sin(v*11.+a*16.),.009)*smoothstep(.3,.62,v);
 float hairs=vein(path*8.+.36*sin(v*9.+a*25.),.024)*v*v;
 float band=pow(v,19.);
 float margin=pow(v,130.);
 float light=.149+.50*pow(rim,2.)+.13*shine+.07*v+.12*band;
 float ribs=.5+.5*cos(16.*a+v*2.);
 if(type==2.)light+=.52*pow(ribs,6.)*smoothstep(.08,.75,v);
 if(type==1.)light+=.16*pow(ribs,2.);
 color=tint*light*(.84+.24*grain+.08*sin(120.*v+16.*a));
 color+=mix(tint,edge,.38)*(.39*branches*smoothstep(.06,.72,v)+.17*hairs);
 color+=edge*(margin*.81+band*.22+.04*pow(grain,18.));
 color+=vec3(.65,.78,1.)*pow(rim,5.)*.42;
 #endif
 #ifdef RING
 color=edge*(.22+.43*pow(abs(v-.5)*2.,5.)+.085*grain+.08*rim)*sin(3.14159*u);
 #endif
 #ifdef ARM
 float lip=pow(abs(2.*u-1.),12.);
 color=(tint*(.145+.127*grain+.15*shine+.25*rim*rim)+edge*(.54*lip+.075*pow(rim,4.)))*smoothstep(.0,.17,v)*(1.-smoothstep(.77,1.,v));
 #endif
 #ifdef THREAD
 color=mix(tint,edge,.25+.22*sin(seed))*(.60+.19*sin(seed*37.))*(1.-v);
 #endif
 gl_FragColor=vec4(color,1.);
}`;

function surface(cols,rows,count,kind,uniforms){
 const geo=new T.BufferGeometry(), uv=[], ids=[], indices=[];
 for(let k=0;k<count;k++){
   const offset=ids.length;
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
     uv.push(x/cols,y/rows);ids.push(k);
     const i=offset+y*(cols+1)+x;
     if(x<cols&&y<rows)indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);
   }
 }
 geo.setIndex(indices);
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('strand',new T.Float32BufferAttribute(ids,1));
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(ids.length*3),3));
 const mat=new T.ShaderMaterial({uniforms,defines:{[kind]:1},vertexShader:vertex,fragmentShader:fragment,
 blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide,transparent:true,forceSinglePass:true});
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;
 return mesh;
}

const palette=[
 [[.24,.45,1.],[1.,.49,.72]],
 [[1.,.26,.073],[1.,.78,.29]],
 [[.43,.16,.93],[.25,1.,.86]]
];
export function ocean(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,premultipliedAlpha:true});
 renderer.setClearColor(0,0);
 const scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.1,10000);
 cam.position.z=5000;
 const group=new T.Group(),body=new T.Group();
 scene.add(group);group.add(body);
 const uniforms={clock:{value:0},type:{value:0},tint:{value:new T.Vector3()},edge:{value:new T.Vector3()}};
 const rings=surface(128,14,4,'RING',uniforms);
 body.add(surface(240,74,1,'HOOD',uniforms),rings,surface(14,340,4,'ARM',uniforms),surface(1,68,126,'THREAD',uniforms));
 function select(index){
   uniforms.type.value=index;rings.visible=index===0;
   uniforms.tint.value.fromArray(palette[index][0]);uniforms.edge.value.fromArray(palette[index][1]);
 }
 select(0);
 let width,height,size;
 function resize(){
   width=innerWidth;height=innerHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2300000/(width*height))));
   renderer.setSize(width,height,false);
   cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;
   cam.updateProjectionMatrix();
   size=Math.min(width*(width/height<.95?.377:.228),height*.394);
 }
 resize();
 function draw(time,yaw,pitch,zoom,travel,markers){
   const portrait=width/height<.95;
   uniforms.clock.value=time;
   const scale=size*zoom*(uniforms.type.value===1?(portrait?.76:.85):1);
   group.scale.setScalar(scale);
   group.position.set((portrait?.065:.161)*width+travel*width,(portrait?(uniforms.type.value===1?.21:.18):.092)*height+scale*.038*Math.sin(time*1.75),0);
   group.rotation.z=-(portrait?.32:.5)+.055*Math.sin(time*.58);
   group.rotation.x=pitch-.26;
   body.rotation.y=yaw+.18*Math.sin(time*.48);
   renderer.render(scene,cam);
   if(markers)markers.forEach((node,i)=>{
     const nettle=uniforms.type.value===1;
     const pt=new T.Vector3(...[[.31,nettle?.7:.43,0],[-.17,-.78,.12],[nettle?-.78:-.95,-.21,0]][i]);
     pt.applyMatrix4(group.matrixWorld).project(cam);
     node.style.left=(pt.x+1)*50+'%';
     node.style.top=(1-pt.y)*50+'%';
   });
 }
 return {resize,select,draw};
}
