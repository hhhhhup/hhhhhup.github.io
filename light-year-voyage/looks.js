/* Light-Year Voyage: how space looks. Sky, planets, stars, ground, glow and the black hole lens. Everything is drawn by code, no photos. */
const NOISE = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float f3(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const lin = c => new T.Color(c);

/* ---------- full-screen passes: glow, lens, colour ---------- */
const FX = (() => {
  const sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const VS = 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  const o = { type: T.HalfFloatType, wrapS: T.MirroredRepeatWrapping, wrapT: T.MirroredRepeatWrapping }, rt = (s, d) => new T.WebGLRenderTarget(4, 4, { ...o, samples: s, depthBuffer: d });
  const main = rt(4, true), a1 = rt(0, false), a2 = rt(0, false), b1 = rt(0, false), b2 = rt(0, false);
  const bright = mk({ t: { value: null }, p: { value: new T.Vector2() } }, `varying vec2 q;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.);vec3 s=min(texture2D(t,q+o*p).rgb,vec3(6.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(1.02,1.7,l);}gl_FragColor=vec4(c*.25,1.);}`);
  const blur = mk({ t: { value: null }, d: { value: new T.Vector2() } }, `varying vec2 q;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,q).rgb*.1964;c+=(texture2D(t,q+d*1.41).rgb+texture2D(t,q-d*1.41).rgb)*.2969;c+=(texture2D(t,q+d*3.29).rgb+texture2D(t,q-d*3.29).rgb)*.0945;c+=(texture2D(t,q+d*5.18).rgb+texture2D(t,q-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}`);
  const U2 = { tM: { value: null }, tA: { value: null }, tB: { value: null }, uBloom: { value: 1 }, uT: { value: 0 }, uA: { value: 1.78 }, uH: { value: new T.Vector4(.5, .5, 0, 0) }, uFl: { value: 0 }, uV: { value: .55 }, uW: { value: 0 } };
  const comp = mk(U2, `varying vec2 q;uniform sampler2D tM,tA,tB;uniform float uBloom,uT,uA,uFl,uV,uW;uniform vec4 uH;${NOISE}
    void main(){vec2 p=q;float sh=1.;vec3 ad=vec3(0.);
      if(uW>.001){vec2 d=(q-.5)*vec2(uA,1.);float r=length(d);p+=normalize(d+1e-5)*sin(r*26.-uT*9.)*.012*uW/vec2(uA,1.);}
      if(uH.z>.002){vec2 d=(q-uH.xy)*vec2(uA,1.);float r=length(d),R=uH.z,k=r/R;
        float def=R*(1.75/max(k,.6))*smoothstep(8.,1.4,k);p=uH.xy+(d-normalize(d+1e-5)*def)/vec2(uA,1.);sh=smoothstep(.97,1.05,k);
        float c=cos(.32),s=sin(.32);vec2 e=vec2(d.x*c-d.y*s,(d.x*s+d.y*c)*4.2)/R;float er=length(e),an=atan(e.y,e.x),n=.45+.75*f3(vec3(cos(an-uT*1.6+er*.8)*2.2,sin(an-uT*1.6+er*.8)*2.2,er*3.6));
        float dop=1.+.6*cos(an-3.),band=smoothstep(1.25,1.65,er)*smoothstep(3.7,1.9,er),vis=e.y<0.?1.:sh;vec3 hot=mix(vec3(1.5,.42,.12),vec3(1.6,1.15,.7),smoothstep(3.2,1.4,er));
        ad+=hot*band*n*dop*vis*1.25;float ha=smoothstep(1.06,1.2,k)*smoothstep(1.75,1.2,k);ad+=vec3(1.5,.62,.2)*ha*(.35+.5*n)*dop*.8;ad+=vec3(1.5,1.2,.85)*exp(-pow((k-1.09)/.035,2.));ad+=vec3(.9,.35,.14)*exp(-k*1.1)*.5*sh;}
      vec3 c=texture2D(tM,p).rgb*sh;c+=(texture2D(tA,p).rgb*.55+texture2D(tB,p).rgb*.75)*uBloom*sh;c+=ad;
      vec2 v=(q-.5)*vec2(1.15,1.05);c*=1.-uV*smoothstep(.38,.95,length(v));c+=uFl*vec3(1.,.95,.85);
      vec3 x=max(c-.68,0.);c=mix(c,.68+.32*(x/(x+.42)),step(.68,c));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`);
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, oc); };
  let w = 4, h = 4;
  return {
    U: U2, on: true, flash: 0, wob: 0, hole: null, sc, oc, quad, mk, VS,
    size(a, b) { w = a; h = b; main.setSize(w, h); a1.setSize(w >> 2 || 1, h >> 2 || 1); a2.setSize(w >> 2 || 1, h >> 2 || 1); b1.setSize(w >> 3 || 1, h >> 3 || 1); b2.setSize(w >> 3 || 1, h >> 3 || 1); },
    fade(dt) { this.flash = Math.max(0, this.flash - dt * 1.6); this.wob = Math.max(0, this.wob - dt * .8); },
    render(scene, dt = 0) {
      
      renderer.setRenderTarget(main); renderer.render(scene, cam); U2.uA.value = w / h; U2.uT.value = U.uTime.value; U2.uFl.value = this.flash * this.flash; U2.uW.value = this.wob; U2.uH.value.set(...(this.hole ? [this.hole[0] / W, 1 - this.hole[1] / H, this.hole[2], 1] : [.5, .5, 0, 0]));
      if (this.on) {
        bright.uniforms.t.value = main.texture; bright.uniforms.p.value.set(1 / w, 1 / h); run(bright, a1); const D = blur.uniforms.d.value, t = blur.uniforms.t;
        t.value = a1.texture; D.set(4 / w, 0); run(blur, a2); t.value = a2.texture; D.set(0, 4 / h); run(blur, a1);
        t.value = a1.texture; D.set(12 / w, 0); run(blur, b2); t.value = b2.texture; D.set(0, 12 / h); run(blur, b1); t.value = b1.texture; D.set(22 / w, 0); run(blur, b2); t.value = b2.texture; D.set(0, 22 / h); run(blur, b1);
      }
      U2.uBloom.value = this.on ? 1 : 0; U2.tM.value = main.texture; U2.tA.value = a1.texture; U2.tB.value = b1.texture; run(comp, null);
    }
  };
})();
/* draw a shader once into a texture (used for skies and planet skins) */
const bake = (fs, w, h, uni = {}, mip = true) => { const t = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, anisotropy: 4 }); const m = FX.mk(uni, fs), was = renderer.getRenderTarget(); FX.quad.material = m; renderer.setRenderTarget(t); renderer.render(FX.sc, FX.oc); renderer.setRenderTarget(was); m.dispose(); return t; };

/* ---------- sky ---------- */
/* four colours: deep background, cloud, second cloud, bright core */
const SKIES = {
  deep: [0x05061a, 0x1a1a5e, 0x3a1552, 0x4a8fd8, 1], earth: [0x03081c, 0x0d2f66, 0x123c6e, 0x4aa8e0, 2], moon: [0x020308, 0x0a0c1c, 0x10131f, 0x223050, 3], sun: [0x2a0602, 0xa8260a, 0xe0570f, 0xffb040, 4], mars: [0x1c0a10, 0x5a1f24, 0x7a3420, 0xd87a4a, 5],
  rocks: [0x080818, 0x2a2350, 0x4a2f3e, 0xc08a5a, 6], jupiter: [0x120a14, 0x4a2430, 0x7a4a34, 0xe8b078, 7], saturn: [0x0a0a1e, 0x33305e, 0x6a5238, 0xe8c888, 8], uranus: [0x02141c, 0x0c5560, 0x146a5a, 0x9af0d8, 9], neptune: [0x020a2c, 0x0a2f92, 0x1c1a7a, 0x4aa0ff, 10],
  pluto: [0x070512, 0x241a44, 0x35263c, 0x9a7ad0, 11], goldi: [0x04101a, 0x0c4a5a, 0x4a1a5a, 0x7af0c0, 12], nebula: [0x14041e, 0x8a1450, 0x0e6a86, 0xffa8c8, 13], nova: [0x10021a, 0x7a0e3a, 0x1c3aa0, 0xffd0a0, 14], hole: [0x030208, 0x1a0c2c, 0x3a1410, 0xd86a2a, 15], bang: [0x0a0420, 0x4a1a8a, 0xa02a6a, 0xffe0a0, 16]
};
const Sky = (() => {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { t: { value: null }, uK: { value: 1 } }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform sampler2D t;uniform float uK;void main(){vec3 c=texture2D(t,q).rgb;gl_FragColor=vec4(c*c*uK,1.);}' });
  const N = 1500, P = new Float32Array(N * 3), C = new Float32Array(N * 3), Z = new Float32Array(N); for (let i = 0; i < N; i++) { const a = rnd(TAU), z = rnd(-1, 1), r = Math.sqrt(1 - z * z); P.set([Math.cos(a) * r * 300, z * 300, Math.sin(a) * r * 300], i * 3); const c = dc.set(pick([0xffffff, 0xffffff, 0xcfe0ff, 0xffe6c0, 0xffc9a8])); const k = Math.random() ** 3; C.set([c.r, c.g, c.b].map(v => v * (.5 + k * 2.2)), i * 3); Z[i] = 1.2 + k * 4.2; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('col', new T.BufferAttribute(C, 3)); g.setAttribute('sz', new T.BufferAttribute(Z, 1));
  const sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uT: U.uTime, uP: { value: 1 }, uK: m.uniforms.uK }, vertexShader: 'attribute vec3 col;attribute float sz;varying vec3 c;uniform float uT,uP,uK;void main(){c=col*(.72+.28*sin(uT*2.+position.x*.7+position.y))*min(1.,uK*1.4);gl_PointSize=sz*uP;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;float a=smoothstep(1.,0.,r);a=a*a+.35*smoothstep(.12,0.,abs(d.x*d.y)*40.)*smoothstep(1.,.2,r);gl_FragColor=vec4(c*a,1.);}' });
  const mk = sc => { const G = new T.Group(), s = new T.Mesh(new T.SphereGeometry(320, 48, 28), m), p = new T.Points(g, sm); s.renderOrder = -20; p.renderOrder = -19; s.frustumCulled = p.frustumCulled = false; G.add(s, p); sc.add(G); return G; };
  const A = mk(sceneRun), Bk = mk(sceneHub), made = {};
  return {
    run: A, hub: Bk, m, sm, cur: '',
    set(k) {
      if (this.cur === k) return; this.cur = k; const c = SKIES[k];
      made[k] ||= bake(`varying vec2 q;uniform vec3 c0,c1,c2,c3;uniform float sd;${NOISE}
        void main(){float la=(q.y-.5)*3.14159,lo=q.x*6.28318;vec3 d=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));vec3 s=vec3(sd*3.7,sd*1.3,sd*2.1);
          vec3 w=vec3(f3(d*2.+s),f3(d*2.+s+5.2),f3(d*2.+s+9.7));float a=fb(d*1.9+w*1.9+s),b=fb(d*2.7+w*2.3+s+20.),e=fb(d*5.+w*3.+s+40.);
          vec3 c=mix(c0,c1,smoothstep(.36,.72,a)*.9);c=mix(c,c2,smoothstep(.42,.78,b)*.75);c+=c3*pow(smoothstep(.5,.92,a*.55+b*.55),2.5)*.7;c*=mix(.38,1.12,smoothstep(.28,.6,e));gl_FragColor=vec4(sqrt(max(c,0.)),1.);}`, 1024, 512, { c0: { value: lin(c[0]) }, c1: { value: lin(c[1]) }, c2: { value: lin(c[2]) }, c3: { value: lin(c[3]) }, sd: { value: c[4] } }, false).texture;
      m.uniforms.t.value = made[k]; U.uRim.value.set(c[3]).lerp(dc.set(0xffffff), .25); sceneRun.fog.color.set(c[0]).lerp(dc.set(c[1]), .35);
    },
    step(dt) { A.rotation.y += dt * .004; Bk.rotation.y += dt * .012; sm.uniforms.uP.value = H * dpr / 760; A.position.copy(cam.position); }
  };
})();
/* speed lines */
const warp = (() => {
  const N = 150, P = new Float32Array(N * 6), C = new Float32Array(N * 6), g = new T.BufferGeometry(), L = [...Array(N)].map(() => ({ a: rnd(TAU), r: rnd(5, 34), z: rnd(-170, 10) })); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3));
  const m = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.frustumCulled = false; sceneRun.add(m);
  return { m, col: [.6, .8, 1], step(dt, v) { m.visible = v > 1; if (!m.visible) return; const l = clamp(v * .16, .3, 14), k = clamp(v / 30, .12, 1); L.forEach((o, i) => { o.z += v * dt; if (o.z > 12) { o.z -= 180; o.a = rnd(TAU); o.r = rnd(5, 34); } const x = Math.cos(o.a) * o.r, y = Math.sin(o.a) * o.r; P.set([x, y, o.z, x, y, o.z - l], i * 6); const f = k * smooth(-175, -110, o.z); C.set([this.col[0] * f, this.col[1] * f, this.col[2] * f, 0, 0, 0], i * 6); }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
})();

/* ---------- planets ---------- */
let landTex = null; const landReady = new Promise(ok => new T.TextureLoader().load('land.png', t => { t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; landTex = t; ok(); }, undefined, ok));
const CR = `float cr(vec3 d,float f,float am){vec3 p=d*f,i=floor(p);float h=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(x,y,z);vec3 o=vec3(h1(c),h1(c+31.),h1(c+57.));if(h1(c+83.)>.55)continue;float r=.18+.3*h1(c+11.),k=length(p-c-o)/r;h+=(smoothstep(1.25,1.,k)*smoothstep(.72,1.02,k)*1.1-smoothstep(.95,.35,k)*.9)*r;}return h*am;}`;
/* each skin returns colour (rgb) and height (a) */
const SKIN = {
  moon: `float m=smoothstep(.42,.62,fb(d*1.6+3.));c=mix(vec3(.62,.61,.6),vec3(.27,.28,.32),m*.75);float k=cr(d,3.,1.)+cr(d+4.,6.5,.6)+cr(d+9.,14.,.3);c*=1.+k*.9;c+=.06*(fb(d*18.)-.5);h=.5+k*.5;`,
  mercury: `float k=cr(d+2.,4.,1.)+cr(d+7.,8.,.6)+cr(d+1.,17.,.3);c=mix(vec3(.45,.38,.33),vec3(.62,.55,.48),fb(d*3.))*(1.+k*.9);h=.5+k*.5;`,
  venus: `vec3 w=vec3(fb(d*2.),fb(d*2.+4.),fb(d*2.+8.));float a=fb(d*vec3(1.4,5.,1.4)+w*2.);c=mix(vec3(.72,.42,.14),vec3(1.,.86,.55),smoothstep(.3,.7,a));h=a*.3;`,
  earth: `float l=texture2D(tL,vec2(q.x+uRo,q.y)).r,lt=abs(d.y),n=fb(d*6.);vec3 g=mix(vec3(.12,.42,.14),vec3(.72,.56,.28),smoothstep(.1,.34,lt)*smoothstep(.62,.4,lt)*smoothstep(.38,.62,n)*1.2);g=mix(g,vec3(.2,.36,.2),smoothstep(.55,.75,lt));g=mix(g,vec3(.95),smoothstep(.83,.93,lt+n*.08));vec3 s=mix(vec3(.02,.13,.38),vec3(.04,.34,.6),smoothstep(.0,.6,texture2D(tL,vec2(q.x+uRo,q.y),4.).r));c=mix(s,g,smoothstep(.35,.6,l));vec3 w=vec3(fb(d*3.),fb(d*3.+4.),fb(d*3.+8.));float cl=smoothstep(.52,.74,fb(d*vec3(2.6,4.6,2.6)+w*1.7));c=mix(c,vec3(1.),cl*.92);c=mix(c,vec3(.96),smoothstep(.93,.97,lt));h=l*.25+cl*.4;`,
  mars: `float a=fb(d*2.4+1.),b=fb(d*7.);c=mix(vec3(.74,.27,.1),vec3(.92,.5,.24),smoothstep(.3,.7,b));c=mix(c,vec3(.3,.13,.1),smoothstep(.5,.68,a)*.75);float k=cr(d+3.,7.,.6)+cr(d,15.,.3);c*=1.+k*.6;float cy=abs(d.y+.08+.05*(fb(d*6.)-.5))*22.;c=mix(c,vec3(.24,.08,.06),smoothstep(1.,.2,cy)*smoothstep(.2,.5,d.x));float p=smoothstep(.9,.94,abs(d.y)+.04*(b-.5));c=mix(c,vec3(1.,.97,.95),p);h=.5+k*.4+b*.2;`,
  jupiter: `float y=d.y+.035*(fb(d*vec3(5.,12.,5.))-.5)+.018*sin(atan(d.z,d.x)*9.+d.y*30.);float a=ns(vec3(3.,y*9.,1.)),b=ns(vec3(9.,y*22.,4.));vec3 w=vec3(fb(d*6.),fb(d*6.+4.),0.);float e=fb(d*vec3(6.,26.,6.)+w*3.);c=mix(vec3(.95,.86,.72),vec3(.72,.38,.2),smoothstep(.38,.66,a));c=mix(c,vec3(.88,.62,.4),smoothstep(.45,.7,b)*.6);c*=.86+.3*e;c=mix(c,vec3(.55,.42,.36),smoothstep(.72,.98,abs(d.y))*.6);vec2 g=vec2(lo*cos(la),la+.36)/vec2(.36,.2);float r=length(g);float sw=fb(vec3(cos(atan(g.y,g.x)+r*7.)*2.,sin(atan(g.y,g.x)+r*7.)*2.,r*5.));c=mix(c,vec3(.98,.9,.8),smoothstep(1.45,1.05,r)*.8);c=mix(c,mix(vec3(.82,.2,.1),vec3(.95,.42,.24),sw),smoothstep(1.05,.9,r));h=e*.25;`,
  saturn: `float y=d.y+.012*(fb(d*vec3(3.,14.,3.))-.5);float a=ns(vec3(5.,y*11.,2.)),b=ns(vec3(2.,y*26.,7.));c=mix(vec3(.96,.84,.58),vec3(.8,.62,.38),smoothstep(.35,.7,a));c=mix(c,vec3(1.,.93,.76),smoothstep(.5,.8,b)*.5);c*=.92+.16*fb(d*vec3(4.,18.,4.));h=0.;`,
  uranus: `float a=fb(d*vec3(1.5,4.,1.5));c=mix(vec3(.42,.82,.82),vec3(.68,.95,.9),smoothstep(-.6,.9,d.y)+.25*(a-.5));h=0.;`,
  neptune: `vec3 w=vec3(fb(d*2.),fb(d*2.+4.),0.);float a=fb(d*vec3(2.,8.,2.)+w*1.5);c=mix(vec3(.05,.16,.68),vec3(.14,.42,.95),smoothstep(.3,.7,a));float cl=smoothstep(.62,.74,fb(d*vec3(3.,16.,3.)+w*2.));c=mix(c,vec3(.9,.96,1.),cl*.7);vec2 g=vec2((lo-.55)*cos(la),la+.32)/vec2(.26,.13);c=mix(c,vec3(.03,.07,.35),smoothstep(1.,.7,length(g))*.8);h=cl*.2;`,
  pluto: `float a=fb(d*3.),b=fb(d*8.);c=mix(vec3(.62,.44,.32),vec3(.86,.72,.56),smoothstep(.35,.65,a));c=mix(c,vec3(.32,.17,.13),smoothstep(.1,-.35,d.y+.3*(b-.5))*.55);vec2 u=vec2(abs((lo-.1)*cos(la)),la+.62)*1.6;float hs=(u.x+u.y>1.)?length(u-vec2(.25,.75))-.3536:min(length(u-vec2(0.,1.)),length(u-.5*max(u.x+u.y,0.)))*sign(u.x-u.y);c=mix(c,vec3(1.,.95,.86),smoothstep(.03,-.03,hs+.03*(b-.5)));float k=cr(d+5.,9.,.4)*step(.02,hs);c*=1.+k*.7;h=.5+k*.4;`,
  lava: `float a=fb(d*4.+fb(d*3.)*2.),r=1.-abs(a-.5)*2.;float g=smoothstep(.86,.98,r);c=mix(vec3(.1,.05,.06)*(1.+a),vec3(1.,.42,.06),g);c=mix(c,vec3(1.,.9,.4),smoothstep(.95,1.,r));h=1.-g;`,
  frost: `float a=fb(d*3.),r=1.-abs(fb(d*4.+2.)-.5)*2.;c=mix(vec3(.62,.82,.95),vec3(.95,.98,1.),smoothstep(.3,.65,a));c=mix(c,vec3(.25,.5,.78),smoothstep(.93,1.,r)*.8);h=a*.5;`,
  life: `float a=fb(d*2.2+7.),b=fb(d*8.);c=mix(vec3(.03,.36,.58),vec3(.08,.62,.7),smoothstep(.36,.5,a));vec3 g=mix(vec3(.3,.68,.24),vec3(.85,.42,.66),smoothstep(.45,.65,fb(d*4.+3.)));c=mix(c,g,smoothstep(.5,.54,a));c=mix(c,vec3(1.),smoothstep(.55,.72,fb(d*vec3(3.,6.,3.)+b*1.5+4.))*.85);h=smoothstep(.5,.54,a)*.3;`,
  goofy: `float y=d.y+.06*sin(lo*5.);float a=floor(fract(y*3.5)*3.);c=a<1.?vec3(1.,.55,.3):a<2.?vec3(.98,.82,.35):vec3(.95,.35,.5);c*=.92+.2*fb(d*6.);h=0.;`
};
const ATM = { moon: 0x30384a, mercury: 0x3a3430, venus: 0xffc070, earth: 0x4aa8ff, mars: 0xff8a50, jupiter: 0xffc890, saturn: 0xffe0a0, uranus: 0x9afff0, neptune: 0x4a8aff, pluto: 0x9a8ac0, lava: 0xff5a20, frost: 0xbfe4ff, life: 0x6affe0, goofy: 0xffa0c0 };
const skins = {}, skinOf = k => skins[k] ||= bake(`varying vec2 q;uniform sampler2D tL;uniform float uRo;${NOISE}${CR}void main(){float la=(q.y-.5)*3.14159,lo=(q.x-.75)*6.28318;if(lo<-3.14159)lo+=6.28318;vec3 d=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo));vec3 c;float h=0.;${SKIN[k]}gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(h,0.,1.));}`, 1024, 512, { tL: { value: landTex }, uRo: { value: .02 } });
const ballG = new T.SphereGeometry(1, 64, 40);
function planetMat(k, o = {}) {
  return new T.ShaderMaterial({ uniforms: { t: { value: skinOf(k).texture }, uL: { value: new T.Vector3(...(o.light || [-.55, .45, .7])).normalize() }, uAt: { value: lin(ATM[k]) }, uAm: { value: o.amb ?? .2 }, uEm: { value: k === 'lava' ? 1 : 0 }, uB: U.uB },
    vertexShader: `varying vec2 q;varying vec3 vN,vW;uniform vec2 uB;void main(){q=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 mvPosition=modelMatrix*vec4(position,1.);vW=mvPosition.xyz;gl_Position=projectionMatrix*viewMatrix*mvPosition;}`,
    fragmentShader: `varying vec2 q;varying vec3 vN,vW;uniform sampler2D t;uniform vec3 uL,uAt;uniform float uAm,uEm;void main(){vec4 s=texture2D(t,q);vec3 c=s.rgb*s.rgb,N=normalize(vN),V=normalize(cameraPosition-vW);float nl=dot(N,uL),day=smoothstep(-.18,.62,nl),nv=max(dot(N,V),0.),fr=pow(1.-nv,3.);vec3 H=normalize(uL+V);float sp=pow(max(dot(N,H),0.),38.)*.16*day;gl_FragColor=vec4(c*(uAm*.9+day*.86)+uAt*fr*(.15+.75*day)+sp+c*uEm*step(.5,c.r)*1.6,1.);}` });
}
const glowM = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.BackSide, uniforms: { c: { value: lin(c) }, k: { value: 1 } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float a=pow(max(dot(-n,v),0.),2.6);gl_FragColor=vec4(c*a*1.5*k,1.);}' });
const FACES = {}; const faceG = m => FACES[m] ||= merge(face(.95, 1, m, 0));
const ringTex = (() => { let t; return () => t ||= bake(`varying vec2 q;${NOISE}void main(){float r=q.x;float a=.25+.75*ns(vec3(r*46.,0.,0.));a*=.55+.6*ns(vec3(r*150.,3.,0.));a*=smoothstep(0.,.06,r)*smoothstep(1.,.96,r);a*=1.-.92*smoothstep(.62,.635,r)*smoothstep(.69,.675,r);vec3 c=mix(vec3(.78,.62,.42),vec3(1.,.93,.8),ns(vec3(r*30.,9.,0.)));gl_FragColor=vec4(sqrt(c),clamp(a,0.,1.));}`, 1024, 4); })();
function ringMesh(r0 = 1.35, r1 = 2.3) {
  const g = new T.RingGeometry(r0, r1, 128, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - r0) / (r1 - r0), .5);
  return new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { t: { value: ringTex().texture } }, vertexShader: 'varying vec2 q;varying vec3 p;void main(){q=uv;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;varying vec3 p;uniform sampler2D t;void main(){vec4 s=texture2D(t,q);float sh=1.-.75*smoothstep(1.05,.9,abs(p.x*.6-p.y*.8+0.))*step(0.,p.x*.8+p.y*.6);gl_FragColor=vec4(s.rgb*s.rgb*1.1*sh,s.a*.95);}' }));
}
/* planet(name) gives a cute planet: it spins, its face stays put */
function planet(k, r = 1, o = {}) {
  const g = new T.Group(), b = new T.Mesh(ballG, planetMat(k, o)), a = new T.Mesh(ballG, glowM(ATM[k])); a.scale.setScalar(1.16); g.add(b, a); g.userData = { b, spin: o.spin ?? .12, k, w: 2 };
  if (o.face !== 0) { const f = new T.Mesh(faceG(o.face || 'smile'), FACEM); g.add(f); g.userData.f = f; } if (k === 'saturn' || o.ring) { const q = ringMesh(); q.rotation.set(-1.25, .18, 0); g.add(q); g.userData.ring = q; g.userData.w = 4.6; } if (k === 'uranus') { const q = ringMesh(1.6, 1.72); q.rotation.set(-.2, 1.25, 0); q.material.opacity = .4; g.add(q); g.userData.ring = q; }
  g.scale.setScalar(r); g.onTick = dt => { b.rotation.y += dt * g.userData.spin; }; return g;
}
const FACEM = gum({ rim: 0x000000, shine: 90 }), mood = (g, m) => { if (g.userData.f && g.userData.m !== m) { g.userData.m = m; g.userData.f.geometry = faceG(m); } };
/* a shining star */
const STARC = { sun: [0xff5a10, 0xffb52e, 0xfff0a0], red: [0x9a1206, 0xff4a1c, 0xffa860], blue: [0x2a5cff, 0x8fc4ff, 0xffffff], baby: [0xff4a7a, 0xffa040, 0xfff2b0], big: [0xb01a08, 0xff6a20, 0xffd070] };
function star(k = 'sun', r = 1, o = {}) {
  const c = STARC[k], u = { uT: U.uTime, c0: { value: lin(c[0]) }, c1: { value: lin(c[1]) }, c2: { value: lin(c[2]) }, uK: { value: o.k ?? 1.25 } }, g = new T.Group();
  const b = new T.Mesh(ballG, new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 p,n,v;uniform float uT,uK;uniform vec3 c0,c1,c2;${NOISE}void main(){float a=f3(p*3.2+vec3(0.,uT*.12,uT*.07)),b=f3(p*7.+a*2.+vec3(uT*.2,0.,0.));float k=a*.6+b*.5;vec3 c=mix(c0,c1,smoothstep(.3,.56,k));c=mix(c,c2,smoothstep(.54,.78,k));float f=1.-max(dot(n,v),0.);c+=c1*pow(f,2.)*.8;gl_FragColor=vec4(c*uK,1.);}` })); g.add(b);
  const h = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 q;void main(){q=(uv-.5)*6.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);m.xy+=position.xy*s;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 q;uniform float uT,uK;uniform vec3 c0,c1;${NOISE}void main(){float r=length(q);if(r<.9||r>3.)discard;float a=atan(q.y,q.x);float n=f3(vec3(cos(a)*3.,sin(a)*3.,r*1.6-uT*.5));float g=exp(-(r-1.)*2.6)*(.5+n*1.1)*smoothstep(3.,2.,r);gl_FragColor=vec4(mix(c1,c0,smoothstep(1.,1.8,r))*g*uK*.9,1.);}` })); h.renderOrder = 2; g.add(h);
  if (o.face !== 0) { const f = new T.Mesh(faceG(o.face || 'smile'), FACEM); f.position.z = .06; g.add(f); g.userData.f = f; } Object.assign(g.userData, { b, u, h, w: 2.4, k }); g.scale.setScalar(r); g.onTick = dt => { b.rotation.y += dt * .1; }; return g;
}
/* spiral galaxy made of points */
function galaxy(n = 3600, r = 10, cols = [0xffe6b0, 0xff9ad0, 0x8ab4ff]) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { const q = Math.random() ** 1.6, a = (i % 2) * Math.PI + q * 5.4 + (Math.random() - .5) * (.9 - q * .4) * (Math.random() + .2) * 1.6, d = q * r; P.set([Math.cos(a) * d, (Math.random() - .5) * r * .1 * (1.3 - q), Math.sin(a) * d], i * 3); dc.set(cols[0]).lerp(pc.set(pick([cols[1], cols[2], cols[2]])), smooth(.05, .6, q)); const k = rnd(.35, 1.2); C.set([dc.r * k, dc.g * k, dc.b * k], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: r * .035, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: dotTex(), fog: false })); m.frustumCulled = false; return m;
}
const dotTex = (() => { let t; return () => t ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#ffffff99'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(); })();
/* soft glowing cloud */
function cloud(c, s = 4, a = .5) { const m = new T.Sprite(new T.SpriteMaterial({ map: smokeTex(), color: c, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, fog: false, rotation: rnd(TAU) })); m.scale.setScalar(s); return m; }
const smokeTex = (() => { let t; return () => t ||= bake(`varying vec2 q;${NOISE}void main(){vec2 p=q-.5;float r=length(p)*2.;vec3 d=vec3(p*5.,1.);float a=fb(d+fb(d*1.4)*2.4);a=smoothstep(.34,.85,a)*smoothstep(1.,.15,r);gl_FragColor=vec4(vec3(1.),a);}`, 256, 256).texture; })();

/* ---------- ground ---------- */
const GRD = {
  moon: { a: 0x8c8c94, b: 0x3a3c48, c: 0xe4e4ea, amp: 2.4, cr: 1, sky: 'moon', fog: 0x05060e }, mars: { a: 0xc8622c, b: 0x6a2414, c: 0xf0a060, amp: 3.2, cr: .5, sky: 'mars', fog: 0x8a4a34 }, ring: { a: 0xd9c8b4, b: 0x6c6484, c: 0xffffff, amp: 0, cr: 0, sky: 'saturn', fog: 0x1a1634, st: 1 }, jup: { a: 0xe8b684, b: 0xa8583a, c: 0xfff0d8, amp: 1.4, cr: 0, sky: 'jupiter', fog: 0x7a4438, st: 2 }, nep: { a: 0x2a62e8, b: 0x0a2288, c: 0xd8ecff, amp: 1.4, cr: 0, sky: 'neptune', fog: 0x0f2f98, st: 2 }, sun: { a: 0xff7a18, b: 0xb01c04, c: 0xfff09a, amp: 1.2, cr: 0, sky: 'sun', fog: 0x7a1604, em: 1.25 }
};
const ground = (() => {
  const g = new T.PlaneGeometry(150, 210, 90, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0, -92);
  const u = { uS: { value: 0 }, a: { value: lin(0) }, b: { value: lin(0) }, c: { value: lin(0) }, f: { value: lin(0) }, uAmp: { value: 1 }, uCr: { value: 1 }, uSt: { value: 0 }, uEm: { value: 0 }, uB: U.uB, uT: U.uTime };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 p;varying float d;uniform float uS,uAmp;uniform vec2 uB;${NOISE}void main(){p=vec3(position.x,0.,position.z-uS);float e=smoothstep(8.,26.,abs(position.x));float h=(f3(vec3(p.x*.09,0.,p.z*.09))-.3)*uAmp*e*2.4;p.y=h;vec3 mvPosition=(modelMatrix*vec4(position.x,position.y+h,position.z,1.)).xyz;${BEND}vec4 v=viewMatrix*vec4(mvPosition,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 p;varying float d;uniform vec3 a,b,c,f;uniform float uCr,uSt,uEm,uT;${NOISE}
    float ht(vec2 x){float h=f3(vec3(x*.35,1.))*1.2+f3(vec3(x*1.6,4.))*.3;if(uCr>0.){vec2 g=x*.16,i=floor(g);for(int m=-1;m<=1;m++)for(int n=-1;n<=1;n++){vec2 o=i+vec2(m,n);float q=h1(vec3(o,3.));if(q>.5)continue;vec2 w=o+vec2(h1(vec3(o,5.)),h1(vec3(o,8.)));float r=.16+.3*q,k=length(g-w)/r;h+=uCr*r*5.*(smoothstep(1.3,1.,k)*smoothstep(.7,1.02,k)*.8-smoothstep(1.,.3,k)*.9);}}return h;}
    void main(){vec2 x=p.xz;if(uSt>1.5){vec2 w=vec2(f3(vec3(x*vec2(.09,.035),uT*.05)),f3(vec3(x*vec2(.09,.035)+9.,uT*.05)));float s=f3(vec3(x.x*.16+w.x*4.,x.y*.045+w.y*3.,2.)),e=f3(vec3(x.x*.6+w.y*5.,x.y*.16,5.));vec3 k=mix(b,a,smoothstep(.28,.55,s));k=mix(k,c,smoothstep(.5,.78,s*.65+e*.45));k*=.72+.5*e;gl_FragColor=vec4(mix(k,f,smoothstep(50.,170.,d)),1.);return;}if(uSt>.5){float s=ns(vec3(x.x*.9,0.,0.))*.6+ns(vec3(x.x*3.4,2.,0.))*.4;vec3 k=mix(b,a,s);k=mix(k,c,smoothstep(.6,.8,s)*.7);float nr=smoothstep(46.,8.,d);vec2 q=x*2.2,i=floor(q),r=fract(q)-.5;float g=h1(vec3(i,1.));vec2 o=(vec2(h1(vec3(i,3.)),h1(vec3(i,6.)))-.5)*.7;k*=.8+.22*ns(vec3(x*vec2(2.4,.7),3.));k+=vec3(.8,.92,1.)*step(.8,g)*smoothstep(.2,.05,length(r-o))*nr*(.5+.5*sin(uT*4.+g*90.));gl_FragColor=vec4(mix(k*.9,f,smoothstep(50.,170.,d)),1.);return;}
      if(uEm>0.){vec3 q=vec3(x*.22,uT*.25);float n=f3(q+f3(q*2.)*1.6);vec3 k=mix(b,a,smoothstep(.3,.55,n));k=mix(k,c,smoothstep(.55,.8,n));gl_FragColor=vec4(mix(k*uEm,f*1.4,smoothstep(40.,170.,d)),1.);return;}
      float e=.12,h=ht(x),hx=ht(x+vec2(e,0.))-h,hz=ht(x+vec2(0.,e))-h;vec3 N=normalize(vec3(-hx/e*.5,1.,-hz/e*.5));float l=max(dot(N,normalize(vec3(-.6,.55,.35))),0.);vec3 k=mix(b,a,smoothstep(.2,1.,h));k=mix(k,c,smoothstep(1.,1.7,h)*.5);k*=.28+1.05*l;gl_FragColor=vec4(mix(k,f,smoothstep(60.,175.,d)),1.);}` })); m.frustumCulled = false; m.visible = false; sceneRun.add(m);
  return { m, u, set(k, y = -3.4) { const G = GRD[k]; m.visible = !!G; if (!G) return; u.a.value.set(G.a); u.b.value.set(G.b); u.c.value.set(G.c); u.f.value.set(G.fog); u.uAmp.value = G.amp; u.uCr.value = G.cr; u.uSt.value = G.st || 0; u.uEm.value = G.em || 0; m.position.y = y; } };
})();
