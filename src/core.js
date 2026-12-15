const $ = id => document.getElementById(id);
const fail = t => ($('app').innerHTML = '<div id="err">' + t + '</div>');
if (!window.THREE) return fail('The 3D engine did not load. Check your connection and reload the page.');
const T = THREE,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let seed = 11;
const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sr = (a, b) => a + srand() * (b - a),
  spick = a => a[(srand() * a.length) | 0];
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = a => a[(Math.random() * a.length) | 0],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const col = h => new T.Color(h).convertSRGBToLinear();
const touchDev = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (touchDev) $('app').classList.add('touch');

let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  return fail('This browser cannot start 3D graphics (WebGL). Try another browser.');
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touchDev ? 1.4 : 1.75));
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
$('app').prepend(renderer.domElement);
const scene = new T.Scene();
scene.fog = new T.Fog(0x9fb2c8, 60, 330);
const camera = new T.PerspectiveCamera(60, 1, 0.3, 1400);
let postResize = null;
function resize() {
  const w = $('app').clientWidth || innerWidth,
    h = $('app').clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 76 : 60;
  camera.updateProjectionMatrix();
  postResize && postResize();
}
addEventListener('resize', resize);
resize();

let save = {
  money: 250,
  skin: '#c99a7a',
  jacket: '#2f4a63',
  pants: '#2b2e36',
  hair: '#2b1d14',
  hat: 'beanie',
  sound: true,
  time: 'dusk',
  done: { courier: 0, taxi: 0, race: 0 },
  cash: [],
  guns: {},
  weapon: 'snow',
  story: 0,
  turf: [],
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem('frost-city') || '{}'));
} catch (e) {}
const store = () => {
  try {
    localStorage.setItem('frost-city', JSON.stringify(save));
  } catch (e) {}
};

function tex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 8;
  return t;
}
const phTex = {},
  PH_FLAT = { a: '#808080', n: '#8080ff', r: '#ffffff' };
const phPlace = c => {
  const k = document.createElement('canvas');
  k.width = k.height = 1;
  const g = k.getContext('2d');
  g.fillStyle = c;
  g.fillRect(0, 0, 1, 1);
  return k;
};
for (const [name, set] of Object.entries(PHOTOS)) {
  phTex[name] = {};
  for (const [ch, src] of Object.entries(set)) {
    const t = new T.Texture(phPlace(PH_FLAT[ch]));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    phTex[name][ch] = t;
    const im = new Image();
    im.onload = () => {
      t.image = im;
      t.needsUpdate = true;
    };
    im.src = src;
  }
}
const PH_WHITE = new T.CanvasTexture(phPlace('#ffffff'));
function detail(m, name, o = {}) {
  const P = phTex[name],
    s = o.s || 6,
    a = o.a ?? 1,
    n = o.n ?? 1,
    mk = o.mask || PH_WHITE;
  m.normalMap = P.n;
  m.normalScale = new T.Vector2(n, n);
  if (P.r) {
    m.roughnessMap = P.r;
    m.roughness = o.rough ?? 1;
  }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { dA: { value: P.a }, dM: { value: mk }, dS: { value: s }, dK: { value: a } });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D dA,dM;uniform float dS,dK;')
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\nfloat dMask=texture2D(dM,vUv).r;diffuseColor.rgb*=mix(vec3(1.),texture2D(dA,vUv*dS).rgb*2.,dK*dMask);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        T.ShaderChunk.normal_fragment_maps.replace(
          'texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;\n\tmapN.xy *= normalScale;',
          'texture2D( normalMap, vUv*dS ).xyz * 2.0 - 1.0;\n\tmapN.xy *= normalScale*dMask;'
        )
      )
      .replace(
        '#include <roughnessmap_fragment>',
        T.ShaderChunk.roughnessmap_fragment.replace(
          'texture2D( roughnessMap, vUv )',
          'texture2D( roughnessMap, vUv*dS )'
        )
      );
  };
  m.customProgramCacheKey = () => 'det' + name + s + (o.mask ? 'm' : '');
  return m;
}
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z);
  let fx = x - i,
    fz = z - j;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(i, j), hash(i + 1, j), fx), lerp(hash(i, j + 1), hash(i + 1, j + 1), fx), fz);
}
const speckle = (g, w, h, n, light, dark) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = srand() < 0.5 ? light : dark;
    g.fillRect(srand() * w, srand() * h, 1 + srand() * 2, 1 + srand() * 2);
  }
};
const blobs = (g, w, h, n, color, r0, r1) => {
  for (let i = 0; i < n; i++) {
    const x = srand() * w,
      y = srand() * h,
      r = sr(r0, r1),
      gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
};

const skyU = {
  top: { value: new T.Color() },
  mid: { value: new T.Color() },
  low: { value: new T.Color() },
  sunC: { value: new T.Color() },
  sunD: { value: V(0, 1, 0) },
  stars: { value: 0 },
  t: { value: 0 },
  lin: { value: 0 },
  cover: { value: 0 },
  wind: { value: 0 },
  fogC: { value: new T.Color() },
};
const sky = new T.Mesh(
  new T.SphereGeometry(600, 32, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader:
      'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,mid,low,sunC,sunD,fogC;uniform float stars,t,lin,cover,wind;varying vec3 p;
float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(low,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.18,.75,h));
float s=max(dot(d,sunD),0.),vis=1.-cover*.88;
c+=sunC*(pow(s,900.)*1.5*vis+pow(s,24.)*.26*(1.-cover*.5)+pow(s,4.)*(.1+.07*cover));
if(h>.0){vec2 q=d.xz/(h+.22)*2.1+vec2(t*.010,t*.0035)*(1.+wind*3.);
 float cl=n2(q)*.5+n2(q*2.3+7.)*.27+n2(q*5.1+3.)*.15+n2(q*11.+9.)*.08;
 float thr=mix(.62,.26,cover),dens=smoothstep(thr,thr+.24,cl)*smoothstep(0.,.1,h);
 float rim=smoothstep(thr,thr+.1,cl)*(1.-smoothstep(thr+.1,thr+.34,cl));
 vec3 shade=mix(vec3(dot(top,vec3(.33))+.06)*.62,fogC*.82,cover*.75),lit=mix(low,sunC,.5)*1.04;
 vec3 cb=mix(shade,lit,clamp(pow(s,2.5)*.85+.28*(1.-cover),0.,1.));cb+=sunC*rim*pow(s,5.)*.5*vis;
 c=mix(c,cb,dens*(.5+.45*cover)*(1.-stars*.8));
 vec2 g=floor(d.xz/(h+.3)*190.);c+=vec3(step(.996,h2(g)))*stars*(1.-cover)*smoothstep(.05,.3,h);}
c=mix(c,pow(max(c,vec3(0.)),vec3(2.2)),lin);gl_FragColor=vec4(c,1.);}`,
  })
);
scene.add(sky);
const hemi = new T.HemisphereLight(0xffffff, 0x444455, 0.6),
  sun = new T.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(touchDev ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.08;
scene.add(hemi, sun, sun.target);
const TIMES = {
  night: {
    label: 'Night',
    top: '#040914',
    mid: '#0e1b34',
    low: '#2c3550',
    sunC: '#9fc0ff',
    dir: [-0.4, 0.7, 0.35],
    si: 0.55,
    sc: '#9bb7f2',
    hs: '#5f7bb2',
    hg: '#2c2b3a',
    hi: 0.86,
    fog: '#1c2841',
    stars: 1,
    exp: 1.15,
    lit: 1,
    glow: 1,
  },
  dawn: {
    label: 'Dawn',
    top: '#26365f',
    mid: '#8e84a8',
    low: '#efb59b',
    sunC: '#ffb582',
    dir: [-0.74, 0.3, -0.42],
    si: 1.05,
    sc: '#ffc796',
    hs: '#8e9bcb',
    hg: '#5c5568',
    hi: 0.66,
    fog: '#a893a6',
    stars: 0.15,
    exp: 1,
    lit: 0.6,
    glow: 0.6,
  },
  morning: {
    label: 'Morning',
    top: '#4673aa',
    mid: '#9db9d3',
    low: '#e0d3cd',
    sunC: '#ffe2bd',
    dir: [-0.52, 0.5, 0.4],
    si: 1.12,
    sc: '#ffe3c2',
    hs: '#b4c9e6',
    hg: '#74767d',
    hi: 0.68,
    fog: '#c3ccd8',
    stars: 0,
    exp: 0.96,
    lit: 0.12,
    glow: 0,
  },
  noon: {
    label: 'Noon',
    top: '#3a68a2',
    mid: '#8badce',
    low: '#c9d6e1',
    sunC: '#fff6e6',
    dir: [0.1, 0.78, 0.3],
    si: 1.25,
    sc: '#fff4e2',
    hs: '#bcd2ee',
    hg: '#797b81',
    hi: 0.7,
    fog: '#bfcddb',
    stars: 0,
    exp: 0.94,
    lit: 0.03,
    glow: 0,
  },
  day: {
    label: 'Afternoon',
    top: '#3d6aa0',
    mid: '#8aaecf',
    low: '#c8d5e0',
    sunC: '#fff0d4',
    dir: [0.45, 0.65, 0.38],
    si: 1.2,
    sc: '#fff0da',
    hs: '#bcd2ee',
    hg: '#77797f',
    hi: 0.68,
    fog: '#bdcbd8',
    stars: 0,
    exp: 0.95,
    lit: 0.04,
    glow: 0,
  },
  dusk: {
    label: 'Dusk',
    top: '#1f2d52',
    mid: '#7a6d90',
    low: '#e0a283',
    sunC: '#ffab66',
    dir: [0.72, 0.33, -0.42],
    si: 1.25,
    sc: '#ffbb86',
    hs: '#8e9ccb',
    hg: '#5c5260',
    hi: 0.68,
    fog: '#9a8a9b',
    stars: 0.2,
    exp: 1,
    lit: 0.75,
    glow: 0.75,
  },
};
const DAYKEYS = [
  [0, 'night'],
  [5.1, 'night'],
  [6.7, 'dawn'],
  [8.6, 'morning'],
  [11.8, 'noon'],
  [14.6, 'day'],
  [16.5, 'dusk'],
  [18.3, 'night'],
  [24, 'night'],
];
const WX = {
  clear: { n: 'Clear', c: [0.12, 0, 0.05, 0.15] },
  partly: { n: 'Partly cloudy', c: [0.5, 0, 0.1, 0.3] },
  overcast: { n: 'Overcast', c: [0.88, 0, 0.25, 0.35] },
  flurries: { n: 'Light snow', c: [0.78, 0.3, 0.3, 0.35] },
  snow: { n: 'Snowfall', c: [0.95, 0.65, 0.42, 0.5] },
  blizzard: { n: 'Blizzard', c: [1, 1, 0.78, 1] },
  fog: { n: 'Fog', c: [0.75, 0, 0.95, 0.05] },
};
const WXNEXT = {
  clear: ['partly', 'partly', 'fog'],
  partly: ['clear', 'overcast', 'flurries', 'flurries'],
  overcast: ['partly', 'flurries', 'flurries', 'fog', 'snow'],
  flurries: ['overcast', 'snow', 'snow', 'partly'],
  snow: ['flurries', 'blizzard', 'overcast', 'overcast'],
  blizzard: ['snow', 'snow'],
  fog: ['overcast', 'partly', 'clear'],
};
const sunDir = V(),
  litMats = [],
  glowMats = [],
  hazeMats = [];
const COLK = ['top', 'mid', 'low', 'sunC', 'sc', 'hs', 'hg', 'fog'],
  NUMK = ['si', 'hi', 'stars', 'exp', 'lit', 'glow'],
  PRE = {},
  CUR = { dir: V(0, 1, 0) };
for (const n in TIMES) {
  const t = TIMES[n],
    o = { dir: V(...t.dir).normalize() };
  for (const k of COLK) o[k] = new T.Color(t[k]);
  for (const k of NUMK) o[k] = t[k];
  PRE[n] = o;
}
for (const k of COLK) CUR[k] = new T.Color();
const ATM = {
  hour: save.clk != null && isFinite(save.clk) ? ((save.clk % 24) + 24) % 24 : 15.7,
  wx: WX[save.wx] ? save.wx : 'partly',
  W: { cloud: 0, snow: 0, fog: 0, wind: 0 },
  hold: 90,
  frozen: false,
  slow: 0,
  sv: 0,
  exp: 1,
  cur: CUR,
  F: new T.Color(),
  fo: 0,
  temp: -8,
  label: '',
};
{
  const c = WX[ATM.wx].c;
  Object.assign(ATM.W, { cloud: c[0], snow: c[1], fog: c[2], wind: c[3] });
}
const _tmp = new T.Color();
const desat = (c, a) => {
  const g = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  c.r += (g - c.r) * a;
  c.g += (g - c.g) * a;
  c.b += (g - c.b) * a;
  return c;
};
function hourLook(h) {
  let i = 0;
  while (i < DAYKEYS.length - 2 && h >= DAYKEYS[i + 1][0]) i++;
  const [h0, n0] = DAYKEYS[i],
    [h1, n1] = DAYKEYS[i + 1],
    k = smooth(0, 1, (h - h0) / (h1 - h0)),
    a = PRE[n0],
    b = PRE[n1];
  for (const key of COLK) CUR[key].copy(a[key]).lerp(b[key], k);
  for (const key of NUMK) CUR[key] = lerp(a[key], b[key], k);
  CUR.dir.copy(a.dir).lerp(b.dir, k).normalize();
}
function applyAtmos(slow) {
  const c = CUR,
    W = ATM.W,
    cl = W.cloud,
    fo = Math.max(W.fog, W.snow * 0.75),
    ov = cl * 0.78;
  ATM.fo = fo;
  const F = ATM.F.copy(c.fog);
  desat(F, ov * 0.6);
  sunDir.copy(c.dir);
  skyU.sunD.value.copy(sunDir);
  skyU.sunC.value.copy(c.sunC);
  desat(skyU.sunC.value, ov * 0.6);
  skyU.top.value.copy(c.top);
  desat(skyU.top.value, ov * 0.85).multiplyScalar(1 - 0.22 * ov);
  skyU.mid.value.copy(c.mid);
  desat(skyU.mid.value, ov * 0.8).lerp(F, ov * 0.35 + fo * 0.45);
  skyU.low.value.copy(c.low).lerp(F, 0.35 + fo * 0.65);
  skyU.fogC.value.copy(F);
  skyU.cover.value = cl;
  skyU.wind.value = W.wind;
  skyU.stars.value = c.stars * (1 - cl * 0.85);
  scene.fog.color.copy(F);
  scene.fog.near = lerp(52, 3, fo);
  scene.fog.far = lerp(touchDev ? 330 : 400, 48, Math.pow(fo, 0.55));
  _tmp.copy(c.sc);
  desat(_tmp, ov * 0.7).convertSRGBToLinear();
  sun.color.copy(_tmp);
  sun.intensity = c.si * (1 - 0.74 * cl);
  _tmp.copy(c.hs);
  _tmp.lerp(F, cl * 0.5).convertSRGBToLinear();
  hemi.color.copy(_tmp);
  _tmp.copy(c.hg).convertSRGBToLinear();
  hemi.groundColor.copy(_tmp);
  hemi.intensity = c.hi * (1 + 0.3 * cl);
  ATM.exp = c.exp * (1 - 0.05 * cl);
  ATM.glow = Math.max(c.glow, fo * 0.5);
  ATM.lit = Math.min(1, Math.max(c.lit, fo * 0.55));
  if (slow) {
    for (const m of hazeMats) {
      m.color.setScalar(0.58);
      m.emissive.copy(F).multiplyScalar(0.5);
    }
    for (const m of litMats) m.emissiveIntensity = ATM.lit * (m.userData.k || 1);
    for (const [m, k] of glowMats)
      (m.uniforms ? m.uniforms.o : m).value !== undefined
        ? (m.uniforms.o.value = ATM.glow * k)
        : (m.opacity = ATM.glow * k);
    ATM.temp = Math.round(-7 - 9 * c.glow - 2 * W.snow - 4 * W.wind);
    const hh = Math.floor(ATM.hour),
      mm = Math.floor(((ATM.hour - hh) * 60) / 5) * 5;
    ATM.label = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${WX[ATM.wx].n} · ${ATM.temp}°C`;
  }
}
function stepAtmos(dt) {
  if (dt > 0 && !ATM.frozen) {
    const day = ATM.hour > 5.1 && ATM.hour < 18.3;
    ATM.hour = (ATM.hour + (dt * (day ? 1 : 2.4)) / 60) % 24;
    ATM.hold -= dt;
    if (ATM.hold <= 0) {
      ATM.wx = pick(WXNEXT[ATM.wx]);
      ATM.hold = ATM.wx === 'blizzard' ? rnd(45, 85) : ATM.wx === 'fog' ? rnd(60, 110) : rnd(80, 170);
    }
    const c = WX[ATM.wx].c,
      k = 1 - Math.exp(-dt / 16),
      W = ATM.W;
    W.cloud += (c[0] - W.cloud) * k;
    W.snow += (c[1] - W.snow) * k;
    W.fog += (c[2] - W.fog) * k;
    W.wind += (c[3] - W.wind) * k;
    if ((ATM.sv -= dt) <= 0) {
      ATM.sv = 15;
      save.clk = +ATM.hour.toFixed(2);
      save.wx = ATM.wx;
      store();
    }
  }
  hourLook(ATM.hour);
  const slow = (ATM.slow -= dt) <= 0;
  if (slow) ATM.slow = 0.25;
  applyAtmos(slow);
}
function setTime() {
  hourLook(ATM.hour);
  applyAtmos(true);
}
const envMap = (() => {
  const face = (a, b, streak) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    if (streak) {
      g.fillStyle = 'rgba(255,225,190,.55)';
      g.fillRect(0, 28, 64, 4);
      g.fillStyle = 'rgba(20,24,32,.55)';
      for (let i = 0; i < 8; i++) g.fillRect(i * 9, 34 + hash(i, 2) * 8, 6, 30);
    }
    return c;
  };
  const s = face('#516a96', '#b9a6a8', true),
    t = new T.CubeTexture([s, s, face('#27395f', '#4d638f'), face('#2a2c33', '#17181d'), s, s]);
  t.needsUpdate = true;
  t.encoding = T.sRGBEncoding;
  return t;
})();

const mats = {};
function mat(hex, rough = 0.75) {
  const k = hex + rough;
  return mats[k] || (mats[k] = new T.MeshStandardMaterial({ color: col(hex), roughness: rough }));
}
const sphereG = new T.SphereGeometry(1, 16, 12),
  lowG = new T.SphereGeometry(1, 9, 7),
  unitBox = new T.BoxGeometry(1, 1, 1),
  cylG = new T.CylinderGeometry(0.5, 0.5, 1, 10);
function mesh(g, m, parent, x = 0, y = 0, z = 0, shadow = true) {
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent && parent.add(o);
  return o;
}
function rbox(w, h, d, r = 0.1, seg = 3) {
  const g = new T.BoxGeometry(w, h, d, seg, seg, seg),
    p = g.attributes.position,
    n = g.attributes.normal,
    v = V(),
    c = V(),
    lim = V(w / 2 - r, h / 2 - r, d / 2 - r),
    neg = lim.clone().negate();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.copy(v).clamp(neg, lim);
    v.sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const dummy = new T.Object3D();
function merger() {
  const P = [],
    N = [],
    C = [],
    U = [];
  return {
    add(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(dummy.matrix);
      const p = g.attributes.position,
        n = g.attributes.normal,
        uv = g.attributes.uv,
        fn = typeof hex === 'function',
        base = fn ? null : col(hex);
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        const c = fn ? hex(p.getX(i), p.getY(i), p.getZ(i)) : base;
        C.push(c.r, c.g, c.b);
        U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      }
      g.dispose();
      return this;
    },
    get empty() {
      return !P.length;
    },
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.computeBoundingSphere();
      return g;
    },
  };
}

const vMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });

let ac, engine, engineGain, sirenO, sirenG, noiseBuf, heliG;
function audio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const n = ac.sampleRate * 2;
      noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        l = (l + (Math.random() * 2 - 1) * 0.03) / 1.03;
        d[i] = l * 3;
      }
      const s = ac.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      const g = ac.createGain();
      g.gain.value = 0.05;
      s.connect(g).connect(ac.destination);
      s.start();
      audio.city = g;
      engine = ac.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 50;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 320;
      engineGain = ac.createGain();
      engineGain.gain.value = 0;
      engine.connect(f).connect(engineGain).connect(ac.destination);
      engine.start();
      sirenO = ac.createOscillator();
      sirenO.type = 'triangle';
      sirenG = ac.createGain();
      sirenG.gain.value = 0;
      sirenO.connect(sirenG).connect(ac.destination);
      sirenO.start();
      heliG = ac.createGain();
      heliG.gain.value = 0;
      {
        const hs = ac.createBufferSource();
        hs.buffer = noiseBuf;
        hs.loop = true;
        const hf = ac.createBiquadFilter();
        hf.type = 'lowpass';
        hf.frequency.value = 420;
        const hm = ac.createGain();
        hm.gain.value = 0.5;
        const lfo = ac.createOscillator();
        lfo.frequency.value = 14;
        const lg = ac.createGain();
        lg.gain.value = 0.5;
        lfo.connect(lg).connect(hm.gain);
        hs.connect(hf).connect(hm).connect(heliG).connect(ac.destination);
        hs.start();
        lfo.start();
      }
    } catch (e) {}
  }
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    if (audio.city) audio.city.gain.value = save.sound ? 0.05 : 0;
  }
}
function tone(f, d = 0.15, type = 'sine', v = 0.08, to, when = 0) {
  if (!ac || !save.sound) return;
  const t = ac.currentTime + when,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + d);
}
const sfx = {
  throw: () => tone(520, 0.14, 'triangle', 0.07, 180),
  hit: () => tone(150, 0.16, 'triangle', 0.16, 60),
  crash: v => {
    tone(90, 0.3, 'square', 0.12 * v, 40);
    tone(400, 0.12, 'sawtooth', 0.05 * v, 80);
  },
  hurt: () => tone(220, 0.25, 'sawtooth', 0.06, 90),
  jump: () => tone(220, 0.1, 'sine', 0.05, 330),
  door: () => tone(180, 0.12, 'square', 0.07, 90),
  horn: () => {
    tone(392, 0.4, 'square', 0.06);
    tone(494, 0.4, 'square', 0.05);
  },
  cash: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, null, i * 0.07)),
  fail: () => [330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, null, i * 0.18)),
  star: () => tone(660, 0.3, 'square', 0.06, 990),
  tick: () => tone(700, 0.07, 'triangle', 0.06),
};

const puffTex = tex(
  64,
  64,
  g => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,.9)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  },
  false
);
const fx = [];
function particle(p, v, size, life, g, color = 0xe8f1fa, o = 0.9, grow = 0) {
  if (fx.length > 460) {
    const f = fx.shift();
    scene.remove(f.m);
    f.m.material.dispose();
  }
  const m = new T.Sprite(
    new T.SpriteMaterial({ map: puffTex, color, transparent: true, opacity: o, depthWrite: false })
  );
  m.position.copy(p);
  m.scale.setScalar(size);
  scene.add(m);
  fx.push({ m, v, life, max: life, g, o, grow });
}
function burst(p, n = 12, speed = 4, color) {
  for (let i = 0; i < n; i++)
    particle(
      p,
      V(rnd(-1, 1), rnd(-0.2, 1.3), rnd(-1, 1)).multiplyScalar(speed),
      rnd(0.2, 0.55),
      rnd(0.3, 0.7),
      11,
      color,
      0.95,
      0.4
    );
}
const flakeN = touchDev ? 900 : 3000,
  flakeG = new T.BufferGeometry(),
  flakeP = new Float32Array(flakeN * 3);
for (let i = 0; i < flakeN; i++) flakeP.set([rnd(-30, 30), rnd(0, 26), rnd(-30, 30)], i * 3);
flakeG.setAttribute('position', new T.BufferAttribute(flakeP, 3));
const flakeMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { map: { value: puffTex }, scale: { value: 600 }, fo: { value: 1 }, sz: { value: 1 } },
  vertexShader:
    'uniform float scale,sz;varying float a;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;gl_PointSize=clamp(.09*sz*scale/d,1.,7.);a=smoothstep(2.,8.,d)*(1.-smoothstep(24.,34.,d));gl_Position=projectionMatrix*mv;}',
  fragmentShader:
    'uniform sampler2D map;uniform float fo;varying float a;void main(){gl_FragColor=vec4(.93,.96,1.,texture2D(map,gl_PointCoord).a*a*.8*fo);}',
});
const flakes = new T.Points(flakeG, flakeMat);
flakes.frustumCulled = false;
scene.add(flakes);
