// 貓嘅外觀：逐層毛髮、眼睛、鬍鬚、舌頭同牙
(() => {
const N = window.Neko, { clamp, lerp } = N, T = THREE;
const lin = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };   // three 會自動轉做線性色
N.lin = lin;

// 一張可以無縫重複嘅「毛囊」貼圖：R = 毛髮高度，G/B = 每條毛嘅隨機值
let strandTex;
function strands() {
  if (strandTex) return strandTex;
  const S = 1024, n = 168, d = new Uint8Array(S * S * 4), cell = S / n; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length; i += 4) { d[i] = 0; d[i+1] = d[i+2] = 128; d[i+3] = 255; }
  for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
    const cx = (gx + rnd() * 1.1) * cell, cy = (gy + rnd() * 1.1) * cell, len = 110 + 145 * Math.sqrt(rnd()), r = cell * (.62 + rnd() * .34), a = rnd() * 255, b = rnd() * 255, R = Math.ceil(r);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const q = Math.hypot(x + Math.floor(cx) - cx + .5, y + Math.floor(cy) - cy + .5) / r; if (q > 1) continue;
      const v = len * (1 - q * q * .85), o = (((Math.floor(cy) + y + S) % S) * S + (Math.floor(cx) + x + S) % S) * 4;
      if (v > d[o]) { d[o] = v; d[o+1] = a; d[o+2] = b; }
    }
  }
  strandTex = new T.DataTexture(d, S, S, T.RGBAFormat); strandTex.wrapS = strandTex.wrapT = T.RepeatWrapping; strandTex.generateMipmaps = true;
  strandTex.minFilter = T.LinearMipmapLinearFilter; strandTex.magFilter = T.LinearFilter; strandTex.anisotropy = 8; strandTex.needsUpdate = true;
  return strandTex;
}

// 全場共用嘅光
N.light = {
  uSunDir: { value: new T.Vector3(.5, .7, .4).normalize() }, uSun: { value: new T.Vector3(3, 2.8, 2.4) }, uSky: { value: new T.Vector3(.6, .7, .85) }, uGround: { value: new T.Vector3(.35, .27, .2) },
  uLampPos: { value: new T.Vector3(-14, 12, 4) }, uLamp: { value: new T.Vector3(0, 0, 0) }, uShadowMap: { value: null }, uShadowMat: { value: new T.Matrix4() }, uShadowOn: { value: 0 }, uFloor: { value: 0 }, uTime: { value: 0 }, uWinP: { value: new T.Vector3(-21, 11, 0) }, uWinCol: { value: new T.Vector3(1.2, 1.3, 1.45) }, uBkd: N.houseU ? N.houseU.uBkd : { value: 0 }, uHeat: { value: new T.Vector4(0, 3, 0, 0) }, uHeatC: { value: new T.Vector3(1, .44, .15) }, uHeatF: { value: new T.Vector3(-1, 0, 0) },
};
const SST = 'float sst(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }\n';
N.HEATGLSL = `uniform vec4 uHeat; uniform vec3 uHeatC,uHeatF;
vec3 heatL(vec3 p, vec3 n, float w){ if(uHeat.w<.002) return vec3(0.); vec3 d=uHeat.xyz-p; float l2=dot(d,d); d/=sqrt(l2); return uHeatC*uHeat.w*clamp((dot(n,d)+w)/(1.+w),0.,1.)*smoothstep(-.05,.75,dot(-d,uHeatF))/(1.+l2*.055); }
`;
const LIGHT = SST + `
uniform vec3 uWinP,uWinCol;
uniform vec3 uSunDir,uSun,uSky,uGround,uLampPos,uLamp; uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform float uShadowOn;
float unpackD(vec4 v){ return dot(v, vec4(255./256./(256.*256.*256.), 255./256./(256.*256.), 255./256./256., 255./256.)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
${N.HEATGLSL}uniform float uBkd; ${N.WINGLSL || 'float winVis(vec3 p, vec3 L){ return 1.; }'}
float shadowAt(vec3 w, float bias, float rad){
  if(uShadowOn<.5) return 1.; vec4 c=uShadowMat*vec4(w,1.); c.xyz/=c.w; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.;
  float a=ign(gl_FragCoord.xy)*6.2832, s=0.; vec2 px=rad/vec2(textureSize(uShadowMap,0));
  for(int i=0;i<8;i++){ float r=sqrt((float(i)+.5)/8.), t=a+float(i)*2.4; s+=step(c.z-bias, unpackD(texture2D(uShadowMap, c.xy+vec2(cos(t),sin(t))*r*px))); }
  return s/8.;
}
float sunAt(vec3 w, float bias, float rad){ float v=uBkd>.5?winVis(w,uSunDir):1.; return v<.004?0.:v*shadowAt(w,bias,rad); }`;
const SKIN = `
#define NB ${N.BONES.length}
uniform mat4 uB[NB]; attribute vec4 si, sw; 
mat4 skinM(){ return uB[int(si.x)]*sw.x+uB[int(si.y)]*sw.y+uB[int(si.z)]*sw.z+uB[int(si.w)]*sw.w; }
uniform float uMelt;
uniform vec4 uEdge; // 高處嘅邊：xy 中心、z 半徑（負數＝x 大過 xy.x 就係外面）、w 下面嗰層地面。伸出邊外嘅部分唔好壓平
float flr(vec3 w, float fl){ float d=uEdge.z>0.?distance(w.xz,uEdge.xy)-uEdge.z:uEdge.z<-1.5?uEdge.y-w.z:uEdge.z<0.?w.x-uEdge.x:0.; d=clamp(d/.45,0.,1.); return mix(fl,uEdge.w,d*d); }
// 貼地嗰面壓扁、向兩邊鬆開（頭同腳掌除外）
vec3 soft(vec3 w, vec3 n, float y0, float fl){ float mk=smoothstep(.5,.95,y0)*uMelt*(1.-clamp(dot(step(vec4(4.5),si)*step(si,vec4(8.5)),sw)*1.3,0.,1.)); if(mk<.01) return w; float k=.32*mk, h=w.y-fl, q=.5*(h+sqrt(h*h+k*k)); w.xz+=n.xz*(q-h)*.75; w.y=fl+q; return w; }`;
const LIDF = `
uniform vec4 uLidL,uLidR; // 上眼皮、下眼皮、闊度、斜度
float lidOpen(vec2 uv, vec4 L){ uv.y-=uv.x*L.w; float e=clamp(1.-pow(abs(uv.x)/L.z,2.2),0.,1.); float u=L.x*pow(e,.62), l=-L.y*pow(e,.72); float d=min(u-uv.y, uv.y-l); return abs(uv.x)>L.z ? min(d,-.0)-(abs(uv.x)-L.z) : d; }`;

const furVS = SST + `
${SKIN}
attribute vec3 flow; attribute vec4 mask, aux; attribute vec3 lid; attribute float ao;
uniform vec4 uTouch; uniform vec3 uTouchDir; uniform float uShells,uPuff,uJaw,uLift,uFloor,uTime,uLenMul; uniform vec3 uHeadBack; uniform vec3 uLag,uSway,uNoseP; uniform vec4 uWind; uniform vec4 uNose; // uNose: 鼻頭上下、鼻翼張開、吞嚥、面頰鼓
varying vec3 vRest,vRestN,vN,vT,vW,vFl; varying float vH,vAO,vLen; varying vec4 vMask,vAux; varying vec3 vLid;
void main(){
  vFl=flow; float h=float(gl_InstanceID)/max(1.,uShells-1.); vH=h; vRest=position; vRestN=normal; vMask=mask; vAux=aux; vLid=lid; vAO=ao;
  mat4 m=skinM(); mat3 m3=mat3(m);
  vec3 p=position;
  float md=aux.y+.017; if(aux.y<.9) p.z-=sst(.024,.004,abs(md))*uJaw*.30;
  { vec3 q=position-uNoseP; float k=exp(-dot(q*vec3(1.,1.,.7),q)/.030); p+=k*vec3(sign(q.x)*smoothstep(0.,.05,abs(q.x))*uNose.y*.013,uNose.x*.022,-abs(uNose.x)*.008); vec3 c=vec3(abs(q.x)-.17,q.y+.10,q.z+.10); p+=exp(-dot(c,c)/.022)*uNose.w*.026*normalize(normal+vec3(0.,.001,0.)); }
  vec3 w=(m*vec4(p,1.)).xyz, n=normalize(m3*normal), f=normalize(m3*flow);
  float L=aux.x*uLenMul*(1.+uPuff*.9*sst(.05,.14,aux.x)); vLen=L;
  // 一撮撮毛：低頻噪音令毛尖聚埋
  vec3 q=position*7.; vec3 cl=vec3(sin(q.y*2.1+q.z*1.3)+sin(q.z*3.7+q.x*1.7),sin(q.z*1.9+q.x*2.3)+sin(q.x*3.1-q.y*2.9),sin(q.x*2.7+q.y*1.1)+sin(q.y*3.3+q.z*2.1))*.5;
  float up=mix(uLift,1.,uPuff*.7);
  vec3 d=n*(up*h+ (1.-up)*.45*h*(1.-h*.5)) + f*(1.-up*.55)*.95*h*h + cl*(.16+.22*sst(.2,.7,L))*h*h;
  d+=vec3(0.,-1.,0.)*h*h*sst(.2,.8,L)*.35;
  { float bl=smoothstep(.15,-.55,normal.y)*smoothstep(.75,1.15,position.y)*smoothstep(1.35,.5,abs(position.z+.15))*(1.-smoothstep(2.1,2.6,position.y)); w+=uSway*bl; }
  float flo=flr(w,uFloor); w=soft(w,n,position.y,flo); vec3 td=w-uTouch.xyz; float tk=exp(-dot(td,td)/.10)*uTouch.w; d=mix(d,n*h*.18+uTouchDir*.9*h*h+f*.5*h*h,tk*.8); w-=n*tk*.035*(lid.z>.5?0.:lid.z<-.5?sst(1.05,2.2,lid.x):1.);
  if(uWind.w>.001){ float g=sin(uTime*13.+dot(position,vec3(3.1,4.7,5.3)))*.5+sin(uTime*21.+dot(position,vec3(-5.9,7.3,3.7)))*.3; d+=uWind.xyz*uWind.w*(.62+.55*g)*h*h*(.30+.70*sst(.05,.40,L)); }
  d+=uLag*h*h*sst(.04,.45,L)*(1.-tk*.8); vec3 wp=w+d*L; 
  float fl=flr(wp,uFloor)+.004+h*.01; if(wp.y<fl){ wp.y=fl; }
  vN=n; vT=normalize(n*(up*.8+.12)+f*(.35+1.2*h)+cl*.25); vW=wp;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const furFS = `
uniform sampler2D uStrand; uniform float uDens,uSharp,uTipA,uRootA,uJaw,uBald,uHover,uTime; uniform vec3 cG,cD,cL,cAG,cAD,cW,cTip,cRoot,cNose,cRim,cPad,cEar,uHoverP;
varying vec3 vRest,vRestN,vN,vT,vW,vFl; varying float vH,vAO,vLen; varying vec4 vMask,vAux; varying vec3 vLid; uniform float uShells,uLift;
${LIGHT}
${LIDF}
float sharp(float m, float r, float w){ return sst(.5-w,.5+w,m+(r-.5)*.42); }
void main(){
  float skin=vAux.w, lidRim=0.; if(vLid.z<-.5&&vLid.x<.82) discard;
  if(vLid.z>.5){ if(vH>.45) discard; vec4 L=vLid.x*0.+uLidL; float o = vRest.x>0. ? lidOpen(vLid.xy,uLidL) : lidOpen(vLid.xy,uLidR); if(vLid.z<1.5 && o>0.) discard; lidRim=vLid.z<1.5?sst(-.085,-.035,o):0.; if(vH>0.&&lidRim>.3) discard; }
  float hj=vH<=0.?0.:vH+(ign(gl_FragCoord.xy)-.5)/uShells;
  vec3 bw=pow(abs(vRestN),vec3(5.)); bw/=bw.x+bw.y+bw.z;
  vec3 q=(vRest-vFl*vLen*(1.9-uLift)*(hj*hj-vH*vH))*uDens; vec4 s=texture2D(uStrand,q.zy)*bw.x+texture2D(uStrand,q.xz+.37)*bw.y+texture2D(uStrand,q.xy+.71)*bw.z;
  float big=.5; if(vLen>.16){ vec2 qb=bw.x>bw.y&&bw.x>bw.z?q.zy:bw.y>bw.z?q.xz:q.xy; qb+=(s.gb-.5)*.05; big=texture2D(uStrand,qb*.17+.2,-1.).r; s.r*=mix(1.,.38+.95*big,sst(.16,.45,vLen)); }
  float a=1.;
  if(vH>0.){ if(vLen<.006) discard; a=sst(hj*.93-.03,hj*.93+.13,s.r); a*=1.-sst(.75,1.,vH)*.45; if(a<.06) discard; }
  if(skin>.8&&vH>0.) discard; if(skin>.02&&vRest.y>.4&&vH>0.) a*=sst(.95,.35,skin);
  float r=s.g, r2=s.b;
  float dk=sharp(vMask.x,r,uSharp), wh=sharp(vMask.y,r,.16), al=sharp(vMask.z,r,.16), li=vMask.w;
  vec3 gnd=mix(cG*(.86+.28*r2),cL,clamp(li+(r2-.5)*.25*step(.02,li),0.,1.)), drk=cD*(.8+.4*r2);
  vec3 c=mix(gnd,drk,dk);
  c=mix(c,mix(cAG,cAD,vMask.x*.6)*(.82+.36*r2),al);
  float ticks=sst(.45,.95,vH+(r2-.5)*.5); c=mix(c,cTip,ticks*uTipA*(1.-li)*(1.-al)*(.6+.4*vMask.x));
  c=mix(c,cRoot,uRootA*(1.-sst(.1,.6,vH))*sst(.10,.30,vLen));
  c=mix(c,cW*(.93+.1*r2),wh);
  // 皮膚：耳內、肉墊、無毛貓
  if(uBald>.5){ float wr=texture2D(uStrand,vRest.zy*.35).r*.0; c=mix(c,vec3(.72,.44,.36),.42); c*=.92+.16*r2; }
  float bare=0.;
  if(skin>.02){ vec3 sk=vRest.y<.4?cPad:cEar; c=mix(c,sk,skin*(vH<.02?1.:.0)); bare=skin*(1.-step(.02,vH)); }
  c=mix(c,cRim,lidRim*.93);
  // 鼻同口線
  float nose=sst(.006,-.004,vAux.z); if(nose>0.&&vH>0.&&vAux.z<0.) discard; 
  float fw=fwidth(vAux.y)+.002, line=sst(.0045+fw,.0025,abs(vAux.y+.008))*step(vAux.y,.5)*sst(.15,.10,abs(vRest.x));
  c=mix(c,cNose*(.85+.3*texture2D(uStrand,vRest.xy*1.1).r),nose);
  // 人中
  float cav=sst(.0185,.013,abs(vAux.y+.017))*step(vAux.y,.5)*sst(.03,.16,uJaw);
  c=mix(c,cRim*.8,line*.85*(1.-cav)); c=mix(c,vec3(.16,.035,.035)*(1.-.5*uJaw),cav); if(cav>.5&&vH>0.) discard;

  vec3 V=normalize(cameraPosition-vW), Ng=normalize(vN), Tg=normalize(vT+(vec3(s.g,s.b,s.r)-.5)*.38);
  float furK=sst(.004,.05,vLen)*(1.-bare)*(1.-nose);
  vec3 Nf=normalize(mix(Ng,normalize(Ng+Tg*.45),furK));
  float sh=sunAt(vW+Ng*.05,.0022,3.2);
  float nl=dot(Nf,uSunDir), dif=clamp((nl+.28)/1.28,0.,1.); dif*=dif*.35+.65;
  float occ=mix(1.,mix(.34,1.,pow(clamp(vH+.12+(1.-sst(.0,.1,vLen))*.5,0.,1.),.75)),furK)*(.78+.3*s.r*furK+.22*(1.-furK));
  occ*=mix(1.,.62+.62*big,sst(.16,.45,vLen)*.8);
  float ao=vAO*mix(.62,1.,sst(0.,1.1,vW.y+Ng.y*.4+.35));
  vec3 amb=(mix(uGround,uSky,Nf.y*.5+.5)*1.45+(uSky*.62+uLamp*.13)*clamp(dot(Nf,V),0.,1.))*ao;
  vec3 Ld=uLampPos-vW; float ld=length(Ld); Ld/=ld; float lnl=clamp((dot(Nf,Ld)+.3)/1.3,0.,1.); vec3 lamp=uLamp*lnl/(1.+ld*ld*.006);
  vec3 Wd=uWinP-vW; float wl=length(Wd); Wd/=wl; float wd=clamp((dot(Nf,Wd)+.45)/1.45,0.,1.); vec3 win=uWinCol*wd*wd*ao/(1.+wl*wl*.0012);
  vec3 heat=heatL(vW,Nf,.35)*2.6*ao; vec3 col=c*(uSun*dif*sh+amb+lamp*ao+win+heat)*occ;
  // 毛嘅光澤（Kajiya-Kay）
  vec3 H=normalize(uSunDir+V), H2=normalize(Ld+V); float th=dot(Tg,H), sp=pow(sqrt(max(0.,1.-th*th)),48.)*sst(-.1,.4,nl); float th2=dot(Tg,H2), sp2=pow(sqrt(max(0.,1.-th2*th2)),40.);
  float lum=dot(c,vec3(.3,.6,.1));
  vec3 H3=normalize(Wd+V); float th3=dot(Tg,H3), sp3=pow(sqrt(max(0.,1.-th3*th3)),30.)*wd;
  col+=furK*occ*(uWinCol*ao*sp3*(.02+.10*c)+uSun*sh*sp*(.035+.16*c)+lamp*ao*sp2*(.03+.14*c)+uSky*ao*.05*pow(1.-abs(dot(Nf,V)),3.))*mix(1.,.6,lum);
  col+=furK*occ*pow(clamp(1.-lum*2.6,0.,1.),2.)*(vec3(dot(uSky,vec3(.33)))*.045+uLamp*.012+vec3(dot(uWinCol,vec3(.33)))*.012)*ao*(.25+.75*pow(1.-clamp(dot(Nf,V),0.,1.),2.))*(.5+s.r);
  // 逆光透毛邊同耳仔透光
  float rim=pow(1.-clamp(dot(Ng,V),0.,1.),2.6)*vH; col+=furK*rim*uSun*sh*clamp(dot(-V,uSunDir)*.5+.62,0.,1.)*(c*.55+.05)*.55;
  if(bare>.0||nose>0.){ float w=max(bare,nose), sN=pow(clamp(dot(normalize(Ng+(s.gbr-.5)*.25),H),0.,1.),36.); col+=w*(uSun*sh*sN*.10+uSky*.03)*(nose>0.?1.2:.6); }
  if(skin>.02&&vAux.z>.5) col+=skin*vec3(.62,.24,.16)*uSun*clamp(-nl*.6+.05,0.,1.)*.12*mix(.5,1.,sh);
  gl_FragColor=vec4(col,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const depthVS = `
${SKIN}
attribute vec4 aux; uniform float uLenMul,uFloor; varying vec2 vZW;
void main(){ mat4 m=skinM(); vec3 nn=normalize(mat3(m)*normal); vec3 w=(m*vec4(position,1.)).xyz; float flo=flr(w,uFloor); w=soft(w,nn,position.y,flo)+nn*aux.x*uLenMul*.42; w.y=max(w.y,flo); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vZW=gl_Position.zw; }`;
const depthFS = `#include <packing>
varying vec2 vZW; void main(){ gl_FragColor=packDepthToRGBA(.5*vZW.x/vZW.y+.5); }`;

const eyeVS = `varying vec3 vO,vN,vW,vE; uniform mat4 uInv; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vE=(uInv*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const eyeFS = `
varying vec3 vO,vN,vW,vE; uniform vec3 cA,cB,cC; uniform float uPupil,uGlow,uR,uSide,uWet; uniform vec2 uGaze; uniform vec4 uLidMe;
uniform mat4 uFwd; uniform vec3 uWinX,uWinY; uniform float uWinI; uniform sampler2D uStrand;
${LIGHT}
float n1(float x){ return texture2D(uStrand,vec2(x,.37)).g; }
void main(){
  vec3 o=vO/uR, V=normalize(vE-vO); vec3 n=normalize(o);
  // 虹膜平面喺角膜後面：折射入去先有玻璃感
  vec3 rd=refract(-V,n,1./1.34); float zp=.72; float t=(o.z-zp)/max(.12,-rd.z); vec2 ip=(o+rd*t).xy-uGaze*.34;
  float R=.655, r=length(ip)/R, an=atan(ip.y,ip.x);
  float pw=mix(.045,.80,uPupil), ph=mix(.70,.84,uPupil); 
  vec2 pp=ip/R; float pe=pow(abs(pp.x)/pw,mix(1.25,2.,uPupil))+pow(abs(pp.y)/ph,mix(1.7,2.,uPupil)); float pup=sst(1.05,.93,pe);
  float dP=clamp((r-pw*.5)/(1.-pw*.5),0.,1.);
  float fib=n1(an*1.31+.1)*.5+n1(an*3.7+r*.05)*.35+n1(an*9.1+r*.12)*.3; fib=mix(fib,.57,.35);
  vec3 ir=mix(cC,cA,sst(.0,.42,dP+(fib-.55)*.28)); ir=mix(ir,cB,sst(.55,1.02,dP+(fib-.55)*.3)); ir*=.62+.75*fib;
  float limb=sst(.86,1.03,r); ir=mix(ir,vec3(.02,.016,.012),limb);
  vec3 c=mix(ir,vec3(.004),pup);
  c=mix(c,vec3(.55,.42,.36)*.5,sst(1.06,1.16,r));
  float sh=sunAt(vW+vN*.06,.002,3.);
  vec3 L=normalize((transpose(mat3(uFwd))*uSunDir)); float caust=clamp(.55-dot(normalize(ip+1e-4),L.xy)*.45,0.,1.);
  // 上眼皮投影
  vec2 uv=vec2(o.x*uSide,o.y); float ly=uv.y-uv.x*uLidMe.w; float top=uLidMe.x*pow(clamp(1.-pow(abs(uv.x)/uLidMe.z,2.2),0.,1.),.62); float lidSh=sst(.0,.34,top-ly);
  float edge=sst(0.,.11,min(top-ly,ly+uLidMe.y*pow(clamp(1.-pow(abs(uv.x)/uLidMe.z,2.2),0.,1.),.72)));
  vec3 Ld=uLampPos-vW; float ld=length(Ld); Ld/=ld;
  vec3 amb=mix(uGround,uSky,.62)*1.25; vec3 li=uSun*mix(.12,.6,sh)*max(0.,dot(vN,uSunDir)*.6+.4)*(.55+.75*caust)+amb+uWinCol*.55+uLamp*(.5+.5*dot(vN,Ld))/(1.+ld*ld*.006)*1.1+heatL(vW,vN,.5)*1.6;
  vec3 col=c*li*mix(.28,1.,lidSh)*mix(.35,1.,edge);
  // 反光膜（夜晚眼會發光）
  col+=pup*uGlow*mix(vec3(.25,.75,.45),vec3(.9,.7,.25),clamp(uGaze.x+.5,0.,1.))*pow(clamp(dot(normalize(vN),normalize(cameraPosition-vW)),0.,1.),6.)*.30;
  // 角膜反射窗
  vec3 Vw=normalize(cameraPosition-vW), nw=normalize(vN), rf=reflect(-Vw,nw); float fr=.035+.6*pow(1.-clamp(dot(nw,Vw),0.,1.),5.);
  vec3 wd=uWinP-vW; vec3 wn=normalize(cross(uWinX,uWinY)); float tt=dot(wd,wn)/dot(rf,wn); vec3 hit=vW+rf*tt-uWinP; vec2 wuv=vec2(dot(hit,uWinX)/dot(uWinX,uWinX),dot(hit,uWinY)/dot(uWinY,uWinY));
  float win=tt>0.?sst(1.0,.82,abs(wuv.x))*sst(1.0,.82,abs(wuv.y))*(1.-.75*sst(.09,.04,abs(wuv.x)))*(1.-.6*sst(.07,.03,abs(wuv.y))):0.;
  vec3 H=normalize(normalize(Ld)+Vw); float ls=pow(clamp(dot(nw,H),0.,1.),900.);
  float key=pow(clamp(dot(nw,normalize(normalize(vec3(-.35,.75,.0)+Vw*.9)+Vw)),0.,1.),420.);
  vec3 env=mix(uGround*.5,uSky*1.1,sst(-.35,.6,rf.y));
  col+=edge*(env*fr*1.4+win*uWinI*(fr*4.5+.05)*vec3(1.,.98,.94)+ls*uLamp*.25+key*vec3(1.)*.9);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

N.CatMesh = class {
  constructor(opts = {}) { this.lt = {}; for (const k of ['uSky', 'uGround', 'uWinCol', 'uLamp']) this.lt[k] = { value: N.light[k].value.clone() };
    this.group = new T.Group(); this.shells = opts.shells || 26;
    this.bones = N.BONES.map(() => new T.Matrix4());
    this.boneArr = this.bones;
    this.u = { uB: { value: this.bones }, uStrand: { value: strands() }, uShells: { value: this.shells }, uDens: { value: .95 }, uPuff: { value: 0 }, uMelt: { value: 0 }, uJaw: { value: 0 }, uLag: { value: new T.Vector3() }, uWind: { value: new T.Vector4() }, uSway: { value: new T.Vector3() }, uNoseP: { value: new T.Vector3(0, -9, 0) }, uNose: { value: new T.Vector4() }, uLift: { value: .5 }, uLenMul: { value: 1 }, uHeadBack: { value: new T.Vector3() },
      uSharp: { value: .16 }, uTipA: { value: 0 }, uRootA: { value: 0 }, uBald: { value: 0 }, uHover: { value: 0 }, uHoverP: { value: new T.Vector3() }, uTouch: { value: new T.Vector4(0, -99, 0, 0) }, uTouchDir: { value: new T.Vector3() },
      uLidL: { value: new T.Vector4(.7, .6, .95, .15) }, uLidR: { value: new T.Vector4(.7, .6, .95, .15) },
      cG: { value: null }, cD: { value: null }, cL: { value: null }, cAG: { value: null }, cAD: { value: null }, cW: { value: lin('#f4f0e8') }, cTip: { value: null }, cRoot: { value: null }, cNose: { value: null }, cRim: { value: null }, cPad: { value: null }, cEar: { value: null }, ...N.light, ...this.lt, uFloor: { value: 0 }, uEdge: { value: new T.Vector4(0, 0, 0, 0) } };   // 每隻貓自己嘅地面高度：一隻喺窗台、一隻喺地下都唔會壓扁
    this.furMat = new T.ShaderMaterial({ uniforms: this.u, vertexShader: furVS, fragmentShader: furFS, transparent: true, depthWrite: true, side: T.FrontSide });
    this.depthMat = new T.ShaderMaterial({ uniforms: this.u, vertexShader: depthVS, fragmentShader: depthFS, side: T.DoubleSide });
    this.face = { lidU: .72, lidD: .62, lidUR: null, tilt: 0, pupil: .3, gaze: [0, 0], jaw: 0, tongue: 0, whisk: 0, glow: 0 };
  }
  setBreed(B) {
    this.B = B; this.M = N.buildCat(B); const M = this.M;
    this.group.clear();
    const g = this.geo = new T.InstancedBufferGeometry(); g.instanceCount = this.shells;
    const at = { position: [M.position, 3], normal: [M.normal, 3], flow: [M.flow, 3], si: [M.si, 4], sw: [M.sw, 4], aux: [M.aux, 4], lid: [M.lid, 3], ao: [M.ao, 1], mask: [new Float32Array(M.nV * 4), 4] };
    const g2 = new T.BufferGeometry();
    for (const k in at) { const a = new T.BufferAttribute(at[k][0], at[k][1]); g.setAttribute(k, a); if (k !== 'mask') g2.setAttribute(k, a); }
    g.setIndex(new T.BufferAttribute(M.index, 1)); g2.setIndex(g.index);
    this.fur = new T.Mesh(g, this.furMat); this.fur.frustumCulled = false; this.fur.renderOrder = 5; this.group.add(this.fur);
    const sh = new T.Mesh(g2, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.customDepthMaterial = this.depthMat; sh.castShadow = true; sh.frustumCulled = false; this.group.add(sh);
    this.u.uLift.value = B.lift; this.u.uBald.value = B.bald ? 1 : 0;
    this.u.uDens.value = B.bald ? .3 : lerp(.98, .74, clamp((B.fur - .15) / .35, 0, 1));
    this.makeParts(); this.setShells(this.base || this.shells); return M;
  }
  setCoat(C, eye, seed = 1) {
    this.C = C; const u = this.u, l = lin;
    u.cG.value = l(C.g); u.cD.value = l(C.d); u.cL.value = l(C.l); u.cAG.value = l(C.ag || C.g); u.cAD.value = l(C.ad || C.d); u.cTip.value = l(C.tip || C.d); u.uTipA.value = C.tipA ?? (C.pat === 'tabby' ? .3 : 0); u.cRoot.value = l(C.root || C.g); u.uRootA.value = C.rootA || 0;
    u.cNose.value = l(C.nose); u.cRim.value = l(C.rim); u.cPad.value = l(C.pad); u.cEar.value = l('#b98273'); u.uSharp.value = C.soft === 2 ? .5 : C.soft ? .4 : C.pat === 'tip' ? .5 : .3;
    const m = N.paintCoat(this.M, C, seed), a = this.geo.getAttribute('mask'); a.array.set(m); a.needsUpdate = true;
    const E = N.EYES[eye] || N.EYES.gold;
    this.eyes.forEach((e, i) => { const s = i && E.a2 ? '2' : ''; e.material.uniforms.cA.value = l(E['a' + s]); e.material.uniforms.cB.value = l(E['b' + s]); e.material.uniforms.cC.value = l(E['c' + s]); });
    this.earHairCol && this.earHairCol.copy(new T.Color(C.w && C.w > .4 ? '#f3ede0' : C.l)).lerp(new T.Color('#fff'), .15);
    this.whMat.color.set(['black', 'smoke'].includes(C.key) ? '#8d8783' : '#f7f4ee');
  }
  makeParts() {
    const { J, B } = this.M, hs = J.hs;
    this.eyes = [1, -1].map(k => {
      const geo = new T.SphereGeometry(J.eyeR, 40, 28), b = J.eyeBasis(k), E = k > 0 ? J.eyeL : J.eyeRt;
      const mat = new T.ShaderMaterial({ vertexShader: eyeVS, fragmentShader: eyeFS, uniforms: { ...N.light, ...this.lt, uStrand: this.u.uStrand, cA: { value: null }, cB: { value: null }, cC: { value: null }, uPupil: { value: .3 }, uGlow: { value: 0 }, uR: { value: J.eyeR }, uSide: { value: k }, uGaze: { value: new T.Vector2() }, uLidMe: k > 0 ? this.u.uLidL : this.u.uLidR, uInv: { value: new T.Matrix4() }, uFwd: { value: new T.Matrix4() }, ...N.win } });
      const m = new T.Mesh(geo, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 6;
      m.userData.rest = new T.Matrix4().makeBasis(new T.Vector3(...b.x), new T.Vector3(...b.y), new T.Vector3(...b.z)).setPosition(...E);
      this.group.add(m); return m;
    });
    // 鬍鬚
    const wp = [], wi = [], wd = []; let v = 0; const mz = J.mz; let sd = 3; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    const whisk = (o, d, len, w, droop, kind, side) => { const S = 12; for (let i = 0; i <= S; i++) { const t = i / S; const p = [o[0] + d[0] * len * t, o[1] + d[1] * len * t - droop * t * t * len, o[2] + d[2] * len * t]; for (const e of [-1, 1]) { wp.push(...p); wd.push(t, e * w * (1 - t * .9), kind * side); } if (i < S) { wi.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } v += 2; } };
    for (const k of [1, -1]) {
      for (let r = 0; r < 4; r++) for (let c = 0; c < (r === 0 ? 3 : 4); c++) { const a = (.30 - r * .21) + rnd() * .1, z = -.02 - c * .20 + rnd() * .1; whisk(J.hp(k * (.105 + c * .02) * B.muzzleW, -.14 - r * .026, mz + .065 - c * .035), [k * .93, a, z], (.62 + rnd() * .3 - r * .05 + c * .06) * hs * (B.bald ? .25 : 1), .0042, .16 + rnd() * .12, 1, k); }
      for (let c = 0; c < 4; c++) whisk(J.hp(k * (.12 + c * .02), .20 + c * .01, .36), [k * (.25 + c * .14), .9, .28], (.3 + rnd() * .12) * hs * (B.bald ? .2 : 1), .003, .28, 2, k);
    }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3)); wg.setAttribute('wd', new T.Float32BufferAttribute(wd, 3)); wg.setIndex(wi);
    this.whMat = new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true }); this.whU = { uWh: { value: 0 }, uHC: { value: new T.Vector3(...J.HC) } };
    const col = this.whMat.color, whU = this.whU;
    this.whS = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...N.light, ...this.lt, ...whU, uCol: { value: col } },
      vertexShader: `attribute vec3 wd; uniform float uWh,uTime; uniform vec3 uHC; varying float vT; varying vec3 vW; void main(){ vT=wd.x; vec3 p=position; float s=sign(wd.z); if(abs(wd.z)<1.5){ float a=-uWh*.55*wd.x; vec2 q=p.xz-vec2(s*.12,uHC.z+.45); float c=cos(a*s),sn=sin(a*s); q=mat2(c,sn,-sn,c)*q; p.xz=q+vec2(s*.12,uHC.z+.45); p.y+=sin(uTime*1.7+position.y*20.)*.006*wd.x; }
        vec4 w=modelMatrix*vec4(p,1.); vec4 v=viewMatrix*w; vec4 v2=viewMatrix*modelMatrix*vec4(p+vec3(s*.05,.0,-.01),1.); vec2 d=normalize(v2.xy-v.xy+1e-5); v.xy+=vec2(-d.y,d.x)*wd.y*max(1.,-v.z*.075); vW=w.xyz; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `uniform vec3 uCol,uSun,uSky,uLamp,uWinCol; varying float vT; varying vec3 vW; void main(){ gl_FragColor=vec4(uCol*(uSun*.12+uSky*.7+uWinCol*.45+uLamp*.12),mix(.95,.35,vT)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.whiskers = new T.Mesh(wg, this.whS); this.whiskers.matrixAutoUpdate = false; this.whiskers.frustumCulled = false; this.whiskers.renderOrder = 8; this.group.add(this.whiskers);
    // 耳內長毛
    this.earHair = [];
    if (!B.bald) for (const k of [1, -1]) {
      const ep = [], ei = [], ed = []; let v2 = 0; const n = Math.round(lerp(34, 90, B.earTuft));
      for (let h = 0; h < n; h++) {
        const tip = B.earTuft > .85 && h < 16, v0 = tip ? .97 : .02 + rnd() * .5, u0 = tip ? (rnd() - .5) * .5 : -.98 + rnd() * .32, a = J.earSurf[k](u0 * k, tip ? .97 : v0, 0), len = (tip ? .22 : lerp(.13, .30, B.earTuft) * (.6 + rnd() * .7)) * hs * B.earW;
        const d = tip ? [k * (rnd() - .3) * .3, 1, -.1] : [k * (.55 + rnd() * .45), .55 + rnd() * .5, .45 + rnd() * .5], bend = tip ? 0 : .5 + rnd() * .4, S = 6;
        for (let i = 0; i <= S; i++) { const t = i / S; const p = [a[0] + d[0] * len * t, a[1] + d[1] * len * t * (1 - t * .15), a[2] + d[2] * len * t * (1 - bend * t)]; for (const e of [-1, 1]) { ep.push(...p); ed.push(t, e * .0032 * (1 - t * .85), 3 * k); } if (i < S) { ei.push(v2, v2 + 1, v2 + 2, v2 + 1, v2 + 3, v2 + 2); } v2 += 2; }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ep, 3)); g.setAttribute('wd', new T.Float32BufferAttribute(ed, 3)); g.setIndex(ei);
      const mt = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: this.whS.vertexShader, fragmentShader: this.whS.fragmentShader }); mt.uniforms = { ...N.light, ...this.lt, ...this.whU, uCol: { value: this.earHairCol = this.earHairCol || new T.Color('#e9dcc4') } };
      const m = new T.Mesh(g, mt); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 9; m.userData.b = N.BI[k > 0 ? 'earL' : 'earR']; this.group.add(m); this.earHair.push(m);
    }
    // 牙同舌頭
    const tm = new T.MeshStandardMaterial({ color: '#f1e9d6', roughness: .35 }), pm = this.tongueMat = new T.MeshStandardMaterial({ color: '#d9707a', roughness: .55 });
    this.teethU = new T.Group(); this.teethD = new T.Group(); for (const g of [this.teethU, this.teethD]) { g.matrixAutoUpdate = false; this.group.add(g); }
    const tooth = (g, x, y, z, h, r, dn) => { const m = new T.Mesh(new T.ConeGeometry(r * hs, h * hs, 8), tm); m.position.set(...J.hp(x, y, z)); if (dn) m.rotation.x = Math.PI; g.add(m); };
    const mw = B.muzzleW; for (const k of [1, -1]) { tooth(this.teethU, k * .068 * mw, -.262, mz - .01, .075, .014, 1); tooth(this.teethD, k * .055 * mw, -.208, mz - .02, .05, .011, 0); }
    for (let i = 0; i < 6; i++) { tooth(this.teethU, (i - 2.5) * .017, -.236, mz + .015, .02, .009, 1); tooth(this.teethD, (i - 2.5) * .015, -.232, mz + .005, .016, .008, 0); }
    const tg = new T.SphereGeometry(1, 20, 14); tg.scale(.05 * hs * mw, .013 * hs, .15 * hs); this.tongue = new T.Mesh(tg, pm); this.tongue.matrixAutoUpdate = false; this.group.add(this.tongue);
    this.tongueRest = J.hp(0, -.222, mz - .12);
  }
  // 骨骼矩陣更新之後叫
  sync() {
    const f = this.face, u = this.u, J = this.M.J, B = this.B, hm = this.bones[N.BI.head], jm = this.bones[N.BI.jaw];
    const w = lerp(.735, .76, B.eyeRound), up = lerp(.62, .70, B.eyeRound), dn = lerp(.50, .62, B.eyeRound);
    u.uLidL.value.set(f.lidU * up, f.lidD * dn, w, B.eyeTilt + f.tilt); const r = f.lidUR == null ? f.lidU : f.lidUR; u.uLidR.value.set(r * up, f.lidD * dn, w, B.eyeTilt + f.tilt);
    // 閉眼時上下眼皮喺稍低位置相遇
    for (const [v, o] of [[u.uLidL.value, f.lidU], [u.uLidR.value, r]]) { const c = clamp(1 - o / .5, 0, 1); v.y = lerp(v.y, .13, c * c); if (o < .04) { v.x = -.15; v.y = .13; } else v.x -= c * c * .14; }
    u.uJaw.value = f.jaw;
    this.eyes.forEach((e, i) => { e.matrix.multiplyMatrices(hm, e.userData.rest); e.matrixWorldNeedsUpdate = true; const q = e.material.uniforms; q.uFwd.value.copy(e.matrix); q.uInv.value.copy(e.matrix).invert(); q.uPupil.value = f.pupil; q.uGlow.value = f.glow; { const x = f.cross || 0; q.uGaze.value.set(f.gaze[0] * (1 - x) - (i ? -1 : 1) * x * .42, f.gaze[1] * (1 - x) - x * .30); } });
    this.whiskers.matrix.copy(hm); for (const h of this.earHair) { h.matrix.copy(this.bones[h.userData.b]); h.matrixWorldNeedsUpdate = true; } this.whU.uWh.value = f.whisk; this.teethU.matrix.copy(hm); this.teethD.matrix.copy(jm);
    this.teethU.visible = this.teethD.visible = f.jaw > .08; this.tongue.visible = f.jaw > .06 || f.tongue > .02;
    const t = f.tongue, R = this.tongueRest, m = new T.Matrix4().makeRotationX(-.12 - t * .35 + (f.tongueUp || 0)); m.setPosition(R[0], R[1] + .02 * t, R[2] + t * .17 * J.hs); this.tongue.matrix.multiplyMatrices(jm, m);
    for (const o of [this.whiskers, this.teethU, this.teethD, this.tongue]) o.matrixWorldNeedsUpdate = true;
  }
  // 每隻貓自己嘅環境光：k＝企嗰個位比地氈中間光幾多（新房間先有）
  ambient(k) { const L = N.light, l = this.lt; for (const q in l) { l[q].value.copy(L[q].value); if (k) q === 'uLamp' ? l[q].value.multiplyScalar(Math.sqrt(k.y)) : l[q].value.multiply(k); } }
  setShells(n) { this.base = n; n = Math.round(n * (this.B ? (this.B.bald ? .1 : 1 + clamp(this.B.fur - .18, 0, .35) * 1.6) : 1)); n = Math.max(2, n); this.shells = n; this.u.uShells.value = n; if (this.geo) this.geo.instanceCount = n; }
};
N.win = { uWinX: { value: new T.Vector3(0, 0, 7) }, uWinY: { value: new T.Vector3(0, 6, 0) }, uWinI: { value: 1 } };
})();
