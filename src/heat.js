const ROADBLOCKS = [];
let blockT = 8;
function placeRoadblock() {
  const c0 = me.car;
  if (!c0) return false;
  const sp = Math.hypot(c0.vx, c0.vz);
  if (sp < 8) return false;
  const hx = c0.vx / sp,
    hz = c0.vz / sp,
    alongZ = Math.abs(hz) > Math.abs(hx),
    nr = v => -HALF + clamp(Math.round((v + HALF) / P), 0, NB) * P,
    mid = v => -HALF + Math.floor((v + HALF) / P) * P + P / 2;
  const ax = me.pos.x + hx * 115,
    az = me.pos.z + hz * 115,
    cx = alongZ ? nr(me.pos.x) : mid(ax),
    cz = alongZ ? mid(az) : nr(me.pos.z);
  if (Math.abs(cx) > HALF - 12 || Math.abs(cz) > HALF - 12) return false;
  const spots = [-4.7, 0, 4.7].map((o, i) => ({
    x: cx + (alongZ ? o : 0),
    z: cz + (alongZ ? (i % 2 ? 0.9 : -0.5) : o),
    h: (alongZ ? 1.571 : 0) + (i % 2 ? 0.14 : -0.1),
  }));
  if (spots.some(s => inBox(s.x, 1, s.z, 1))) return false;
  for (const s of spots)
    for (const c of cars.slice())
      if (!c.police && Math.hypot(c.x - s.x, c.z - s.z) < 5.5 && c.ai !== null) removeCar(c);
  const made = [];
  for (const s of spots) {
    const c = spawnCar('sedan', s.x, s.z, s.h, { police: true, ai: 'deployed' });
    c.keep = 1;
    c.block = 1;
    c.vx = c.vz = c.vf = 0;
    made.push(c);
  }
  deploy(made[0]);
  deploy(made[2]);
  ROADBLOCKS.push(made);
  return true;
}

const HELI = {
  g: null,
  pos: V(),
  vel: V(),
  yaw: 0,
  ang: 0,
  fire: 1.4,
  lost: 0,
  main: null,
  tail: null,
  beam: null,
  pool: null,
  lamps: null,
};
const heliBeamM = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader:
      'varying vec3 vN;varying vec3 vV;varying float vY;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vY=position.y+.5;gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=abs(dot(normalize(vN),normalize(vV)));float a=f*f*.07*(.3+.7*(1.-vY));gl_FragColor=vec4(1.,.9,.62,a);}',
  }),
  heliPoolM = new T.MeshBasicMaterial({
    fog: false,
    map: puffTex,
    color: 0xfff0c4,
    transparent: true,
    opacity: 0.5,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
  heliBeamG = new T.ConeGeometry(1, 1, 24, 1, true),
  heliPoolG = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
  heliDisc = new T.CircleGeometry(4.5, 28).rotateX(-Math.PI / 2),
  heliDiscM = new T.MeshBasicMaterial({
    fog: false,
    color: 0xffffff,
    transparent: true,
    opacity: 0.022,
    depthWrite: false,
    side: T.DoubleSide,
  });
function buildHeli() {
  const g = new T.Group(),
    m = merger(),
    navy = '#26344d',
    dark = '#171e2e';
  m.add(sphereG, navy, 0, 0, 0.2, 0, 0, 0, 1.05, 1.0, 2.0);
  m.add(sphereG, '#7aa3cf', 0, 0.3, 1.05, 0, 0, 0, 0.82, 0.62, 0.95);
  m.add(unitBox, dark, 0, 0.98, -0.25, 0, 0, 0, 1.0, 0.5, 1.5);
  m.add(cylG, navy, 0, 0.3, -2.7, 1.5708, 0, 0, 0.3, 3.6, 0.3);
  m.add(unitBox, navy, 0, 0.8, -4.35, 0, 0, 0, 0.1, 1.1, 0.75);
  m.add(unitBox, dark, 0, 0.38, -4.1, 0, 0, 0, 1.6, 0.07, 0.45);
  m.add(unitBox, '#e8edf3', 0, -0.05, 0.2, 0, 0, 0, 2.12, 0.16, 2.7);
  for (const s of [-1, 1]) {
    m.add(unitBox, dark, s * 0.88, -1.12, 0.25, 0, 0, 0, 0.09, 0.09, 2.7);
    for (const z of [-0.6, 1.0]) m.add(unitBox, dark, s * 0.72, -0.7, z, 0, 0, s * 0.25, 0.07, 0.8, 0.07);
  }
  g.add(mesh(m.build(), vMat, null, 0, 0, 0, false));
  const rm = merger();
  rm.add(unitBox, '#10141c', 0, 0, 0, 0, 0, 0, 9, 0.05, 0.34);
  rm.add(unitBox, '#10141c', 0, 0, 0, 0, 1.5708, 0, 9, 0.05, 0.34);
  rm.add(cylG, dark, 0, 0.06, 0, 0, 0, 0, 0.4, 0.2, 0.4);
  const main = mesh(rm.build(), vMat, g, 0, 1.32, -0.1, false);
  const disc = new T.Mesh(heliDisc, heliDiscM);
  disc.position.set(0, 1.34, -0.1);
  g.add(disc);
  const tm = merger();
  tm.add(unitBox, '#10141c', 0, 0, 0, 0, 0, 0, 0.05, 1.2, 0.12);
  tm.add(unitBox, '#10141c', 0, 0, 0, 0, 0, 0, 0.05, 0.12, 1.2);
  const tail = mesh(tm.build(), vMat, g, 0.2, 0.8, -4.4, false);
  const lamps = [0xff3020, 0x3a7bff].map((c, i) => {
    const l = new T.Mesh(lowG, new T.MeshBasicMaterial({ color: c }));
    l.scale.setScalar(0.16);
    l.position.set(i ? 0.45 : -0.45, -0.22, 0.6);
    g.add(l);
    return l;
  });
  const beam = new T.Mesh(heliBeamG, heliBeamM),
    pool = new T.Mesh(heliPoolG, heliPoolM);
  beam.frustumCulled = pool.frustumCulled = false;
  const pivot = new T.Group();
  pivot.add(beam);
  scene.add(pivot);
  scene.add(pool);
  scene.add(g);
  Object.assign(HELI, { g, main, tail, lamps, beam, pivot, pool });
}
function spawnHeli() {
  if (!HELI.g) buildHeli();
  const a = Math.random() * 6.28;
  HELI.pos.set(me.pos.x + Math.cos(a) * 170, 48, me.pos.z + Math.sin(a) * 170);
  HELI.vel.set(0, 0, 0);
  HELI.lost = 0;
  HELI.fire = 2.5;
  HELI.g.visible = HELI.pivot.visible = HELI.pool.visible = true;
  HELI.on = true;
  banner('Air support', 'A police helicopter is tracking you', 2200);
}
function killHeli() {
  HELI.on = false;
  if (HELI.g) HELI.g.visible = HELI.pivot.visible = HELI.pool.visible = false;
  if (heliG) heliG.gain.value = 0;
}
function stepHeli(dt) {
  const w = wanted(),
    H = HELI;
  if (w >= 4 && !H.on && playing && !me.inside) spawnHeli();
  if (!H.on) return;
  H.lost = me.inside ? H.lost + dt : 0;
  const away = w < 4 || H.lost > 5,
    P0 = H.pos;
  let tx, ty, tz;
  if (away) {
    const dx = P0.x - me.pos.x,
      dz = P0.z - me.pos.z,
      l = Math.hypot(dx, dz) || 1;
    tx = P0.x + (dx / l) * 120;
    tz = P0.z + (dz / l) * 120;
    ty = 70;
  } else {
    H.ang += dt * 0.42;
    const lead = me.car ? 0.9 : 0,
      vx = me.car ? me.car.vx : me.vel.x,
      vz = me.car ? me.car.vz : me.vel.z;
    tx = me.pos.x + vx * lead + Math.cos(H.ang) * 17;
    tz = me.pos.z + vz * lead + Math.sin(H.ang) * 17;
    ty = me.pos.y + 27;
  }
  const dx = tx - P0.x,
    dy = ty - P0.y,
    dz = tz - P0.z,
    dl = Math.hypot(dx, dy, dz) || 1,
    want = Math.min(dl * 1.1, away ? 30 : 44),
    k = Math.min(1, dt * 1.7);
  H.vel.x += ((dx / dl) * want - H.vel.x) * k;
  H.vel.y += ((dy / dl) * want - H.vel.y) * k;
  H.vel.z += ((dz / dl) * want - H.vel.z) * k;
  P0.addScaledVector(H.vel, dt);
  const sp = Math.hypot(H.vel.x, H.vel.z),
    ty0 = Math.atan2(me.pos.x - P0.x, me.pos.z - P0.z),
    face = sp > 14 ? Math.atan2(H.vel.x, H.vel.z) : ty0;
  H.yaw += angDiff(face, H.yaw) * Math.min(1, dt * 2.2);
  H.g.position.copy(P0);
  H.g.rotation.set(
    clamp(sp * 0.011, 0, 0.3),
    H.yaw,
    -angDiff(Math.atan2(H.vel.x, H.vel.z), H.yaw) * Math.min(0.3, sp * 0.012) * 0.5,
    'YXZ'
  );
  H.main.rotation.y += dt * 40;
  H.tail.rotation.x += dt * 50;
  const bl = ((performance.now() / 260) | 0) % 2;
  H.lamps[0].visible = !!bl;
  H.lamps[1].visible = !bl;
  const gx = me.pos.x,
    gy = (me.pos.y || 0) + 0.1,
    gz = me.pos.z,
    bx = gx - P0.x,
    by = gy - P0.y,
    bz = gz - P0.z,
    L = Math.hypot(bx, by, bz) || 1,
    r = L * 0.15;
  H.pivot.position.set(P0.x, P0.y - 0.5, P0.z);
  H.pivot.quaternion.setFromUnitVectors(V(0, -1, 0), V(bx, by, bz).divideScalar(L));
  H.beam.position.set(0, -L / 2, 0);
  H.beam.scale.set(r, L, r);
  H.pool.position.set(gx, gy + 0.12, gz);
  H.pool.scale.setScalar(r * 0.95);
  H.pivot.visible = H.pool.visible = !away && !me.inside;
  const d = Math.hypot(bx, bz);
  if (!away) {
    if (!me.inside) calm = Math.min(calm, 3);
    if (w >= 5 && d < 60 && !me.inside) {
      H.fire -= dt;
      if (H.fire <= 0) {
        H.fire = rnd(0.8, 1.5);
        const o = V(P0.x, P0.y - 0.8, P0.z),
          hit = Math.random() < 0.38,
          to = V(
            me.pos.x + (hit ? 0 : rnd(-2.5, 2.5)),
            1.2 + (hit ? 0 : rnd(-0.5, 1)),
            me.pos.z + (hit ? 0 : rnd(-2.5, 2.5))
          );
        tracer(o, to);
        glowPuff(o, V(), 0.5, 0.07, 0xffc060, 2);
        gunSound.smg();
        if (hit) {
          if (me.car) damageCar(me.car, 5);
          else hurtMe(7);
        }
      }
    }
  }
  if (heliG) heliG.gain.value = save.sound ? clamp(1 - Math.hypot(bx, by, bz) / 150, 0, 1) * 0.28 : 0;
  if (away && Math.hypot(P0.x - me.pos.x, P0.z - me.pos.z) > 190) killHeli();
}

function stepEscalation(dt) {
  const w = wanted();
  for (let i = ROADBLOCKS.length - 1; i >= 0; i--)
    if (!ROADBLOCKS[i].some(c => c.block && cars.includes(c))) ROADBLOCKS.splice(i, 1);
  if (w >= 3 && me.car && !me.inside) {
    blockT -= dt;
    if (blockT <= 0) {
      blockT = 16;
      if (ROADBLOCKS.length < 2) placeRoadblock();
    }
  } else if (w < 3) blockT = Math.max(blockT, 8);
  for (const b of ROADBLOCKS)
    for (const c of b)
      if (!w && c.block) {
        c.block = 0;
        c.keep = 0;
      }
  stepHeli(dt);
}
