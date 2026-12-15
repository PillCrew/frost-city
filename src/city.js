const NB = 16,
  O = (NB - 6) / 2,
  P = 62,
  RW = 7,
  HALF = (NB * P) / 2,
  BLOCK = P - RW * 2,
  SPAN = HALF + RW;
const road = i => -HALF + i * P,
  rd = i => road(i + O);
const boxes = [],
  circles = [],
  CELL = 24,
  gridB = new Map(),
  gridC = new Map();
const key = (i, j) => i * 1000 + j;
function index(map, o, x0, z0, x1, z1) {
  for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = key(i, j);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(o);
    }
}
function addBox(x, z, hw, hd, top) {
  const o = { x, z, hw, hd, top };
  boxes.push(o);
  index(gridB, o, x - hw, z - hd, x + hw, z + hd);
  return o;
}
function addCircle(x, z, r, top = 4) {
  const o = { x, z, r, top };
  circles.push(o);
  index(gridC, o, x - r, z - r, x + r, z + r);
  return o;
}
const near = (map, x, z) => map.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
function inBox(x, y, z, pad = 0) {
  for (const b of near(gridB, x, z))
    if (Math.abs(x - b.x) < b.hw + pad && Math.abs(z - b.z) < b.hd + pad && y < b.top) return b;
  return null;
}

function facade(wall, frame, style) {
  const lit = document.createElement('canvas');
  lit.width = lit.height = 512;
  const lg = lit.getContext('2d');
  lg.fillStyle = '#000';
  lg.fillRect(0, 0, 512, 512);
  const mk = document.createElement('canvas');
  mk.width = mk.height = 512;
  const mg = mk.getContext('2d');
  mg.fillStyle = '#fff';
  mg.fillRect(0, 0, 512, 512);
  const map = tex(512, 512, (g, w) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, w);
    if (style === 'brick') {
      speckle(g, w, w, 1200, 'rgba(255,230,210,.05)', 'rgba(0,0,0,.07)');
    } else {
      speckle(g, w, w, 2600, 'rgba(255,255,255,.07)', 'rgba(0,0,0,.09)');
      blobs(g, w, w, 26, 'rgba(0,0,0,.08)', 20, 70);
    }
    const cols = 4,
      rows = 4,
      cw = w / cols,
      ch = w / rows;
    for (let r = 0; r < rows; r++) {
      if (style !== 'glass') {
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(0, r * ch + ch - 7, w, 7);
        g.fillStyle = 'rgba(255,255,255,.12)';
        g.fillRect(0, r * ch + ch - 9, w, 2);
        mg.fillStyle = '#666';
        mg.fillRect(0, r * ch + ch - 9, w, 9);
      }
      for (let c = 0; c < cols; c++) {
        const glass = style === 'glass',
          ww = glass ? cw - 8 : cw * 0.5,
          wh = glass ? ch - 16 : ch * 0.58,
          x = c * cw + (cw - ww) / 2,
          y = r * ch + (ch - wh) / 2 - 2;
        g.fillStyle = frame;
        g.fillRect(x - 5, y - 5, ww + 10, wh + 10);
        mg.fillStyle = '#000';
        mg.fillRect(x - 6, y - 6, ww + 12, wh + (glass ? 12 : 24));
        const gr = g.createLinearGradient(x, y, x + ww, y + wh);
        gr.addColorStop(0, glass ? '#6f90ad' : '#2d3c50');
        gr.addColorStop(0.5, glass ? '#31495f' : '#172230');
        gr.addColorStop(1, glass ? '#4d6c88' : '#22303f');
        g.fillStyle = gr;
        g.fillRect(x, y, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.09)';
        g.beginPath();
        g.moveTo(x, y + wh * 0.7);
        g.lineTo(x + ww * 0.7, y);
        g.lineTo(x + ww, y);
        g.lineTo(x, y + wh);
        g.fill();
        g.fillStyle = frame;
        g.fillRect(x + ww / 2 - 1.5, y, 3, wh);
        if (!glass) {
          g.fillRect(x, y + wh * 0.38, ww, 3);
          g.fillStyle = '#dfe7ee';
          g.fillRect(x - 8, y + wh + 4, ww + 16, 6);
        }
        if (srand() < (glass ? 0.5 : 0.42)) {
          const warm = spick(['#ffca7a', '#ffdca3', '#f4a860', '#bfd8ff']);
          lg.fillStyle = warm;
          lg.globalAlpha = sr(0.45, 1);
          lg.fillRect(x + 1, y + 1, ww - 2, wh - 2);
          lg.globalAlpha = 1;
          lg.fillStyle = 'rgba(0,0,0,.5)';
          if (srand() < 0.5) lg.fillRect(x + 1, y + 1, ww - 2, wh * sr(0.2, 0.55));
          lg.fillRect(x + ww / 2 - 2, y, 4, wh);
        }
      }
    }
  });
  const em = new T.CanvasTexture(lit);
  em.wrapS = em.wrapT = T.RepeatWrapping;
  em.encoding = T.sRGBEncoding;
  const m = new T.MeshStandardMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: em,
    roughness: style === 'glass' ? 0.25 : 0.88,
    metalness: style === 'glass' ? 0.2 : 0,
  });
  litMats.push(m);
  if (style !== 'glass') {
    const b = style === 'brick';
    detail(m, b ? 'brick' : 'plaster', {
      s: b ? 11 : 5,
      a: b ? 1 : 0.8,
      n: b ? 1.4 : 1,
      mask: new T.CanvasTexture(mk),
      rough: 0.95,
    });
  }
  return m;
}
const M = {
  v: vMat,
  brick: facade('#7d4a3d', '#cdbfae', 'brick'),
  dark: facade('#4b3a38', '#8f877f', 'brick'),
  stone: facade('#b3a28a', '#4a4038', 'plain'),
  grey: facade('#7c828a', '#d3d6da', 'plain'),
  teal: facade('#4f6b6c', '#c9c4b4', 'plain'),
  glass: facade('#26364a', '#8c9bab', 'glass'),
  glass2: facade('#243b3c', '#7f9a96', 'glass'),
};
const SHOPS = [
  'NOVA MARKET',
  "PIKE'S DINER",
  'BLUE LINE COFFEE',
  'ARCTIC OUTFIT',
  'LUNA PHARMACY',
  'BOOM BROTHERS ARMS',
  'HARBOR NOODLES',
  'IRON BARBERS',
  'FROST FUEL MART',
];
M.shop = (() => {
  const lit = document.createElement('canvas');
  lit.width = 2048;
  lit.height = 1024;
  const lg = lit.getContext('2d');
  lg.fillStyle = '#000';
  lg.fillRect(0, 0, 2048, 1024);
  const map = tex(2048, 1024, g => {
    SHOPS.slice(0, 8).forEach((name, i) => {
      const x = (i % 2) * 1024,
        y = ((i / 2) | 0) * 256,
        accent = ['#8e2f38', '#1f5560', '#2d4470', '#4b5d33', '#6b3b66', '#9a5a1f', '#82332a', '#2b2d33'][i];
      g.fillStyle = '#3a3432';
      g.fillRect(x, y, 1024, 256);
      g.fillStyle = accent;
      g.fillRect(x + 10, y + 6, 1004, 66);
      g.fillStyle = '#f4ead8';
      g.font = '700 50px "Barlow Condensed","Arial Narrow",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, x + 512, y + 41);
      lg.fillStyle = '#d8c8a8';
      lg.font = g.font;
      lg.textAlign = 'center';
      lg.textBaseline = 'middle';
      lg.fillText(name, x + 512, y + 41);
      for (const [wx, ww] of [
        [34, 390],
        [600, 390],
      ]) {
        const gr = g.createLinearGradient(0, y + 90, 0, y + 240);
        gr.addColorStop(0, '#26303a');
        gr.addColorStop(1, '#45403a');
        g.fillStyle = gr;
        g.fillRect(x + wx, y + 90, ww, 150);
        const lr = lg.createLinearGradient(0, y + 90, 0, y + 240);
        lr.addColorStop(0, '#c08a4c');
        lr.addColorStop(1, '#6a4528');
        lg.fillStyle = lr;
        lg.fillRect(x + wx, y + 90, ww, 150);
        for (const [c, L] of [
          [g, 0],
          [lg, 1],
        ]) {
          const bx = x + wx;
          c.fillStyle = L ? 'rgba(60,34,14,.55)' : 'rgba(25,18,14,.5)';
          for (let r = 0; r < 3; r++) c.fillRect(bx + 8, y + 128 + r * 30, ww - 16, 4);
          for (let r = 0; r < 3; r++)
            for (let q = bx + 16; q < bx + ww - 26; q += 9 + hash(q, r) * 16) {
              if (hash(r, q) < 0.35) continue;
              const bw = 5 + hash(q, i) * 9,
                bh = 7 + hash(q, r + i) * 15;
              c.fillStyle = L
                ? `rgba(${70 + hash(q, 3) * 60},${40 + hash(q, 5) * 35},${18 + hash(q, 7) * 20},.6)`
                : `hsl(${25 + hash(q, r) * 190},18%,${24 + hash(r, q) * 22}%)`;
              c.fillRect(q, y + 128 + r * 30 - bh, bw, bh);
            }
          c.fillStyle = L ? 'rgba(30,16,8,.85)' : '#241b16';
          c.fillRect(bx + 10, y + 206, ww - 20, 34);
          c.fillStyle = L ? 'rgba(255,214,150,.5)' : '#6d5440';
          c.fillRect(bx + 10, y + 204, ww - 20, 4);
          for (let q = 0; q < 2; q++) {
            const px = bx + 50 + hash(i * 7 + q, wx) * (ww - 110);
            c.fillStyle = L ? 'rgba(25,13,6,.9)' : '#1c1716';
            c.beginPath();
            c.arc(px, y + 155, 12, 0, 7);
            c.fill();
            c.beginPath();
            c.ellipse(px, y + 205, 22, 38, 0, 0, 7);
            c.fill();
          }
          for (let q = bx + 55; q < bx + ww - 30; q += 95) {
            c.fillStyle = L ? '#ffe7bd' : '#d8c29a';
            c.beginPath();
            c.arc(q, y + 103, 6, 0, 7);
            c.fill();
          }
          c.fillStyle = L ? 'rgba(255,255,255,.04)' : 'rgba(190,215,240,.13)';
          c.beginPath();
          c.moveTo(bx + ww * 0.1, y + 240);
          c.lineTo(bx + ww * 0.42, y + 90);
          c.lineTo(bx + ww * 0.58, y + 90);
          c.lineTo(bx + ww * 0.26, y + 240);
          c.fill();
        }
        for (const c of [g, lg]) {
          c.fillStyle = '#17130f';
          for (let k = 0; k <= 3; k++) c.fillRect(x + wx + k * (ww / 3) - 3, y + 90, 6, 150);
        }
      }
      g.fillStyle = '#201a17';
      g.fillRect(x + 448, y + 90, 128, 166);
      g.fillStyle = '#51606c';
      g.fillRect(x + 462, y + 104, 100, 110);
      lg.fillStyle = '#8a6a45';
      lg.fillRect(x + 462, y + 104, 100, 110);
      g.fillStyle = '#d9b46a';
      g.fillRect(x + 545, y + 170, 8, 30);
    });
  });
  const em = new T.CanvasTexture(lit);
  em.encoding = T.sRGBEncoding;
  const m = new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, roughness: 0.6 });
  m.userData.k = 1.15;
  litMats.push(m);
  return m;
})();
const asphalt = (g, w, h) => {
  g.fillStyle = '#41454d';
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, 5200, 'rgba(255,255,255,.09)', 'rgba(0,0,0,.2)');
  blobs(g, w, h, 20, 'rgba(10,12,16,.2)', 20, 60);
};
const slush = (g, x, y, w, h, n) => {
  for (let i = 0; i < n; i++) {
    const px = x + srand() * w,
      py = y + srand() * h,
      r = sr(3, 13),
      gr = g.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, 'rgba(214,224,234,.75)');
    gr.addColorStop(1, 'rgba(214,224,234,0)');
    g.fillStyle = gr;
    g.fillRect(px - r, py - r, r * 2, r * 2);
  }
};
const roadStd = t => new T.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.08 });
M.road = roadStd(
  tex(512, 512, (g, w, h) => {
    asphalt(g, w, h);
    for (const x of [80, 188, 300, 408]) {
      const gr = g.createLinearGradient(x - 14, 0, x + 50, 0);
      gr.addColorStop(0, 'rgba(12,14,18,0)');
      gr.addColorStop(0.5, 'rgba(12,14,18,.1)');
      gr.addColorStop(1, 'rgba(12,14,18,0)');
      g.fillStyle = gr;
      g.fillRect(x - 14, 0, 64, h);
    }
    g.fillStyle = '#d3a53c';
    g.fillRect(248, 0, 5, h);
    g.fillRect(260, 0, 5, h);
    g.fillStyle = '#cfd4da';
    for (let y = 0; y < h; y += 128) {
      g.fillRect(24, y, 4, 128);
      g.fillRect(484, y, 4, 128);
    }
    for (const [x0, x1] of [
      [0, 22],
      [w, w - 22],
    ]) {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, 'rgba(190,202,214,.8)');
      gr.addColorStop(0.5, 'rgba(190,202,214,.4)');
      gr.addColorStop(1, 'rgba(190,202,214,0)');
      g.fillStyle = gr;
      g.fillRect(Math.min(x0, x1), 0, 22, h);
    }
    for (let i = 0; i < 2600; i++) {
      const e = srand(),
        d = e * e * 34,
        px = srand() < 0.5 ? d : w - d;
      g.fillStyle = `rgba(224,232,240,${(0.55 * (1 - e)).toFixed(2)})`;
      g.fillRect(px, srand() * h, sr(1, 3.5), sr(1, 5));
    }
  })
);
M.cross = roadStd(
  tex(512, 512, (g, w, h) => {
    asphalt(g, w, h);
    g.fillStyle = '#c9ced6';
    for (let i = 0; i < 9; i++) {
      const p = 60 + i * 46;
      g.fillRect(p, 8, 24, 52);
      g.fillRect(p, 452, 24, 52);
      g.fillRect(8, p, 52, 24);
      g.fillRect(452, p, 52, 24);
    }
    for (let i = 0; i < 1400; i++) {
      const x = (srand() < 0.5 ? 0 : w - 44) + sr(0, 44),
        y = (srand() < 0.5 ? 0 : h - 44) + sr(0, 44);
      g.fillStyle = 'rgba(224,232,240,.28)';
      g.fillRect(x, y, sr(1, 4), sr(1, 4));
    }
  })
);
M.walk = new T.MeshStandardMaterial({
  map: tex(256, 256, (g, w, h) => {
    g.fillStyle = '#8d9096';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 1800, 'rgba(255,255,255,.1)', 'rgba(0,0,0,.14)');
    g.strokeStyle = 'rgba(30,32,38,.45)';
    g.lineWidth = 2;
    for (let i = 0; i <= w; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, h);
      g.moveTo(0, i);
      g.lineTo(w, i);
      g.stroke();
    }
    slush(g, 0, 0, w, h, 9);
  }),
  roughness: 0.8,
});
M.snow = new T.MeshStandardMaterial({
  map: tex(256, 256, (g, w, h) => {
    g.fillStyle = '#dce5ee';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 1400, 'rgba(255,255,255,.55)', 'rgba(110,135,165,.22)');
    for (let i = 0; i < 30; i++) {
      const x = 40 + srand() * 170,
        y = 40 + srand() * 170,
        r = sr(14, 38),
        gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(165,188,214,.22)');
      gr.addColorStop(1, 'rgba(165,188,214,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
  }),
  roughness: 0.9,
});

M.lot = roadStd(
  tex(512, 512, (g, w, h) => {
    asphalt(g, w, h);
    blobs(g, w, h, 14, 'rgba(8,10,14,.32)', 8, 26);
    for (let i = 0; i < 5; i++) {
      const x = srand() * w,
        y = srand() * h;
      g.strokeStyle = 'rgba(8,10,14,.25)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + sr(-80, 80), y + sr(-80, 80));
      g.stroke();
    }
    slush(g, 0, 0, w, h, 26);
  })
);
detail(M.lot, 'asphalt', { s: 7, a: 0.85, n: 1.15, rough: 0.98 });
detail(M.road, 'asphalt', { s: 7, a: 0.85, n: 1.15, rough: 0.98 });
detail(M.cross, 'asphalt', { s: 7, a: 0.85, n: 1.15, rough: 0.98 });
detail(M.walk, 'slab', { s: 4, a: 0.75, n: 1, rough: 0.98 });
detail(M.snow, 'snow', { s: 6, a: 0.45, n: 1.5 });
const batches = new Map();
function batch(m, x, z) {
  const k = m + '|' + Math.floor((x + SPAN) / 130) + ',' + Math.floor((z + SPAN) / 130);
  let b = batches.get(k);
  if (!b) batches.set(k, (b = { m, g: merger() }));
  return b.g;
}
const put = (geo, hex, x, y, z, rx, ry, rz, sx, sy, sz) =>
  batch('v', x, z).add(geo, hex, x, y, z, rx, ry, rz, sx, sy, sz);
function quad(m, a, b, c, d, u0, v0, u1, v1) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute('uv', new T.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  batch(m, a[0], a[2]).add(g, '#ffffff');
}
const flat = (m, x0, z0, x1, z1, y, uw, vh, rot) => {
  const u = (x1 - x0) / uw,
    v = (z1 - z0) / vh;
  if (rot) quad(m, [x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1], 0, 0, 1, (x1 - x0) / vh);
  else quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 0, 0, u, v);
};
function walls(m, x, z, w, d, y0, y1, uw = 14, vh = 14, off = 0) {
  const x0 = x - w / 2,
    x1 = x + w / 2,
    z0 = z - d / 2,
    z1 = z + d / 2,
    vv = (y1 - y0) / vh,
    u = off,
    nu = l => Math.max(1, Math.round(l / (uw / 4))) / 4,
    uW = nu(w),
    uD = nu(d);
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], u, 0, u + uW, vv);
  quad(m, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], u, 0, u + uW, vv);
  quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], u, 0, u + uD, vv);
  quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], u, 0, u + uD, vv);
}

const glowP = [],
  glowC = [],
  glowS = [];
function glowAt(x, y, z, s, c) {
  glowP.push(x, y, z);
  const k = new T.Color(c);
  glowC.push(k.r, k.g, k.b);
  glowS.push(s);
}
const pools = [];
const lampMat = new T.MeshBasicMaterial({ color: new T.Color(1.5, 1.15, 0.7) });
function streetLamp(x, z, ax, az) {
  put(cylG, '#252a31', x, 3, z, 0, 0, 0, 0.22, 6, 0.22);
  put(cylG, '#252a31', x, 0.3, z, 0, 0, 0, 0.42, 0.6, 0.42);
  put(unitBox, '#252a31', x + ax * 0.8, 5.95, z + az * 0.8, 0, 0, 0, ax ? 1.7 : 0.14, 0.14, az ? 1.7 : 0.14);
  put(rbox(0.7, 0.22, 0.5, 0.09), '#2b3038', x + ax * 1.65, 5.92, z + az * 1.65, 0, az ? 1.571 : 0, 0);
  put(rbox(0.74, 0.1, 0.54, 0.05), '#dfe8f0', x + ax * 1.65, 6.07, z + az * 1.65, 0, az ? 1.571 : 0, 0);
  batch('lamp', x, z).add(unitBox, '#ffffff', x + ax * 1.65, 5.79, z + az * 1.65, 0, 0, 0, 0.45, 0.07, 0.45);
  glowAt(x + ax * 1.65, 5.7, z + az * 1.65, 3.4, 0xffb866);
  pools.push([x + ax * 2.1, z + az * 2.1]);
  addCircle(x, z, 0.18, 6);
}
function pineGeo() {
  const m = merger(),
    dark = col('#1c352f'),
    green = col('#3b5f4e'),
    snow = col('#d9e4ec');
  m.add(new T.CylinderGeometry(0.16, 0.3, 1.6, 6), '#4a362b', 0, 0.7, 0);
  for (let i = 0; i < 6; i++) {
    const k = i / 5,
      r = lerp(1.85, 0.45, k),
      cy = 1.6 + i * 0.78,
      g = new T.ConeGeometry(r, 1.55, 13, 3, false),
      p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v),
        y = p.getY(v),
        z = p.getZ(v),
        f = clamp(0.5 - y / 1.55, 0, 1),
        j = 1 + Math.sin(Math.atan2(z, x) * 6 + i * 2) * 0.17 * f;
      p.setXYZ(v, x * j, y - Math.max(0, Math.sin(Math.atan2(z, x) * 6 + i * 2)) * 0.16 * f, z * j);
    }
    g.computeVertexNormals();
    m.add(
      g,
      (x, y, z) => {
        const n = noise(x * 2.6, z * 2.6 + i * 5);
        return dark
          .clone()
          .lerp(green, n)
          .lerp(snow, smooth(0.45, 0.85, clamp((y - cy) / 1.55 + 0.5, 0, 1) * 0.6 + n * 0.55 - 0.05));
      },
      0,
      cy,
      0,
      0,
      i * 1.3,
      0
    );
  }
  return m.build();
}
const treeList = [];
const tree = (x, z, s = 1, col_ = true) => {
  treeList.push({ x, z, s, r: srand() * 6 });
  if (col_) addCircle(x, z, 0.35 * s, 6 * s);
};

const lots = [],
  doors = [];
let shopSeq = 0;
function building(cx, cz, w, d, floors, style, shop) {
  const h0 = shop ? 4.4 : 0,
    h = (h0 || 0.9) + floors * 3.5,
    off = ((srand() * 4) | 0) * 0.25;
  if (shop) {
    const k = (shopSeq += 3) % 8,
      x0 = cx - w / 2,
      x1 = cx + w / 2,
      z0 = cz - d / 2,
      z1 = cz + d / 2;
    const face = (a, b, len, n) => {
      const count = Math.max(1, Math.round(len / 15));
      for (let i = 0; i < count; i++) {
        const s = (k + n + i) % 8,
          u = (s % 2) / 2,
          v = 1 - (Math.floor(s / 2) + 1) / 4,
          A = [lerp(a[0], b[0], i / count), 0.15, lerp(a[1], b[1], i / count)],
          B = [lerp(a[0], b[0], (i + 1) / count), 0.15, lerp(a[1], b[1], (i + 1) / count)];
        {
          const dx = B[0] - A[0],
            dz = B[2] - A[2],
            l = Math.hypot(dx, dz);
          doors.push({
            x: (A[0] + B[0]) / 2 - (dz / l) * 0.55,
            z: (A[2] + B[2]) / 2 + (dx / l) * 0.55,
            nx: -dz / l,
            nz: dx / l,
            shop: s,
          });
        }
        quad('shop', A, B, [B[0], h0, B[2]], [A[0], h0, A[2]], u, v, u + 0.5, v + 0.25);
      }
    };
    face([x0, z1], [x1, z1], w, 0);
    face([x1, z0], [x0, z0], w, 2);
    face([x1, z1], [x1, z0], d, 4);
    face([x0, z0], [x0, z1], d, 6);
    const aw = spick(['#8e3a41', '#2f5a63', '#3d4b72', '#566b3c']);
    for (const s of [-1, 1]) {
      put(rbox(w * 0.82, 0.1, 0.7, 0.04), aw, cx, 2.9, cz + s * (d / 2 + 0.32), s * 0.3, 0, 0);
      put(rbox(w * 0.82, 0.06, 0.3, 0.025), '#e2eaf2', cx, 3.01, cz + s * (d / 2 + 0.16), s * 0.3, 0, 0);
    }
    put(unitBox, '#cfc6b8', cx, h0 + 0.1, cz, 0, 0, 0, w + 0.5, 0.3, d + 0.5);
  } else put(unitBox, '#55565c', cx, 0.5, cz, 0, 0, 0, w + 0.3, 0.9, d + 0.3);
  walls(style, cx, cz, w, d, h0 || 0.9, h, 14, 14, off);
  const trim = style === 'glass' || style === 'glass2' ? '#3c4856' : '#a99f92';
  put(unitBox, trim, cx, h + 0.15, cz, 0, 0, 0, w + 0.7, 0.34, d + 0.7);
  put(rbox(w + 0.35, 0.34, d + 0.35, 0.16), '#dde6ef', cx, h + 0.45, cz);
  if (style === 'glass' || style === 'glass2')
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        put(unitBox, trim, cx + (a * w) / 2, h / 2, cz + (b * d) / 2, 0, 0, 0, 0.35, h, 0.35);
  const glassy = style === 'glass' || style === 'glass2',
    qc = { brick: '#b8a690', dark: '#8d857b', stone: '#7b6f60', grey: '#aab0b8', teal: '#d9d3c4' }[style];
  if (!glassy && floors >= 2) {
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        put(
          unitBox,
          qc,
          cx + (a * w) / 2,
          (h + (h0 || 0.9)) / 2,
          cz + (b * d) / 2,
          0,
          0,
          0,
          0.55,
          h - (h0 || 0.9),
          0.55
        );
    for (let k = 2; k < floors; k += 2)
      put(unitBox, qc, cx, (h0 || 0.9) + k * 3.5, cz, 0, 0, 0, w + 0.22, 0.2, d + 0.22);
  }
  let top = h;
  if (floors >= 9 && (glassy || style === 'grey')) {
    const tf = 2 + ((srand() * 3) | 0),
      th = tf * 3.5,
      tw = w * 0.66,
      td = d * 0.66;
    walls(style, cx, cz, tw, td, h + 0.6, h + 0.6 + th, 14, 14, off);
    put(unitBox, trim, cx, h + 0.6 + th + 0.15, cz, 0, 0, 0, tw + 0.5, 0.3, td + 0.5);
    put(rbox(tw + 0.25, 0.3, td + 0.25, 0.14), '#dde6ef', cx, h + 0.6 + th + 0.42, cz);
    put(unitBox, trim, cx, h + 0.3, cz, 0, 0, 0, w * 0.74, 0.6, d * 0.74);
    top = h + 0.6 + th + 0.5;
    if (srand() < 0.6) put(cylG, '#30353d', cx, top + 4, cz, 0, 0, 0, 0.14, 8, 0.14);
  }
  if (floors >= 3 && !glassy && srand() < 0.55) {
    const sd = (srand() * 4) | 0,
      alongX = sd < 2,
      sg = sd % 2 ? 1 : -1,
      L = alongX ? w : d,
      n = Math.max(1, Math.round(L / 3.5)),
      bw = L / n,
      X = (u, v) => (alongX ? (sg > 0 ? cx - w / 2 + u : cx + w / 2 - u) : cx + sg * (w / 2 + v)),
      Z = (u, v) => (alongX ? cz + sg * (d / 2 + v) : sg > 0 ? cz + d / 2 - u : cz - d / 2 + u),
      Bp = (u, y, v, a, b, c, col) =>
        alongX
          ? put(unitBox, col, X(u, v), y, Z(u, v), 0, 0, 0, a, b, c)
          : put(unitBox, col, X(u, v), y, Z(u, v), 0, 0, 0, c, b, a),
      rail = '#2b2f36',
      slab = style === 'dark' ? '#9a9288' : '#d3ccbf',
      bwid = Math.min(2.7, bw * 0.8),
      first = 1 + ((srand() * 2) | 0),
      stepF = floors > 5 ? 2 : 1,
      f0 = shop ? 1 : 1;
    if (n >= 3)
      for (let j = first; j < n - 1; j += 2)
        for (let f = f0; f < floors; f += stepF) {
          const u = (j + 0.5) * bw,
            yb = (h0 || 0.9) + f * 3.5;
          Bp(u, yb + 0.02, 0.52, bwid, 0.2, 1.04, slab);
          Bp(u, yb + 1.17, 1.01, bwid, 0.07, 0.07, rail);
          for (const q of [-1, 1])
            (Bp(u + q * (bwid / 2 - 0.03), yb + 0.64, 0.52, 0.06, 1.08, 0.06, rail),
              Bp(u + q * (bwid / 2 - 0.03), yb + 1.17, 0.52, 0.06, 0.07, 1.04, rail));
          for (let q = 1; q < 5; q++)
            Bp(u - bwid / 2 + (q * bwid) / 5, yb + 0.64, 1.01, 0.035, 1.0, 0.035, rail);
          Bp(u, yb + 0.2, 0.52, bwid - 0.08, 0.025, 0.96, '#6a645c');
        }
  }
  for (let i = 0; i < (top > h ? 0 : 3); i++) {
    const rx = cx + sr(-w * 0.3, w * 0.3),
      rz = cz + sr(-d * 0.3, d * 0.3);
    if (i === 0 && floors < 7 && srand() < 0.5) {
      put(cylG, '#6d4a34', rx, h + 2.6, rz, 0, 0, 0, 2.4, 2.2, 2.4);
      put(new T.ConeGeometry(1.35, 0.9, 12), '#dfe8f0', rx, h + 4.15, rz);
      for (const a of [-0.7, 0.7])
        for (const b of [-0.7, 0.7]) put(unitBox, '#2b2f37', rx + a, h + 1, rz + b, 0, 0, 0, 0.14, 1.2, 0.14);
    } else {
      put(rbox(sr(1.4, 3), sr(0.8, 1.6), sr(1.4, 2.6), 0.1), '#7d848d', rx, h + 1.1, rz);
    }
  }
  if (floors > 9) {
    put(cylG, '#30353d', cx, top + 5, cz, 0, 0, 0, 0.18, 9, 0.18);
    batch('beacon', cx, cz).add(lowG, '#ffffff', cx, top + 9.6, cz, 0, 0, 0, 0.28, 0.28, 0.28);
    glowAt(cx, top + 9.6, cz, 3, 0xff3b30);
  }
  addBox(cx, cz, w / 2, d / 2, h + 0.6);
}
function bench(x, z, a) {
  put(rbox(2, 0.12, 0.6, 0.04), '#6d4a34', x, 0.62, z, 0, a, 0);
  put(rbox(2, 0.5, 0.1, 0.04), '#6d4a34', x - Math.sin(a) * 0.32, 1, z - Math.cos(a) * 0.32, 0, a, 0);
  for (const q of [-0.85, 0.85])
    put(unitBox, '#23272e', x + Math.cos(a) * q, 0.36, z - Math.sin(a) * q, 0, a, 0, 0.1, 0.5, 0.55);
  addCircle(x, z, 0.7, 1.1);
}
function snowPile(x, z, s) {
  put(lowG, '#dbe5ef', x, 0.15, z, 0, srand() * 6, 0, 1.5 * s, 0.65 * s, 1.1 * s);
  put(lowG, '#c9d5e2', x + 0.8 * s, 0.1, z + 0.3 * s, 0, 0, 0, 0.8 * s, 0.45 * s, 0.7 * s);
}
const districtOf = (i, j) => {
  const cx = i - (NB - 1) / 2,
    cz = j - (NB - 1) / 2,
    d = Math.max(Math.abs(cx), Math.abs(cz));
  if (d < 1) return 'down';
  if (d < 2) return 'mid';
  if (d < 3) return 'out';
  return Math.abs(cx) > Math.abs(cz) ? (cx > 0 ? 'docks' : 'woods') : cz < 0 ? 'suburb' : 'old';
};
const SPECIAL = {};
for (const [i, j, k] of [
  [1, 1, 'park'],
  [4, 4, 'police'],
  [1, 4, 'garage'],
  [4, 1, 'hospital'],
  [3, 2, 'plaza'],
  [0, 3, 'gas'],
  [5, 2, 'parking'],
])
  SPECIAL[i + O + ',' + (j + O)] = k;
{
  const fq = v => (v <= 2 ? v : v >= 9 ? v + (NB - 12) : v + (NB - 12) / 2);
  for (const [k, n] of Object.entries({
    '2,1': 'rink',
    '9,10': 'stadium',
    '0,5': 'lake',
    '0,6': 'lake',
    '10,2': 'yard',
    '6,11': 'market',
    '11,7': 'gas',
    '6,0': 'gas',
  })) {
    const [a, b] = k.split(',').map(Number);
    SPECIAL[fq(a) + ',' + fq(b)] = n;
  }
}
M.metal = new T.MeshStandardMaterial({
  map: tex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b939c';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(x, 0, 6, h);
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(x + 9, 0, 5, h);
    }
    blobs(g, w, h, 24, 'rgba(110,60,30,.14)', 8, 40);
    g.fillStyle = 'rgba(15,20,28,.75)';
    for (let x = 24; x < w; x += 64) g.fillRect(x, 34, 32, 22);
  }),
  roughness: 0.6,
  metalness: 0.2,
});
function gable(w, h, d) {
  const g = new T.BufferGeometry(),
    x = w / 2,
    z = d / 2,
    P_ = [
      [-x, 0, z],
      [x, 0, z],
      [x, h, 0],
      [-x, 0, z],
      [x, h, 0],
      [-x, h, 0],
      [x, 0, -z],
      [-x, 0, -z],
      [-x, h, 0],
      [x, 0, -z],
      [-x, h, 0],
      [x, h, 0],
      [x, 0, z],
      [x, 0, -z],
      [x, h, 0],
      [-x, 0, -z],
      [-x, 0, z],
      [-x, h, 0],
    ];
  g.setAttribute('position', new T.Float32BufferAttribute(P_.flat(), 3));
  g.computeVertexNormals();
  return g;
}
let gasN = 0;
M.gasFront = (() => {
  const W = 2048,
    H = 512,
    lit = document.createElement('canvas');
  lit.width = W;
  lit.height = H;
  const lg = lit.getContext('2d');
  lg.fillStyle = '#000';
  lg.fillRect(0, 0, W, H);
  const F = (s, w = 800) => `${w} ${s}px "Barlow Condensed","Arial Narrow",sans-serif`;
  const map = tex(W, H, g => {
    g.fillStyle = '#d9d3c5';
    g.fillRect(0, 0, W, H);
    speckle(g, W, H, 5000, 'rgba(255,255,255,.12)', 'rgba(0,0,0,.1)');
    blobs(g, W, H, 24, 'rgba(0,0,0,.05)', 30, 90);
    g.fillStyle = '#363a41';
    g.fillRect(0, H - 44, W, 44);
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.fillRect(0, H - 44, W, 4);
    g.fillStyle = '#b8362e';
    g.fillRect(0, 0, W, 132);
    g.fillStyle = '#f3efe6';
    g.fillRect(0, 132, W, 10);
    g.fillStyle = '#2a3340';
    g.fillRect(0, 142, W, 8);
    for (const [c, L] of [
      [g, 0],
      [lg, 1],
    ]) {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = F(108);
      c.fillStyle = L ? '#ffe9c9' : '#fff6e6';
      c.fillText('FROST FUEL MART', 730, 70);
      c.font = F(42, 700);
      c.fillStyle = L ? '#ffd08a' : '#ffd9a0';
      c.fillText('COFFEE · ICE · LOTTO · HOT FOOD', 1600, 46);
      c.fillStyle = L ? '#fff' : '#fff';
      c.fillText('OPEN 24 HOURS', 1600, 92);
      for (const [x0, x1] of [
        [70, 880],
        [1170, 1980],
      ]) {
        const y0 = 176,
          y1 = 456;
        c.fillStyle = L ? '#000' : '#f4f1ea';
        c.fillRect(x0 - 12, y0 - 12, x1 - x0 + 24, y1 - y0 + 24);
        const gr = c.createLinearGradient(0, y0, 0, y1);
        if (L) {
          gr.addColorStop(0, '#d1a062');
          gr.addColorStop(1, '#7a5530');
        } else {
          gr.addColorStop(0, '#1d2a35');
          gr.addColorStop(1, '#2d3d49');
        }
        c.fillStyle = gr;
        c.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (let r = 0; r < 3; r++) {
          c.fillStyle = L ? 'rgba(50,30,12,.6)' : 'rgba(10,12,16,.55)';
          c.fillRect(x0 + 8, y0 + 130 + r * 52, x1 - x0 - 16, 6);
          for (let q = x0 + 20; q < x1 - 30; q += 12 + hash(q, r) * 18) {
            if (hash(r, q) < 0.3) continue;
            const bh = 14 + hash(q, r + 2) * 30;
            c.fillStyle = L
              ? `rgba(${120 + hash(q, 3) * 100},${70 + hash(q, 5) * 60},${30 + hash(q, 7) * 40},.75)`
              : `hsl(${hash(q, r) * 360},38%,${26 + hash(r, q) * 20}%)`;
            c.fillRect(q, y0 + 130 + r * 52 - bh, 6 + hash(q, 9) * 10, bh);
          }
        }
        c.fillStyle = L ? '#000' : '#f4f1ea';
        for (let k = 1; k < 4; k++) c.fillRect(x0 + (k * (x1 - x0)) / 4 - 4, y0, 8, y1 - y0);
        if (!L) {
          c.fillStyle = 'rgba(255,255,255,.07)';
          c.beginPath();
          c.moveTo(x0, y1);
          c.lineTo(x0 + (x1 - x0) * 0.5, y0);
          c.lineTo(x0 + (x1 - x0) * 0.62, y0);
          c.lineTo(x0 + (x1 - x0) * 0.12, y1);
          c.fill();
        }
      }
      c.fillStyle = L ? '#000' : '#f4f1ea';
      c.fillRect(915, 164, 220, 330);
      c.fillStyle = L ? '#b88c58' : '#22313d';
      c.fillRect(930, 180, 190, 300);
      c.fillStyle = L ? '#000' : '#f4f1ea';
      c.fillRect(1022, 180, 6, 300);
      c.fillStyle = L ? '#000' : '#aab0b8';
      c.fillRect(985, 300, 8, 90);
      c.fillRect(1057, 300, 8, 90);
      for (const [px, py, pw, ph, pc, t] of [
        [104, 200, 190, 100, '#e8b13a', 'HOT DOGS $2'],
        [336, 200, 170, 100, '#3e8fd0', 'ICE COLD'],
        [1200, 200, 150, 100, '#c33b32', 'LOTTO'],
        [1400, 200, 190, 100, '#4aa86a', 'COFFEE 99¢'],
      ]) {
        c.fillStyle = L ? 'rgba(255,230,180,.55)' : pc;
        c.fillRect(px, py, pw, ph);
        c.fillStyle = L ? '#3a2208' : '#fff';
        c.font = F(28, 800);
        c.fillText(t, px + pw / 2, py + ph / 2);
      }
      c.fillStyle = L ? '#ff3b30' : '#4a2a28';
      c.font = F(60, 800);
      c.fillText('OPEN', 1840, 420);
    }
    g.fillStyle = '#bdb7a8';
    g.fillRect(880, 150, 35, 340);
    g.fillRect(1135, 150, 35, 340);
    g.fillRect(0, 150, 58, 340);
    g.fillRect(1990, 150, 58, 340);
  });
  const em = new T.CanvasTexture(lit);
  em.encoding = T.sRGBEncoding;
  const m = new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, roughness: 0.6 });
  m.userData.k = 1.2;
  litMats.push(m);
  return m;
})();
M.gasSign = new T.MeshBasicMaterial({
  map: tex(
    1500,
    100,
    (g, W, H) => {
      g.fillStyle = '#b8362e';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#f3efe6';
      g.fillRect(0, H - 9, W, 9);
      g.font = '800 78px "Barlow Condensed","Arial Narrow",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff6e6';
      g.fillText('FROST FUEL   ·   PAY AT PUMP   ·   FROST FUEL', W / 2, H / 2 - 3);
    },
    false
  ),
});
M.gasPylon = new T.MeshBasicMaterial({
  map: tex(
    480,
    640,
    (g, W, H) => {
      g.fillStyle = '#1b2230';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#b8362e';
      g.fillRect(0, 0, W, 210);
      g.fillStyle = '#f3efe6';
      g.fillRect(0, 210, W, 10);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '800 112px "Barlow Condensed","Arial Narrow",sans-serif';
      g.fillStyle = '#fff6e6';
      g.fillText('FROST', W / 2, 76);
      g.fillText('FUEL', W / 2, 168);
      [
        ['REGULAR', '3.49'],
        ['PREMIUM', '3.99'],
        ['DIESEL', '3.79'],
      ].forEach(([n, p], i) => {
        const y = 262 + i * 120;
        g.font = '700 44px "Barlow Condensed","Arial Narrow",sans-serif';
        g.textAlign = 'left';
        g.fillStyle = '#d8dde4';
        g.fillText(n, 30, y);
        g.textAlign = 'right';
        g.font = '800 84px "Barlow Condensed","Arial Narrow",sans-serif';
        g.fillStyle = '#ffa43a';
        g.fillText('$' + p, W - 34, y + 4);
      });
    },
    false
  ),
});
function gasStation(cx, cz) {
  const H = 5,
    sz = cz - 14,
    x0 = cx - 10,
    x1 = cx + 10,
    fz = cz - 10;
  put(unitBox, '#c9c2b3', cx, H / 2 + 0.15, cz - 18 + 0.15, 0, 0, 0, 20.3, H, 0.3);
  for (const s of [-1, 1]) put(unitBox, '#c9c2b3', cx + s * 10, H / 2 + 0.15, sz, 0, 0, 0, 0.3, H, 8);
  put(unitBox, '#c9c2b3', cx, H / 2 + 0.15, fz - 0.1, 0, 0, 0, 20, H, 0.2);
  quad(
    'gasFront',
    [x0, 0.15, fz + 0.02],
    [x1, 0.15, fz + 0.02],
    [x1, 0.15 + H, fz + 0.02],
    [x0, 0.15 + H, fz + 0.02],
    0,
    0,
    1,
    1
  );
  put(unitBox, '#4a4f57', cx, H + 0.3, sz, 0, 0, 0, 20.8, 0.4, 8.8);
  put(unitBox, '#e6edf4', cx, H + 0.55, sz, 0, 0, 0, 20.2, 0.12, 8.2);
  put(unitBox, '#b8362e', cx, H + 0.38, fz + 0.35, 0, 0, 0, 20.9, 0.5, 0.4);
  for (const [a, b] of [
    [-4, -2],
    [3.5, -4.5],
    [6.5, -2.5],
  ])
    put(rbox(2.2, 1, 1.8, 0.1), '#8b929b', cx + a, H + 1, sz + b);
  put(unitBox, '#c2392f', cx - 5.4, 3.55, fz + 0.9, 0, 0, 0, 9.4, 0.14, 1.8);
  put(unitBox, '#c2392f', cx + 5.8, 3.55, fz + 0.9, 0, 0, 0, 8.4, 0.14, 1.8);
  for (const a of [-10, -0.65, 0.65, 10])
    put(unitBox, '#f3efe6', cx + a, 3.46, fz + 1.7, 0, 0, 0, 0.08, 0.14, 0.08);
  doors.push({ x: cx, z: fz + 0.55, nx: 0, nz: 1, shop: 8 });
  addBox(cx, sz, 10.1, 4.1, H + 0.6);
  for (const a of [-8.6, -3.6, 3.6, 8.6]) {
    put(cylG, '#d3a53c', cx + a, 0.55, fz + 2.4, 0, 0, 0, 0.3, 0.95, 0.3);
    addCircle(cx + a, fz + 2.4, 0.25, 1);
  }
  put(unitBox, '#e8eef4', cx - 8.2, 1, fz + 0.7, 0, 0, 0, 2, 1.8, 0.9);
  put(unitBox, '#2d6fa8', cx - 8.2, 1.55, fz + 1.17, 0, 0, 0, 1.8, 0.5, 0.04);
  put(unitBox, '#e6edf4', cx - 8.2, 1.93, fz + 0.7, 0, 0, 0, 2.1, 0.08, 1);
  addBox(cx - 8.2, fz + 0.7, 1, 0.5, 1.9);
  for (const [a, c] of [
    [4.4, '#3a6ea5'],
    [5.1, '#a8342c'],
  ]) {
    put(unitBox, c, cx + a, 0.6, fz + 0.55, 0, 0, 0, 0.55, 1.1, 0.5);
    put(unitBox, '#d9dde2', cx + a, 1.2, fz + 0.55, 0, 0, 0, 0.6, 0.1, 0.55);
  }
  put(unitBox, '#6d7077', cx + 8.5, 0.9, fz + 0.7, 0, 0, 0, 1.6, 1.7, 0.8);
  for (const a of [-0.5, 0.5]) put(cylG, '#e9edf1', cx + 8.5 + a, 0.7, fz + 0.75, 0, 0, 0, 0.45, 1.3, 0.45);
  addBox(cx + 8.5, fz + 0.7, 0.8, 0.4, 1.8);
  for (let k = 0; k < 7; k++) put(unitBox, '#c9ced6', cx - 9 + k * 3, 0.17, fz + 5, 0, 0, 0, 0.12, 0.02, 4.2);
  const cy = cz + 5;
  put(unitBox, '#ececf0', cx, 5.75, cy, 0, 0, 0, 24, 0.9, 10);
  for (const [w, d] of [[24.1, 10.1]]) put(unitBox, '#b8362e', cx, 5.52, cy, 0, 0, 0, w, 0.2, d);
  put(unitBox, '#e6edf4', cx, 6.24, cy, 0, 0, 0, 24.2, 0.14, 10.2);
  quad(
    'gasSign',
    [cx - 6, 5.3, cy + 5.07],
    [cx + 6, 5.3, cy + 5.07],
    [cx + 6, 6.08, cy + 5.07],
    [cx - 6, 6.08, cy + 5.07],
    0,
    0,
    1,
    1
  );
  quad(
    'gasSign',
    [cx + 6, 5.3, cy - 5.07],
    [cx - 6, 5.3, cy - 5.07],
    [cx - 6, 6.08, cy - 5.07],
    [cx + 6, 6.08, cy - 5.07],
    0,
    0,
    1,
    1
  );
  for (const a of [-8, 0, 8])
    for (const b of [-2.4, 2.4]) {
      batch('lamp', cx, cy).add(unitBox, '#ffffff', cx + a, 5.27, cy + b, 0, 0, 0, 2.4, 0.05, 1.1);
    }
  for (const a of [-8, 8]) glowAt(cx + a, 5, cy, 7, 0xfff0cc);
  glowAt(cx, 5, cy, 7, 0xfff0cc);
  flat('drive', cx - 13, cy - 5.5, cx + 13, cy + 5.5, 0.162, 6, 6);
  for (const a of [-9, 9])
    for (const b of [-3.8, 3.8]) {
      put(cylG, '#e9edf1', cx + a, 2.7, cy + b, 0, 0, 0, 0.62, 5.4, 0.62);
      put(cylG, '#b8362e', cx + a, 1.25, cy + b, 0, 0, 0, 0.66, 0.5, 0.66);
      put(cylG, '#d3a53c', cx + a, 0.45, cy + b, 0, 0, 0, 1.05, 0.9, 1.05);
      addCircle(cx + a, cy + b, 0.55, 5.5);
    }
  for (const a of [-5, 5]) {
    put(unitBox, '#b9bcc2', cx + a, 0.3, cy, 0, 0, 0, 1.5, 0.3, 7.4);
    put(unitBox, '#d3a53c', cx + a, 0.47, cy - 3.52, 0, 0, 0, 1.5, 0.03, 0.16);
    put(unitBox, '#d3a53c', cx + a, 0.47, cy + 3.52, 0, 0, 0, 1.5, 0.03, 0.16);
    for (const e of [-1, 1]) {
      put(cylG, '#d3a53c', cx + a, 0.7, cy + e * 3.95, 0, 0, 0, 0.3, 0.8, 0.3);
      addCircle(cx + a, cy + e * 3.95, 0.2, 0.9);
    }
    for (const e of [-1.5, 1.5]) {
      const pz = cy + e;
      put(unitBox, '#dfe3e8', cx + a, 1.1, pz, 0, 0, 0, 0.6, 1.6, 0.95);
      put(unitBox, '#b8362e', cx + a, 1.95, pz, 0, 0, 0, 0.7, 0.2, 1.05);
      put(unitBox, '#9aa1a9', cx + a, 0.45, pz, 0, 0, 0, 0.66, 0.3, 1);
      for (const s of [-1, 1]) {
        put(unitBox, '#1d2a36', cx + a + s * 0.32, 1.4, pz, 0, 0, 0, 0.04, 0.46, 0.74);
        batch('lamp', cx, cy).add(unitBox, '#ffffff', cx + a + s * 0.345, 1.5, pz, 0, 0, 0, 0.02, 0.16, 0.5);
        put(unitBox, '#b8362e', cx + a + s * 0.32, 0.95, pz, 0, 0, 0, 0.05, 0.3, 0.5);
        put(unitBox, '#17181c', cx + a + s * 0.36, 0.78, pz + 0.42, 0, 0, 0, 0.12, 0.4, 0.1);
        put(unitBox, '#17181c', cx + a + s * 0.34, 1.0, pz - 0.42, 0, 0, 0, 0.12, 0.3, 0.1);
      }
      addBox(cx + a, pz, 0.42, 0.55, 1.9);
    }
  }
  {
    const px = cx + 17.5,
      pz = cz + 16.5;
    put(cylG, '#2a3038', px, 4.2, pz, 0, 0, 0, 0.5, 8.4, 0.5);
    put(unitBox, '#1b2230', px, 8.2, pz, 0, 0, 0, 2.5, 3.4, 0.32);
    put(unitBox, '#b8362e', px, 9.95, pz, 0, 0, 0, 2.6, 0.14, 0.4);
    addCircle(px, pz, 0.5, 9);
    quad(
      'gasPylon',
      [px - 1.2, 6.5, pz + 0.17],
      [px + 1.2, 6.5, pz + 0.17],
      [px + 1.2, 9.9, pz + 0.17],
      [px - 1.2, 9.9, pz + 0.17],
      0,
      0,
      1,
      1
    );
    quad(
      'gasPylon',
      [px + 1.2, 6.5, pz - 0.17],
      [px - 1.2, 6.5, pz - 0.17],
      [px - 1.2, 9.9, pz - 0.17],
      [px + 1.2, 9.9, pz - 0.17],
      0,
      0,
      1,
      1
    );
    glowAt(px, 8.2, pz + 0.7, 4.4, 0xffe2b8);
    glowAt(px, 8.2, pz - 0.7, 4.4, 0xffe2b8);
  }
  put(unitBox, '#2f5a46', cx + 14.5, 0.75, cz - 16.2, 0, 0, 0, 2.6, 1.3, 1.4);
  put(unitBox, '#24473a', cx + 14.5, 1.45, cz - 16.2, 0, 0, 0, 2.7, 0.12, 1.5);
  addBox(cx + 14.5, cz - 16.2, 1.4, 0.8, 1.5);
  snowPile(cx - 15, cz - 5, 0.8);
  snowPile(cx + 15.5, cz + 4, 0.7);
  snowPile(cx - 14, cz + 14, 0.9);
  if (srand() < 0.85) lots.push({ x: cx - 7.3, z: cy, h: srand() < 0.5 ? 0 : Math.PI });
  if (srand() < 0.6) lots.push({ x: cx + 7.3, z: cy + 1.5, h: srand() < 0.5 ? 0 : Math.PI });
}
function fence(x0, z0, x1, z1) {
  const dx = x1 - x0,
    dz = z1 - z0,
    l = Math.hypot(dx, dz),
    n = Math.max(1, Math.round(l / 1.6)),
    a = Math.atan2(-dz, dx),
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  for (let i = 0; i <= n; i++)
    put(unitBox, '#6b5647', x0 + (dx * i) / n, 0.65, z0 + (dz * i) / n, 0, a, 0, 0.14, 1.05, 0.14);
  for (const y of [0.62, 0.98]) put(unitBox, '#836a55', cx, y, cz, 0, a, 0, l, 0.1, 0.07);
  addBox(cx, cz, Math.abs(dx) / 2 + 0.1, Math.abs(dz) / 2 + 0.1, 1.15);
}
function container(x, z, y, along) {
  const c = spick(['#8f3b32', '#2e5c78', '#b07b2c', '#476b4a', '#6d6f77']),
    w = along ? 6.4 : 2.6,
    d = along ? 2.6 : 6.4;
  put(unitBox, c, x, y + 1.3, z, 0, 0, 0, w, 2.55, d);
  for (let k = -2; k <= 2; k++)
    put(
      unitBox,
      '#22252b',
      x + (along ? k * 1.2 : 0),
      y + 1.3,
      z + (along ? 0 : k * 1.2),
      0,
      0,
      0,
      along ? 0.1 : w + 0.04,
      2.3,
      along ? d + 0.04 : 0.1
    );
  if (y > 1) put(rbox(w, 0.12, d, 0.05), '#e3ebf3', x, y + 2.62, z);
}
function warehouse(x, z, w, d, h) {
  walls('metal', x, z, w, d, 0.15, h, 8, h);
  put(gable(w + 0.5, 2.2, d + 0.5), '#4c535c', x, h, z);
  put(gable(w + 0.3, 0.5, d * 0.4), '#dfe8f0', x, h + 1.82, z);
  for (const s of [-1, 1]) {
    put(unitBox, '#2a2e35', x, 1.9, z + s * (d / 2 + 0.04), 0, 0, 0, 5.2, 3.6, 0.08);
    put(unitBox, '#d6a13c', x, 3.85, z + s * (d / 2 + 0.08), 0, 0, 0, 5.6, 0.22, 0.06);
    glowAt(x, 4.6, z + s * (d / 2 + 0.4), 2.6, 0xffd9a0);
  }
  addBox(x, z, w / 2, d / 2, h + 1.5);
}
const places = {},
  smokeStacks = [];
const sidingCache = {},
  roofCache = {};
function sidingMat(hex) {
  const k = 'sd' + hex;
  if (M[k]) return k;
  const m = new T.MeshStandardMaterial({
    map: tex(256, 256, (g, w, h) => {
      g.fillStyle = hex;
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const y = r * 32;
        g.fillStyle = 'rgba(255,255,255,.09)';
        g.fillRect(0, y, w, 4);
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(0, y + 22, w, 4);
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.fillRect(0, y + 27, w, 5);
        for (let q = 0; q < 2; q++) {
          g.fillStyle = 'rgba(0,0,0,.22)';
          g.fillRect(hash(r, q + 3) * w, y + 4, 2, 22);
        }
      }
      speckle(g, w, h, 1500, 'rgba(255,255,255,.06)', 'rgba(0,0,0,.09)');
      blobs(g, w, h, 10, 'rgba(0,0,0,.07)', 20, 50);
    }),
    roughness: 0.88,
  });
  detail(m, 'plaster', { s: 6, a: 0.5, n: 0.9, rough: 0.95 });
  M[k] = m;
  return k;
}
function roofMat(hex) {
  const k = 'rf' + hex;
  if (M[k]) return k;
  const m = new T.MeshStandardMaterial({
    map: tex(256, 256, (g, w, h) => {
      g.fillStyle = hex;
      g.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const y = r * 32,
          off = (r % 2) * 20;
        g.fillStyle = 'rgba(0,0,0,.3)';
        for (let x = -40 + off; x < w; x += 40) g.fillRect(x, y, 2, 29);
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.fillRect(0, y + 28, w, 4);
        g.fillStyle = 'rgba(255,255,255,.06)';
        g.fillRect(0, y, w, 3);
      }
      speckle(g, w, h, 2200, 'rgba(255,255,255,.07)', 'rgba(0,0,0,.15)');
      const s = document.createElement('canvas');
      s.width = w;
      s.height = h;
      const sg = s.getContext('2d');
      sg.fillStyle = 'rgba(228,236,245,.95)';
      sg.fillRect(0, 0, w, h);
      sg.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 6; i++) {
        const x = srand() * w,
          y = srand() * h,
          r = sr(22, 46),
          gr = sg.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(0,0,0,.55)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        sg.fillStyle = gr;
        sg.fillRect(x - r, y - r, r * 2, r * 2);
      }
      g.drawImage(s, 0, 0);
      g.fillStyle = 'rgba(60,80,110,.16)';
      for (let r = 0; r < 8; r++) g.fillRect(0, r * 32 + 28, w, 3);
      speckle(g, w, h, 900, 'rgba(255,255,255,.35)', 'rgba(120,150,190,.18)');
    }),
    roughness: 0.85,
  });
  detail(m, 'snow', { s: 5, a: 0.4, n: 1.2 });
  M[k] = m;
  return k;
}
M.drive = new T.MeshStandardMaterial({
  map: tex(256, 256, (g, w, h) => {
    g.fillStyle = '#9b9da2';
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, 2600, 'rgba(255,255,255,.12)', 'rgba(0,0,0,.16)');
    for (const x of [62, 194]) {
      const gr = g.createLinearGradient(x - 26, 0, x + 26, 0);
      gr.addColorStop(0, 'rgba(18,20,26,0)');
      gr.addColorStop(0.5, 'rgba(18,20,26,.2)');
      gr.addColorStop(1, 'rgba(18,20,26,0)');
      g.fillStyle = gr;
      g.fillRect(x - 26, 0, 52, h);
    }
    blobs(g, w, h, 8, 'rgba(210,222,235,.3)', 14, 34);
    g.fillStyle = 'rgba(16,18,24,.55)';
    g.fillRect(0, 0, w, 3);
    g.fillRect(w / 2 - 1, 0, 2, h);
    g.fillStyle = 'rgba(255,255,255,.12)';
    g.fillRect(0, 3, w, 2);
    for (const [x0, x1] of [
      [0, 26],
      [w, w - 26],
    ]) {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, 'rgba(224,232,240,.9)');
      gr.addColorStop(1, 'rgba(224,232,240,0)');
      g.fillStyle = gr;
      g.fillRect(Math.min(x0, x1), 0, 26, h);
    }
  }),
  roughness: 0.86,
});
detail(M.drive, 'slab', { s: 4, a: 0.65, n: 1, rough: 0.98 });
M.xr = new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.35, 0.25) });
M.xg = new T.MeshBasicMaterial({ color: new T.Color(0.4, 2.1, 0.55) });
M.xb = new T.MeshBasicMaterial({ color: new T.Color(0.45, 0.9, 2.6) });
M.xy = new T.MeshBasicMaterial({ color: new T.Color(2.5, 1.8, 0.55) });
const SIDING = [
    '#a9846a',
    '#7d93a3',
    '#b9ad95',
    '#7f5a52',
    '#6f8a78',
    '#c2b8aa',
    '#8e9aa6',
    '#a68b6f',
    '#6e7d92',
  ],
  ROOFC = ['#4a3a38', '#34404e', '#5b3430', '#2f3a33', '#3a3a42'],
  SHUT = ['#2f4a3b', '#2d3d5a', '#6b2f2b', '#2b2b30'];
function house(x, z, face, inner, ez) {
  const bw = sr(7.2, 8.4),
    gw = 3.8,
    d = sr(7, 8.2),
    TW = bw + gw + 0.15,
    tall = srand() < 0.38,
    h = tall ? 5.7 : 3.3,
    rh = tall ? 2.1 : 1.8,
    oh = 0.5,
    sd = sidingMat(spick(SIDING)),
    rf = roofMat(spick(ROOFC)),
    trim = srand() < 0.8 ? '#ece8df' : '#d6d0c4',
    door = spick(['#4c2f25', '#2f4a3b', '#6b2f2b', '#2d3d5a']),
    X = u => x + inner * u,
    Z = v => z + face * v,
    uL = -TW / 2,
    uR = uL + bw,
    bu = (uL + uR) / 2,
    gu = TW / 2 - gw / 2,
    vf = d / 2,
    vb = -d / 2,
    gf = vf + 0.6,
    gd = d - 0.3,
    flip = inner * face < 0,
    B = (hex, u, y, v, sx, sy, sz) => put(unitBox, hex, X(u), y, Z(v), 0, 0, 0, sx, sy, sz),
    Q = (m, A, Bp, C, D, u0, v0, u1, v1) => {
      const P = [A, Bp, C, D].map(p => [X(p[0]), p[1], Z(p[2])]),
        UV = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ],
        o = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      const g = new T.BufferGeometry();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          o.flatMap(i => P[i]),
          3
        )
      );
      g.setAttribute(
        'uv',
        new T.Float32BufferAttribute(
          o.flatMap(i => UV[i]),
          2
        )
      );
      g.computeVertexNormals();
      batch(m, P[0][0], P[0][2]).add(g, '#ffffff');
    },
    F = (m, u0, v0, u1, v1, y, uw, vh) =>
      flat(
        m,
        Math.min(X(u0), X(u1)),
        Math.min(Z(v0), Z(v1)),
        Math.max(X(u0), X(u1)),
        Math.max(Z(v0), Z(v1)),
        y,
        uw,
        vh
      ),
    walls4 = (u0, u1, v0, v1, y0, y1) => {
      const a = (u1 - u0) / 2,
        b = (v1 - v0) / 2,
        vv = (y1 - y0) / 1.6;
      Q(sd, [u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], 0, 0, a, vv);
      Q(sd, [u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], 0, 0, a, vv);
      Q(sd, [u1, y0, v1], [u1, y0, v0], [u1, y1, v0], [u1, y1, v1], 0, 0, b, vv);
      Q(sd, [u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], 0, 0, b, vv);
    },
    roofU = (u0, u1, v0, v1, yb, rise, m) => {
      const run = (v1 - v0) / 2,
        vc = (v0 + v1) / 2,
        sl = Math.hypot(run, rise) / 4,
        L = (u1 - u0) / 4;
      Q(m, [u0, yb, v1], [u1, yb, v1], [u1, yb + rise, vc], [u0, yb + rise, vc], 0, 0, L, sl);
      Q(m, [u1, yb, v0], [u0, yb, v0], [u0, yb + rise, vc], [u1, yb + rise, vc], 0, 0, L, sl);
    },
    roofV = (u0, u1, v0, v1, yb, rise, m) => {
      const run = (u1 - u0) / 2,
        uc = (u0 + u1) / 2,
        sl = Math.hypot(run, rise) / 4,
        L = (v1 - v0) / 4;
      Q(m, [uc, yb + rise, v0], [uc, yb + rise, v1], [u1, yb, v1], [u1, yb, v0], 0, 0, L, sl);
      Q(m, [uc, yb + rise, v1], [uc, yb + rise, v0], [u0, yb, v0], [u0, yb, v1], 0, 0, L, sl);
    },
    tri = (m, u0, u1, v, y, top, front) =>
      front
        ? Q(
            m,
            [u0, y, v],
            [u1, y, v],
            [(u0 + u1) / 2, top, v],
            [(u0 + u1) / 2, top, v],
            0,
            0,
            (u1 - u0) / 2,
            (top - y) / 1.6
          )
        : Q(
            m,
            [u1, y, v],
            [u0, y, v],
            [(u0 + u1) / 2, top, v],
            [(u0 + u1) / 2, top, v],
            0,
            0,
            (u1 - u0) / 2,
            (top - y) / 1.6
          ),
    tri2 = (m, u, v0, v1, y, top, right) =>
      right
        ? Q(
            m,
            [u, y, v1],
            [u, y, v0],
            [u, top, (v0 + v1) / 2],
            [u, top, (v0 + v1) / 2],
            0,
            0,
            (v1 - v0) / 2,
            (top - y) / 1.6
          )
        : Q(
            m,
            [u, y, v0],
            [u, y, v1],
            [u, top, (v0 + v1) / 2],
            [u, top, (v0 + v1) / 2],
            0,
            0,
            (v1 - v0) / 2,
            (top - y) / 1.6
          );
  B('#6d6f73', (uL + uR) / 2, 0.25, 0, bw + 0.12, 0.5, d + 0.12);
  B('#6d6f73', gu, 0.25, gf - gd / 2, gw + 0.12, 0.5, gd + 0.12);
  walls4(uL, uR, vb, vf, 0.5, h);
  walls4(gu - gw / 2, gu + gw / 2, gf - gd, gf, 0.5, 2.9);
  const yb = h + 0.12,
    rl = uL - 0.5,
    rr = uR + 0.04;
  B('#d9d4c9', (rl + rr) / 2, h + 0.06, 0, rr - rl, 0.12, d + oh * 2);
  roofU(rl, rr, vb - oh, vf + oh, yb, rh, rf);
  tri2(sd, uL, vb, vf, h, yb + rh - 0.05, false);
  tri2(sd, uR, vb, vf, h, yb + rh - 0.05, true);
  B(trim, (rl + rr) / 2, yb + 0.02, vf + oh, rr - rl + 0.04, 0.2, 0.1);
  B(trim, (rl + rr) / 2, yb + 0.02, vb - oh, rr - rl + 0.04, 0.2, 0.1);
  B('#e8eef5', (rl + rr) / 2, yb + rh + 0.05, 0, rr - rl, 0.14, 0.34);
  {
    const g0 = gu - gw / 2 - 0.3,
      g1 = gu + gw / 2 + 0.3,
      gy = 3.0,
      gr = 1.15;
    B('#d9d4c9', gu, gy - 0.06, gf - gd / 2 + 0.1, g1 - g0, 0.12, gd + 0.9);
    roofV(g0, g1, gf - gd - 0.3, gf + 0.5, gy, gr, rf);
    tri(sd, gu - gw / 2, gu + gw / 2, gf, 2.9, gy + gr - 0.05, true);
    B('#e8eef5', gu, gy + gr + 0.06, gf - gd / 2 + 0.1, 0.34, 0.14, gd + 0.8);
  }
  for (const u of [uL, uR]) for (const v of [vb, vf]) B(trim, u, (h + 0.5) / 2, v, 0.14, h - 0.5, 0.14);
  if (tall) B(trim, bu, 3.62, vf + 0.03, bw, 0.16, 0.08);
  const pc = uL + bw * 0.5,
    pd = 1.7,
    pw = 2.5,
    yc = 2.65;
  B('#a3a5aa', pc, 0.1, vf + pd / 2, pw + 0.1, 0.2, pd);
  B('#e7eef5', pc, 0.215, vf + pd / 2, pw - 0.2, 0.03, pd - 0.15);
  B(trim, pc, 1.35, vf + 0.03, 1.35, 2.35, 0.06);
  B(door, pc, 1.2, vf + 0.09, 1.05, 2.2, 0.08);
  for (const q of [-0.22, 0.22]) B('#9fb4c4', pc + q, 2.0, vf + 0.14, 0.3, 0.5, 0.02);
  B('#c9a54a', pc + 0.38, 1.15, vf + 0.16, 0.06, 0.14, 0.05);
  put(new T.TorusGeometry(0.2, 0.05, 6, 14), '#2f5a3d', X(pc), 1.75, Z(vf + 0.16), 0, 0, 0);
  B('#a8342c', pc, 1.56, vf + 0.17, 0.14, 0.1, 0.04);
  for (const s of [-1, 1]) B(trim, pc + s * (pw / 2 - 0.1), 1.4, vf + pd - 0.12, 0.14, 2.5, 0.14);
  roofV(pc - pw / 2 - 0.3, pc + pw / 2 + 0.3, vf - 0.05, vf + pd + 0.3, yc, 0.7, rf);
  tri(sd, pc - pw / 2 - 0.3, pc + pw / 2 + 0.3, vf + pd + 0.3, yc, yc + 0.7 - 0.04, true);
  B(trim, pc, yc + 0.02, vf + pd + 0.3, pw + 0.65, 0.16, 0.08);
  B('#2a2a2e', pc + pw / 2 + 0.05, 1.9, vf + 0.15, 0.16, 0.28, 0.14);
  glowAt(X(pc + pw / 2 + 0.05), 1.85, Z(vf + 0.3), 2.4, 0xffd9a0);
  const vw = (ez - z) * face - 4;
  F('walk', pc - 0.6, vf + pd, pc + 0.6, vw + 0.2, 0.162, 4, 4);
  const win = (u, y, w, hh, sh) => {
      const lit = srand() < 0.5;
      B(trim, u, y, vf + 0.03, w + 0.26, hh + 0.26, 0.06);
      if (lit)
        batch('lamp', X(u), Z(vf)).add(unitBox, '#ffffff', X(u), y, Z(vf + 0.07), 0, 0, 0, w, hh, 0.03);
      else B('#243446', u, y, vf + 0.07, w, hh, 0.03);
      if (lit && srand() < 0.7)
        B(spick(['#b99a74', '#a88a8a', '#8fa0a8']), u, y + hh * 0.22, vf + 0.09, w * 0.92, hh * 0.5, 0.02);
      B(trim, u, y, vf + 0.1, 0.07, hh, 0.03);
      B(trim, u, y, vf + 0.1, w, 0.07, 0.03);
      B(trim, u, y - hh / 2 - 0.12, vf + 0.12, w + 0.4, 0.08, 0.22);
      B(trim, u, y + hh / 2 + 0.13, vf + 0.08, w + 0.36, 0.1, 0.12);
      if (sh) for (const s of [-1, 1]) B(sh, u + s * (w / 2 + 0.35), y, vf + 0.06, 0.4, hh + 0.12, 0.05);
    },
    shut = srand() < 0.45 ? spick(SHUT) : null;
  for (const f of [0.17, 0.85]) win(uL + bw * f, 1.75, 1.25, 1.3, shut);
  if (tall) for (const f of [0.17, 0.5, 0.85]) win(uL + bw * f, 4.6, 1.15, 1.25, shut);
  B(trim, uL - 0.02, 1.8, 0, 0.06, 1.2, 1.3);
  B('#243446', uL - 0.04, 1.8, 0, 0.03, 0.95, 1.05);
  put(cylG, trim, X(uL - 0.04), h + rh * 0.55, Z(0), 0, 0, 1.5708, 0.8, 0.06, 0.8);
  put(cylG, '#243446', X(uL - 0.06), h + rh * 0.55, Z(0), 0, 0, 1.5708, 0.55, 0.05, 0.55);
  const gdw = 3.2;
  B(trim, gu, 1.3, gf + 0.03, gdw + 0.3, 2.6, 0.06);
  B('#e6e2d9', gu, 1.2, gf + 0.07, gdw, 2.4, 0.08);
  for (let k = 0; k < 4; k++) B('#8b8882', gu, 0.4 + k * 0.56, gf + 0.12, gdw - 0.04, 0.05, 0.03);
  for (let k = 0; k < 4; k++) B('#243446', gu - 1.2 + k * 0.8, 2.0, gf + 0.12, 0.6, 0.28, 0.03);
  B('#c9ccd1', gu, 0.28, gf + 0.13, 0.5, 0.06, 0.04);
  B('#2a2a2e', gu + gdw / 2 + 0.35, 2.65, gf + 0.12, 0.2, 0.3, 0.16);
  glowAt(X(gu + gdw / 2 + 0.35), 2.55, Z(gf + 0.3), 2.6, 0xffd9a0);
  const dw = gw + 0.2,
    dvEnd = (ez - z) * face + 0.15;
  F('drive', gu - dw / 2, gf, gu + dw / 2, dvEnd, 0.17, dw, dw);
  {
    const a = [X(gu - dw / 2), 0.17, Z(dvEnd)],
      b = [X(gu + dw / 2), 0.17, Z(dvEnd)],
      c = [X(gu + dw / 2), 0.025, Z(dvEnd + 0.9)],
      e = [X(gu - dw / 2), 0.025, Z(dvEnd + 0.9)],
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      [p0, p1, p2, p3] = ny >= 0 ? [a, b, c, e] : [a, e, c, b],
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 0.2, 0, 0, 1, 0.2, 0, 0.2], 2));
    g.computeVertexNormals();
    batch('drive', p0[0], p0[2]).add(g, '#ffffff');
  }
  {
    const cu = uL + bw * 0.2,
      top = h + rh + 0.7;
    B('#7a4a3c', cu, (h + top) / 2, vb * 0.4, 0.95, top - h, 0.95);
    B('#b5b1aa', cu, top + 0.05, vb * 0.4, 1.15, 0.12, 1.15);
    B('#e6edf4', cu, top + 0.13, vb * 0.4, 1.0, 0.05, 1.0);
    if (srand() < 0.3) smokeStacks.push({ x: X(cu), y: top + 0.3, z: Z(vb * 0.4), house: true });
  }
  for (const u of [uL + bw * 0.33, uL + bw * 0.67, uR - 0.5]) {
    const s = sr(0.55, 0.8);
    put(lowG, '#2f4a3b', X(u), 0.55, Z(vf + 0.65), 0, 0, 0, s, s * 0.75, s * 0.7);
    put(lowG, '#e4ecf3', X(u), 0.5 + s * 0.6, Z(vf + 0.65), 0, 0, 0, s * 0.8, s * 0.25, s * 0.62);
  }
  {
    const mu = gu + dw / 2 + 1,
      mv = vw - 0.6;
    B('#4a3323', mu, 0.55, mv, 0.12, 1.1, 0.12);
    B('#2c3a4d', mu, 1.2, mv, 0.28, 0.24, 0.5);
    B('#e4ecf3', mu, 1.34, mv, 0.31, 0.06, 0.54);
    addCircle(X(mu), Z(mv), 0.25, 1.3);
  }
  put(unitBox, '#3d5a45', X(gu + gdw / 2 + 0.7), 0.55, Z(gf - 1.3), 0, 0, 0, 0.6, 1.0, 0.7);
  put(unitBox, '#2a3b30', X(gu + gdw / 2 + 0.7), 1.07, Z(gf - 1.3), 0, 0, 0, 0.66, 0.08, 0.76);
  for (const [u, v, l] of [
    [uL + 1.2, vb - 0.2, bw * 0.35],
    [gu, gf - gd - 0.2, gw * 0.9],
    [uL - 0.4, vf * 0.3, 3],
  ])
    put(lowG, '#dfe8f0', X(u), 0.18, Z(v), 0, 0, 0, l, 0.4, 0.7);
  if (srand() < 0.4) {
    const ms = ['xr', 'xg', 'xb', 'xy'];
    let n = 0;
    for (let u = rl + 0.3; u < rr; u += 0.6)
      batch(ms[n++ % 4], X(u), Z(vf)).add(
        unitBox,
        '#ffffff',
        X(u),
        h - 0.02,
        Z(vf + oh - 0.08),
        0,
        0,
        0,
        0.1,
        0.12,
        0.1
      );
    for (let u = gu - gw / 2; u <= gu + gw / 2; u += 0.6)
      batch(ms[n++ % 4], X(u), Z(gf)).add(
        unitBox,
        '#ffffff',
        X(u),
        2.78,
        Z(gf + 0.08),
        0,
        0,
        0,
        0.1,
        0.12,
        0.1
      );
  }
  addBox(X(bu), Z(0), bw / 2, d / 2, h + 2);
  addBox(X(gu), Z(gf - gd / 2), gw / 2, gd / 2, 3.2);
  if (srand() < 0.6) {
    const tail = srand() < 0.5;
    lots.push({ x: X(gu), z: Z(gf + 3.4), h: (face > 0 ? 0 : Math.PI) + (tail ? Math.PI : 0) });
  }
}

for (let i = 0; i < NB; i++)
  for (let j = 0; j < NB; j++) {
    const x0 = road(i) + RW,
      z0 = road(j) + RW,
      x1 = x0 + BLOCK,
      z1 = z0 + BLOCK,
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      kind = SPECIAL[i + ',' + j];
    flat('walk', x0, z0, x1, z0 + 4, 0.15, 4, 4);
    flat('walk', x0, z1 - 4, x1, z1, 0.15, 4, 4);
    flat('walk', x0, z0 + 4, x0 + 4, z1 - 4, 0.15, 4, 4);
    flat('walk', x1 - 4, z0 + 4, x1, z1 - 4, 0.15, 4, 4);
    flat(
      kind === 'park' ? 'snow' : 'walk',
      x0 + 4,
      z0 + 4,
      x1 - 4,
      z1 - 4,
      0.14,
      kind === 'park' ? 12 : 6,
      kind === 'park' ? 12 : 6
    );
    for (const [ax, az, w, d] of [
      [cx, z0, BLOCK, 0.3],
      [cx, z1, BLOCK, 0.3],
      [x0, cz, 0.3, BLOCK],
      [x1, cz, 0.3, BLOCK],
    ])
      put(unitBox, '#9a9da3', ax, 0.08, az, 0, 0, 0, w, 0.17, d);
    for (const t of i >= O && i < O + 6 && j >= O && j < O + 6 ? [-13, 13] : [(i + j) % 2 ? -13 : 13]) {
      streetLamp(cx + t, z0 + 0.9, 0, -1);
      streetLamp(cx - t, z1 - 0.9, 0, 1);
      streetLamp(x0 + 0.9, cz - t, -1, 0);
      streetLamp(x1 - 0.9, cz + t, 1, 0);
    }
    for (let k = 0; k < 5; k++) {
      const s = (srand() * 4) | 0,
        t = sr(-18, 18);
      const p = [
        [cx + t, z0 + 1],
        [cx + t, z1 - 1],
        [x0 + 1, cz + t],
        [x1 - 1, cz + t],
      ][s];
      if (Math.abs(Math.abs(t) - 13) > 2.5) snowPile(p[0], p[1], sr(0.4, 0.8));
    }
    {
      const t = sr(-8, 8);
      put(cylG, '#9b3a30', cx + t, 0.55, z0 + 1.1, 0, 0, 0, 0.34, 0.8, 0.34);
      put(lowG, '#b0463a', cx + t, 0.98, z0 + 1.1, 0, 0, 0, 0.22, 0.18, 0.22);
      addCircle(cx + t, z0 + 1.1, 0.25, 1.1);
      put(cylG, '#34463f', x1 - 1.1, 0.6, cz - t, 0, 0, 0, 0.6, 0.95, 0.6);
      put(lowG, '#dfe8f0', x1 - 1.1, 1.1, cz - t, 0, 0, 0, 0.33, 0.14, 0.33);
      addCircle(x1 - 1.1, cz - t, 0.35, 1.2);
    }
    if (kind === 'park') {
      places.park = { x: cx, z: cz };
      const ice = new T.Mesh(
        new T.CircleGeometry(8, 48),
        new T.MeshPhongMaterial({ color: col('#587f9a'), shininess: 120, envMap, reflectivity: 0.45 })
      );
      ice.rotation.x = -Math.PI / 2;
      ice.position.set(cx, 0.17, cz);
      ice.receiveShadow = true;
      scene.add(ice);
      const rim = new T.TorusGeometry(8.2, 0.35, 8, 64);
      put(rim, '#d7e2ec', cx, 0.2, cz, Math.PI / 2, 0, 0, 1, 1, 0.8);
      for (let k = 0; k < 46; k++) {
        const x = sr(x0 + 6, x1 - 6),
          z = sr(z0 + 6, z1 - 6);
        if (
          Math.hypot(x - cx, z - cz) > 11 &&
          Math.abs(x - cx) > 2.5 &&
          Math.hypot(x - cx - 13, z - cz - 13) > 9
        )
          tree(x, z, sr(0.8, 1.35));
      }
      bench(cx - 10, cz + 3, 1.571);
      bench(cx + 10, cz - 3, -1.571);
      bench(cx + 3, cz + 10.5, 3.14);
      for (const q of [-14, 14]) streetLamp(cx + q * 0.2, cz + q, 1, 0);
    } else if (kind === 'plaza') {
      places.plaza = { x: cx, z: cz };
      put(new T.CylinderGeometry(5, 5.4, 0.8, 32), '#8f9096', cx, 0.5, cz);
      put(new T.CylinderGeometry(4.4, 4.4, 0.2, 32), '#9cc6dc', cx, 0.92, cz);
      put(cylG, '#8f9096', cx, 2, cz, 0, 0, 0, 1.2, 2.4, 1.2);
      put(new T.CylinderGeometry(2, 1.2, 0.45, 24), '#8f9096', cx, 3.3, cz);
      put(lowG, '#d9ecf6', cx, 3.8, cz, 0, 0, 0, 1.5, 0.8, 1.5);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * 6.28;
        put(
          new T.ConeGeometry(0.14, 1.2, 6),
          '#cfe6f4',
          cx + Math.cos(a) * 1.9,
          2.65,
          cz + Math.sin(a) * 1.9,
          Math.PI,
          0,
          0
        );
      }
      addCircle(cx, cz, 5.3, 1.3);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          tree(cx + a * 12, cz + b * 12, 1.1);
          bench(cx + a * 9, cz + b * 3, a * -1.571);
        }
    } else if (kind === 'parking' || kind === 'gas' || kind === 'garage') {
      flat('lot', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.155, 14, 14);
      if (kind === 'parking') {
        places.parking = { x: cx, z: cz };
        for (let k = 0; k < 7; k++) {
          for (const q of [-9, 9])
            put(unitBox, '#c9ced6', cx - 15 + k * 5, 0.17, cz + q, 0, 0, 0, 0.14, 0.02, 6);
          if (k < 6)
            for (const q of [-9, 9])
              if (srand() < 0.65) lots.push({ x: cx - 12.5 + k * 5, z: cz + q, h: q > 0 ? 3.14159 : 0 });
        }
      }
      if (kind === 'gas') {
        const n = ++gasN;
        if (n === 1) places.gas = { x: cx, z: cz };
        else places['gas' + n] = { x: cx, z: cz };
        gasStation(cx, cz);
      }
      if (kind === 'garage') {
        places.garage = { x: cx, z: cz + 6 };
        building(cx - 12, cz - 9, 12, 18, 1, 'dark', false);
        building(cx + 12, cz - 9, 12, 18, 1, 'dark', false);
        put(rbox(12.6, 0.8, 18, 0.2), '#2f3540', cx, 6.2, cz - 9);
        put(unitBox, '#1b1f26', cx, 3, cz - 17.6, 0, 0, 0, 12, 6, 0.6);
        addBox(cx, cz - 17.6, 6, 0.3, 6);
        put(rbox(12.4, 1.1, 0.3, 0.1), '#d6a13c', cx, 6.2, cz + 0.2);
        batch('lamp', cx, cz).add(unitBox, '#ffffff', cx, 5.7, cz - 3, 0, 0, 0, 6, 0.08, 0.5);
        glowAt(cx, 5.4, cz - 3, 6, 0xffe2a8);
      }
    } else if (kind === 'police' || kind === 'hospital') {
      const police = kind === 'police';
      places[kind] = { x: cx, z: z1 - 8 };
      building(cx, cz - 6, 30, 20, police ? 2 : 3, police ? 'stone' : 'grey', false);
      const c = police ? '#274b7a' : '#a8342c';
      put(rbox(14, 1.8, 0.4, 0.1), c, cx, 6, cz + 4.3);
      if (!police) {
        put(unitBox, '#f2f4f6', cx, 6, cz + 4.55, 0, 0, 0, 0.4, 1.3, 0.1);
        put(unitBox, '#f2f4f6', cx, 6, cz + 4.55, 0, 0, 0, 1.3, 0.4, 0.1);
      } else
        for (let k = -2; k <= 2; k++)
          put(new T.OctahedronGeometry(0.4), '#e8d08a', cx + k * 1.6, 6, cz + 4.55, 0, 0, 0, 1, 1, 0.3);
      put(rbox(5, 3.4, 0.2, 0.08), '#1c2733', cx, 1.85, cz + 4.15);
      put(rbox(7, 0.3, 2, 0.1), c, cx, 3.8, cz + 5);
      glowAt(cx, 3.4, cz + 5.4, 4, police ? 0x5f8fff : 0xff7a66);
    } else if (kind === 'rink') {
      places.rink = { x: cx, z: cz };
      flat('snow', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.15, 12, 12);
      const ice = new T.Mesh(
        new T.PlaneGeometry(30, 18).rotateX(-Math.PI / 2),
        new T.MeshPhongMaterial({ color: col('#8fbfd8'), shininess: 140, envMap, reflectivity: 0.35 })
      );
      ice.position.set(cx, 0.17, cz);
      ice.receiveShadow = true;
      scene.add(ice);
      for (const q of [-1, 1]) {
        put(rbox(31, 0.8, 0.35, 0.12), '#e9edf1', cx, 0.5, cz + q * 9.4);
        addBox(cx, cz + q * 9.4, 15.5, 0.2, 0.9);
        put(rbox(0.35, 0.8, 7, 0.12), '#e9edf1', cx + q * 15.4, 0.5, cz + 5.6);
        put(rbox(0.35, 0.8, 7, 0.12), '#e9edf1', cx + q * 15.4, 0.5, cz - 5.6);
        put(unitBox, '#b3362e', cx + q * 12, 1, cz, 0, 0, 0, 0.12, 1.2, 2.4);
        for (const w of [-14, 0, 14]) streetLamp(cx + w, cz + q * 14, 0, -q);
      }
      put(unitBox, '#b3362e', cx, 0.19, cz, 0, 0, 0, 0.3, 0.01, 18);
      bench(cx - 6, cz + 12, 3.14);
      bench(cx + 6, cz + 12, 3.14);
    } else if (kind === 'stadium') {
      places.stadium = { x: cx, z: cz };
      flat('snow', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.15, 12, 12);
      for (const q of [-1, 1]) {
        for (let r = 0; r < 4; r++) {
          put(
            unitBox,
            r % 2 ? '#7a8089' : '#8b929b',
            cx,
            0.55 + r * 0.8,
            cz + q * (12 + r * 1.7),
            0,
            0,
            0,
            36,
            0.9,
            1.7
          );
          put(
            rbox(34, 0.16, 0.7, 0.07),
            spick(['#2f5a8f', '#8f2f35']),
            cx,
            1.1 + r * 0.8,
            cz + q * (12 + r * 1.7)
          );
        }
        addBox(cx, cz + q * 14.6, 18, 3.5, 4);
        for (const a of [-1, 1]) {
          const px = cx + a * 20,
            pz = cz + q * 18;
          put(cylG, '#30353d', px, 7, pz, 0, 0, 0, 0.4, 14, 0.4);
          put(rbox(3, 1.4, 0.5, 0.15), '#20242b', px, 14, pz);
          batch('lamp', cx, cz).add(unitBox, '#ffffff', px, 14, pz - q * 0.3, 0, 0, 0, 2.6, 1, 0.1);
          glowAt(px, 14, pz - q * 0.5, 9, 0xeaf2ff);
          addCircle(px, pz, 0.3, 14);
        }
      }
      for (const a of [-1, 1]) {
        for (const b of [-1, 1])
          put(cylG, '#e9edf1', cx + a * 17, 1.4, cz + b * 3.6, 0, 0, 0, 0.16, 2.5, 0.16);
        put(unitBox, '#e9edf1', cx + a * 17, 2.65, cz, 0, 0, 0, 0.16, 0.16, 7.3);
      }
      put(new T.TorusGeometry(5, 0.08, 4, 48), '#e9edf1', cx, 0.18, cz, Math.PI / 2, 0, 0);
    } else if (kind === 'lake') {
      places.lake ||= { x: cx, z: cz };
      flat('snow', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.145, 12, 12);
      const ice = new T.Mesh(
        new T.CircleGeometry(17, 40),
        new T.MeshPhongMaterial({ color: col('#4d7a98'), shininess: 140, envMap, reflectivity: 0.45 })
      );
      ice.rotation.x = -Math.PI / 2;
      ice.position.set(cx, 0.17, cz);
      ice.receiveShadow = true;
      scene.add(ice);
      put(new T.TorusGeometry(17.2, 0.5, 6, 64), '#dbe5ef', cx, 0.18, cz, Math.PI / 2, 0, 0, 1, 1, 0.6);
      put(unitBox, '#6b4a34', cx + 13, 0.45, cz + 5, 0, 0, 0, 9, 0.25, 2.4);
      for (let q = 0; q < 4; q++)
        for (const a of [-1, 1])
          put(cylG, '#4a3323', cx + 9 + q * 2.6, 0.3, cz + 5 + a * 1.1, 0, 0, 0, 0.25, 0.6, 0.25);
      for (let k = 0; k < 26; k++) {
        const a = srand() * 6.283,
          r = sr(19.5, 23);
        tree(
          clamp(cx + Math.cos(a) * r, x0 + 5, x1 - 5),
          clamp(cz + Math.sin(a) * r, z0 + 5, z1 - 5),
          sr(0.8, 1.3)
        );
      }
    } else if (kind === 'yard') {
      places.yard = { x: cx, z: cz };
      flat('lot', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.155, 14, 14);
      for (const b of [-14, -6, 6, 14])
        for (const a of [-12, 0, 12]) {
          if (a === 0 && Math.abs(b) < 8) continue;
          const n = 1 + ((srand() * 3) | 0);
          for (let q = 0; q < n; q++) container(cx + a, cz + b, q * 2.62, true);
          addBox(cx + a, cz + b, 3.2, 1.3, n * 2.62);
        }
      put(unitBox, '#d6a13c', cx - 2, 9, cz, 0, 0, 0, 1.1, 18, 1.1);
      put(unitBox, '#d6a13c', cx + 6, 17.6, cz, 0, 0, 0, 24, 0.8, 0.8);
      put(unitBox, '#23262c', cx - 7, 17.6, cz, 0, 0, 0, 3, 1.8, 1.8);
      put(cylG, '#1c1e22', cx + 13, 13, cz, 0, 0, 0, 0.08, 9, 0.08);
      addBox(cx - 2, cz, 0.6, 0.6, 18);
      glowAt(cx + 18, 17.6, cz, 2.5, 0xff3b30);
    } else if (kind === 'market') {
      places.market = { x: cx, z: cz };
      for (const a of [-12, -4, 4, 12])
        for (const b of [-9, 9]) {
          const c = spick(['#a8342c', '#2e6a78', '#b07b2c', '#476b4a']);
          put(rbox(4.4, 1, 2.2, 0.15), '#6b4a34', cx + a, 0.65, cz + b);
          put(gable(5, 1, 3.4), c, cx + a, 2.9, cz + b);
          for (const q of [-2.2, 2.2])
            put(cylG, '#4a3323', cx + a + q, 1.55, cz + b, 0, 0, 0, 0.16, 2.8, 0.16);
          for (let n = 0; n < 6; n++)
            put(
              lowG,
              spick(['#c9542f', '#d9a82f', '#6f9a3f', '#8f3b52']),
              cx + a - 1.6 + n * 0.65,
              1.28,
              cz + b,
              0,
              0,
              0,
              0.28,
              0.24,
              0.5
            );
          addBox(cx + a, cz + b, 2.2, 1.1, 2);
          glowAt(cx + a, 2.4, cz + b, 2.4, 0xffc473);
        }
      for (const a of [-1, 1]) {
        streetLamp(cx + a * 18, cz, a, 0);
        tree(cx + a * 18, cz + 16, 1);
      }
    } else if (districtOf(i, j) === 'suburb') {
      flat('snow', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.145, 12, 12);
      for (const b of [-1, 1])
        for (const a of [-1, 1]) house(cx + a * 12.4, cz + b * 10.8, b, -a, cz + b * 24);
      fence(x0 + 4.6, cz - 6, x0 + 4.6, cz + 6);
      fence(x1 - 4.6, cz - 6, x1 - 4.6, cz + 6);
      fence(cx - 16, cz, cx - 9, cz);
      fence(cx + 9, cz, cx + 16, cz);
      for (let k = 0; k < 5; k++) tree(cx + sr(-20, 20), cz + sr(-2.5, 2.5), sr(0.6, 0.95));
      if (srand() < 0.5) {
        const sx = cx + sr(-3, 3),
          sz = cz + sr(-2, 2);
        for (const [y, r] of [
          [0.55, 0.55],
          [1.28, 0.38],
          [1.8, 0.26],
        ])
          put(sphereG, '#eef4fa', sx, y, sz, 0, 0, 0, r, r, r);
        put(new T.ConeGeometry(0.06, 0.3, 6), '#d9702a', sx, 1.8, sz + 0.34, Math.PI / 2, 0, 0);
        put(cylG, '#1c1e22', sx, 2.1, sz, 0, 0, 0, 0.34, 0.3, 0.34);
        addCircle(sx, sz, 0.5, 2);
      }
    } else if (districtOf(i, j) === 'docks') {
      flat('lot', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.152, 14, 14);
      const v = srand();
      if (v < 0.4) {
        warehouse(cx, cz - 9.5, 32, 15, sr(6, 9));
        for (let k = 0; k < 4; k++) {
          const a = -13 + k * 8.7,
            n = 1 + ((srand() * 2) | 0);
          for (let q = 0; q < n; q++) container(cx + a, cz + 11, q * 2.62, false);
          addBox(cx + a, cz + 11, 1.3, 3.2, n * 2.62);
        }
      } else if (v < 0.7) {
        for (const b of [-1, 1]) warehouse(cx, cz + b * 11, 32, 13, sr(5.5, 8));
        for (let k = 0; k < 8; k++) {
          const x = cx + sr(-17, 17),
            z = cz + sr(-2.5, 2.5);
          put(cylG, spick(['#2e5c78', '#8f3b32', '#6d6f77']), x, 0.7, z, 0, 0, 0, 0.8, 1.1, 0.8);
          addCircle(x, z, 0.42, 1.3);
        }
      } else {
        for (const a of [-1, 1]) {
          const px = cx + a * 10,
            r = sr(5, 6.5),
            h = sr(7, 11);
          put(new T.CylinderGeometry(r, r, h, 24), '#b9c0c8', px, h / 2, cz - 7);
          put(
            new T.SphereGeometry(r, 24, 8, 0, 6.283, 0, 1.5708),
            '#dfe8f0',
            px,
            h,
            cz - 7,
            0,
            0,
            0,
            1,
            0.32,
            1
          );
          put(new T.TorusGeometry(r + 0.05, 0.14, 5, 32), '#8f3b32', px, h * 0.6, cz - 7, Math.PI / 2, 0, 0);
          addCircle(px, cz - 7, r, h + 1);
        }
        const sx = cx + sr(-8, 8);
        put(new T.CylinderGeometry(1, 1.5, 26, 16), '#8a5a4a', sx, 13, cz + 11);
        for (const y of [22, 25])
          put(new T.TorusGeometry(1.12, 0.16, 6, 20), '#e3ebf3', sx, y, cz + 11, Math.PI / 2, 0, 0);
        addCircle(sx, cz + 11, 1.5, 26);
        batch('beacon', cx, cz).add(lowG, '#ffffff', sx, 26.3, cz + 11, 0, 0, 0, 0.3, 0.3, 0.3);
        smokeStacks.push({ x: sx, y: 26.5, z: cz + 11 });
        warehouse(cx - 13, cz + 11, 12, 12, 5);
      }
    } else if (districtOf(i, j) === 'woods') {
      flat('snow', x0 + 4, z0 + 4, x1 - 4, z1 - 4, 0.145, 12, 12);
      const cabin = srand() < 0.4;
      if (cabin) {
        const hx = cx + sr(-8, 8),
          hz = cz + sr(-8, 8);
        for (let r = 0; r < 7; r++) {
          for (const q of [-1, 1])
            put(
              cylG,
              r % 2 ? '#6b4730' : '#5d3d29',
              hx,
              0.4 + r * 0.42,
              hz + q * 3,
              0,
              0,
              1.5708,
              0.46,
              9.2,
              0.46
            );
          for (const q of [-1, 1])
            put(
              cylG,
              r % 2 ? '#5d3d29' : '#6b4730',
              hx + q * 4.2,
              0.6 + r * 0.42,
              hz,
              1.5708,
              0,
              0,
              0.46,
              6.4,
              0.46
            );
        }
        put(gable(10, 2.4, 7.6), '#3d2f2a', hx, 3.2, hz);
        put(gable(9.6, 0.8, 4.4), '#e3ebf3', hx, 4.9, hz);
        put(unitBox, '#2b1d14', hx - 1.5, 1.4, hz + 3.25, 0, 0, 0, 1.2, 2.2, 0.12);
        batch('lamp', cx, cz).add(unitBox, '#ffffff', hx + 1.7, 1.7, hz + 3.28, 0, 0, 0, 1.3, 1, 0.06);
        addBox(hx, hz, 4.5, 3.3, 5);
        const fx_ = hx,
          fz_ = hz + 7;
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * 6.283;
          put(
            lowG,
            '#6d7077',
            fx_ + Math.cos(a) * 0.8,
            0.25,
            fz_ + Math.sin(a) * 0.8,
            0,
            0,
            0,
            0.24,
            0.2,
            0.24
          );
        }
        glowAt(fx_, 0.7, fz_, 5, 0xff8a2a);
        smokeStacks.push({ x: fx_, y: 0.6, z: fz_, fire: true });
      }
      for (let k = 0; k < (touchDev ? 15 : 24); k++) {
        const x = sr(x0 + 5.5, x1 - 5.5),
          z = sr(z0 + 5.5, z1 - 5.5);
        if (cabin && Math.hypot(x - cx, z - cz) < 17) continue;
        tree(x, z, sr(0.85, 1.6));
      }
      for (let k = 0; k < 4; k++) {
        const x = sr(x0 + 7, x1 - 7),
          z = sr(z0 + 7, z1 - 7),
          r = sr(0.6, 1.4);
        if (!inBox(x, 0.5, z, 1.5)) {
          put(lowG, '#6d7680', x, r * 0.35, z, 0, srand() * 6, 0, r, r * 0.7, r * 0.85);
          put(lowG, '#e3ebf3', x, r * 0.72, z, 0, 0, 0, r * 0.7, r * 0.28, r * 0.62);
          addCircle(x, z, r * 0.9, r);
        }
      }
    } else if (districtOf(i, j) === 'old') {
      const layout = srand(),
        styles = ['brick', 'dark', 'brick', 'stone'];
      if (layout < 0.55) {
        for (const b of [-1, 1])
          for (const a of [-1, 0, 1])
            building(
              cx + a * 12.6,
              cz + b * 12,
              11.4,
              sr(10, 12),
              1 + ((srand() * 3) | 0),
              spick(styles),
              a === 0 || srand() < 0.35
            );
        for (let k = -1; k <= 1; k++) tree(cx + k * 10, cz, 0.65);
      } else {
        building(cx, cz - 11, 34, 12, 2 + ((srand() * 2) | 0), spick(styles), true);
        flat('snow', x0 + 4, cz + 1, x1 - 4, z1 - 4, 0.145, 12, 12);
        for (const a of [-1, 1]) house(cx + a * 12.2, cz + 10.8, 1, -a, cz + 24);
        bench(cx, cz + 8, 0);
        tree(cx, cz + 15, 0.9);
      }
    } else {
      const dist = districtOf(i, j),
        styles =
          dist === 'down'
            ? ['glass', 'glass2', 'grey', 'glass']
            : dist === 'mid'
              ? ['brick', 'stone', 'teal', 'grey', 'dark']
              : ['brick', 'dark', 'stone', 'teal'];
      const fl = () =>
        dist === 'down'
          ? Math.round(sr(7, 15))
          : dist === 'mid'
            ? Math.round(sr(3, 7))
            : Math.round(sr(2, 4));
      const layout = srand();
      if (dist === 'down' && layout < 0.35)
        (building(cx, cz, 24, 24, fl() + 3, spick(styles), true),
          [
            [-1, -1],
            [1, 1],
            [-1, 1],
            [1, -1],
          ].forEach(([a, b]) => tree(cx + a * 16, cz + b * 16, 0.75)));
      else if (layout < 0.7)
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            building(
              cx + a * 10,
              cz + b * 10,
              sr(14, 16.5),
              sr(14, 16.5),
              fl(),
              spick(styles),
              srand() < 0.65
            );
      else {
        for (const b of [-1, 1]) {
          building(cx, cz + b * 11, sr(32, 36), 13, fl(), spick(styles), true);
        }
        for (let k = 0; k < 4; k++) tree(cx - 12 + k * 8, cz, 0.7);
      }
    }
  }
for (let i = 0; i <= NB; i++)
  for (let j = 0; j <= NB; j++) {
    const x = road(i),
      z = road(j);
    flat('cross', x - RW, z - RW, x + RW, z + RW, 0.012, 14, 14);
    if (j < NB) flat('road', x - RW, z + RW, x + RW, z + P - RW, 0.01, 14, 14);
    if (i < NB) {
      const g = new T.PlaneGeometry(BLOCK, 14),
        uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        const u = uv.getX(k),
          v = uv.getY(k);
        uv.setXY(k, v, (u * BLOCK) / 14);
      }
      g.rotateX(-Math.PI / 2);
      batch('road', x + P / 2, z).add(g, '#ffffff', x + P / 2, 0.01, z);
    }
  }
{
  const R = SPAN + 420,
    g = new T.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2),
    uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * R) / 7, (uv.getY(k) * R) / 7);
  const o = new T.Mesh(g, M.snow);
  o.position.y = -0.02;
  o.receiveShadow = true;
  scene.add(o);
}
const lightMats = {};
for (const a of ['x', 'z'])
  for (const c of ['r', 'y', 'g']) lightMats[a + c] = new T.MeshBasicMaterial({ color: 0x222222 });
for (let i = 1; i < NB; i++)
  for (let j = 1; j < NB; j++) {
    const x = road(i),
      z = road(j);
    for (const [a, b, ax] of [
      [1, 1, 'z'],
      [-1, -1, 'z'],
      [1, -1, 'x'],
      [-1, 1, 'x'],
    ]) {
      const px = x + a * (RW + 0.5),
        pz = z + b * (RW + 0.5);
      put(cylG, '#252a31', px, 2.4, pz, 0, 0, 0, 0.2, 4.8, 0.2);
      put(rbox(0.5, 1.35, 0.5, 0.1), '#1a1d22', px, 5.2, pz);
      addCircle(px, pz, 0.16, 5);
      ['r', 'y', 'g'].forEach((c, k) => {
        for (const s of [-1, 1])
          batch('L' + ax + c, px, pz).add(
            lowG,
            '#ffffff',
            px + (ax === 'x' ? s * 0.27 : 0),
            5.62 - k * 0.42,
            pz + (ax === 'z' ? s * 0.27 : 0),
            0,
            0,
            0,
            ax === 'x' ? 0.07 : 0.14,
            0.14,
            ax === 'z' ? 0.07 : 0.14
          );
      });
    }
  }
for (let k = 0; k < (touchDev ? 500 : 900); k++) {
  const side = k % 4,
    t = sr(-SPAN - 60, SPAN + 60),
    d = SPAN + sr(6, 70),
    x = side < 2 ? t : side === 2 ? -d : d,
    z = side < 2 ? (side === 0 ? -d : d) : t;
  tree(x, z, sr(1, 2.1), false);
}
for (let k = -SPAN; k <= SPAN; k += 6.5)
  for (const [x, z] of [
    [k, -SPAN - 2.5],
    [k, SPAN + 2.5],
    [-SPAN - 2.5, k],
    [SPAN + 2.5, k],
  ])
    snowPile(x, z, sr(1.3, 2));
const mtnMat = new T.MeshLambertMaterial({ vertexColors: true, fog: false });
hazeMats.push(mtnMat);
for (let i = 0; i < 48; i++) {
  const a = (i / 48) * 6.283 + sr(-0.04, 0.04),
    h = sr(120, 250),
    rad = h * sr(0.8, 1.0),
    r = SPAN + rad * 1.2 + 90,
    g = new T.ConeGeometry(rad, h, 48, 20),
    p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v),
      y = p.getY(v),
      z = p.getZ(v),
      an = Math.atan2(z, x),
      ridge = 1 - Math.abs(noise(an * 7 + i * 3, y * 0.03) * 2 - 1),
      j = 1 + (noise(an * 5 + i, y * 0.07) - 0.5) * 0.5 + (ridge - 0.55) * 0.3;
    p.setXYZ(v, x * j, y + (noise(x * 0.08 + i, z * 0.08) - 0.5) * 10 * (0.5 - y / h), z * j);
  }
  g.computeVertexNormals();
  const rc = col('#465268'),
    sc = col('#c9d6e5'),
    m = merger();
  m.add(g, (x, y, z) =>
    rc.clone().lerp(sc, smooth(-0.15, 0.2, y / h + (noise(x * 0.1, z * 0.1 + y * 0.05) - 0.5) * 0.6))
  );
  mesh(m.build(), mtnMat, scene, Math.cos(a) * r, h / 2 - 12, Math.sin(a) * r, false).receiveShadow = false;
}
M.lamp = lampMat;
M.beacon = new T.MeshBasicMaterial({ color: 0xff4438 });
for (const k in lightMats) M['L' + k] = lightMats[k];
const culled = [],
  cullable = (o, sphere) => culled.push({ o, x: sphere.center.x, z: sphere.center.z, r: sphere.radius });
for (const b of batches.values()) {
  const flatM = ['road', 'cross', 'walk', 'snow', 'drive', 'lot'].includes(b.m),
    o = new T.Mesh(b.g.build(), M[b.m]);
  cullable(o, o.geometry.boundingSphere);
  o.castShadow = !flatM && b.m[0] !== 'L' && b.m[0] !== 'x' && b.m !== 'lamp';
  o.receiveShadow = true;
  o.matrixAutoUpdate = false;
  scene.add(o);
}
batches.clear();
{
  const g = pineGeo(),
    cells = {};
  for (const t of treeList) (cells[Math.floor(t.x / 110) + ',' + Math.floor(t.z / 110)] ||= []).push(t);
  for (const k in cells) {
    const l = cells[k],
      [i, j] = k.split(',').map(Number),
      gg = new T.BufferGeometry();
    for (const a in g.attributes) gg.setAttribute(a, g.attributes[a]);
    gg.boundingSphere = new T.Sphere(V((i + 0.5) * 110, 6, (j + 0.5) * 110), 95);
    const m = new T.InstancedMesh(gg, vMat, l.length);
    l.forEach((t, n) => {
      dummy.position.set(t.x, -0.1, t.z);
      dummy.rotation.set(0, t.r, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      m.setMatrixAt(n, dummy.matrix);
    });
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    cullable(m, gg.boundingSphere);
  }
}
{
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(glowP, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(glowC, 3));
  g.setAttribute('s', new T.Float32BufferAttribute(glowS, 1));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    uniforms: { o: { value: 1 }, scale: { value: 600 } },
    vertexShader:
      'attribute float s;uniform float scale;varying vec3 c;varying float a;void main(){c=color;vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;gl_PointSize=min(s*scale*.8/d,110.);a=smoothstep(3.,12.,d)*(1.-smoothstep(150.,300.,d));gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'uniform float o;varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;float f=max(0.,1.-r);gl_FragColor=vec4(c,(f*f*.55+smoothstep(.22,0.,r)*.35)*o*a);}',
  });
  const pts = new T.Points(g, m);
  pts.frustumCulled = false;
  scene.add(pts);
  glowMats.push([m, 1]);
  var glowMat = m;
}
{
  const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    m = new T.MeshBasicMaterial({
      map: puffTex,
      color: 0xffa85a,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: T.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
    im = new T.InstancedMesh(g, m, pools.length);
  pools.forEach(([x, z], i) => {
    dummy.position.set(x, 0.18, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(10, 1, 10);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  });
  im.frustumCulled = false;
  scene.add(im);
  glowMats.push([m, 0.38]);
}
const VIEW = touchDev ? 250 : 345;
function cullCity(p) {
  for (const c of culled) c.o.visible = Math.hypot(c.x - p.x, c.z - p.z) - c.r < VIEW;
}
