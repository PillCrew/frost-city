const lathe = (list, seg = 18) =>
  new T.LatheGeometry(
    list.map(p => new T.Vector2(p[0], p[1])),
    seg
  );
const shade = (h, k) => '#' + new T.Color(h).multiplyScalar(k).getHexString();
const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, skinning: true });
const BN = {
  hips: 0,
  torso: 1,
  head: 2,
  a0: 3,
  a1: 4,
  e0: 5,
  e1: 6,
  h0: 7,
  h1: 8,
  l0: 9,
  l1: 10,
  k0: 11,
  k1: 12,
  f0: 13,
  f1: 14,
  g0: 15,
  g1: 16,
  q0: 17,
  q1: 18,
};
function skinBuilder() {
  const P = [],
    C = [],
    SI = [],
    SW = [],
    I = [];
  const vert = (x, y, z, c, w) => {
    P.push(x, y, z);
    C.push(c.r, c.g, c.b);
    SI.push(w[0], w[2] ?? 0, 0, 0);
    SW.push(w[1], w[3] ?? 0, 0, 0);
    return P.length / 3 - 1;
  };
  return {
    vert,
    I,
    loft(rings, seg = 16) {
      if (LODLO) seg = Math.max(8, Math.round(seg * 0.6));
      let prev = null;
      for (const R of rings) {
        const cur = [],
          n = R.n || 2,
          fn = typeof R.c === 'function',
          base = fn ? null : col(R.c);
        for (let s = 0; s < seg; s++) {
          let a = (s / seg) * Math.PI * 2;
          if (a > Math.PI) a -= Math.PI * 2;
          const sa = Math.sin(a),
            ca = Math.cos(a),
            ex = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n),
            ez = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n);
          cur.push(vert((R.x || 0) + ex * R.rx, R.y, (R.z || 0) + ez * R.rz, fn ? col(R.c(a)) : base, R.w));
        }
        if (prev)
          for (let s = 0; s < seg; s++) {
            const t = (s + 1) % seg;
            I.push(prev[s], prev[t], cur[s], prev[t], cur[t], cur[s]);
          }
        prev = cur;
      }
    },
    add(geo, hex, bone, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      const g = geo.clone();
      g.applyMatrix4(dummy.matrix);
      const p = g.attributes.position,
        c = col(hex),
        base = P.length / 3,
        flip = sx * sy * sz < 0;
      for (let i = 0; i < p.count; i++) vert(p.getX(i), p.getY(i), p.getZ(i), c, [bone, 1]);
      const ix = g.index ? g.index.array : null,
        n = ix ? ix.length : p.count;
      for (let i = 0; i < n; i += 3) {
        const a = base + (ix ? ix[i] : i),
          b = base + (ix ? ix[i + 1] : i + 1),
          d = base + (ix ? ix[i + 2] : i + 2);
        flip ? I.push(a, d, b) : I.push(a, b, d);
      }
      g.dispose();
    },
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4));
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4));
      g.setIndex(I);
      g.computeVertexNormals();
      g.boundingSphere = new T.Sphere(V(0, 0.95, 0), 1.7);
      return g;
    },
  };
}

const HC = { y: 1.69, z: 0.006, rx: 0.087, ry: 0.117, rz: 0.104 };
const bell = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy));
function headPoint(dx, dy, dz, off = 0) {
  let x = dx * HC.rx,
    y = dy * HC.ry,
    z = dz * HC.rz;
  const low = smooth(0, 1, clamp((-dy - 0.1) / 0.8, 0, 1));
  x *= (1 - 0.17 * low) * (1 + 0.2 * bell(0, dy + 0.7, 1, 0.2));
  if (dy < -0.8) y *= 1 - 0.45 * (-0.8 - dy);
  if (dz > 0) z *= 1 - 0.05 * low;
  else {
    z *= 1 - 0.3 * low;
    y *= 1 - 0.12 * low;
  }
  if (dz < 0 && dy > -0.2) {
    z *= 1.07;
  }
  let push = 0;
  if (dz > 0) {
    const f = smooth(0, 0.5, dz);
    push +=
      f *
      (0.006 * bell(dx, dy + 0.78, 0.34, 0.16) -
        0.014 * (bell(dx - 0.4, dy - 0.08, 0.17, 0.11) + bell(dx + 0.4, dy - 0.08, 0.17, 0.11)) +
        0.006 * bell(0, dy - 0.24, 1, 0.085) * (Math.abs(dx) < 0.75 ? 1 : 0) +
        0.021 *
          bell(dx, dy + (dy > -0.17 ? 0.17 : 0.17), dy > -0.17 ? 0.085 : 0.14, dy > -0.17 ? 0.23 : 0.075) +
        0.004 * (bell(dx - 0.62, dy + 0.16, 0.2, 0.15) + bell(dx + 0.62, dy + 0.16, 0.2, 0.15)) +
        0.0045 * bell(dx, dy + 0.4, 0.22, 0.035) +
        0.004 * bell(dx, dy + 0.5, 0.19, 0.035) -
        0.0035 * bell(dx, dy + 0.45, 0.3, 0.012));
  }
  const k = push + off;
  return V(x + dx * k, HC.y + y + dy * k, HC.z + z + dz * k);
}
function headShell(S, cols, rows, colorAt, offAt) {
  const ids = [],
    mask = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows,
      th = Math.PI * (1 - v),
      dy = Math.cos(th),
      sr_ = Math.sin(th),
      row = [],
      mr = [];
    for (let c = 0; c < cols; c++) {
      let ph = (c / cols) * Math.PI * 2;
      if (ph > Math.PI) ph -= Math.PI * 2;
      const a = ph - 0.38 * Math.sin(ph),
        dx = sr_ * Math.sin(a),
        dz = sr_ * Math.cos(a),
        o = offAt ? offAt(dx, dy, dz) : 0;
      if (o === null) {
        row.push(-1);
        mr.push(null);
        continue;
      }
      const p = headPoint(dx, dy, dz, o);
      row.push(S.vert(p.x, p.y, p.z, col(colorAt(dx, dy, dz)), [BN.head, 1]));
      mr.push(o);
    }
    ids.push(row);
    mask.push(mr);
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const d = (c + 1) % cols,
        q = [ids[r][c], ids[r][d], ids[r + 1][c], ids[r + 1][d]],
        m = [mask[r][c], mask[r][d], mask[r + 1][c], mask[r + 1][d]];
      if (offAt && !m.some(v => v > 0)) continue;
      S.I.push(q[0], q[1], q[2], q[1], q[3], q[2]);
    }
}
let LODLO = false;
const cover = (S, color, cover_, thick, cols = LODLO ? 30 : 68, rows = LODLO ? 22 : 50, ramp = 0.12) =>
  headShell(S, cols, rows, typeof color === 'function' ? color : () => color, (dx, dy, dz) => {
    const m = cover_(dx, dy, dz);
    return m > 0 ? Math.max(m * 0.03, thick * smooth(0, ramp, m)) : Math.max(-0.006, m * 0.03);
  });
const pp_ballG = new T.SphereGeometry(1, 10, 8),
  pp_earG = new T.TorusGeometry(1, 0.42, 6, 14),
  pp_ringG = new T.TorusGeometry(1, 0.2, 8, 24),
  pp_capG = new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  pp_boxG = new T.BoxGeometry(1, 1, 1),
  pp_visorG = (() => {
    const g = new T.CylinderGeometry(1, 1, 1, 20, 1, false, -Math.PI / 2, Math.PI);
    return g;
  })();
function buildHead(S, L) {
  const skin = L.skin,
    H = L.hair,
    stub = L.beard ? shade(H, 0.85) : null,
    mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString();
  const lip = mix(skin, L.f ? '#8f3a3a' : '#7a3835', L.f ? 0.5 : 0.4),
    shadow = shade(skin, 0.9),
    cheek = mix(skin, '#b8524a', 0.08),
    shaven = mix(skin, H, 0.2),
    beardC = stub && mix(skin, stub, 0.82);
  headShell(S, LODLO ? 26 : 52, LODLO ? 20 : 42, (x, y, z) => {
    if (z > 0.55) {
      if (Math.abs(x) < 0.2 && Math.abs(y + 0.44) < 0.012) return mix(skin, '#6b2d2a', 0.35);
      if (bell(Math.abs(x) - 0.4, y - 0.08, 0.17, 0.1) > 0.62) return shadow;
    }
    const jaw = y < -0.3 && z > -0.1;
    if (jaw && beardC && !(Math.abs(x) < 0.27 && y > -0.56 && y < -0.36)) return beardC;
    if (beardC && y < -0.28 && y > -0.37 && Math.abs(x) < 0.3 && z > 0.6) return beardC;
    if (jaw && !L.f && !beardC) return mix(skin, shaven, 0.45);
    if (z > 0.5 && bell(Math.abs(x) - 0.55, y + 0.2, 0.22, 0.14) > 0.5) return cheek;
    return skin;
  });
  if (!LODLO) {
    const u = headPoint(0, -0.405, 1, 0.0015),
      w = headPoint(0, -0.476, 1, 0.0015);
    S.add(pp_ballG, shade(lip, 0.9), BN.head, 0, u.y, u.z - 0.0012, 0.12, 0, 0, 0.0178, 0.0038, 0.0046);
    S.add(pp_ballG, lip, BN.head, 0, w.y, w.z - 0.0008, -0.1, 0, 0, 0.0162, 0.0049, 0.0054);
    const n0 = headPoint(0, -0.205, 1, 0.0035);
    S.add(pp_ballG, skin, BN.head, 0, n0.y, n0.z, 0, 0, 0, 0.0105, 0.0085, 0.0095);
  }
  if (!LODLO)
    for (const s of [-1, 1]) {
      const e = headPoint(s * 0.385, 0.075, 0.92, -0.0015);
      S.add(pp_ballG, '#e9e5df', BN.head, e.x, e.y, e.z - 0.002, 0, s * 0.2, 0, 0.0145, 0.0082, 0.0075);
      S.add(
        pp_ballG,
        L.eyes || '#3a2a1e',
        BN.head,
        e.x - s * 0.001,
        e.y,
        e.z + 0.0048,
        0,
        s * 0.2,
        0,
        0.0062,
        0.0068,
        0.0028
      );
      S.add(
        pp_ballG,
        '#0b0908',
        BN.head,
        e.x - s * 0.001,
        e.y,
        e.z + 0.0072,
        0,
        s * 0.2,
        0,
        0.0028,
        0.0031,
        0.0012
      );
      S.add(
        pp_ballG,
        skin,
        BN.head,
        e.x,
        e.y + 0.0088,
        e.z + 0.0004,
        0.15,
        s * 0.2,
        0,
        0.0158,
        0.0044,
        0.0086
      );
      S.add(
        pp_boxG,
        shade(skin, 0.8),
        BN.head,
        e.x,
        e.y + 0.0058,
        e.z + 0.0036,
        0.25,
        s * 0.22,
        -s * 0.04,
        0.028,
        0.0016,
        0.004
      );
      const b = headPoint(s * 0.4, 0.285, 0.87, 0.002);
      S.add(
        pp_boxG,
        '#' + new T.Color(H).lerp(new T.Color(skin), 0.1).getHexString(),
        BN.head,
        b.x,
        b.y,
        b.z - 0.0008,
        -0.2,
        s * 0.36,
        s * (L.f ? 0.12 : 0.04),
        0.033,
        L.f ? 0.0033 : 0.0048,
        0.005
      );
      const ear = headPoint(s * 0.99, -0.02, -0.08, 0.002);
      S.add(pp_earG, skin, BN.head, ear.x, ear.y, ear.z, 0, s * 1.25, s * -0.12, 0.011, 0.019, 0.012);
      S.add(
        pp_ballG,
        shadow,
        BN.head,
        ear.x - s * 0.003,
        ear.y - 0.003,
        ear.z,
        0,
        s * 0.3,
        0,
        0.006,
        0.012,
        0.009
      );
      const n = headPoint(s * 0.085, -0.235, 0.97, 0.004);
      S.add(
        pp_ballG,
        shade(skin, 0.97),
        BN.head,
        n.x,
        n.y + 0.002,
        n.z - 0.003,
        0,
        0,
        0,
        0.0088,
        0.0068,
        0.0082
      );
      S.add(
        pp_ballG,
        shade(skin, 0.55),
        BN.head,
        n.x,
        n.y - 0.0042,
        n.z - 0.0005,
        0,
        0,
        0,
        0.0028,
        0.0014,
        0.0034
      );
    }
  if (L.glasses && !LODLO) {
    for (const s of [-1, 1]) {
      const e = headPoint(s * 0.39, 0.07, 0.92, 0.012);
      S.add(pp_boxG, '#101216', BN.head, e.x, e.y, e.z, 0, s * 0.24, 0, 0.037, 0.022, 0.004);
      S.add(
        pp_boxG,
        '#181a1f',
        BN.head,
        s * 0.075,
        e.y + 0.005,
        e.z - 0.045,
        0,
        s * 0.12,
        0,
        0.004,
        0.004,
        0.095
      );
    }
    const m = headPoint(0, 0.09, 1, 0.012);
    S.add(pp_boxG, '#181a1f', BN.head, 0, m.y, m.z - 0.004, 0, 0, 0, 0.018, 0.004, 0.004);
  }
  const hat = L.police ? 'police' : L.hat,
    style = ((st, h) => (st === 'afro' && h && h !== 'none' ? 'short' : st))(
      L.style || (L.long ? 'long' : 'short'),
      L.police ? 'police' : L.hat
    );
  const edge = (x, z) =>
    hat === 'beanie'
      ? (z > 0 ? 0.34 + z * 0.1 : 0.34 + z * 0.5) - 1.25 * Math.max(0, Math.abs(x) - 0.5)
      : hat === 'cap' || hat === 'police'
        ? z > 0
          ? 0.55
          : 0.55 + z * 0.3
        : 9;
  const line = (x, y, z) => {
    const side = Math.abs(x),
      lg = style === 'long',
      back = lg ? -0.85 : style === 'pony' ? -0.35 : -0.38,
      e = smooth(0.55, 0.9, side) * (1 - smooth(0.1, 0.4, z)),
      sideL = lerp(0.38, lg ? -0.75 : 0.12, e),
      fr = lerp(sideL, 0.62 - 0.06 * side, smooth(0.2, 0.55, z));
    return y - lerp(back, fr, smooth(-0.45, -0.05, z));
  };
  const grain = (x, y, z) => shade(H, 0.86 + 0.3 * noise(x * 17 + z * 9, y * 21));
  if (style !== 'bald' && hat !== 'hood') {
    const buzz = style === 'buzz',
      thick = buzz ? 0.0018 : style === 'afro' ? 0.03 : style === 'long' ? 0.014 : 0.0105;
    cover(
      S,
      buzz ? (x, y, z) => mix(skin, H, 0.62) : grain,
      (x, y, z) => line(x, y, z) - (y > edge(x, z) + 0.1 ? 1 : 0),
      thick
    );
    if (style === 'long') {
      S.loft(
        [
          { y: 1.5, rx: 0.05, rz: 0.022, z: -0.07, w: [BN.torso, 0.7, BN.head, 0.3], c: shade(H, 0.9) },
          { y: 1.56, rx: 0.083, rz: 0.04, z: -0.062, w: [BN.head, 0.8, BN.torso, 0.2], c: H },
          { y: 1.64, rx: 0.092, rz: 0.055, z: -0.045, w: [BN.head, 1], c: H },
          { y: 1.72, rx: 0.082, rz: 0.06, z: -0.036, w: [BN.head, 1], c: H },
        ],
        14
      );
    }
    if (style === 'pony') {
      const hh = hat && hat !== 'none' ? -0.07 : 0;
      S.add(pp_ballG, H, BN.head, 0, 1.71 + hh, -0.118, 0.5, 0, 0, 0.032, 0.045, 0.035);
      S.add(pp_ballG, shade(H, 0.9), BN.head, 0, 1.64 + hh, -0.13, 0.15, 0, 0, 0.028, 0.07, 0.028);
    }
  }
  const HT = L.hatC || '#333333';
  if (hat === 'beanie') {
    const th = edge;
    cover(
      S,
      (x, y, z) => shade(HT, 0.94 + 0.14 * noise(x * 30, y * 6)),
      (x, y, z) => y - th(x, z),
      0.017,
      undefined,
      undefined,
      0.04
    );
    cover(
      S,
      (x, y, z) => shade(HT, 0.8 + 0.1 * noise(x * 40, y * 5)),
      (x, y, z) => Math.min(y - th(x, z), th(x, z) + 0.2 - y),
      0.027,
      undefined,
      undefined,
      0.03
    );
    S.add(pp_ballG, shade(HT, 0.72), BN.head, 0, HC.y + HC.ry + 0.016, -0.012, 0, 0, 0, 0.018, 0.014, 0.018);
  } else if (hat === 'cap' || hat === 'police') {
    const c = hat === 'police' ? '#16233f' : HT;
    cover(
      S,
      hat === 'police' ? c : (x, y, z) => shade(c, 0.95 + 0.1 * noise(x * 26, y * 26)),
      (x, y, z) => y - edge(x, z),
      0.023,
      undefined,
      undefined,
      0.035
    );
    if (hat === 'cap')
      S.add(pp_ballG, shade(c, 0.8), BN.head, 0, HC.y + HC.ry + 0.026, -0.004, 0, 0, 0, 0.009, 0.006, 0.009);
    const f = headPoint(0, 0.58, 0.82, 0.012);
    S.add(
      pp_visorG,
      hat === 'police' ? '#0c1020' : shade(c, 0.75),
      BN.head,
      0,
      f.y,
      f.z - 0.018,
      0.16,
      0,
      0,
      0.062,
      0.007,
      0.078
    );
    if (hat === 'police') {
      const b = headPoint(0, 0.75, 0.66, 0.018);
      S.add(pp_ballG, '#d9bd66', BN.head, b.x, b.y, b.z, -0.7, 0, 0, 0.012, 0.014, 0.004);
      S.add(pp_ringG, '#0c1020', BN.head, 0, HC.y + 0.075, 0, Math.PI / 2, 0, 0, 0.083, 0.1, 0.025);
    }
  } else if (hat === 'hood') {
    cover(
      S,
      (x, y, z) => shade(L.jacket, 0.9 + 0.12 * noise(x * 8, y * 8)),
      (x, y, z) => (y > -0.85 ? Math.max(0.5 - z, y - 0.66) : -1),
      0.021
    );
    if (style !== 'bald') cover(S, grain, (x, y, z) => (y > 0.5 && z > 0 ? y - 0.55 : -1), 0.008);
  }
}

function buildPerson(L) {
  const S = skinBuilder(),
    B = BN,
    fem = L.f,
    k = L.build || 1,
    J = L.jacket,
    Jd = shade(J, 0.68),
    Pn = L.pants,
    Pd = shade(Pn, 0.75),
    skin = L.skin,
    boots = L.boots || '#2a211c',
    style = L.top || (L.police ? 'police' : 'jacket'),
    shirt = L.shirt || '#d8d3c8',
    tee = style === 'tee';
  const W = (a, wa, b, wb) => (b == null ? [a, wa] : [a, wa, b, wb]);
  const hw = fem ? 1.04 : 1;
  S.loft(
    [
      { y: 0.8, rx: 0.02, rz: 0.02, w: W(B.hips, 1), c: Pn },
      { y: 0.838, rx: 0.108 * hw, rz: 0.078, w: W(B.hips, 1), c: Pn },
      { y: 0.9, rx: 0.158 * hw * k, rz: 0.108 * k, w: W(B.hips, 1), c: Pn, n: 2.3 },
      { y: 0.97, rx: 0.158 * hw * k, rz: 0.108 * k, w: W(B.hips, 1), c: Pn, n: 2.3 },
      { y: 0.985, rx: 0.15 * k, rz: 0.103 * k, w: W(B.hips, 1), c: Pn },
      { y: 0.986, rx: 0.152 * k, rz: 0.105 * k, w: W(B.hips, 1), c: '#171513' },
      { y: 1.02, rx: 0.146 * k, rz: 0.1 * k, w: W(B.hips, 0.7, B.torso, 0.3), c: '#171513' },
      { y: 1.05, rx: 0.1, rz: 0.07, w: W(B.torso, 1), c: '#171513' },
    ],
    20
  );
  S.add(pp_boxG, '#b7a468', B.hips, 0, 1.003, 0.107 * k, 0, 0, 0, 0.03, 0.022, 0.008);
  const chest = fem ? 0.94 : 1,
    front =
      (base, opts = {}) =>
      a => {
        const x = Math.abs(a);
        if (style === 'jacket' && x < 0.07) return '#1a1b1f';
        if (style === 'suit' && x < 0.07) return Jd;
        if (style === 'police' && x < 0.07) return Jd;
        return base;
      };
  const hem = tee
    ? [
        {
          y: 0.965,
          rx: 0.149 * k,
          rz: 0.104 * k,
          w: W(B.hips, 0.6, B.torso, 0.4),
          c: shade(J, 0.82),
          n: 2.3,
        },
        { y: 1.0, rx: 0.153 * k, rz: 0.108 * k, w: W(B.hips, 0.4, B.torso, 0.6), c: J, n: 2.3 },
      ]
    : [
        { y: 0.945, rx: 0.15 * k, rz: 0.1 * k, w: W(B.hips, 0.8, B.torso, 0.2), c: Jd, n: 2.3 },
        { y: 0.95, rx: 0.17 * k * hw, rz: 0.12 * k, w: W(B.hips, 0.75, B.torso, 0.25), c: Jd, n: 2.3 },
        { y: 1.0, rx: 0.171 * k * hw, rz: 0.121 * k, w: W(B.hips, 0.45, B.torso, 0.55), c: Jd, n: 2.3 },
        {
          y: 1.003,
          rx: 0.171 * k * hw,
          rz: 0.121 * k,
          w: W(B.hips, 0.45, B.torso, 0.55),
          c: front(J),
          n: 2.3,
        },
      ];
  const waist = fem ? 0.9 : 1,
    puff = tee ? 0.95 : 1;
  S.loft(
    [
      ...hem,
      {
        y: 1.07,
        rx: 0.153 * k * waist * puff,
        rz: 0.108 * k * puff,
        w: W(B.torso, 0.9, B.hips, 0.1),
        c: front(J),
        n: 2.3,
      },
      { y: 1.14, rx: 0.151 * k * waist * puff, rz: 0.106 * k * puff, w: W(B.torso, 1), c: front(J), n: 2.3 },
      {
        y: 1.21,
        rx: 0.162 * k * puff,
        rz: 0.115 * k * puff,
        w: W(B.torso, 1),
        c: front(J, { print: 1 }),
        n: 2.4,
      },
      {
        y: 1.28,
        rx: 0.176 * k * chest,
        rz: 0.128 * k * (fem ? 1.06 : 1),
        z: 0.004,
        w: W(B.torso, 1),
        c: front(J, { print: 1, v: 0 }),
        n: 2.5,
      },
      {
        y: 1.34,
        rx: 0.186 * k * chest,
        rz: 0.129 * k,
        z: 0.003,
        w: W(B.torso, 1),
        c: front(J, { print: 1, v: 0.1 }),
        n: 2.6,
      },
      { y: 1.4, rx: 0.196 * k * chest, rz: 0.12 * k, w: W(B.torso, 1), c: front(J, { v: 0.24 }), n: 2.7 },
      {
        y: 1.45,
        rx: 0.197 * k * chest,
        rz: 0.103 * k,
        z: -0.004,
        w: W(B.torso, 1),
        c: front(J, { v: 0.36 }),
        n: 2.7,
      },
      {
        y: 1.49,
        rx: 0.162 * k * chest,
        rz: 0.09,
        z: -0.006,
        w: W(B.torso, 1),
        c: front(J, { v: 0.4 }),
        n: 2.4,
      },
      { y: 1.522, rx: 0.108, rz: 0.08, z: -0.006, w: W(B.torso, 1), c: front(J, { v: 0.42 }) },
      { y: 1.545, rx: 0.064, rz: 0.062, z: -0.004, w: W(B.torso, 1), c: tee ? shade(J, 0.8) : Jd },
    ],
    40
  );
  if (style === 'suit') {
    const patch = (rows, c, lift) => {
      let prev = null;
      for (const [y, w, z] of rows) {
        const cur = [-1, -0.5, 0, 0.5, 1].map(q =>
          S.vert(q * w, y, (z + lift) * (1 - 0.06 * q * q * w * 20), col(c), [BN.torso, 1])
        );
        if (prev)
          for (let q = 0; q < 4; q++) S.I.push(prev[q], prev[q + 1], cur[q], prev[q + 1], cur[q + 1], cur[q]);
        prev = cur;
      }
    };
    patch(
      [
        [1.27, 0.004, 0.133 * k],
        [1.34, 0.03, 0.134 * k],
        [1.4, 0.048, 0.125 * k],
        [1.45, 0.058, 0.106 * k],
        [1.49, 0.06, 0.093],
        [1.525, 0.048, 0.081],
      ],
      '#e8e4dc',
      0.003
    );
    patch(
      [
        [1.285, 0.006, 0.133 * k],
        [1.33, 0.017, 0.134 * k],
        [1.4, 0.013, 0.125 * k],
        [1.45, 0.01, 0.106 * k],
        [1.495, 0.008, 0.092],
        [1.525, 0.013, 0.082],
      ],
      L.tie || '#7a1f28',
      0.0065
    );
    for (const q of [-1, 1]) {
      S.add(
        pp_boxG,
        Jd,
        B.torso,
        q * 0.058 * k,
        1.4,
        0.125 * k,
        -0.25,
        q * 0.34,
        q * -0.42,
        0.022,
        0.17,
        0.008
      );
      S.add(
        pp_boxG,
        '#e8e4dc',
        B.torso,
        q * 0.032,
        1.512,
        0.087,
        -0.4,
        q * 0.4,
        q * 0.7,
        0.018,
        0.045,
        0.007
      );
    }
  }
  S.loft(
    [
      { y: 1.47, rx: 0.068, rz: 0.064, z: -0.008, w: W(B.torso, 1), c: skin },
      {
        y: 1.54,
        rx: 0.056 * (fem ? 0.88 : 1),
        rz: 0.056,
        z: -0.006,
        w: W(B.torso, 0.6, B.head, 0.4),
        c: skin,
      },
      { y: 1.6, rx: 0.055 * (fem ? 0.88 : 1), rz: 0.057, z: -0.004, w: W(B.head, 1), c: skin },
      { y: 1.65, rx: 0.05, rz: 0.05, w: W(B.head, 1), c: skin },
    ],
    14
  );
  if (!tee) {
    if (style !== 'suit')
      S.add(
        pp_ringG,
        style === 'suit' ? Jd : L.scarf || Jd,
        B.torso,
        0,
        1.538,
        -0.004,
        Math.PI / 2 + 0.14,
        0,
        0,
        0.067,
        0.067,
        L.scarf ? 0.15 : 0.11
      );
    if (L.scarf) S.add(pp_boxG, L.scarf, B.torso, 0.035, 1.42, 0.131 * k, -0.12, 0, 0.1, 0.062, 0.2, 0.018);
  } else
    S.add(pp_ringG, shade(J, 0.75), B.torso, 0, 1.537, -0.005, Math.PI / 2 + 0.14, 0, 0, 0.064, 0.064, 0.045);
  if (style === 'jacket' || style === 'police') {
    for (const s of [-1, 1]) {
      S.add(pp_boxG, Jd, B.torso, s * 0.103 * k, 1.1, 0.1 * k, 0, s * 0.42, s * 0.45, 0.075, 0.011, 0.016);
      S.add(pp_boxG, Jd, B.torso, s * 0.098 * k, 1.355, 0.121 * k, 0, s * 0.32, 0, 0.075, 0.012, 0.012);
    }
    S.add(pp_boxG, '#c3c8cf', B.torso, 0, 1.4, 0.123 * k, 0, 0, 0, 0.013, 0.03, 0.008);
  }
  if (tee) {
    S.add(pp_boxG, shirt, B.torso, 0, 1.285, 0.1345 * k, 0, 0, 0, 0.05, 0.034, 0.0035);
    S.add(pp_boxG, shade(shirt, 0.55), B.torso, 0, 1.285, 0.1365 * k, 0, 0, 0, 0.028, 0.008, 0.002);
  }
  if (L.police) {
    S.add(
      new T.OctahedronGeometry(1),
      '#d9bd66',
      B.torso,
      0.085,
      1.385,
      0.118,
      0,
      0.25,
      0,
      0.026,
      0.031,
      0.008
    );
    S.add(pp_boxG, '#101216', B.torso, -0.1, 1.42, 0.115, 0, -0.3, 0, 0.045, 0.075, 0.035);
    S.add(pp_boxG, '#101216', B.hips, 0.165 * k, 0.975, 0, 0, 0, 0, 0.035, 0.075, 0.06);
  }
  if (L.chain) S.add(pp_ringG, '#d9b44a', B.torso, 0, 1.445, 0.07, 1.0, 0, 0, 0.055, 0.075, 0.035);
  [-1, 1].forEach((s, i) => {
    const a = i ? B.a1 : B.a0,
      e = i ? B.e1 : B.e0,
      h = i ? B.h1 : B.h0,
      g = i ? B.g1 : B.g0,
      q = i ? B.q1 : B.q0,
      x = v => s * v * (fem ? 0.95 : 1) * (0.55 + 0.45 * k),
      t = (fem ? 0.88 : 1) * k * (tee ? 0.88 : 1),
      skinArm = tee || L.sleeveless;
    const fore = skinArm ? skin : J;
    S.loft(
      [
        { y: 0.885, rx: 0.025, rz: 0.029, x: x(0.243), w: W(h, 1), c: skin },
        { y: 0.92, rx: 0.026 * t, rz: 0.03 * t, x: x(0.24), w: W(e, 0.5, h, 0.5), c: skin },
        {
          y: 0.925,
          rx: 0.033 * t,
          rz: 0.036 * t,
          x: x(0.24),
          w: W(e, 0.85, h, 0.15),
          c: skinArm ? skin : Jd,
        },
        { y: 0.96, rx: 0.035 * t, rz: 0.038 * t, x: x(0.238), w: W(e, 1), c: skinArm ? skin : Jd },
        { y: 0.962, rx: 0.036 * t, rz: 0.039 * t, x: x(0.238), w: W(e, 1), c: fore },
        { y: 1.05, rx: 0.043 * t, rz: 0.047 * t, x: x(0.232), w: W(e, 1), c: fore },
        { y: 1.11, rx: 0.046 * t, rz: 0.049 * t, x: x(0.228), w: W(e, 0.82, a, 0.18), c: fore },
        { y: 1.16, rx: 0.046 * t, rz: 0.048 * t, x: x(0.225), w: W(e, 0.5, a, 0.5), c: fore },
        { y: 1.21, rx: 0.049 * t, rz: 0.052 * t, x: x(0.224), w: W(a, 0.82, e, 0.18), c: tee ? skin : J },
        ...(tee
          ? [
              { y: 1.27, rx: 0.049 * t, rz: 0.053 * t, x: x(0.222), w: W(a, 1), c: skin },
              { y: 1.272, rx: 0.058 * t, rz: 0.062 * t, x: x(0.222), w: W(a, 1), c: shade(J, 0.8) },
            ]
          : []),
        { y: 1.32, rx: 0.058 * t, rz: 0.064 * t, x: x(0.218), w: W(a, 1), c: J },
        { y: 1.4, rx: 0.067 * t, rz: 0.073 * t, x: x(0.212), w: W(a, 0.92, B.torso, 0.08), c: J },
        { y: 1.455, rx: 0.066 * t, rz: 0.07 * t, x: x(0.2), z: -0.004, w: W(a, 0.55, B.torso, 0.45), c: J },
        { y: 1.495, rx: 0.045, rz: 0.052, x: x(0.177), z: -0.006, w: W(B.torso, 0.75, a, 0.25), c: J },
        { y: 1.512, rx: 0.008, rz: 0.01, x: x(0.15), z: -0.006, w: W(B.torso, 1), c: J },
      ],
      14
    );
    const G = L.gloves || skin,
      hx = x(0.243);
    S.loft(
      [
        { y: 0.8, rx: 0.012, rz: 0.031, x: hx - s * 0.003, w: W(h, 1), c: G, n: 2.6 },
        { y: 0.83, rx: 0.018, rz: 0.038, x: hx, w: W(h, 1), c: G, n: 2.6 },
        { y: 0.865, rx: 0.021, rz: 0.035, x: hx, w: W(h, 1), c: G, n: 2.4 },
        { y: 0.895, rx: 0.024, rz: 0.029, x: hx, w: W(h, 1), c: G },
      ],
      12
    );
    for (let f = 0; f < 4; f++) {
      const z = -0.025 + f * 0.0165,
        len = [0.052, 0.066, 0.07, 0.062][f];
      S.loft(
        [
          { y: 0.805 - len, rx: 0.0036, rz: 0.0036, x: hx - s * 0.018, z, w: W(q, 1), c: G },
          { y: 0.808 - len * 0.88, rx: 0.0072, rz: 0.0072, x: hx - s * 0.016, z, w: W(q, 1), c: G },
          { y: 0.805 - len * 0.45, rx: 0.0078, rz: 0.0078, x: hx - s * 0.007, z, w: W(g, 0.5, q, 0.5), c: G },
          { y: 0.808, rx: 0.0085, rz: 0.008, x: hx - s * 0.003, z, w: W(h, 0.7, g, 0.3), c: G },
        ],
        7
      );
    }
    S.loft(
      [
        { y: 0.8, rx: 0.005, rz: 0.005, x: hx - s * 0.022, z: 0.056, w: W(h, 1), c: G },
        { y: 0.81, rx: 0.009, rz: 0.009, x: hx - s * 0.021, z: 0.054, w: W(h, 1), c: G },
        { y: 0.845, rx: 0.0105, rz: 0.011, x: hx - s * 0.012, z: 0.04, w: W(h, 1), c: G },
        { y: 0.875, rx: 0.012, rz: 0.014, x: hx - s * 0.004, z: 0.022, w: W(h, 1), c: G },
      ],
      8
    );
  });
  [-1, 1].forEach((s, i) => {
    const l = i ? B.l1 : B.l0,
      kn = i ? B.k1 : B.k0,
      f = i ? B.f1 : B.f0,
      x = s * 0.093,
      t = (fem ? 0.99 : 1.07) * k,
      skirt = L.shorts,
      low = skirt ? skin : Pn,
      seam = a => (Math.abs(Math.abs(a) - 1.5708) < 0.12 ? Pd : Pn);
    S.loft(
      [
        { y: 0.105, rx: 0.048, rz: 0.052, x, z: -0.006, w: W(kn, 0.6, f, 0.4), c: boots },
        { y: 0.145, rx: 0.05 * t, rz: 0.054 * t, x, z: -0.008, w: W(kn, 1), c: boots },
        { y: 0.147, rx: 0.056 * t, rz: 0.061 * t, x, z: -0.008, w: W(kn, 1), c: skirt ? skin : Pd },
        { y: 0.19, rx: 0.054 * t, rz: 0.058 * t, x, z: -0.01, w: W(kn, 1), c: low },
        { y: 0.3, rx: 0.061 * t, rz: 0.067 * t, x, z: -0.014, w: W(kn, 1), c: skirt ? low : seam },
        { y: 0.4, rx: 0.06 * t, rz: 0.062 * t, x, z: -0.004, w: W(kn, 0.92, l, 0.08), c: skirt ? low : seam },
        { y: 0.455, rx: 0.061 * t, rz: 0.064 * t, x, z: 0.002, w: W(kn, 0.7, l, 0.3), c: skirt ? low : seam },
        { y: 0.5, rx: 0.062 * t, rz: 0.065 * t, x, z: 0.002, w: W(kn, 0.35, l, 0.65), c: skirt ? low : seam },
        ...(skirt
          ? [
              { y: 0.55, rx: 0.064 * t, rz: 0.067 * t, x, w: W(l, 0.85, kn, 0.15), c: skin },
              { y: 0.552, rx: 0.074 * t, rz: 0.077 * t, x, w: W(l, 0.9, kn, 0.1), c: Pd },
            ]
          : []),
        { y: 0.58, rx: 0.069 * t, rz: 0.073 * t, x, w: W(l, 1), c: seam },
        { y: 0.7, rx: 0.08 * t, rz: 0.086 * t, x, w: W(l, 1), c: seam },
        { y: 0.8, rx: 0.088 * t, rz: 0.096 * t, x, w: W(l, 0.9, B.hips, 0.1), c: seam },
        { y: 0.88, rx: 0.085 * t, rz: 0.1 * t, x: x * 0.94, z: -0.002, w: W(l, 0.55, B.hips, 0.45), c: Pn },
        { y: 0.945, rx: 0.06, rz: 0.075, x: x * 0.8, w: W(B.hips, 0.85, l, 0.15), c: Pn },
      ],
      16
    );
    const sole = L.sole || '#12100f',
      upper = a => boots,
      sh = [
        [-0.078, 0.012, 0.03, 0.046],
        [-0.062, 0.038, 0.055, 0.058],
        [-0.02, 0.05, 0.062, 0.074],
        [0.025, 0.052, 0.054, 0.065],
        [0.07, 0.056, 0.04, 0.046],
        [0.12, 0.058, 0.033, 0.037],
        [0.16, 0.05, 0.027, 0.031],
        [0.182, 0.02, 0.012, 0.024],
      ];
    {
      let prev = null,
        first = null;
      const seg = LODLO ? 8 : 14;
      for (const [z, rx, ry, cy] of sh) {
        const cur = [];
        for (let q = 0; q < seg; q++) {
          const a = (q / seg) * 6.2832,
            px = Math.sin(a) * rx,
            py = Math.max(0.004, cy + Math.cos(a) * ry * (Math.cos(a) < 0 ? 1.6 : 1));
          cur.push(
            S.vert(
              x + px,
              py,
              z,
              col(py < 0.026 ? sole : boots),
              py > 0.085 && z < 0.0 ? [kn, 0.35, f, 0.65] : [f, 1]
            )
          );
        }
        if (prev)
          for (let q = 0; q < seg; q++) {
            const r = (q + 1) % seg;
            S.I.push(prev[q], cur[q], prev[r], prev[r], cur[q], cur[r]);
          }
        else first = cur;
        prev = cur;
      }
      const cap = (ring, z, cy, flip) => {
        const c0 = S.vert(x, cy, z, col(boots), [f, 1]);
        for (let q = 0; q < seg; q++) {
          const r = (q + 1) % seg;
          flip ? S.I.push(c0, ring[r], ring[q]) : S.I.push(c0, ring[q], ring[r]);
        }
      };
      cap(first, sh[0][0], sh[0][3], false);
      cap(prev, sh[sh.length - 1][0], sh[sh.length - 1][3], true);
    }
    if (!LODLO)
      for (let n = 0; n < 3; n++)
        S.add(
          pp_boxG,
          '#d8d2c4',
          f,
          x,
          0.098 - n * 0.014,
          0.034 + n * 0.022,
          0.55,
          0,
          0,
          0.042,
          0.0045,
          0.006
        );
  });
  buildHead(S, L);
  return S.build();
}
const personCache = new Map();
function personGeo(L, lo = false) {
  const key = JSON.stringify(L) + (lo ? '#lo' : '');
  let g = personCache.get(key);
  if (!g) {
    LODLO = lo;
    try {
      g = buildPerson(L);
    } finally {
      LODLO = false;
    }
    personCache.set(key, g);
  }
  return g;
}
function personLOD(m, far) {
  const u = m.userData;
  if (u.lo === far) return;
  u.lo = far;
  u.mesh.geometry = personGeo(u.look, far);
}
function person(L) {
  const root = new T.Group(),
    body = new T.Group();
  root.rotation.order = 'YXZ';
  root.add(body);
  const bones = [];
  const bone = (parent, x, y, z) => {
    const b = new T.Bone();
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  };
  const fem = L.f ? 0.95 : 1,
    k = 0.55 + 0.45 * (L.build || 1),
    ax = 0.215 * fem * k;
  const hips = bone(body, 0, 0.96, 0),
    torso = bone(hips, 0, 0.07, 0),
    head = bone(torso, 0, 0.56, -0.004);
  const arms = [-1, 1].map(s => bone(torso, s * ax, 0.41, -0.004));
  const elbows = arms.map((a, i) => bone(a, (i ? 1 : -1) * 0.012, -0.28, 0.004));
  const hands = elbows.map((e, i) => bone(e, (i ? 1 : -1) * 0.015, -0.275, 0));
  const fg = hands.map(h => bone(h, 0, -0.08, 0)),
    fq = fg.map(g => bone(g, 0, -0.03, 0));
  const legs = [-1, 1].map(s => bone(hips, s * 0.093, -0.05, 0));
  const knees = legs.map(l => bone(l, 0, -0.43, 0));
  const feet = knees.map(n => bone(n, 0, -0.38, -0.008));
  const order = [hips, torso, head, ...arms, ...elbows, ...hands, ...legs, ...knees, ...feet, ...fg, ...fq];
  const mesh_ = new T.SkinnedMesh(personGeo(L), skinMat);
  mesh_.castShadow = mesh_.receiveShadow = true;
  root.add(mesh_);
  root.updateMatrixWorld(true);
  mesh_.bind(new T.Skeleton(order));
  root.userData = {
    body,
    hips,
    torso,
    head,
    arms,
    elbows,
    hands,
    legs,
    knees,
    feet,
    fg,
    fq,
    mesh: mesh_,
    look: L,
    lo: false,
    walk: Math.random(),
  };
  pose(root, 0, 0);
  return root;
}

function curve(keys) {
  const n = keys.length;
  return t => {
    t -= Math.floor(t);
    let i = n - 1;
    for (let q = 0; q < n; q++) if (keys[q][0] <= t) i = q;
    const at = q => {
      const w = Math.floor(q / n),
        k = keys[((q % n) + n) % n];
      return [k[0] + w, k[1]];
    };
    if (t < keys[0][0]) {
      i = -1;
    }
    const p0 = at(i - 1),
      p1 = at(i),
      p2 = at(i + 1),
      p3 = at(i + 2),
      h = p2[0] - p1[0] || 1,
      u = (t - p1[0]) / h,
      m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h,
      m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2
    );
  };
}
const GAIT = {
  walk: {
    hip: curve([
      [0, -0.46],
      [0.12, -0.33],
      [0.3, -0.02],
      [0.5, 0.28],
      [0.62, 0.12],
      [0.74, -0.24],
      [0.87, -0.5],
    ]),
    knee: curve([
      [0, 0.05],
      [0.12, 0.3],
      [0.26, 0.12],
      [0.4, 0.07],
      [0.54, 0.4],
      [0.7, 1.12],
      [0.84, 0.55],
      [0.95, 0.04],
    ]),
    foot: curve([
      [0, -0.22],
      [0.1, 0],
      [0.34, 0],
      [0.5, 0.14],
      [0.62, 0.55],
      [0.74, 0.08],
      [0.88, -0.14],
    ]),
  },
  run: {
    hip: curve([
      [0, -0.55],
      [0.15, -0.2],
      [0.32, 0.34],
      [0.45, 0.42],
      [0.6, -0.12],
      [0.75, -0.95],
      [0.88, -0.85],
    ]),
    knee: curve([
      [0, 0.35],
      [0.14, 0.72],
      [0.3, 0.35],
      [0.46, 1.15],
      [0.62, 1.95],
      [0.76, 1.45],
      [0.9, 0.45],
    ]),
    foot: curve([
      [0, -0.08],
      [0.14, -0.05],
      [0.32, 0.45],
      [0.5, 0.6],
      [0.68, 0.3],
      [0.86, -0.12],
    ]),
  },
};
const GRIP = {
  bat: [0, -0.01, 0.26],
  smg: [0, -0.22, 0.03],
  shotgun: [0, -0.3, 0.02],
  rocket: [0, -0.4, 0.04],
};
const _iS = V(),
  _iE = V(),
  _iP = V(),
  _iU = V(),
  _iF = V(),
  _iZ = V(),
  _iX = V(),
  _iM = new T.Matrix4(),
  _iQ = new T.Quaternion(),
  _iR = new T.Quaternion(),
  _iEl = V();
function armTo(arm, elbow, target, pole) {
  arm.parent.updateWorldMatrix(true, false);
  arm.getWorldPosition(_iS);
  const L1 = 0.28,
    L2 = 0.275;
  _iE.copy(target).sub(_iS);
  const dist = clamp(_iE.length(), 0.12, L1 + L2 - 0.004);
  _iE.normalize();
  _iP.copy(pole).addScaledVector(_iE, -pole.dot(_iE)).normalize();
  const b = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
  _iU.copy(_iE).multiplyScalar(Math.cos(b)).addScaledVector(_iP, Math.sin(b));
  _iEl.copy(_iS).addScaledVector(_iU, L1);
  _iF.copy(_iS).addScaledVector(_iE, dist).sub(_iEl).normalize();
  _iZ.copy(_iF).addScaledVector(_iU, -_iF.dot(_iU));
  if (_iZ.lengthSq() < 1e-6) _iZ.copy(_iP);
  _iZ.normalize();
  _iX.copy(_iU).negate().cross(_iZ);
  _iM.makeBasis(_iX, _iU.clone().negate(), _iZ);
  _iQ.setFromRotationMatrix(_iM);
  arm.parent.getWorldQuaternion(_iR);
  arm.quaternion.copy(_iR.invert().multiply(_iQ));
  elbow.rotation.set(-Math.acos(clamp(_iU.dot(_iF), -1, 1)), 0, 0);
}
function addBaton(m) {
  const g = new T.Group();
  mesh(new T.CylinderGeometry(0.022, 0.02, 0.64, 8), mat('#17191d', 0.45), g, 0, -0.2, 0);
  mesh(rbox(0.05, 0.14, 0.05, 0.02), mat('#2c2f35', 0.7), g, 0, 0.14, 0);
  mesh(new T.CylinderGeometry(0.027, 0.027, 0.03, 8), mat('#8d939c', 0.4), g, 0, 0.02, 0);
  g.position.set(0, -0.3, 0);
  g.rotation.x = -1.0;
  g.visible = false;
  m.userData.elbows[0].add(g);
  m.userData.baton = g;
  return g;
}
function addShovel(m) {
  const g = new T.Group(),
    wood = mat('#80583a', 0.8),
    red = mat('#c0453a', 0.55),
    steel = mat('#a7afb8', 0.45);
  mesh(cylG, wood, g, 0, -0.16, 0).scale.set(0.034, 0.74, 0.034);
  mesh(rbox(0.17, 0.034, 0.034, 0.014), wood, g, 0, 0.21, 0);
  for (const s of [-1, 1]) mesh(rbox(0.03, 0.07, 0.03, 0.012), wood, g, s * 0.07, 0.185, 0);
  mesh(cylG, steel, g, 0, -0.51, 0).scale.set(0.046, 0.07, 0.046);
  const bl = mesh(rbox(0.34, 0.27, 0.014, 0.007), red, g, 0, -0.64, 0.0);
  bl.rotation.x = 0.12;
  const lip = mesh(rbox(0.34, 0.05, 0.03, 0.012), red, g, 0, -0.485, -0.012);
  lip.rotation.x = 0.12;
  const edge = mesh(rbox(0.345, 0.02, 0.022, 0.008), steel, g, 0, -0.78, 0.012);
  edge.rotation.x = 0.12;
  g.position.set(0, -0.31, 0);
  g.rotation.x = -0.35;
  m.userData.elbows[0].add(g);
  m.userData.shovel = g;
  return g;
}
function pose(m, dt, speed, o = {}) {
  const u = m.userData,
    joints = [
      u.torso,
      u.head,
      u.hips,
      ...u.arms,
      ...u.elbows,
      ...u.hands,
      ...u.legs,
      ...u.knees,
      ...u.feet,
      ...u.fg,
      ...u.fq,
    ];
  const prev = joints.map(j => [j.rotation.x, j.rotation.y, j.rotation.z]),
    py = u.body.position.y,
    hx = u.hips.position.x;
  if (!u.last)
    u.last = { x: m.position.x, z: m.position.z, h: m.rotation.y, v: speed, yr: 0, acc: 0, back: 1 };
  const q_ = u.last;
  if (dt > 0) {
    const dx = m.position.x - q_.x,
      dz = m.position.z - q_.z,
      fwd = dx * Math.sin(m.rotation.y) + dz * Math.cos(m.rotation.y);
    if (Math.hypot(dx, dz) > 0.004) q_.back = fwd < -Math.hypot(dx, dz) * 0.4 ? -1 : 1;
    let yr = angDiff(m.rotation.y, q_.h) / dt;
    if (Math.abs(yr) > 14) yr = 0;
    q_.yr += (yr - q_.yr) * Math.min(1, dt * 7);
    let ac_ = (speed - q_.v) / dt;
    if (Math.abs(ac_) > 40) ac_ = 0;
    q_.acc += (ac_ - q_.acc) * Math.min(1, dt * 5);
    q_.x = m.position.x;
    q_.z = m.position.z;
    q_.h = m.rotation.y;
    q_.v = speed;
  }
  const run = smooth(0, 1, clamp((speed - 2.1) / 1.9, 0, 1)),
    sprint = clamp((speed - 5.4) / 2, 0, 1);
  let mv = clamp(speed / 1.1, 0, 1),
    cyc = lerp(1.38, 2.5, run) + sprint * 0.75,
    dist = speed;
  const turning = speed < 0.15 && Math.abs(q_.yr) > 1.2;
  if (turning) {
    mv = 0.34;
    dist = 1.3;
  }
  u.walk += ((dt * dist) / cyc) * q_.back;
  u.clock = (u.clock ?? Math.random() * 20) + dt;
  const p = u.walk - Math.floor(u.walk),
    th = p * Math.PI * 2,
    t = th,
    s = Math.sin(th),
    c = Math.cos(th),
    T_ = u.clock,
    br = Math.sin(T_ * 1.7) * 0.5 + 0.5;
  const set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z),
    [a0, a1] = u.arms,
    [e0, e1] = u.elbows,
    [h0, h1] = u.hands,
    [l0, l1] = u.legs,
    [k0, k1] = u.knees,
    [f0, f1] = u.feet;
  let reach = 0;
  const idleW = 1 - mv,
    sway = Math.sin(T_ * 0.33 + u.walk * 0) * Math.sin(T_ * 0.071 + 1.3);
  u.legs.forEach((l, i) => {
    const ph = p + i * 0.5,
      mix = key => lerp(GAIT.walk[key](ph), GAIT.run[key](ph), run),
      amp = 1 + sprint * 0.16;
    const rest = Math.max(0, i ? sway : -sway) * idleW,
      hip = mix('hip') * mv * amp - rest * 0.07,
      knee = Math.max(0, mix('knee')) * mv * amp + 0.035 + rest * 0.16;
    set(l, hip, 0, (i ? 1 : -1) * (0.022 * idleW));
    set(u.knees[i], knee);
    const flat_ = -(hip + knee);
    set(
      u.feet[i],
      lerp(flat_, flat_ * (0.35 + 0.35 * run) + mix('foot'), mv),
      (i ? 1 : -1) * 0.09 * idleW,
      -(i ? 1 : -1) * (0.022 * idleW)
    );
    reach = Math.max(reach, 0.43 * Math.cos(hip) + 0.38 * Math.cos(hip + knee));
  });
  let bob =
      (reach - 0.81) * (1 - run * 0.55) +
      run * (Math.pow(Math.abs(Math.sin(th)), 1.5) * (0.05 + sprint * 0.02) - 0.018) * mv,
    drop = 0;
  const sw = lerp(0.62, 1.05, run) * mv * (1 + sprint * 0.25);
  u.arms.forEach((a, i) => {
    const hip = lerp(GAIT.walk.hip(p + i * 0.5), GAIT.run.hip(p + i * 0.5 + 0.04), run),
      ax = -hip * sw - run * 0.08,
      side = i ? 1 : -1;
    set(
      a,
      ax + idleW * Math.sin(T_ * 0.9 + i * 2) * 0.025,
      side * -0.06 * run,
      side * (0.055 + br * 0.012 * idleW + run * 0.07)
    );
    set(
      u.elbows[i],
      lerp(-0.16 - Math.max(0, -ax) * 0.55 - 0.06 * mv, -1.45 + ax * 0.35 - sprint * 0.15, run),
      0,
      0
    );
    set(u.hands[i], -0.06, 0, 0);
  });
  set(
    u.torso,
    0.015 + br * 0.014 * idleW + run * 0.15 + sprint * 0.13 + 0.03 * mv,
    c * lerp(0.1, 0.17, run) * mv,
    -s * 0.018 * mv - sway * 0.012 * idleW
  );
  set(
    u.head,
    -run * 0.1 -
      sprint * 0.1 -
      0.02 * mv +
      Math.cos(th * 2) * 0.012 * mv +
      Math.sin(T_ * 0.53) * 0.02 * idleW,
    -c * lerp(0.08, 0.13, run) * mv +
      Math.sin(T_ * 0.23) * Math.sin(T_ * 0.11) * 0.38 * idleW +
      clamp(q_.yr * 0.05, -0.3, 0.3),
    0
  );
  set(
    u.hips,
    run * 0.04,
    -c * lerp(0.09, 0.13, run) * mv,
    s * 0.045 * mv * (1 - run * 0.6) + sway * 0.04 * idleW
  );
  u.hips.position.x = -s * 0.012 * mv * (1 - run) + sway * 0.022 * idleW;
  for (const l of u.legs) l.rotation.z -= u.hips.rotation.z;
  const w = Math.sin(T_ * 5.2),
    w2 = Math.sin(T_ * 3.1 + 1);
  let flat = false,
    cl0 = 0.1 + run * 0.4,
    cl1 = cl0;
  switch (speed < 0.1 ? o.gesture : null) {
    case 'talk':
      set(a0, -0.35 + w * 0.2, 0, -0.24);
      set(e0, -1.15 + w2 * 0.35);
      set(h0, w * 0.3, 0, 0);
      set(a1, -0.12 + w2 * 0.1, 0, 0.14);
      set(e1, -0.45 + w * 0.15);
      set(u.head, w2 * 0.07, w * 0.06);
      break;
    case 'listen':
      set(u.head, Math.sin(T_ * 1.3) * 0.06 + 0.03, 0, 0.04);
      set(a0, 0, 0, -0.09);
      break;
    case 'point':
      cl0 = cl1 = 0.3;
      set(a0, -1.45 + w * 0.06, 0.1, -0.15);
      set(e0, -0.05);
      set(a1, -0.1, 0, 0.3);
      set(e1, -0.9);
      u.torso.rotation.set(0.06, -0.2, 0);
      break;
    case 'shrug':
      set(a0, -0.3, 0, -0.55 - br * 0.15);
      set(e0, -1.5);
      set(h0, 0, -0.5, 0);
      set(a1, -0.3, 0, 0.55 + br * 0.15);
      set(e1, -1.5);
      set(h1, 0, 0.5, 0);
      set(u.head, 0, 0, 0.12 + w * 0.03);
      break;
    case 'cross':
      set(a0, -0.5, 0.35, 0.2);
      set(e0, -1.75, 0, 0.75);
      set(a1, -0.42, -0.35, -0.2);
      set(e1, -1.85, 0, -0.75);
      set(u.head, 0.02, w2 * 0.1);
      break;
    case 'cheer':
      cl0 = cl1 = 0.9;
      set(a0, -2.5 + w * 0.3, 0, -0.4);
      set(e0, -0.6 + w2 * 0.4);
      set(a1, -2.5 - w * 0.3, 0, 0.4);
      set(e1, -0.6 - w2 * 0.4);
      bob += Math.abs(w) * 0.03;
      break;
    case 'phone':
      cl0 = 0.8;
      set(a0, -0.5, 0, 0.14);
      set(e0, -1.6);
      set(h0, -0.2, 0, 0);
      set(u.head, 0.4, -0.08);
      break;
    case 'cold':
      set(a0, -0.65, 0.4, 0.22);
      set(e0, -1.45 + Math.sin(T_ * 11) * 0.18, 0, 0.65);
      set(a1, -0.65, -0.4, -0.22);
      set(e1, -1.45 - Math.sin(T_ * 11) * 0.18, 0, -0.65);
      u.torso.rotation.x = 0.16;
      set(u.head, 0.18);
      break;
    case 'look':
      set(u.head, 0, Math.sin(T_ * 0.9) * 0.9);
      u.torso.rotation.y = Math.sin(T_ * 0.9) * 0.25;
      break;
    case 'handsup':
      set(a0, -2.55 + w * 0.05, 0, -0.5);
      set(e0, -0.7 + w2 * 0.1);
      set(a1, -2.55 - w * 0.05, 0, 0.5);
      set(e1, -0.7 - w2 * 0.1);
      set(u.head, -0.12, w2 * 0.05);
      u.torso.rotation.x = -0.06;
      bob += Math.abs(w) * 0.006;
      break;
    case 'till':
      set(a0, -0.95, 0, -0.12);
      set(e0, -0.85 + w2 * 0.1);
      set(a1, -0.85, 0, 0.12);
      set(e1, -0.95 + w * 0.08);
      u.torso.rotation.x = 0.22;
      set(u.head, 0.28, w * 0.05);
      break;
    case 'stretch':
      set(a0, -2.9, 0, -0.35);
      set(e0, -0.25);
      set(a1, -2.9, 0, 0.35);
      set(e1, -0.25);
      u.torso.rotation.x = -0.14;
      break;
    case 'sit':
      set(l0, -1.52, 0, -0.07);
      set(l1, -1.52, 0, 0.07);
      set(k0, 1.5);
      set(k1, 1.5);
      set(a0, -0.45 + w2 * 0.08, 0, -0.1);
      set(e0, -0.8);
      set(a1, -0.45, 0, 0.1);
      set(e1, -0.8 - w * 0.1);
      set(u.torso, -0.06);
      set(u.head, 0.04, Math.sin(T_ * 0.7) * 0.35);
      set(u.hips, 0);
      drop = 0.43;
      flat = true;
      break;
    case 'shovel': {
      cl0 = cl1 = 0.95;
      const q = Math.sin(T_ * 2.4),
        lift = Math.max(0, q),
        push = Math.max(0, -q);
      set(u.torso, 0.42 - lift * 0.2 + push * 0.05, q * 0.1);
      set(a0, 0.42 - lift * 1.15 + push * 0.08, 0, 0.03);
      set(e0, -0.06 - lift * 0.6);
      set(a1, -0.4, 0, -0.15);
      set(e1, -1.0);
      set(h1, -0.3);
      set(l0, -0.3);
      set(k0, 0.35);
      set(l1, 0.24);
      set(k1, 0.2);
      set(u.head, 0.28 - lift * 0.15);
      drop = 0.05 * (1 - lift);
      flat = true;
      break;
    }
    case 'wave':
      set(a0, -0.2, 0, -2.5 + w * 0.35);
      set(e0, -0.2, 0, w * 0.3);
      set(u.head, 0, 0, 0.08);
      break;
    case 'fume': {
      cl0 = 1;
      cl1 = 0.9;
      const q = Math.sin(T_ * 11);
      set(a0, -1.4 + q * 0.2, 0, -0.25);
      set(e0, -0.5 + q * 0.35);
      set(a1, 0.15, 0, 0.62);
      set(e1, -1.75);
      set(h1, -0.2, 0, 0);
      u.torso.rotation.set(0.12, Math.sin(T_ * 4.5) * 0.1, 0);
      set(u.head, 0.05, Math.sin(T_ * 9) * 0.14);
      break;
    }
    case 'yell': {
      cl0 = cl1 = 0.5;
      const q = Math.sin(T_ * 8);
      set(a0, -1.1, 0, -0.55 + q * 0.08);
      set(e0, -1.0 - q * 0.1);
      set(a1, -1.1, 0, 0.55 - q * 0.08);
      set(e1, -1.0 + q * 0.1);
      set(h0, -0.35, 0, 0);
      set(h1, -0.35, 0, 0);
      u.torso.rotation.set(0.18 + q * 0.03, 0, 0);
      set(u.head, -0.14 + q * 0.04);
      break;
    }
    case 'laugh':
      u.torso.rotation.x = -0.12 + Math.abs(w) * 0.14;
      set(u.head, -0.28 + Math.abs(w) * 0.15);
      set(a0, -0.5, 0, 0.4);
      set(e0, -1.4);
      break;
    case 'dance': {
      cl0 = cl1 = 0.3;
      const q = Math.sin(T_ * 7),
        q2 = Math.cos(T_ * 3.5);
      set(a0, -1.2 - q * 0.7, 0, -0.5);
      set(e0, -1.2);
      set(a1, -1.2 + q * 0.7, 0, 0.5);
      set(e1, -1.2);
      set(u.hips, 0, q2 * 0.3, q * 0.12);
      set(u.torso, 0.05, -q2 * 0.4, -q * 0.1);
      set(l0, -Math.max(0, q) * 0.35);
      set(k0, Math.max(0, q) * 0.8);
      set(l1, -Math.max(0, -q) * 0.35);
      set(k1, Math.max(0, -q) * 0.8);
      drop = Math.abs(Math.cos(T_ * 7)) * 0.05;
      flat = true;
      break;
    }
  }
  if (o.air) {
    const rise = run;
    set(l0, -0.75 - rise * 0.35);
    set(k0, 1.15);
    set(l1, 0.15 + rise * 0.35);
    set(k1, 0.7);
    set(a0, -0.5 - rise * 0.5, 0, -0.55);
    set(a1, -0.1 + rise * 0.5, 0, 0.55);
    set(e0, -0.7);
    set(e1, -0.7);
    set(f0, 0.2);
    set(f1, 0.35);
    bob = 0;
  }
  if (o.land > 0) {
    const k = Math.sin(clamp(o.land / 0.28, 0, 1) * Math.PI);
    drop = k * 0.2;
    set(l0, -k * 0.7);
    set(k0, k * 1.35);
    set(l1, -k * 0.8);
    set(k1, k * 1.4);
    u.torso.rotation.x += k * 0.35;
    a0.rotation.z -= k * 0.5;
    a1.rotation.z += k * 0.5;
    bob = 0;
    flat = true;
  }
  if (o.aim != null) {
    cl0 = 0.55;
    set(a0, 0.5 + o.aim * 0.9, 0, -0.55);
    set(e0, -1.6 + o.aim * 0.3);
    u.torso.rotation.y = -0.35 * o.aim;
    set(a1, -1.2);
    set(e1, -0.2);
  } else if (o.throw > 0) {
    cl0 = 0.4;
    const k = 1 - o.throw / 0.3;
    set(a0, -2.9 + k * 2.3, 0, -0.2);
    set(e0, -0.2);
    u.torso.rotation.y = 0.35 * (1 - k);
  }
  if (o.gun) {
    cl0 = 0.9;
    cl1 = o.gun.two ? 0.75 : 0.6;
    const p_ = o.gun.pitch || 0,
      kick = o.gun.kick || 0,
      two = o.gun.two;
    set(a0, -1.5708 + p_ - kick * (two ? 0.3 : 0.46), two ? 0.12 : 0, two ? 0.1 : 0.05);
    set(e0, -0.04 - kick * (two ? 0.22 : 0.34));
    set(h0, -kick * 0.35, 0, 0);
    u.torso.rotation.set(0.06 + (speed < 0.1 ? 0.03 : 0) - kick * 0.07, two ? -0.28 : -0.1, 0);
    set(a1, -1.45 + p_ - kick * 0.12, two ? -0.35 : -0.2, two ? -0.52 : -0.66);
    set(e1, two ? -0.5 : -0.28);
    set(u.head, p_ * 0.4 + 0.02, two ? 0.22 : 0.06);
    if (speed < 0.2) {
      set(l0, -0.28);
      set(k0, 0.3);
      set(f0, -0.02);
      set(l1, 0.2, 0, 0.05);
      set(k1, 0.16);
      set(f1, -0.36, 0.3, 0);
      drop = 0.035;
    }
  }
  if (o.swing > 0) {
    cl0 = cl1 = 1;
    const k = 1 - o.swing / 0.4,
      hit = smooth(0.25, 0.65, k);
    const wnd = smooth(0, 0.3, k),
      str = smooth(0.3, 0.62, k);
    set(a0, -1.7 - wnd * 1.15 + str * 1.95, 0, -0.35 * (1 - str));
    set(e0, -0.9 + wnd * 0.15 + str * 0.7);
    set(a1, -1.2, 0, -0.5);
    set(e1, -0.9);
    u.torso.rotation.set(-0.2 * wnd + 0.55 * str, -0.5 * wnd + 0.9 * str, 0);
    u.head.rotation.x = 0.1 * str - 0.15 * wnd;
    if (speed < 0.2) {
      set(l0, -0.4);
      set(k0, 0.4);
      set(l1, 0.35);
      set(k1, 0.2);
      drop = 0.05;
      flat = true;
    }
  }
  if (o.reach > 0) {
    const k = Math.sin(clamp(o.reach, 0, 1) * Math.PI);
    set(a0, -1.25 * k, 0, -0.2);
    set(e0, -0.35);
    u.torso.rotation.x += 0.3 * k;
  }
  if (speed >= 0.1 && o.gesture === 'phone') {
    set(a0, -0.5, 0, 0.14);
    set(e0, -1.6);
    set(u.head, 0.35);
  }
  if (speed >= 0.1 && o.gesture === 'bag') {
    cl1 = 0.85;
    set(a1, 0.05, 0, 0.2);
    set(e1, -0.08);
  }
  if (speed >= 0.1 && o.gesture === 'shovel') {
    cl0 = cl1 = 0.95;
    set(a0, a0.rotation.x * 0.22 - 0.08, 0, 0.1);
    set(e0, -0.1);
    set(h0, -0.1);
  }
  if (o.punch) {
    cl0 = cl1 = 1;
    const { k, n } = o.punch,
      hit = Math.sin(clamp(k, 0, 1) * Math.PI),
      wind = Math.sin(clamp(k * 2.2, 0, 1) * Math.PI) * 0.4;
    if (n === 2) {
      set(l0, -1.7 * hit, 0, -0.1);
      set(k0, 0.15 + 0.9 * (1 - hit));
      set(f0, 0.35);
      set(l1, 0.12);
      set(k1, 0.18);
      u.torso.rotation.set(-0.3 * hit, 0.3 * hit, 0);
      set(a0, -0.65, 0, -0.22);
      set(e0, -1.5);
      set(a1, -0.85, 0, 0.26);
      set(e1, -1.6);
    } else {
      const cross = n === 1,
        A = cross ? a0 : a1,
        E = cross ? e0 : e1,
        Bq = cross ? a1 : a0,
        F = cross ? e1 : e0,
        s_ = cross ? -1 : 1,
        tw = cross ? 0.4 - 1.05 * hit + wind * 0.12 : 0.4 - 0.28 * hit + wind * 0.1;
      set(A, -1.5 * hit - 0.55 * (1 - hit) + wind * 0.3, 0, s_ * (0.06 + 0.1 * (1 - hit)));
      set(E, -1.95 * (1 - hit) - 0.04);
      set(Bq, -0.95, -s_ * 0.35, -s_ * 0.12);
      set(F, -2.0);
      u.torso.rotation.set(0.13 + hit * 0.08, tw, 0);
      u.head.rotation.set(0.06, -tw * 0.7, 0);
      set(u.hips, 0, cross ? -0.5 * hit : -0.12 * hit, 0);
      if (speed < 0.3) {
        set(l1, -0.32 - 0.1 * hit);
        set(k1, 0.25);
        set(l0, 0.24 + (cross ? 0.08 * hit : 0));
        set(k0, 0.22 + (cross ? 0.2 * hit : 0));
        drop = 0.05 + hit * 0.035;
        flat = true;
      }
    }
  } else if (o.guard) {
    cl0 = cl1 = 1;
    set(a1, -1.1, 0, 0.14);
    set(e1, -1.65);
    set(a0, -0.85, 0.4, -0.2);
    set(e0, -2.0);
    u.torso.rotation.set(0.13, 0.4, 0);
    u.head.rotation.set(0.1 + Math.sin(T_ * 4) * 0.02, -0.28, 0);
    if (speed < 0.1) {
      set(l1, -0.3);
      set(k1, 0.3);
      set(l0, 0.24);
      set(k0, 0.24);
      drop = 0.045 + Math.sin(T_ * 4) * 0.014;
      u.hips.rotation.y = -0.12 + Math.sin(T_ * 4) * 0.03;
      flat = true;
    }
  }
  if (o.shove) {
    const k = o.shove.k,
      pull = smooth(0, 0.3, k) * (1 - smooth(0.3, 0.46, k)),
      ext = smooth(0.3, 0.46, k) * (1 - smooth(0.7, 1, k));
    cl0 = cl1 = 0.15;
    set(a0, -0.9 * pull - 1.42 * ext, 0, -0.1 - 0.05 * ext);
    set(e0, -1.95 * pull - 0.12 * ext);
    set(h0, -0.3 * ext, 0, 0);
    set(a1, -0.9 * pull - 1.42 * ext, 0, 0.1 + 0.05 * ext);
    set(e1, -1.95 * pull - 0.12 * ext);
    set(h1, -0.3 * ext, 0, 0);
    u.torso.rotation.set(-0.12 * pull + 0.36 * ext, 0, 0);
    set(u.head, -0.04 * pull + 0.08 * ext);
    if (speed < 0.3) {
      set(l1, 0.14 * pull - 0.58 * ext);
      set(k1, 0.18 + 0.28 * ext);
      set(l0, 0.1 * pull + 0.36 * ext);
      set(k0, 0.16 + 0.12 * ext);
      drop = 0.045 + 0.05 * ext;
      flat = true;
    }
  }
  if (o.baton) {
    const { k, n } = o.baton,
      wnd = smooth(0, 0.36, k),
      str = smooth(0.36, 0.54, k),
      rec = smooth(0.72, 1, k);
    cl0 = 1;
    cl1 = 0.5;
    const kf = (j, w, s) => {
      const r = j.rotation,
        x = r.x,
        y = r.y,
        z = r.z,
        m = (i, a, b) => lerp(lerp(i, a, wnd), b, str);
      r.set(lerp(m(x, w[0], s[0]), x, rec), lerp(m(y, w[1], s[1]), y, rec), lerp(m(z, w[2], s[2]), z, rec));
    };
    if (n === 1) {
      kf(a0, [-1.35, 0, 0.95], [-1.4, 0, -1.2]);
      kf(e0, [-1.35, 0, 0], [-0.2, 0, 0]);
      kf(a1, [-0.9, 0, 0.4], [-0.7, 0, 0.9]);
      kf(e1, [-1.6, 0, 0], [-1.2, 0, 0]);
      kf(u.torso, [0.1, 0.55, 0], [0.2, -0.85, 0]);
      kf(u.head, [0, 0.35, 0], [0.08, -0.45, 0]);
    } else {
      kf(a0, [-2.75, 0, -0.5], [-0.5, 0, -0.12]);
      kf(e0, [-1.05, 0, 0], [-0.22, 0, 0]);
      kf(a1, [-1.05, 0, 0.3], [-0.45, 0, 0.45]);
      kf(e1, [-1.5, 0, 0], [-0.7, 0, 0]);
      kf(u.torso, [-0.22, -0.55, 0], [0.5, 0.8, 0]);
      kf(u.head, [-0.05, 0.3, 0], [0.22, -0.2, 0]);
    }
    if (speed < 0.3) {
      kf(l1, [0.12, 0, 0], [-0.55, 0, 0]);
      kf(k1, [0.2, 0, 0], [0.4, 0, 0]);
      kf(l0, [0.1, 0, 0], [0.35, 0, 0]);
      kf(k0, [0.2, 0, 0], [0.15, 0, 0]);
      drop = 0.04 + 0.04 * str * (1 - rec);
      flat = true;
    }
  }
  if (o.grab) {
    const g = o.grab.k,
      cf = o.grab.cuff || 0,
      w3 = Math.sin(T_ * 13);
    cl0 = cl1 = 0.4 + 0.5 * g;
    set(a0, -1.05 * g - 0.1 * cf, 0, -0.16 * g + cf * 0.2);
    set(e0, -0.3 * g - 0.9 * cf + w3 * 0.04 * cf);
    set(h0, 0.2 * g, 0, 0);
    set(a1, -1.0 * g - 0.1 * cf, 0, 0.18 * g - cf * 0.2);
    set(e1, -0.35 * g - 0.9 * cf - w3 * 0.04 * cf);
    set(h1, 0.2 * g, 0, 0);
    u.torso.rotation.set(0.26 * g, 0, 0);
    set(u.head, 0.18 * g + cf * 0.2);
    if (speed < 0.3) {
      set(l1, -0.18 * g);
      set(k1, 0.2 * g + 0.1);
      set(l0, 0.12 * g);
      set(k0, 0.18 * g + 0.08);
      drop = 0.04 * g;
      flat = true;
    }
  }
  if (o.cuffed > 0) {
    const c = smooth(0, 1, o.cuffed);
    cl0 = cl1 = 0.15 + 0.5 * c;
    set(a0, 0.72 * c, 0, 0.3 * c);
    set(e0, -0.14 * c);
    set(h0, 0.25 * c, 0, 0);
    set(a1, 0.72 * c, 0, -0.3 * c);
    set(e1, -0.14 * c);
    set(h1, 0.25 * c, 0, 0);
    u.torso.rotation.x += 0.1 * c;
    u.head.rotation.x += 0.34 * c;
    u.head.rotation.y *= 1 - c;
  }
  if (o.stag && o.stag.k > 0) {
    const { k, x, z, club } = o.stag,
      wob = Math.sin(T_ * 17) * k * 0.1;
    if (club) {
      set(a0, -2.35 * k, 0, -0.35 * k);
      set(e0, -1.7 * k);
      cl0 = 0.5;
      a1.rotation.z += 0.5 * k;
      a1.rotation.x -= 0.5 * k;
      u.torso.rotation.x += (0.42 - z * 0.2) * k;
      u.torso.rotation.z += -x * 0.3 * k + wob;
      u.head.rotation.x += (0.3 + z * 0.3) * k;
      u.head.rotation.z += -x * 0.3 * k;
      k0.rotation.x += 0.5 * k;
      k1.rotation.x += 0.4 * k;
      l0.rotation.x -= 0.25 * k;
      l1.rotation.x += 0.2 * k;
      drop += 0.1 * k;
      flat = true;
    } else {
      u.torso.rotation.x += z * 0.55 * k;
      u.torso.rotation.z += -x * 0.45 * k + wob;
      u.head.rotation.x += z * 0.45 * k;
      u.head.rotation.z += -x * 0.3 * k;
      a0.rotation.x -= 1.0 * k;
      a0.rotation.z -= (0.95 + Math.sin(T_ * 11) * 0.18) * k;
      a1.rotation.x -= 0.55 * k;
      a1.rotation.z += (0.5 + Math.sin(T_ * 11 + 2) * 0.18) * k;
      e0.rotation.x -= 0.25 * k;
      e1.rotation.x -= 0.7 * k;
      k0.rotation.x += 0.42 * k;
      k1.rotation.x += 0.3 * k;
      l0.rotation.x -= 0.3 * k;
      l1.rotation.x += 0.18 * k;
      drop += 0.05 * k;
      flat = true;
    }
  }
  if (o.flinch > 0) {
    u.torso.rotation.set(-0.28, 0.28, 0.06);
    set(u.head, -0.34, 0.22, 0.08);
    a0.rotation.z -= 0.4;
    a1.rotation.z += 0.4;
  }
  if (o.hit && o.hit.k > 0) {
    const { k, x, z } = o.hit;
    u.torso.rotation.x += z * 0.5 * k;
    u.torso.rotation.z += -x * 0.4 * k;
    u.head.rotation.x += z * 0.62 * k;
    u.head.rotation.z += -x * 0.35 * k;
    u.head.rotation.y += x * 0.3 * k;
    a0.rotation.x += -0.8 * k;
    a1.rotation.x += -0.55 * k;
    a0.rotation.z -= 0.6 * k;
    a1.rotation.z += 0.6 * k;
    e0.rotation.x -= 0.45 * k;
    e1.rotation.x -= 0.45 * k;
    k0.rotation.x += 0.4 * k;
    k1.rotation.x += 0.25 * k;
    l0.rotation.x -= 0.22 * k;
    l1.rotation.x += 0.18 * k;
    drop += 0.05 * k;
    flat = true;
  }
  if (o.fall > 0 && !o.down) {
    const k = o.fall,
      s2 = Math.sin(k * Math.PI);
    u.arms.forEach((a, i) => {
      set(a, -2.2 * s2 - 0.2 * (1 - k), 0, (i ? 1 : -1) * (0.55 + 0.5 * s2));
      set(u.elbows[i], -0.5 * s2);
    });
    set(l0, -0.5 * s2);
    set(k0, 0.9 * s2);
    set(l1, 0.3 * s2);
    set(k1, 0.5 * s2);
    set(u.head, (o.fd < 0 ? -0.5 : 0.4) * s2, 0, 0);
    u.torso.rotation.x = (o.fd < 0 ? -0.2 : 0.3) * s2;
  }
  if (o.rise > 0 && o.rise < 1 && !o.down) {
    const r = o.rise,
      kn = Math.sin(Math.min(1, r * 1.2) * Math.PI);
    set(l0, -1.15 * kn);
    set(k0, 1.6 * kn);
    set(l1, -0.3 * kn);
    set(k1, 0.9 * kn);
    set(f0, 0.4 * kn);
    set(a0, 0.35 * kn, 0, -0.3 * kn);
    set(a1, 0.35 * kn, 0, 0.3 * kn);
    set(e0, -0.12);
    set(e1, -0.12);
    u.torso.rotation.x = (o.fd < 0 ? 0.7 : -0.45) * kn;
    set(u.head, (o.fd < 0 ? -0.35 : 0.3) * kn, 0, 0);
    drop = 0.12 * kn;
    flat = true;
  }
  if (o.panic) {
    u.arms.forEach((a, i) => {
      set(a, -2.5 + Math.sin(t * 2 + i * 3) * 0.4, 0, (i ? 1 : -1) * 0.4);
      set(u.elbows[i], -0.7 + Math.sin(t * 2 + i) * 0.3);
    });
    u.head.rotation.y = Math.sin(T_ * 5) * 0.5;
  }
  if (o.down) {
    if (o.fd > 0) {
      u.arms.forEach((a, i) => {
        set(a, -2.7, 0, (i ? 1 : -1) * 0.35);
        set(u.elbows[i], -0.3);
      });
      set(l0, 0.12, 0, -0.14);
      set(l1, 0, 0, 0.12);
      set(k0, 0.1);
      set(k1, 0.4);
      set(f0, 0.5);
      set(f1, 0.3);
      set(u.head, -0.1, 0.9, 0.1);
    } else {
      u.arms.forEach((a, i) => {
        set(a, -2.1 + i * 0.9, 0, (i ? 1 : -1) * 0.9);
        set(u.elbows[i], -0.45);
      });
      set(l0, -0.35, 0, -0.12);
      set(l1, 0, 0, 0.1);
      set(k0, 0.2);
      set(k1, 0.7);
      set(f0, 0.4);
      set(f1, 0.5);
      set(u.head, 0.1, 0.5, 0.2);
    }
    if (!o.dead) u.torso.rotation.x += Math.sin(T_ * 2.3) * 0.03;
    if (o.jolt > 0) {
      const k = o.jolt;
      u.torso.rotation.x += k * 0.8;
      u.head.rotation.x += k * 0.5;
      a0.rotation.x += k;
      a1.rotation.x += k;
      a0.rotation.z -= k * 0.5;
      a1.rotation.z += k * 0.5;
      l0.rotation.x -= k * 0.7;
      l1.rotation.x += k * 0.6;
      k0.rotation.x += k * 0.6;
    }
    bob = 0;
  }
  if (flat) u.legs.forEach((l, i) => set(u.feet[i], -(l.rotation.x + u.knees[i].rotation.x), 0, 0));
  if (o.duck > 0 || o.seat > 0) {
    const d = o.duck || 0,
      st = o.step || 0,
      sv = o.seat || 0,
      L = (j, x, y = 0, z = 0) =>
        j.rotation.set(lerp(j.rotation.x, x, sv), lerp(j.rotation.y, y, sv), lerp(j.rotation.z, z, sv));
    if (d > 0) {
      u.torso.rotation.set(0.95 * d, 0.12 * d, 0);
      set(u.head, -0.5 * d);
      set(u.hips, 0.08 * d);
      set(l1, -0.95 * d);
      set(k1, 1.5 * d);
      set(l0, -(0.85 + 0.6 * st) * d);
      set(k0, (1.35 - 0.25 * st) * d);
      set(a0, -1.1 * d, 0, -0.18);
      set(e0, -0.5 * d);
      set(a1, -0.5 * d, 0, 0.3);
      set(e1, -0.7 * d);
      u.legs.forEach((l, i) => set(u.feet[i], -(l.rotation.x + u.knees[i].rotation.x), 0, 0));
      drop = 0.32 * d;
      bob = 0;
    }
    if (sv > 0) {
      cl0 = cl1 = lerp(cl0, 0.65, sv);
      L(u.torso, -0.12);
      L(u.head, 0.1);
      L(u.hips, 0);
      [-1, 1].forEach((sg, i) => {
        L(u.legs[i], -1.45, 0, sg * 0.06);
        L(u.knees[i], 1.15);
        L(u.feet[i], 0.2);
        L(u.arms[i], -0.62, 0, -sg * 0.03);
        L(u.elbows[i], -0.72, 0, -sg * 0.1);
        L(u.hands[i], -0.1);
      });
      drop *= 1 - sv;
      bob *= 1 - sv;
    }
  }
  u.fg.forEach((f, i) => {
    const c = i ? cl1 : cl0,
      sg = i ? -1 : 1;
    f.rotation.set(0, 0, sg * c * 1.25);
    u.fq[i].rotation.set(0, 0, sg * c * 1.35);
  });
  {
    const bt = !!o.baton;
    if (u.baton) u.baton.visible = bt;
    if (u.gun) u.gun.visible = !(bt || o.grab || o.shove || o.cuffed > 0.3);
  }
  const act =
      o.swing > 0 ||
      o.throw > 0 ||
      o.gun ||
      o.punch ||
      o.shove ||
      o.baton ||
      o.grab ||
      (o.stag && o.stag.k > 0) ||
      (o.hit && o.hit.k > 0) ||
      o.jolt > 0 ||
      o.fall > 0 ||
      o.duck > 0 ||
      o.seat > 0,
    k = dt > 0 ? 1 - Math.exp(-dt * (act ? 30 : speed > 2.5 ? 24 : 13)) : 1;
  joints.forEach((j, i) => {
    const p_ = prev[i],
      r = j.rotation;
    r.set(lerp(p_[0], r.x, k), lerp(p_[1], r.y, k), lerp(p_[2], r.z, k));
  });
  if (
    u.gun &&
    u.gunK &&
    !o.down &&
    !o.dead &&
    !o.fall &&
    !o.hit &&
    !o.rise &&
    !o.duck &&
    !o.seat &&
    ((o.swing > 0 && u.gunK === 'bat') || (o.gun && o.gun.two && GRIP[u.gunK]))
  ) {
    m.updateMatrixWorld(true);
    const gp = o.swing > 0 ? GRIP.bat : GRIP[u.gunK];
    _iP.set(0.8, -0.6, -0.15).applyQuaternion(u.torso.getWorldQuaternion(_iQ));
    armTo(u.arms[1], u.elbows[1], u.gun.localToWorld(_iZ.set(gp[0], gp[1], gp[2])), _iP);
  }
  if (
    speed < 0.1 &&
    o.gesture === 'shovel' &&
    u.shovel &&
    !o.down &&
    !o.dead &&
    !o.fall &&
    !o.hit &&
    !o.panic &&
    !o.rise
  ) {
    m.updateMatrixWorld(true);
    const g = u.shovel;
    _iP.set(0.9, -0.5, -0.35).applyQuaternion(u.torso.getWorldQuaternion(_iQ));
    armTo(u.arms[1], u.elbows[1], g.localToWorld(_iZ.set(0.015, 0.15, 0.03)), _iP);
  }
  u.body.position.y = lerp(py, bob - drop, dt > 0 ? 1 - Math.exp(-dt * 26) : 1);
  u.hips.position.y = 0.96;
  u.hips.position.x = lerp(hx, u.hips.position.x, k);
  const upright = !o.down && !o.air && o.gesture !== 'sit' && !(o.duck > 0 || o.seat > 0);
  u.body.rotation.z = upright ? clamp(-q_.yr * speed * 0.014, -0.2, 0.2) : 0;
  u.body.rotation.x = upright ? clamp(q_.acc * 0.011, -0.1, 0.13) * (speed > 0.3 ? 1 : 0) : 0;
}
const SKINS = ['#e0ae8e', '#c6926d', '#a4704c', '#7c4f35', '#583624', '#ecc3a6'],
  HAIRS = ['#17110d', '#2b1d14', '#4e321d', '#9a763f', '#6e2a1a', '#85858a'];
const JACKETS = [
    '#2f4a63',
    '#6f2f35',
    '#3d5140',
    '#a8792c',
    '#2a2d33',
    '#6d4460',
    '#8f4a28',
    '#4d6274',
    '#bfb6a4',
    '#1e555a',
  ],
  PANTS = ['#2b2e36', '#34425a', '#4b4036', '#1c1d21', '#52514c', '#3f5578'];
const CROWD = (() => {
  let s = 977;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    pk = a => a[(r() * a.length) | 0];
  return Array.from({ length: 36 }, (_, i) => {
    const f = i % 5 < 2,
      top = pk(['jacket', 'jacket', 'jacket', 'jacket', 'suit', 'tee']),
      hat = top === 'suit' ? 'none' : pk(['none', 'none', 'none', 'beanie', 'beanie', 'cap', 'hood']),
      J = pk(JACKETS);
    return {
      skin: SKINS[i % SKINS.length],
      hair: pk(HAIRS),
      eyes: pk(['#3a2a1e', '#2d4257', '#31402c', '#241a14']),
      jacket: J,
      pants: top === 'suit' ? shade(J, 0.8) : pk(PANTS),
      top,
      shirt: pk(['#d8d3c8', '#7d2a2a', '#26282e', '#c9a24a', '#41607c']),
      hat,
      hatC: pk(JACKETS),
      scarf: top === 'jacket' && r() < 0.35 ? pk(JACKETS) : null,
      gloves: top === 'jacket' && r() < 0.4 ? '#1b1c20' : null,
      boots: pk(['#2a211c', '#17171a', '#6a4a2c', '#8f887c', '#3b2f27']),
      f,
      style: f
        ? pk(['long', 'long', 'pony', 'short', 'afro'])
        : pk(['short', 'short', 'short', 'buzz', 'bald', 'afro']),
      beard: !f && r() < 0.3,
      glasses: r() < 0.14,
      build: f ? 0.9 + r() * 0.12 : 0.94 + r() * 0.2,
    };
  });
})();
const randomLook = () => ({ ...pick(CROWD) });

const TYPES = {
  sedan: {
    name: 'Marten',
    L: 4.7,
    W: 2.0,
    max: 30,
    acc: 13,
    turn: 2.1,
    body: [0.3],
    cab: [-1.62, -0.92, 0.3, 1.08, 1.54],
    wr: 0.37,
    ax: [-1.42, 1.46],
    nose: 0.84,
    top: [
      [-2.35, 0.84],
      [-2.2, 0.99],
      [-1.6, 1.02],
      [-0.6, 0.99],
      [0.5, 0.975],
      [1.1, 0.97],
      [1.46, 0.95],
      [1.95, 0.88],
      [2.35, 0.7],
    ],
  },
  coupe: {
    name: 'Lynx GT',
    L: 4.5,
    W: 2.04,
    max: 40,
    acc: 19,
    turn: 2.35,
    body: [0.26],
    cab: [-1.62, -0.8, 0.1, 1.0, 1.38],
    wr: 0.37,
    ax: [-1.34, 1.4],
    nose: 0.78,
    spoiler: true,
    top: [
      [-2.25, 0.82],
      [-2.1, 0.95],
      [-1.4, 0.98],
      [-0.5, 0.93],
      [0.4, 0.91],
      [1.0, 0.91],
      [1.4, 0.91],
      [1.85, 0.8],
      [2.25, 0.6],
    ],
  },
  suv: {
    name: 'Boreal 4x4',
    L: 4.8,
    W: 2.12,
    max: 28,
    acc: 12,
    turn: 1.9,
    body: [0.42],
    cab: [-2.3, -2.05, 0.4, 1.1, 1.94],
    wr: 0.44,
    ax: [-1.46, 1.5],
    nose: 0.88,
    rack: true,
    top: [
      [-2.4, 0.98],
      [-2.3, 1.16],
      [-1.4, 1.18],
      [0, 1.14],
      [1.1, 1.13],
      [1.5, 1.12],
      [2.1, 1.04],
      [2.4, 0.84],
    ],
  },
  pickup: {
    name: 'Mule',
    L: 5.2,
    W: 2.12,
    max: 27,
    acc: 11,
    turn: 1.8,
    body: [0.44],
    cab: [-0.62, -0.45, 0.65, 1.34, 1.92],
    wr: 0.44,
    ax: [-1.65, 1.7],
    nose: 0.88,
    bed: true,
    top: [
      [-2.6, 1.0],
      [-2.48, 1.12],
      [-1.2, 1.14],
      [0, 1.13],
      [1.3, 1.12],
      [1.75, 1.09],
      [2.35, 1.02],
      [2.6, 0.82],
    ],
  },
  van: {
    name: 'Courier Van',
    L: 5.0,
    W: 2.12,
    max: 25,
    acc: 10,
    turn: 1.8,
    body: [0.4],
    cab: [0.14, 0.2, 1.2, 1.92, 2.08],
    wr: 0.41,
    ax: [-1.52, 1.62],
    nose: 0.9,
    van: true,
    top: [
      [-2.5, 0.98],
      [-2.4, 1.14],
      [0, 1.14],
      [1.5, 1.1],
      [2.1, 1.0],
      [2.5, 0.74],
    ],
  },
};
function extrudeSide(shape, w, bevel) {
  const g = new T.ExtrudeGeometry(shape, {
    depth: w - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.translate(0, 0, -(w - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}
const glassMat = new T.MeshPhongMaterial({
  color: col('#0b141d'),
  shininess: 180,
  specular: 0x9fb2c6,
  envMap,
  reflectivity: 0.38,
  combine: T.AddOperation,
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
});
const headMat = new T.MeshBasicMaterial({ color: new T.Color(1.5, 1.4, 1.1) }),
  tailMat = new T.MeshBasicMaterial({ color: 0x8a100c }),
  brakeMat = new T.MeshBasicMaterial({ color: 0xff2a1c });
const sirenR = new T.MeshBasicMaterial({ color: 0xff2418 }),
  sirenB = new T.MeshBasicMaterial({ color: 0x2060ff });
const paintCache = {},
  carCache = {},
  wheelCache = {};
const paint = h =>
  paintCache[h] ||
  (paintCache[h] = new T.MeshPhongMaterial({
    color: col(h),
    shininess: 120,
    specular: 0x50555f,
    envMap,
    reflectivity: 0.24,
    combine: T.MixOperation,
  }));
const rimMat = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 80,
  specular: 0x555a60,
  envMap,
  reflectivity: 0.12,
  combine: T.MixOperation,
});
const cabMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  metalness: 0,
  emissive: col('#1b1d22'),
});
function wheelGeo(r) {
  if (wheelCache[r]) return wheelCache[r];
  const m = merger(),
    w = 0.15;
  m.add(
    lathe(
      [
        [r * 0.64, -w * 0.86],
        [r * 0.74, -w],
        [r * 0.9, -w * 0.99],
        [r * 0.975, -w * 0.82],
        [r, -w * 0.6],
        [r * 0.97, -w * 0.52],
        [r, -w * 0.44],
        [r, -w * 0.12],
        [r * 0.97, -w * 0.04],
        [r * 0.97, w * 0.04],
        [r, w * 0.12],
        [r, w * 0.44],
        [r * 0.97, w * 0.52],
        [r, w * 0.6],
        [r * 0.975, w * 0.82],
        [r * 0.9, w * 0.99],
        [r * 0.74, w],
        [r * 0.64, w * 0.86],
      ],
      28
    ),
    '#141518',
    0,
    0,
    0,
    0,
    0,
    1.5708
  );
  m.add(new T.CylinderGeometry(r * 0.64, r * 0.64, w * 1.5, 24, 1, true), '#2a2d33', 0, 0, 0, 0, 0, 1.5708);
  for (const s of [-1, 1]) {
    m.add(new T.CircleGeometry(r * 0.63, 24), '#24262c', s * w * 0.55, 0, 0, 0, s * 1.5708, 0);
    m.add(new T.CylinderGeometry(r * 0.4, r * 0.4, 0.04, 20), '#6f757e', s * w * 0.62, 0, 0, 0, 0, 1.5708);
    m.add(new T.TorusGeometry(r * 0.595, r * 0.052, 8, 30), '#cdd3da', s * w * 0.93, 0, 0, 0, 1.5708, 0);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283;
      for (const q of [-0.13, 0.13]) {
        const b = a + q * 0.62;
        m.add(
          unitBox,
          '#bfc5cd',
          s * w * 0.86,
          Math.cos(b) * r * 0.36,
          Math.sin(b) * r * 0.36,
          b + q * 0.55,
          0,
          0,
          0.035,
          r * 0.46,
          r * 0.07
        );
      }
    }
    m.add(
      new T.CylinderGeometry(r * 0.16, r * 0.2, 0.07, 14),
      '#d8dde3',
      s * w * 0.92,
      0,
      0,
      0,
      0,
      s * -1.5708
    );
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283 + 0.63;
      m.add(
        lowG,
        '#3a3d44',
        s * w * 1.07,
        Math.cos(a) * r * 0.095,
        Math.sin(a) * r * 0.095,
        0,
        0,
        0,
        0.012,
        r * 0.028,
        r * 0.028
      );
    }
  }
  return (wheelCache[r] = m.build());
}
const shadowTex = tex(
  128,
  128,
  g => {
    for (let i = 0; i < 22; i++) {
      const p = 8 + i * 1.9;
      g.fillStyle = `rgba(0,0,0,${0.045 + i * 0.002})`;
      g.beginPath();
      const w = 128 - p * 2,
        r = Math.max(4, 26 - i);
      g.moveTo(p + r, p);
      g.arcTo(p + w, p, p + w, p + w, r);
      g.arcTo(p + w, p + w, p, p + w, r);
      g.arcTo(p, p + w, p, p, r);
      g.arcTo(p, p, p + w, p, r);
      g.fill();
    }
  },
  false
);
const blobMat = new T.MeshBasicMaterial({
  map: shadowTex,
  transparent: true,
  depthWrite: false,
  opacity: 0.85,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function spline(pts, z) {
  const n = pts.length;
  if (z <= pts[0][0]) return pts[0][1];
  if (z >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0;
  while (pts[i + 1][0] < z) i++;
  const p0 = pts[Math.max(0, i - 1)],
    p1 = pts[i],
    p2 = pts[i + 1],
    p3 = pts[Math.min(n - 1, i + 2)],
    h = p2[0] - p1[0],
    u = (z - p1[0]) / h,
    slope = (a, b) => (b[1] - a[1]) / (b[0] - a[0] || 1),
    d = slope(p1, p2),
    tangent = s0 => (s0 * d <= 0 ? 0 : (2 * s0 * d) / (s0 + d)),
    m1 = (i ? tangent(slope(p0, p1)) : d) * h,
    m2 = (i < n - 2 ? tangent(slope(p2, p3)) : d) * h,
    u2 = u * u,
    u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2;
}
const cabZ = c => c.cab[3] - 0.98;
function carShape(c) {
  const hl = c.L / 2,
    W = c.W / 2,
    sill = c.body[0],
    wr = c.wr,
    R = wr + 0.085,
    [D, C, B, A, roof] = c.cab,
    tub = sill + 0.2,
    bed = c.bed ? [-hl + 0.16, D - 0.1, 0.78] : null,
    back = c.van ? D + 0.04 : D + 0.2,
    cowl = A - 0.04;
  const hw = z => {
    const e = hl - Math.abs(z),
      k = smooth(0, 0.62, e),
      arch = c.ax.reduce((s, a) => s + Math.exp(-((z - a) ** 2) / 0.16), 0);
    return (
      W *
      (c.nose + (1 - c.nose) * k) *
      (e < 0.07 ? 0.955 + (0.045 * e) / 0.07 : 1) *
      (1 + 0.018 * arch - 0.012)
    );
  };
  const top = z => spline(c.top, z);
  const crown = z => {
    const y = top(z);
    if (z > cowl) return y + 0.065 * Math.sin(clamp((z - cowl) / (hl - cowl), 0, 1) * Math.PI * 0.85 + 0.25);
    if (z < back) return y + (c.van ? 0 : 0.045);
    return y + 0.02;
  };
  const archY = z => {
    let y = null;
    for (const a of c.ax) {
      const d = z - a;
      if (Math.abs(d) < R) {
        const v = wr + Math.sqrt(R * R - d * d);
        y = y == null ? v : Math.max(y, v);
      }
    }
    return y;
  };
  const section = z => {
    const w = hw(z),
      e = hl - Math.abs(z),
      s = sill + 0.13 * (1 - smooth(0, 0.55, e)),
      yt = top(z),
      a = archY(z),
      f = k => lerp(s, yt, k),
      m = (y, off) => (a == null ? y : Math.max(y, a + off));
    const P = [
      [0, s],
      a == null ? [w * 0.76, s] : [w - 0.44, s],
      a == null ? [w * 0.9, s + 0.012] : [w - 0.44, a],
      a == null ? [w * 0.972, s + 0.07] : [w * 0.985, a],
      [w * 0.993, m(Math.max(s + 0.17, f(0.4)), 0.022)],
      [w * 1.004, m(f(0.62), 0.045)],
      [w * 0.975, m(yt - 0.1, 0.068)],
      [w * 0.935, m(yt - 0.028, 0.088)],
      [w * 0.862, yt + 0.006],
    ];
    const cab = z > back && z < cowl,
      inBed = bed && z > bed[0] && z < bed[1];
    if (cab) P.push([w - 0.19, yt - 0.035], [w - 0.19, tub], [0, tub]);
    else if (inBed) {
      const f_ = a == null ? bed[2] : Math.max(bed[2], a + 0.03);
      P.push([w - 0.17, yt + 0.002], [w - 0.17, f_], [0, bed[2]]);
    } else {
      const cr = crown(z);
      P.push([w * 0.62, lerp(yt, cr, 0.72)], [w * 0.3, lerp(yt, cr, 0.94)], [0, cr]);
    }
    return { z, P, open: cab ? 'cab' : inBed ? 'bed' : null, arch: a != null, e };
  };
  return { hl, W, sill, wr, R, D, C, B, A, roof, tub, back, cowl, bed, hw, top, crown, archY, section };
}
function roofEdge(c, S) {
  const { D, C, B, A, roof } = S,
    rw = S.W * 0.862 * (c.van ? 0.9 : 0.79);
  const raw = z => {
    if (z > B) {
      const t = clamp((z - B) / (A - B), 0, 1);
      return [lerp(rw, S.hw(A) * 0.85, t), roof - (roof - S.top(A) - 0.012) * (t * 0.8 + t * t * 0.2)];
    }
    if (z < C) {
      const t = clamp((C - z) / (C - D || 1), 0, 1);
      return [lerp(rw, S.hw(D) * 0.85, t), roof - (roof - S.top(D) - 0.012) * (t * 0.72 + t * t * 0.28)];
    }
    return [rw, roof + 0.018 * Math.sin((Math.PI * (z - C)) / (B - C))];
  };
  return z => {
    if (z <= D + 0.001 || z >= A - 0.001) return raw(z);
    let k = 0;
    for (const j of [B, C]) k = Math.max(k, 1 - Math.abs(z - j) / 0.2);
    if (k <= 0) return raw(z);
    const a = raw(z - 0.09),
      b = raw(z),
      d = raw(z + 0.09);
    return [lerp(b[0], (a[0] + 2 * b[0] + d[0]) / 4, k), lerp(b[1], (a[1] + 2 * b[1] + d[1]) / 4, k)];
  };
}
function triGeo(P, N) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  if (N) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  else g.computeVertexNormals();
  return g;
}
function carGeos(type) {
  if (carCache[type]) return carCache[type];
  const c = TYPES[type],
    S = carShape(c),
    { hl, W, sill, wr, R, D, C, B, A, roof, tub, back, cowl, bed } = S;
  const cuts = [];
  for (const a of c.ax) cuts.push(a - R, a + R);
  cuts.push(back, cowl);
  if (bed) cuts.push(bed[0], bed[1]);
  let zs = [];
  for (let z = -hl; z < hl - 0.02; z += 0.085) zs.push(z);
  zs.push(hl - 0.03, hl);
  for (const a of c.ax) for (let k = -5; k <= 5; k++) zs.push(a + (k / 5) * R * 0.995);
  zs = zs.filter(z => !cuts.some(q => Math.abs(z - q) < 0.012));
  for (const q of cuts) zs.push(q - 0.001, q + 0.001);
  zs.sort((a, b) => a - b);
  zs = zs.filter((z, i) => !i || z - zs[i - 1] > 0.0015);
  const sec = zs.map(S.section),
    J = sec[0].P.length,
    wall = i => sec[i + 1].z - sec[i].z < 0.004;
  const faces = [],
    acc = new Map(),
    va = V(),
    vb = V(),
    vn = V();
  let run = 0;
  const nkey = (i, j, g) => i * 4096 + j * 64 + g;
  for (let i = 0; i < sec.length - 1; i++) {
    const isWall = wall(i),
      gid = isWall ? 1 : 0;
    if (isWall) run++;
    for (let j = 0; j < J - 1; j++) {
      const a = sec[i],
        b = sec[i + 1],
        open = a.open || b.open,
        arch = a.arch || b.arch,
        e = Math.min(a.e, b.e),
        group = isWall ? 7 : j < 3 ? 0 : open && j >= 8 ? 2 + (j - 8) : 1;
      let cls = j < 3 ? (arch && j > 0 ? 'well' : 'trim') : e < 0.34 && j < 4 ? 'trim' : 'body';
      if (cls === 'body' && j < 8) {
        const z = (a.z + b.z) / 2;
        if ((z > C - 0.02 && z < cowl - 0.06 && !c.van) || (c.van && z > D + 0.05 && z < cowl - 0.06))
          cls = 'door';
      }
      if (open && j >= 8) {
        if (isWall) cls = a.open === 'bed' || b.open === 'bed' ? 'trim' : 'inner';
        else if (j > 8) cls = a.open === 'bed' ? (j === 9 ? 'body' : 'trim') : 'inner';
      }
      const q = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ].map(([s, t]) => ({ p: V(sec[s].P[t][0], sec[s].P[t][1], sec[s].z), k: nkey(s, t, group) }));
      for (const tri of [
        [q[0], q[1], q[3]],
        [q[1], q[2], q[3]],
      ]) {
        va.subVectors(tri[1].p, tri[0].p);
        vb.subVectors(tri[2].p, tri[0].p);
        vn.crossVectors(va, vb);
        if (vn.lengthSq() < 1e-12) continue;
        for (const v of tri) {
          let n = acc.get(v.k);
          if (!n) acc.set(v.k, (n = V()));
          n.add(vn);
        }
        faces.push({ tri, cls, j, qz: (a.z + b.z) / 2 });
      }
    }
    if (isWall) run++;
  }
  const bag = {
      body: [[], []],
      door: [[], []],
      doorD: [[], []],
      trim: [[], []],
      well: [[], []],
      inner: [[], []],
    },
    hz = cowl - 0.06,
    dl = Math.min(1.25, (c.cab[3] - c.cab[1]) * 0.6);
  const emit = (cls, p, n) => {
    bag[cls][0].push(p.x, p.y, p.z);
    bag[cls][1].push(n.x, n.y, n.z);
  };
  for (const f of faces) {
    const pts = f.tri.map(v => ({ p: v.p, n: acc.get(v.k).clone().normalize() })),
      span = f.qz > hz - dl && f.qz < hz + 0.01,
      own =
        span && (f.cls === 'door' || (f.cls === 'body' && f.j === 8))
          ? 'doorD'
          : span && f.cls === 'inner' && f.j === 9
            ? null
            : f.cls;
    if (own) for (const v of pts) emit(own, v.p, v.n);
    for (const v of [pts[0], pts[2], pts[1]]) emit(f.cls, V(-v.p.x, v.p.y, v.p.z), V(-v.n.x, v.n.y, v.n.z));
  }
  let dz0 = null,
    dz1 = null;
  if (bag.doorD[0].length) {
    dz0 = 1e9;
    dz1 = -1e9;
    const P = bag.doorD[0];
    for (let i = 2; i < P.length; i += 3) {
      dz0 = Math.min(dz0, P[i]);
      dz1 = Math.max(dz1, P[i]);
    }
  }
  for (const [s, dir] of [
    [sec[sec.length - 1], 1],
    [sec[0], -1],
  ]) {
    const n = V(0, 0, dir),
      mid = V(0, (s.P[0][1] + s.P[J - 1][1]) / 2, s.z + dir * 0.012);
    for (let j = 0; j < J - 1; j++) {
      const a = V(s.P[j][0], s.P[j][1], s.z),
        b = V(s.P[j + 1][0], s.P[j + 1][1], s.z),
        cls = j < 4 ? 'trim' : 'body';
      const tris =
        dir > 0
          ? [
              [mid, a, b],
              [mid, V(-b.x, b.y, b.z), V(-a.x, a.y, a.z)],
            ]
          : [
              [mid, b, a],
              [mid, V(-a.x, a.y, a.z), V(-b.x, b.y, b.z)],
            ];
      for (const t of tris) for (const p of t) emit(cls, p, n);
    }
  }
  const geoOf = cls => triGeo(bag[cls][0], bag[cls][1]);
  const d = merger(),
    bodyM = merger(),
    doorM = merger(),
    roofM = merger(),
    ci = merger(),
    dci = merger(),
    doorP = merger(),
    glassP = [];
  const zRear = dz0 != null ? dz0 : (C + B) / 2 - 0.14;
  bodyM.add(geoOf('body'), '#ffffff');
  if (bag.door[0].length) doorM.add(geoOf('door'), '#ffffff');
  let doorD = null;
  const hx = S.hw(hz);
  if (bag.doorD[0].length) doorD = geoOf('doorD');
  d.add(geoOf('trim'), '#1b1d22');
  d.add(geoOf('well'), '#07080a');
  if (bag.inner[0].length)
    ci.add(
      geoOf('inner'),
      (() => {
        const f = col('#3a3c43'),
          w = col('#5a5e68'),
          ty = c.body[0] + 0.23;
        return (x, y) => (y < ty ? f : w);
      })()
    );
  const E = roofEdge(c, S),
    zr = [];
  for (let k = 0; k <= 34; k++) zr.push(lerp(D, A, k / 34));
  for (const j of [C, B]) zr.push(j);
  zr.sort((a, b) => a - b);
  const belt = z => [S.hw(z) * 0.85, S.top(z) + 0.004];
  const strip = (list, z0, z1, fa, fb, only) => {
    const zz = [z0, ...zr.filter(z => z > z0 + 0.01 && z < z1 - 0.01), z1];
    for (let i = 1; i < zz.length; i++) {
      const p = zz[i - 1],
        q = zz[i];
      for (const s of only ? [only] : [1, -1]) {
        const a0 = fa(p),
          a1 = fa(q),
          b0 = fb(p),
          b1 = fb(q),
          v = (o, z) => [s * o[0], o[1], z];
        const t = [v(a0, p), v(b0, p), v(a1, q), v(b0, p), v(b1, q), v(a1, q)];
        if (s < 0)
          for (let k = 0; k < 6; k += 3) {
            const tmp = t[k + 1];
            t[k + 1] = t[k + 2];
            t[k + 2] = tmp;
          }
        for (const x of t) list.push(...x);
      }
    }
  };
  const solid = (z0, z1, fa, fb, m = roofM) => {
    const P = [];
    strip(P, z0, z1, fa, fb);
    const g = triGeo(P);
    m.add(g, '#ffffff');
    const Q = [];
    for (let k = 0; k < P.length; k += 9)
      Q.push(P[k], P[k + 1], P[k + 2], P[k + 6], P[k + 7], P[k + 8], P[k + 3], P[k + 4], P[k + 5]);
    const g2 = triGeo(Q);
    g2.scale(0.995, 0.998, 1);
    ci.add(g2, '#4a4d55');
  };
  const glassFrom = c.van ? D : c.bed ? C + 0.06 : C - (type === 'suv' ? -0.0 : 0.06),
    sideFrom = type === 'suv' ? D + 0.2 : Math.max(D + 0.02, glassFrom);
  const dg0 = Math.max(hz - dl, sideFrom),
    dg1 = Math.min(hz, A),
    doorGlassP = [];
  if (dg1 - dg0 > 0.25) {
    strip(glassP, sideFrom, dg0, belt, E);
    strip(glassP, dg0, dg1, belt, E, -1);
    strip(doorGlassP, dg0, dg1, belt, E, 1);
    strip(glassP, dg1, A, belt, E);
  } else strip(glassP, sideFrom, A, belt, E);
  if (sideFrom > D + 0.03) solid(D, sideFrom, belt, E);
  const deck = (list, z0, z1, q0, q1, bulge) => {
    const zz = [z0, ...zr.filter(z => z > z0 + 0.01 && z < z1 - 0.01), z1];
    for (let i = 1; i < zz.length; i++) {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const qa = lerp(q0, q1, k / n),
          qb = lerp(q0, q1, (k + 1) / n),
          p = (z, q) => {
            const e = E(z),
              t = 1 - q * q;
            return [q * e[0], e[1] + 0.045 * t, z + ((bulge * t * (z - z0)) / (z1 - z0 || 1)) * 0];
          };
        list.push(
          ...p(zz[i - 1], qa),
          ...p(zz[i], qa),
          ...p(zz[i - 1], qb),
          ...p(zz[i - 1], qb),
          ...p(zz[i], qa),
          ...p(zz[i], qb)
        );
      }
    }
  };
  deck(glassP, B, A, -1, 1, 0.05);
  {
    const P = [];
    deck(P, C, B, -1, 1, 0);
    const g = triGeo(P);
    roofM.add(g, '#ffffff');
    const Q = [];
    for (let k = 0; k < P.length; k += 9)
      Q.push(
        P[k],
        P[k + 1] - 0.04,
        P[k + 2],
        P[k + 6],
        P[k + 7] - 0.04,
        P[k + 8],
        P[k + 3],
        P[k + 4] - 0.04,
        P[k + 5]
      );
    ci.add(triGeo(Q), '#a6a396');
  }
  if (!c.van) {
    deck(glassP, D, C, -0.86, 0.86, 0);
    for (const [a, b] of [
      [-1, -0.86],
      [0.86, 1],
    ]) {
      const P = [];
      deck(P, D, C, a, b, 0);
      roofM.add(triGeo(P), '#ffffff');
    }
  }
  const tube = (m, pts, r, hex) =>
    m.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.max(4, pts.length * 2), r, 7, false), hex);
  for (const s of [-1, 1]) {
    tube(
      roofM,
      zr.filter((_, i) => i % 2 === 0 || i === zr.length - 1).map(z => V(s * E(z)[0], E(z)[1], z)),
      0.036,
      '#ffffff'
    );
    for (const [z0, z1] of s > 0 && dg1 - dg0 > 0.25
      ? [
          [sideFrom, dg0],
          [dg1, A],
        ]
      : [[sideFrom, A]])
      if (z1 - z0 > 0.06)
        tube(
          d,
          [0, 0.25, 0.5, 0.75, 1].map(t => {
            const z = lerp(z0, z1, t);
            return V(s * (belt(z)[0] + 0.008), belt(z)[1] + 0.008, z);
          }),
          0.02,
          '#272a31'
        );
    if (!c.bed) {
      const z = zRear + 0.01;
      tube(
        d,
        [V(s * (belt(z)[0] + 0.006), belt(z)[1], z), V(s * (E(z)[0] + 0.006), E(z)[1], z - 0.02)],
        0.036,
        '#1c1f25'
      );
    } else
      tube(
        roofM,
        [V(s * belt(D + 0.04)[0], belt(D)[1], D + 0.04), V(s * E(C)[0], E(C)[1], C + 0.03)],
        0.07,
        '#ffffff'
      );
  }
  for (const [z, r] of [
    [A, 0.032],
    [D, 0.032],
  ])
    if (!(c.van && z === D))
      tube(
        d,
        [-1, -0.5, 0, 0.5, 1].map(q => V(q * E(z)[0], E(z)[1] + 0.045 * (1 - q * q), z)),
        r,
        '#14161a'
      );
  for (const z of [B, C])
    tube(
      roofM,
      [-1, -0.5, 0, 0.5, 1].map(q => V(q * E(z)[0], E(z)[1] + 0.045 * (1 - q * q), z)),
      0.022,
      '#ffffff'
    );
  for (const q of [0.1, -0.55]) {
    const z = A - 0.08,
      y = S.top(A) + 0.1;
    d.add(unitBox, '#0b0c0e', q, y, z, 0.62, 0, 0.25, 0.5, 0.014, 0.02);
  }
  const sideX = (z, y) => {
    const P = S.section(z).P;
    for (let j = 3; j < 8; j++)
      if (y >= P[j][1] && y <= P[j + 1][1])
        return lerp(P[j][0], P[j + 1][0], (y - P[j][1]) / (P[j + 1][1] - P[j][1] || 1));
    return P[5][0];
  };
  const seam = z => {
    const yt = S.top(z),
      a = S.archY(z),
      y0 = Math.max(sill + 0.1, (a || 0) + 0.05);
    for (const s of [-1, 1])
      tube(
        d,
        [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => {
          const y = lerp(y0, yt - 0.03, t);
          return V(s * (sideX(z, y) + 0.002), y, z);
        }),
        0.007,
        '#15171c'
      );
  };
  const doorF = dz1 != null ? dz1 + 0.006 : cowl - 0.1,
    doorM_ = zRear - 0.006,
    doorR = Math.max(C + 0.02, c.ax[0] + R + 0.06);
  seam(doorF);
  seam(doorM_);
  if (!c.van && !c.bed) seam(doorR);
  const doorT = merger();
  let doorGlass = null,
    doorTrim = null,
    doorIn = null;
  for (const [hi, z] of (c.van || c.bed ? [zRear + 0.2] : [zRear + 0.2, doorR + 0.17]).entries()) {
    const y = S.top(z) - 0.14;
    for (const s of [-1, 1]) {
      const tg = s === 1 && hi === 0 ? doorT : d;
      tg.add(rbox(0.035, 0.038, 0.19, 0.015), '#c9ced6', s * (sideX(z, y) + 0.01), y, z);
    }
  }
  if (dg1 - dg0 > 0.25 && doorGlassP.length) {
    doorGlass = triGeo(doorGlassP);
    doorGlass.translate(-hx, 0, -hz);
    const zf = [dg0, dg1],
      zs = [0, 0.25, 0.5, 0.75, 1].map(t => lerp(dg0, dg1, t));
    tube(
      doorP,
      zs.map(z => V(E(z)[0] - 0.004, E(z)[1], z)),
      0.03,
      '#ffffff'
    );
    tube(
      doorT,
      zs.map(z => V(belt(z)[0] + 0.004, belt(z)[1] + 0.006, z)),
      0.022,
      '#2a2d34'
    );
    for (const z of zf)
      tube(
        doorP,
        [0, 0.5, 1].map(t => {
          const b = belt(z),
            e = E(z);
          return V(lerp(b[0], e[0], t), lerp(b[1], e[1], t), z);
        }),
        0.026,
        '#ffffff'
      );
  }
  if (!doorT.empty) {
    doorTrim = doorT.build();
    doorTrim.translate(-hx, 0, -hz);
  }
  if (doorD) {
    const P = doorD.attributes.position.array,
      N = doorD.attributes.normal.array,
      nT = P.length / 9,
      ex = new Map(),
      qz = v => Math.round(v * 1000),
      kk = i => qz(P[i * 3]) + ',' + qz(P[i * 3 + 1]) + ',' + qz(P[i * 3 + 2]),
      cx = (x, z) => Math.min(x - 0.012, Math.max(x - 0.11, S.hw(z) - 0.19 + 0.016));
    for (let t = 0; t < nT; t++)
      for (let e = 0; e < 3; e++) {
        const a = t * 3 + e,
          b = t * 3 + ((e + 1) % 3),
          ka = kk(a),
          kb = kk(b),
          id = ka < kb ? ka + '|' + kb : kb + '|' + ka,
          r = ex.get(id);
        if (r) r.n++;
        else ex.set(id, { n: 1, a, b });
      }
    const rim = [],
      rimN = [],
      jam = [],
      jamN = [],
      card = [],
      cardN = [];
    for (const r of ex.values()) {
      if (r.n !== 1) continue;
      const a = r.a * 3,
        b = r.b * 3,
        dx = P[b] - P[a],
        dy = P[b + 1] - P[a + 1],
        dz = P[b + 2] - P[a + 2];
      let ox = dy * N[a + 2] - dz * N[a + 1],
        oy = dz * N[a] - dx * N[a + 2],
        oz = dx * N[a + 1] - dy * N[a];
      const ol = Math.hypot(ox, oy, oz) || 1;
      ox /= ol;
      oy /= ol;
      oz /= ol;
      const A = [P[a], P[a + 1], P[a + 2]],
        B = [P[b], P[b + 1], P[b + 2]],
        A2 = [cx(A[0], A[2]), A[1], A[2]],
        B2 = [cx(B[0], B[2]), B[1], B[2]];
      for (const tri of [
        [A, B, B2],
        [A, B2, A2],
      ])
        for (const v of tri) {
          rim.push(...v);
          rimN.push(ox, oy, oz);
        }
      for (const tri of [
        [A, B2, B],
        [A, A2, B2],
      ])
        for (const v of tri) {
          jam.push(...v);
          jamN.push(-ox, -oy, -oz);
        }
    }
    for (let i = 0; i < nT * 3; i += 3)
      for (const k of [0, 2, 1]) {
        const a = (i + k) * 3;
        card.push(cx(P[a], P[a + 2]), P[a + 1], P[a + 2]);
        cardN.push(-N[a], -N[a + 1], -N[a + 2]);
      }
    dci.add(triGeo(card, cardN), '#5b5f69');
    const zm = (dz0 + dz1) / 2,
      yT = S.top(zm),
      px = (z, y) => cx(sideX(z, y), z);
    dci.add(
      rbox(0.075, 0.07, Math.min(0.62, (dz1 - dz0) * 0.5), 0.028),
      '#7a7f8a',
      px(zm - 0.12, yT - 0.22) - 0.03,
      yT - 0.22,
      zm - 0.12
    );
    dci.add(
      rbox(0.045, 0.036, 0.22, 0.016),
      '#2a2d34',
      px(dz0 + 0.24, yT - 0.12) - 0.02,
      yT - 0.12,
      dz0 + 0.24
    );
    dci.add(rbox(0.04, 0.022, 0.1, 0.01), '#aab0b9', px(zm + 0.2, yT - 0.2) - 0.04, yT - 0.18, zm + 0.2);
    dci.add(
      cylG,
      '#202227',
      px(zm, sill + 0.32) - 0.014,
      sill + 0.32,
      zm - 0.05,
      0,
      0,
      1.5708,
      0.22,
      0.025,
      0.22
    );
    doorIn = dci.build();
    doorIn.translate(-hx, 0, -hz);
    doorP.add(doorD, '#ffffff');
    doorP.add(triGeo(rim, rimN), '#ffffff');
    doorD = doorP.build();
    doorD.translate(-hx, 0, -hz);
    bodyM.add(triGeo(jam, jamN), '#ffffff');
    {
      const z1 = Math.min(dz1, c.ax[1] - R - 0.02),
        zc = (dz0 + z1) / 2,
        w = S.hw(zc),
        xi = w - 0.19,
        xo = w * 0.975,
        y0 = sill + 0.07,
        y1 = tub + 0.004;
      bodyM.add(unitBox, '#ffffff', (xi + xo) / 2, (y0 + y1) / 2, zc, 0, 0, 0, xo - xi, y1 - y0, z1 - dz0);
      ci.add(
        unitBox,
        '#8f959f',
        (xi + xo) / 2 + 0.03,
        y1 + 0.004,
        zc,
        0,
        0,
        0,
        xo - xi - 0.08,
        0.008,
        z1 - dz0 - 0.1
      );
    }
  }
  for (const s of [-1, 1]) {
    const z0 = c.ax[0] + R,
      z1 = c.ax[1] - R;
    tube(
      d,
      [0, 0.5, 1].map(t => {
        const z = lerp(z0 + 0.03, z1 - 0.03, t);
        return V(s * (S.section(z).P[3][0] - 0.006), sill + 0.085, z);
      }),
      0.032,
      '#2c2f36'
    );
    for (const a of c.ax) {
      const pts = [V(s * (S.hw(a - R) * 0.972), sill + 0.07, a - R - 0.012)];
      for (let k = 0; k <= 12; k++) {
        const t = Math.PI - (k / 12) * Math.PI,
          z = a + Math.cos(t) * (R + 0.012),
          y = wr + Math.sin(t) * (R + 0.012);
        pts.push(V(s * (S.hw(z) * 0.987), y, z));
      }
      pts.push(V(s * (S.hw(a + R) * 0.972), sill + 0.07, a + R + 0.012));
      tube(d, pts, 0.03, '#121317');
    }
  }
  for (const s of [-1, 1]) {
    const z = A - 0.16,
      x = belt(z)[0] + 0.13,
      y = S.top(z) + 0.1;
    d.add(unitBox, '#15171b', s * (x - 0.08), y - 0.055, z, 0, 0, s * 0.5, 0.13, 0.035, 0.05);
    roofM.add(sphereG, '#ffffff', s * (x + 0.01), y, z, 0, s * -0.15, 0, 0.082, 0.062, 0.05);
    d.add(unitBox, '#9fb3c6', s * (x + 0.012), y, z - 0.048, 0, s * -0.15, 0, 0.12, 0.082, 0.008);
  }
  const lights = merger(),
    tails = merger(),
    nx = S.hw(hl) * 0.8,
    fy = S.top(hl - 0.06) - 0.085,
    rx = S.hw(-hl) * 0.8,
    ry = S.top(-hl + 0.08) - 0.1,
    low = S.section(hl).P[0][1];
  for (const q of [-1, 1]) {
    d.add(rbox(0.5, 0.19, 0.08, 0.035), '#101216', q * (nx - 0.2), fy, hl - 0.012);
    lights.add(rbox(0.4, 0.115, 0.04, 0.018), '#ffffff', q * (nx - 0.2), fy + 0.012, hl + 0.032);
    d.add(unitBox, '#e08a24', q * (nx - 0.2), fy - 0.06, hl + 0.034, 0, 0, 0, 0.34, 0.022, 0.012);
    d.add(rbox(0.5, 0.2, 0.07, 0.03), '#2a0d0c', q * (rx - 0.2), ry, -hl + 0.012);
    tails.add(rbox(0.42, 0.1, 0.04, 0.018), '#ffffff', q * (rx - 0.2), ry + 0.028, -hl - 0.028);
    d.add(unitBox, '#e8e4da', q * (rx - 0.2), ry - 0.062, -hl - 0.026, 0, 0, 0, 0.34, 0.032, 0.012);
    lights.add(rbox(0.2, 0.06, 0.035, 0.015), '#ffffff', q * (nx - 0.17), low + 0.13, hl + 0.055);
  }
  d.add(rbox(nx * 2 - 0.88, 0.17, 0.07, 0.03), '#07080a', 0, fy, hl + 0.002);
  for (let k = 0; k < 3; k++)
    d.add(unitBox, '#b9c0c8', 0, fy - 0.045 + k * 0.045, hl + 0.042, 0, 0, 0, nx * 2 - 0.94, 0.012, 0.012);
  d.add(new T.TorusGeometry(0.045, 0.012, 6, 18), '#e3e7ec', 0, fy, hl + 0.052);
  for (const q of [-1, 1]) {
    const z = q > 0 ? hl + 0.005 : -hl - 0.005,
      y = S.section(q * hl).P[0][1] + 0.14;
    d.add(rbox(S.hw(hl) * 1.86, 0.17, 0.13, 0.055), '#1d2026', 0, y, z - q * 0.02);
    d.add(unitBox, '#d9d6ca', 0, y + 0.005, z + q * 0.05, 0, 0, 0, 0.46, 0.12, 0.01);
    d.add(unitBox, '#2b3a58', 0, y + 0.048, z + q * 0.056, 0, 0, 0, 0.44, 0.018, 0.004);
    for (let k = 0; k < 6; k++)
      d.add(unitBox, '#2b2d33', -0.15 + k * 0.06, y - 0.014, z + q * 0.056, 0, 0, 0, 0.032, 0.052, 0.004);
  }
  for (const q of c.bed || c.van ? [-1] : [-1, 1])
    d.add(
      new T.CylinderGeometry(0.06, 0.06, 0.2, 12),
      '#8d939c',
      q * W * 0.55,
      sill + 0.06,
      -hl + 0.02,
      1.5708,
      0,
      0
    );
  d.add(unitBox, '#0a0b0d', 0, sill + 0.06, 0, 0, 0, 0, c.W - 1.0, 0.08, c.L - 0.7);
  if (c.spoiler) {
    roofM.add(
      rbox(c.W * 0.86, 0.045, 0.3, 0.02),
      '#ffffff',
      0,
      S.top(-hl + 0.25) + 0.2,
      -hl + 0.24,
      -0.06,
      0,
      0
    );
    for (const q of [-0.62, 0.62])
      d.add(unitBox, '#15171b', q, S.top(-hl + 0.25) + 0.1, -hl + 0.27, -0.2, 0, 0, 0.06, 0.2, 0.1);
  }
  if (c.rack) {
    for (const q of [-0.7, 0.7]) {
      d.add(unitBox, '#17181c', q, roof + 0.12, (C + B) / 2, 0, 0, 0, 0.055, 0.055, B - C - 0.15);
      for (const z of [C + 0.25, B - 0.2])
        d.add(unitBox, '#17181c', q, roof + 0.065, z, 0, 0, 0, 0.05, 0.11, 0.07);
    }
    for (const z of [C + 0.3, (C + B) / 2, B - 0.25])
      d.add(unitBox, '#17181c', 0, roof + 0.135, z, 0, 0, 0, 1.46, 0.04, 0.055);
    d.add(rbox(1.15, 0.15, 0.85, 0.07), '#dfe8f0', 0, roof + 0.22, C + 0.75);
    d.add(rbox(0.9, 0.18, 0.55, 0.07), '#5a3d2a', 0, roof + 0.23, B - 0.5);
  }
  if (c.van) {
    const b = new T.Shape(),
      z0 = -hl + 0.06,
      z1 = D,
      y0 = S.top(z0 + 0.3) - 0.04,
      y1 = roof + 0.04;
    b.moveTo(z0 + 0.08, y0);
    b.lineTo(z1, y0);
    b.lineTo(z1, y1);
    b.lineTo(z0 + 0.28, y1);
    b.quadraticCurveTo(z0, y1, z0, y1 - 0.28);
    b.lineTo(z0, y0 + 0.08);
    b.quadraticCurveTo(z0, y0, z0 + 0.08, y0);
    roofM.add(extrudeSide(b, c.W * 0.91, 0.12), '#ffffff');
    for (const s of [-1, 1]) {
      const x = s * (c.W * 0.455 + 0.004);
      d.add(unitBox, '#20232a', x, y0 + 0.04, (z0 + z1) / 2, 0, 0, 0, 0.012, 0.05, z1 - z0 - 0.2);
      for (const z of [z0 + 0.5, (z0 + z1) / 2 + 0.1, z1 - 0.15])
        d.add(unitBox, '#1a1c22', x, (y0 + y1) / 2, z, 0, 0, 0, 0.008, y1 - y0 - 0.2, 0.012);
    }
    d.add(unitBox, '#15171c', 0, (y0 + y1) / 2, z0 - 0.004, 0, 0, 0, 0.012, y1 - y0 - 0.22, 0.008);
    for (const q of [-0.09, 0.09])
      d.add(rbox(0.04, 0.16, 0.04, 0.015), '#c9ced6', q, (y0 + y1) / 2, z0 - 0.02);
  }
  if (c.bed) {
    for (const q of [-1, 1]) {
      d.add(
        rbox(0.06, 0.05, bed[1] - bed[0], 0.02),
        '#101216',
        q * (S.hw(-1.4) * 0.9),
        S.top(-1.4) + 0.02,
        (bed[0] + bed[1]) / 2
      );
    }
    for (let k = -3; k <= 3; k++)
      d.add(
        unitBox,
        '#0c0d10',
        k * 0.24,
        bed[2] + 0.012,
        (bed[0] + bed[1]) / 2,
        0,
        0,
        0,
        0.06,
        0.02,
        bed[1] - bed[0] - 0.1
      );
  }
  {
    const cz = cabZ(c),
      base = S.top(0.0),
      len = cowl - back,
      seat = (x, z, w) => {
        ci.add(rbox(w, 0.13, 0.46, 0.05), '#74767e', x, tub + 0.1, z + 0.03);
        ci.add(rbox(w, 0.62, 0.11, 0.05), '#74767e', x, tub + 0.42, z - 0.27, -0.17, 0, 0);
        ci.add(rbox(w * 0.5, 0.14, 0.08, 0.035), '#585a62', x, base + 0.15, z - 0.35, -0.1, 0, 0);
      };
    for (const q of [-0.43, 0.43]) seat(q, cz, 0.48);
    if (!c.van && !c.bed && cz - back > 0.8) seat(0, back + 0.34, c.W - 0.72);
    ci.add(rbox(c.W - 0.44, 0.16, 0.3, 0.05), '#4a4d55', 0, base - 0.06, cowl - 0.16);
    ci.add(rbox(0.34, 0.08, 0.16, 0.035), '#32343a', 0.43, base + 0.025, cowl - 0.22);
    ci.add(rbox(0.24, 0.13, 0.04, 0.015), '#3e6285', 0, base - 0.03, cowl - 0.32);
    ci.add(new T.TorusGeometry(0.155, 0.022, 8, 24), '#2a2c31', 0.43, base - 0.01, cz + 0.4, -0.42, 0, 0);
    ci.add(unitBox, '#2d2f35', 0.43, base - 0.01, cz + 0.4, -0.42, 0, 0, 0.29, 0.025, 0.025);
    ci.add(cylG, '#2d2f35', 0.43, base - 0.065, cz + 0.47, 1.15, 0, 0, 0.05, 0.22, 0.05);
    ci.add(rbox(0.18, 0.2, Math.min(0.6, len * 0.5), 0.05), '#43464e', 0, tub + 0.12, cz + 0.14);
    d.add(cylG, '#9aa1ab', 0, tub + 0.29, cz + 0.22, 0.3, 0, 0, 0.028, 0.16, 0.028);
  }
  const glass = triGeo(glassP);
  return (carCache[type] = {
    doorD,
    doorGlass,
    doorTrim,
    doorIn,
    cab: ci.build(),
    hinge: [hx, hz],
    body: bodyM.build(),
    doors: doorM.empty ? null : doorM.build(),
    glass,
    roof: roofM.build(),
    det: d.build(),
    lights: lights.build(),
    tails: tails.build(),
    wheel: wheelGeo(wr),
    ax: c.ax,
    wr,
    S,
  });
}
const seatedCache = new Map();
function seatedGeo(look) {
  const key = JSON.stringify(look);
  let g = seatedCache.get(key);
  if (g) return g;
  const m = person(look),
    u = m.userData,
    set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z);
  u.body.position.set(0, 0, 0);
  u.body.rotation.set(0, 0, 0);
  u.hips.position.set(0, 0.96, 0);
  set(u.hips, 0);
  set(u.torso, -0.12);
  set(u.head, 0.1);
  [-1, 1].forEach((s, i) => {
    set(u.legs[i], -1.45, 0, s * 0.06);
    set(u.knees[i], 1.15);
    set(u.feet[i], 0.2);
    set(u.arms[i], -0.62, 0, -s * 0.03);
    set(u.elbows[i], -0.72, 0, -s * 0.1);
    set(u.hands[i], -0.1);
  });
  m.updateMatrixWorld(true);
  const sk = u.mesh,
    src = sk.geometry,
    n = src.attributes.position.count,
    P = new Float32Array(n * 3),
    v = V();
  sk.skeleton.update();
  for (let i = 0; i < n; i++) {
    sk.boneTransform(i, v);
    P[i * 3] = v.x;
    P[i * 3 + 1] = v.y - 0.91;
    P[i * 3 + 2] = v.z;
  }
  g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('color', src.attributes.color);
  g.setIndex(src.index);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  seatedCache.set(key, g);
  return g;
}
const COPDRIVER = {
  ...CROWD[1],
  jacket: '#1d2f52',
  pants: '#141a28',
  top: 'police',
  police: true,
  hat: 'none',
  scarf: null,
  beard: false,
  gloves: '#101114',
  f: false,
  style: 'short',
  glasses: false,
  build: 1,
};
function seatDriver(o, type, x) {
  const c = TYPES[type],
    hip = c.body[0] + 0.34,
    k = clamp((c.cab[4] - 0.1 - hip) / 0.9, 0.72, 0.92);
  o.position.set(x, hip, cabZ(c) - 0.05);
  o.scale.setScalar(k);
  return o;
}
function carModel(type, color, police, taxi) {
  const c = TYPES[type],
    g = carGeos(type),
    S = g.S,
    root = new T.Group(),
    chassis = new T.Group();
  root.add(chassis);
  const pm = paint(police ? '#e9edf1' : taxi ? '#e2a81f' : color),
    black = paint('#14181f');
  const blob = new T.Mesh(blobGeo, blobMat);
  blob.scale.set(c.W * 1.42, 1, c.L * 1.2);
  blob.position.y = 0.028;
  blob.renderOrder = -1;
  blob.userData.blob = 1;
  root.add(blob);
  const painted = [mesh(g.body, police ? black : pm, chassis)];
  if (g.doors) painted.push(mesh(g.doors, pm, chassis));
  painted.push(mesh(g.roof, pm, chassis));
  const gl = mesh(g.glass, glassMat, chassis, 0, 0, 0, false);
  gl.renderOrder = 2;
  mesh(g.det, rimMat, chassis);
  mesh(g.lights, headMat, chassis, 0, 0, 0, false);
  const tl = mesh(g.tails, tailMat, chassis, 0, 0, 0, false);
  const driver = new T.Group();
  chassis.add(driver);
  {
    const who = () => seatedGeo(police ? COPDRIVER : CROWD[(Math.random() * 14) | 0]);
    seatDriver(mesh(who(), vMat, driver, 0, 0, 0, false), type, 0.43);
    if (police || (!taxi && Math.random() < 0.35))
      seatDriver(mesh(who(), vMat, driver, 0, 0, 0, false), type, -0.43);
  }
  const [r0, r1, f1, f0, top] = c.cab;
  let siren = null;
  if (police) {
    siren = [
      mesh(rbox(0.55, 0.15, 0.32, 0.06), sirenR, chassis, -0.31, top + 0.13, (r1 + f1) / 2, false),
      mesh(rbox(0.55, 0.15, 0.32, 0.06), sirenB, chassis, 0.31, top + 0.13, (r1 + f1) / 2, false),
    ];
    mesh(rbox(1.24, 0.07, 0.36, 0.03), mat('#17181c'), chassis, 0, top + 0.06, (r1 + f1) / 2, false);
  }
  if (taxi) {
    mesh(rbox(0.7, 0.22, 0.26, 0.07), headMat, chassis, 0, top + 0.17, (r1 + f1) / 2, false);
    mesh(rbox(0.8, 0.06, 0.3, 0.025), mat('#17181c'), chassis, 0, top + 0.065, (r1 + f1) / 2, false);
    const m = merger();
    for (const q of [-1, 1])
      for (let k = 0; k < 22; k++) {
        const z = -1.3 + k * 0.13,
          y = 0.66 + (k % 2) * 0.065;
        m.add(unitBox, '#111215', q * (S.hw(z) * 1.006), y, z, 0, 0, 0, 0.012, 0.065, 0.13);
      }
    mesh(m.build(), vMat, chassis, 0, 0, 0, false);
  }
  const wheels = [],
    steer = [];
  for (const [x, front] of [
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const p = new T.Group();
    p.position.set(x * (c.W / 2 - 0.185), g.wr, g.ax[front]);
    root.add(p);
    const w = mesh(g.wheel, rimMat, p);
    wheels.push(w);
    if (front) steer.push(p);
  }
  const door = new T.Group();
  door.position.set(g.hinge[0], 0, g.hinge[1]);
  chassis.add(door);
  if (g.doorD) {
    const dm = pm.clone();
    dm.side = T.DoubleSide;
    const dp = mesh(g.doorD, dm, door);
    dp.userData.dbl = 1;
    painted.push(dp);
  }
  if (g.doorGlass) {
    const dg = mesh(g.doorGlass, glassMat, door, 0, 0, 0, false);
    dg.renderOrder = 2;
  }
  if (g.doorTrim) mesh(g.doorTrim, rimMat, door);
  if (g.doorIn) mesh(g.doorIn, cabMat, door, 0, 0, 0, false);
  mesh(g.cab, cabMat, chassis, 0, 0, 0, false);
  Object.defineProperty(door, 'visible', { get: () => true, set: () => {} });
  root.userData = { chassis, wheels, steer, tail: tl, driver, siren, door, painted, police };
  return root;
}
