const post = (() => {
  const gl = renderer.getContext(),
    ok =
      renderer.capabilities.isWebGL2 &&
      !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const P = {
    ok,
    q: 0,
    scale: 1,
    focus: 6,
    dof: 1,
    ms: 16.7,
    resize() {},
    render() {
      renderer.render(scene, camera);
    },
    setQuality() {},
  };
  if (!ok) return P;
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const COMMON =
    'float linZ(float d){float z=d*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
  const U = o => {
    const r = {};
    for (const k in o) r[k] = { value: o[k] };
    return r;
  };
  const sm = (fs, u) =>
    new T.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: fs,
      uniforms: U(u),
      depthTest: false,
      depthWrite: false,
    });
  const nf = { value: new T.Vector2(0.3, 1400) };
  const mAO = sm(
    `uniform sampler2D tD;uniform vec2 uNF,uPx,uP;uniform float uR,uInt,uT;varying vec2 vUv;${COMMON}
 vec3 vp(vec2 uv){float z=linZ(texture2D(tD,uv).x);return vec3((uv*2.-1.)*z/uP,-z);}
 void main(){float d0=texture2D(tD,vUv).x;if(d0>=.99999){gl_FragColor=vec4(1.);return;}
  vec3 P=vp(vUv),Pl=vp(vUv-vec2(uPx.x,0.)),Pr=vp(vUv+vec2(uPx.x,0.)),Pd=vp(vUv-vec2(0.,uPx.y)),Pu=vp(vUv+vec2(0.,uPx.y));
  vec3 dx=abs(Pr.z-P.z)<abs(P.z-Pl.z)?Pr-P:P-Pl,dy=abs(Pu.z-P.z)<abs(P.z-Pd.z)?Pu-P:P-Pd;vec3 N=normalize(cross(dx,dy));
  vec3 up=abs(N.z)<.99?vec3(0.,0.,1.):vec3(1.,0.,0.),Tn=normalize(cross(up,N)),Bn=cross(N,Tn);
  float rot=ign(gl_FragCoord.xy+uT)*6.2831853,occ=0.;
  for(int i=0;i<12;i++){float fi=float(i),a=fi*2.399963+rot,r=sqrt((fi+.5)/12.),s=(fi+1.)/12.;s=mix(.12,1.,s*s);
   vec3 dir=Tn*(cos(a)*r)+Bn*(sin(a)*r)+N*sqrt(max(0.,1.-r*r));vec3 S=P+dir*uR*s;
   vec2 uvS=(S.xy/(-S.z))*uP*.5+.5;if(uvS.x<0.||uvS.x>1.||uvS.y<0.||uvS.y>1.)continue;
   float sz=linZ(texture2D(tD,uvS).x),dz=(-S.z)-sz;float rc=smoothstep(0.,1.,uR/max(abs(-P.z-sz),.001));occ+=step(.035,dz)*rc;}
  gl_FragColor=vec4(vec3(clamp(1.-occ/12.*uInt*(1.-smoothstep(45.,170.,-P.z)),0.,1.)),1.);}`,
    { tD: null, uNF: nf.value, uPx: new T.Vector2(), uP: new T.Vector2(1, 1), uR: 1.2, uInt: 1.2, uT: 0 }
  );
  const mBlur = sm(
    `uniform sampler2D tA,tD;uniform vec2 uNF,uDir;varying vec2 vUv;${COMMON}
 void main(){float zc=linZ(texture2D(tD,vUv).x),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 o=vUv+uDir*float(i);float zz=linZ(texture2D(tD,o).x),ww=exp(-abs(zz-zc)/(zc*.035+.04))*(1.-abs(float(i))/4.5);s+=texture2D(tA,o).r*ww;w+=ww;}
  gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`,
    { tA: null, tD: null, uNF: nf.value, uDir: new T.Vector2() }
  );
  const mPre = sm(
    `uniform sampler2D tS;uniform vec2 uPx;uniform float uExp,uTh;varying vec2 vUv;
 vec3 f(vec2 uv){return min(texture2D(tS,uv).rgb*uExp,vec3(48.));}
 void main(){vec3 c=(f(vUv+uPx*vec2(-.5,-.5))+f(vUv+uPx*vec2(.5,-.5))+f(vUv+uPx*vec2(-.5,.5))+f(vUv+uPx*vec2(.5,.5)))*.25;float l=max(c.r,max(c.g,c.b));c*=max(l-uTh,0.)/max(l,1e-4);gl_FragColor=vec4(c,1.);}`,
    { tS: null, uPx: new T.Vector2(), uExp: 1, uTh: 1.05 }
  );
  const mDown = sm(
    `uniform sampler2D tS;uniform vec2 uPx;varying vec2 vUv;
 void main(){vec3 c=texture2D(tS,vUv+uPx*vec2(-1.,-1.)).rgb+texture2D(tS,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(tS,vUv+uPx*vec2(-1.,1.)).rgb+texture2D(tS,vUv+uPx*vec2(1.,1.)).rgb;c=c*.125+texture2D(tS,vUv).rgb*.5;gl_FragColor=vec4(c,1.);}`,
    { tS: null, uPx: new T.Vector2() }
  );
  const mUp = sm(
    `uniform sampler2D tLo,tHi;uniform vec2 uPx;uniform float uK;varying vec2 vUv;
 void main(){vec3 c=texture2D(tLo,vUv+uPx*vec2(-1.,0.)).rgb+texture2D(tLo,vUv+uPx*vec2(1.,0.)).rgb+texture2D(tLo,vUv+uPx*vec2(0.,-1.)).rgb+texture2D(tLo,vUv+uPx*vec2(0.,1.)).rgb+(texture2D(tLo,vUv+uPx*vec2(-1.,-1.)).rgb+texture2D(tLo,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(tLo,vUv+uPx*vec2(-1.,1.)).rgb+texture2D(tLo,vUv+uPx*vec2(1.,1.)).rgb)*.5+texture2D(tLo,vUv).rgb*2.;
  gl_FragColor=vec4(c/10.*uK+texture2D(tHi,vUv).rgb,1.);}`,
    { tLo: null, tHi: null, uPx: new T.Vector2(), uK: 1 }
  );
  const mComp = sm(
    `uniform sampler2D tS,tD,tAO,tB;uniform vec2 uNF,uPx,uP;uniform float uExp,uFocus,uCocK,uMaxCoc,uDof,uEdge,uBloom,uAOk,uAsp,uCA,uVig,uCon,uSat,uTint,uMist,uMistA,uRay;uniform mat4 uCamW;uniform vec3 uCamPos,uFogC,uSunW,uSunC,uHi;uniform vec2 uSunUV;varying vec2 vUv;${COMMON}
 float cocOf(float d){float z=d>=.99999?500.:linZ(d);float k=z>uFocus?(1.-uFocus/z):(uFocus/z-1.)*.55;return clamp(k*uDof*uCocK,0.,uMaxCoc);}
 vec3 aces(vec3 c){const mat3 I=mat3(vec3(.59719,.076,.0284),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));
  c=I*(c/.6);vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return clamp(O*(a/b),0.,1.);}
 vec3 enc(vec3 c){return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
 void main(){float d0=texture2D(tD,vUv).x;bool sky=d0>=.99999;vec2 off=vUv-.5;
  float edge=uEdge*smoothstep(.55,1.3,length(off*2.));float coc=max(cocOf(d0),edge);float ca=uCA*dot(off,off);
  vec3 col=vec3(texture2D(tS,vUv+off*ca).r,texture2D(tS,vUv).g,texture2D(tS,vUv-off*ca).b);
  if(coc>.5){float tot=1.,rot=ign(gl_FragCoord.xy)*6.2831853;
   for(int i=0;i<14;i++){float fi=float(i),r=sqrt((fi+.5)/14.),a=fi*2.399963+rot;vec2 uv=vUv+vec2(cos(a),sin(a))*r*coc*uPx;
    float cs=max(cocOf(texture2D(tD,uv).x),uEdge*smoothstep(.55,1.3,length((uv-.5)*2.)));float w=clamp(cs-r*coc+1.,0.,1.);col+=texture2D(tS,uv).rgb*w;tot+=w;}
   col/=tot;}
  col*=mix(1.,texture2D(tAO,vUv).r,uAOk);vec3 b=texture2D(tB,vUv).rgb*uBloom;
  if(!sky&&uMist>0.){float z=linZ(d0);vec3 vp=vec3((vUv*2.-1.)*z/uP,-z);vec3 wp=(uCamW*vec4(vp,1.)).xyz;vec3 rv=wp-uCamPos;float dist=max(length(rv),.01);
   float dy=wp.y-uCamPos.y,a=uMistA,hf=abs(dy*a)<.002?exp(-a*uCamPos.y):(exp(-a*uCamPos.y)-exp(-a*wp.y))/(a*dy);
   float f=clamp(1.-exp(-uMist*dist*max(hf,0.)),0.,.9);float ph=pow(max(dot(rv/dist,uSunW),0.),5.);
   col=mix(col,uFogC*(1.+ph*.9*uSunC),f);}
  if(uRay>.001){vec2 dl=uSunUV-vUv;vec2 stp=dl/18.;vec2 uv=vUv+stp*ign(gl_FragCoord.xy);float ill=0.,dc=1.;
   for(int i=0;i<18;i++){uv+=stp;float dz=texture2D(tD,uv).x;float rad=1.-clamp(length((uv-uSunUV)*vec2(uAsp,1.))*1.1,0.,1.);ill+=(dz>=.99999?1.:0.)*rad*rad*dc;dc*=.94;}
   ill/=18.;col+=uSunC*ill*uRay*(sky?.35:1.);}
  vec3 g=sky?enc(max(col+b,0.)):enc(aces(col*uExp+b));g=clamp(g,0.,1.);
  float l=dot(g,vec3(.299,.587,.114));g=mix(g,g*g*(3.-2.*g),uCon);g=mix(vec3(l),g,uSat);g+=vec3(-.010,.004,.018)*(1.-l)*uTint+uHi*smoothstep(.35,1.,l);
  g*=1.-uVig*smoothstep(.3,1.45,length(off*vec2(uAsp,1.)*2.)/max(uAsp,1.)*1.15);gl_FragColor=vec4(g,1.);}`,
    {
      tS: null,
      tD: null,
      tAO: null,
      tB: null,
      uNF: nf.value,
      uPx: new T.Vector2(),
      uP: new T.Vector2(1, 1),
      uExp: 1,
      uFocus: 6,
      uCocK: 3.2,
      uMaxCoc: 7,
      uDof: 1,
      uEdge: 1.1,
      uBloom: 0.5,
      uAOk: 0.8,
      uAsp: 1.7,
      uCA: 0.0035,
      uVig: 0.2,
      uCon: 0.16,
      uSat: 1.06,
      uTint: 1,
      uMist: 0,
      uMistA: 0.09,
      uRay: 0,
      uCamW: null,
      uCamPos: new T.Vector3(),
      uFogC: new T.Color(),
      uSunW: new T.Vector3(0, 1, 0),
      uSunC: new T.Color(),
      uHi: new T.Vector3(),
      uSunUV: new T.Vector2(),
    }
  );
  const mFin = sm(
    `uniform sampler2D tL;uniform vec2 uPx;uniform float uSharp,uGrain,uT,uAsp;varying vec2 vUv;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){vec3 nw=texture2D(tL,vUv+uPx*vec2(-1.,-1.)).rgb,ne=texture2D(tL,vUv+uPx*vec2(1.,-1.)).rgb,sw=texture2D(tL,vUv+uPx*vec2(-1.,1.)).rgb,se=texture2D(tL,vUv+uPx*vec2(1.,1.)).rgb,m=texture2D(tL,vUv).rgb;
  vec3 L=vec3(.299,.587,.114);float lnw=dot(nw,L),lne=dot(ne,L),lsw=dot(sw,L),lse=dot(se,L),lm=dot(m,L),lmin=min(lm,min(min(lnw,lne),min(lsw,lse))),lmax=max(lm,max(max(lnw,lne),max(lsw,lse)));
  vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),(lnw+lsw)-(lne+lse));float dr=max((lnw+lne+lsw+lse)*.03125,.0078125),rc=1./(min(abs(dir.x),abs(dir.y))+dr);dir=clamp(dir*rc,vec2(-8.),vec2(8.))*uPx;
  vec3 a=.5*(texture2D(tL,vUv+dir*(1./3.-.5)).rgb+texture2D(tL,vUv+dir*(2./3.-.5)).rgb),b=a*.5+.25*(texture2D(tL,vUv+dir*-.5).rgb+texture2D(tL,vUv+dir*.5).rgb);
  float lb=dot(b,L);vec3 c=(lb<lmin||lb>lmax)?a:b;
  float r=length((vUv-.5)*vec2(uAsp,1.)*2.)/max(uAsp,1.);float amt=uSharp*(1.-smoothstep(.15,1.05,r));c+=(m-.25*(nw+ne+sw+se))*amt;
  c+=(ign(gl_FragCoord.xy+uT*61.)-.5)*uGrain;gl_FragColor=vec4(c,1.);}`,
    { tL: null, uPx: new T.Vector2(), uSharp: 0.55, uGrain: 0.014, uT: 0, uAsp: 1.7 }
  );
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mFin);
  quad.frustumCulled = false;
  const qs = new T.Scene();
  qs.add(quad);
  const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const run = (m, t) => {
    quad.material = m;
    renderer.setRenderTarget(t);
    renderer.render(qs, qc);
  };
  const opt = (o = {}) =>
    Object.assign(
      {
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        format: T.RGBAFormat,
        type: T.HalfFloatType,
        depthBuffer: false,
        stencilBuffer: false,
      },
      o
    );
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat);
  white.needsUpdate = true;
  let rtS,
    rtA,
    rtB,
    rtL,
    down = [],
    up = [],
    W = 0,
    H = 0,
    sW = 0,
    sH = 0,
    t0 = 0,
    frames = 0,
    lastUp = 0;
  const v2 = new T.Vector2();
  const free = () => {
    for (const r of [rtS, rtA, rtB, rtL, ...down, ...up]) r && r.dispose();
    down = [];
    up = [];
  };
  function build() {
    free();
    renderer.getDrawingBufferSize(v2);
    W = v2.x | 0;
    H = v2.y | 0;
    if (!W || !H) return;
    const cap = touchDev ? 1.25e6 : 2.6e6,
      k = Math.min(P.scale, Math.sqrt(cap / (W * H)));
    sW = Math.max(2, Math.round(W * k));
    sH = Math.max(2, Math.round(H * k));
    rtS = new T.WebGLRenderTarget(sW, sH, opt({ depthBuffer: true }));
    rtS.depthTexture = new T.DepthTexture(sW, sH, T.UnsignedIntType);
    const hw = Math.max(2, sW >> 1),
      hh = Math.max(2, sH >> 1);
    rtA = new T.WebGLRenderTarget(hw, hh, opt({ type: T.UnsignedByteType }));
    rtB = new T.WebGLRenderTarget(hw, hh, opt({ type: T.UnsignedByteType }));
    let w = hw,
      h = hh;
    for (let i = 0; i < 4; i++) {
      down.push(new T.WebGLRenderTarget(w, h, opt()));
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
    }
    for (let i = 2; i >= 0; i--) up[i] = new T.WebGLRenderTarget(down[i].width, down[i].height, opt());
    rtL = new T.WebGLRenderTarget(W, H, opt({ type: T.UnsignedByteType }));
    P.sceneH = sH;
  }
  P.setQuality = q => {
    q = q | 0;
    if (q === P.q) return;
    P.q = q;
    renderer.toneMapping = q ? T.NoToneMapping : T.ACESFilmicToneMapping;
    skyU.lin.value = q ? 1 : 0;
    if (q) {
      build();
    } else free();
  };
  P.resize = () => {
    if (P.q) build();
  };
  postResize = P.resize;
  P.render = () => {
    if (!P.q || !rtS) {
      renderer.render(scene, camera);
      return;
    }
    const now = performance.now();
    if (t0) P.ms += (Math.min(now - t0, 100) - P.ms) * 0.04;
    t0 = now;
    frames++;
    if (frames % 40 === 0 && !document.hidden) {
      if (P.ms > 21 && P.scale > 0.61) {
        P.scale = Math.max(0.6, P.scale - 0.1);
        build();
      } else if (P.ms < 18.2 && P.scale < 0.99 && now - lastUp > 9000) {
        P.scale = Math.min(1, P.scale + 0.1);
        lastUp = now;
        build();
      }
    }
    const _sv = new T.Vector3();
    const hi = P.q > 1,
      exp = renderer.toneMappingExposure || 1,
      pp = camera.projectionMatrix.elements;
    nf.value.set(camera.near, camera.far);
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.setRenderTarget(rtS);
    renderer.clear();
    renderer.render(scene, camera);
    const tx = 1 / rtS.width,
      ty = 1 / rtS.height;
    if (hi) {
      mAO.uniforms.tD.value = rtS.depthTexture;
      mAO.uniforms.uPx.value.set(1 / rtA.width, 1 / rtA.height);
      mAO.uniforms.uP.value.set(pp[0], pp[5]);
      mAO.uniforms.uT.value = frames % 8;
      run(mAO, rtA);
      mBlur.uniforms.tD.value = rtS.depthTexture;
      mBlur.uniforms.tA.value = rtA.texture;
      mBlur.uniforms.uDir.value.set(1 / rtA.width, 0);
      run(mBlur, rtB);
      mBlur.uniforms.tA.value = rtB.texture;
      mBlur.uniforms.uDir.value.set(0, 1 / rtA.height);
      run(mBlur, rtA);
    }
    mPre.uniforms.tS.value = rtS.texture;
    mPre.uniforms.uPx.value.set(tx, ty);
    mPre.uniforms.uExp.value = exp;
    run(mPre, down[0]);
    for (let i = 1; i < 4; i++) {
      mDown.uniforms.tS.value = down[i - 1].texture;
      mDown.uniforms.uPx.value.set(1 / down[i - 1].width, 1 / down[i - 1].height);
      run(mDown, down[i]);
    }
    let lo = down[3];
    for (let i = 2; i >= 0; i--) {
      mUp.uniforms.tLo.value = lo.texture;
      mUp.uniforms.tHi.value = down[i].texture;
      mUp.uniforms.uPx.value.set(1 / lo.width, 1 / lo.height);
      mUp.uniforms.uK.value = 1;
      run(mUp, up[i]);
      lo = up[i];
    }
    const c = mComp.uniforms,
      asp = W / H,
      hs = H / 1080;
    c.tS.value = rtS.texture;
    c.tD.value = rtS.depthTexture;
    c.tAO.value = hi ? rtA.texture : white;
    c.tB.value = up[0].texture;
    c.uPx.value.set(1 / W, 1 / H);
    c.uP.value.set(pp[0], pp[5]);
    c.uExp.value = exp;
    c.uFocus.value = Math.max(0.8, P.focus);
    c.uDof.value = hi ? P.dof : 0;
    c.uCocK.value = 2.5 * hs;
    c.uMaxCoc.value = 6 * hs;
    c.uEdge.value = hi ? 1.1 * hs : 0;
    c.uAOk.value = hi ? 0.85 : 0;
    c.uAsp.value = asp;
    {
      const A = ATM,
        cl = A.W.cloud,
        hr = A.hour;
      c.uCamW.value = camera.matrixWorld;
      c.uCamPos.value.copy(camera.position);
      c.uFogC.value.copy(A.F);
      c.uSunW.value.copy(sunDir);
      const sv = _sv
        .copy(sunDir)
        .multiplyScalar(500)
        .add(camera.position)
        .applyMatrix4(camera.matrixWorldInverse);
      let ray = 0;
      if (sv.z < -5 && hi) {
        sv.applyMatrix4(camera.projectionMatrix);
        c.uSunUV.value.set(sv.x * 0.5 + 0.5, sv.y * 0.5 + 0.5);
        ray = clamp((sun.intensity - 0.12) / 1.1, 0, 1) * Math.pow(1 - cl, 1.6) * (me.inside ? 0 : 1) * 0.75;
        if (sv.y < -1.3 || Math.abs(sv.x) > 1.9) ray *= 0.4;
      }
      c.uRay.value = ray;
      c.uSunC.value.copy(skyU.sunC.value);
      c.uMist.value = me.inside
        ? 0
        : (0.0016 + A.W.fog * 0.011 + A.W.snow * 0.0035) *
          (1 +
            0.8 * Math.max(0, 1 - Math.abs(hr - 7.2) / 2.2) +
            0.5 * Math.max(0, 1 - Math.abs(hr - 16.6) / 1.6));
      const sc = A.cur.sc,
        lm = sc.r * 0.3 + sc.g * 0.59 + sc.b * 0.11;
      c.uHi.value.set((sc.r - lm) * 0.2, (sc.g - lm) * 0.2, (sc.b - lm) * 0.2).multiplyScalar(1 - cl * 0.7);
      c.uSat.value = 1.1 - 0.26 * cl - 0.1 * A.fo;
      c.uVig.value = 0.2 + 0.08 * cl;
    }
    run(mComp, rtL);
    if (frames === 4 || frames === 30) {
      const px = new Uint8Array(4);
      let sum = 0;
      for (const [x, y] of [
        [0.5, 0.5],
        [0.25, 0.3],
        [0.75, 0.3],
        [0.3, 0.75],
        [0.7, 0.7],
      ]) {
        renderer.readRenderTargetPixels(rtL, (x * W) | 0, (y * H) | 0, 1, 1, px);
        sum += px[0] + px[1] + px[2];
      }
      if (sum === 0) {
        P.setQuality(0);
        P.failed = true;
        return;
      }
    }
    const f = mFin.uniforms;
    f.tL.value = rtL.texture;
    f.uPx.value.set(1 / W, 1 / H);
    f.uT.value = (frames % 97) / 97;
    f.uAsp.value = asp;
    run(mFin, null);
  };
  P.setQuality(save.gfx != null ? save.gfx : touchDev ? 1 : 2);
  return P;
})();
