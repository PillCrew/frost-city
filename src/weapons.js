const WEAPONS = {
  fist: { name: 'Fists', ammo: false, melee: true, rate: 0.34, dmg: 17 },
  snow: { name: 'Snowballs', ammo: false },
  bat: { name: 'Hockey Bat', ammo: false, melee: true, rate: 0.55, dmg: 34, price: 100 },
  pistol: {
    name: '9mm Pistol',
    ammo: true,
    rate: 0.34,
    dmg: 24,
    spread: 0.012,
    pellets: 1,
    price: 250,
    pack: 48,
  },
  smg: {
    name: 'Micro SMG',
    ammo: true,
    rate: 0.085,
    dmg: 12,
    spread: 0.04,
    pellets: 1,
    price: 700,
    pack: 150,
  },
  shotgun: {
    name: 'Pump Shotgun',
    ammo: true,
    rate: 0.85,
    dmg: 13,
    spread: 0.075,
    pellets: 8,
    price: 650,
    pack: 24,
    two: true,
  },
  grenade: { name: 'Grenades', ammo: true, price: 180, pack: 4 },
  rocket: { name: 'Rocket Tube', ammo: true, rate: 1.4, price: 1500, pack: 4, two: true },
};
const WKEYS = Object.keys(WEAPONS);
const owned = () =>
  WKEYS.filter(k => k === 'fist' || k === 'snow' || (k === 'bat' ? save.guns.bat : save.guns[k] > 0));
const weapon = () => (owned().includes(save.weapon) ? save.weapon : 'fist');
if (!save.kit) {
  save.kit = 1;
  save.guns.bat = 1;
  save.guns.pistol = Math.max(save.guns.pistol || 0, 120);
  save.guns.smg = Math.max(save.guns.smg || 0, 90);
  save.guns.grenade = Math.max(save.guns.grenade || 0, 5);
  save.weapon = 'pistol';
  store();
}
function selectWeapon(k) {
  if (!owned().includes(k)) return;
  save.weapon = k;
  charge = -1;
  me.trigger = false;
  equip();
  store();
  sfx.tick();
}
function cycleWeapon(d = 1) {
  const l = owned(),
    i = l.indexOf(weapon());
  selectWeapon(l[(i + d + l.length) % l.length]);
}
function giveWeapon(k, n) {
  if (k === 'bat') save.guns.bat = 1;
  else save.guns[k] = (save.guns[k] || 0) + (n || WEAPONS[k].pack);
  selectWeapon(k);
  store();
}
const gunGeo = {};
function weaponGeo(k) {
  if (gunGeo[k]) return gunGeo[k];
  const m = merger(),
    dk = '#16171b',
    st = '#4a4f58',
    wd = '#7a4f2e';
  if (k === 'pistol') {
    m.add(rbox(0.045, 0.24, 0.07, 0.015), st, 0, -0.09, 0.045);
    m.add(rbox(0.045, 0.07, 0.13, 0.015), dk, 0, -0.01, -0.01);
    m.add(unitBox, dk, 0, -0.215, 0.05, 0, 0, 0, 0.025, 0.03, 0.03);
  }
  if (k === 'smg') {
    m.add(rbox(0.065, 0.34, 0.1, 0.02), dk, 0, -0.11, 0.05);
    m.add(rbox(0.045, 0.07, 0.12, 0.012), dk, 0, -0.005, -0.01);
    m.add(rbox(0.04, 0.06, 0.2, 0.012), st, 0, -0.13, -0.07);
    m.add(cylG, st, 0, -0.33, 0.05, 0, 0, 0, 0.035, 0.12, 0.035);
  }
  if (k === 'shotgun') {
    m.add(cylG, st, 0, -0.37, 0.065, 0, 0, 0, 0.045, 0.6, 0.045);
    m.add(cylG, dk, 0, -0.33, 0.02, 0, 0, 0, 0.035, 0.44, 0.035);
    m.add(rbox(0.065, 0.17, 0.07, 0.02), wd, 0, -0.3, 0.022);
    m.add(rbox(0.07, 0.24, 0.1, 0.025), dk, 0, -0.03, 0.045);
    m.add(rbox(0.055, 0.22, 0.09, 0.025), wd, 0, 0.16, 0.01, -0.25, 0, 0);
  }
  if (k === 'rocket') {
    m.add(cylG, '#4d5a3c', 0, -0.14, 0.14, 0, 0, 0, 0.17, 1, 0.17);
    m.add(cylG, dk, 0, 0.35, 0.14, 0, 0, 0, 0.21, 0.07, 0.21);
    m.add(new T.ConeGeometry(0.085, 0.2, 12), '#a3352c', 0, -0.74, 0.14, Math.PI, 0, 0);
    m.add(rbox(0.04, 0.07, 0.11, 0.012), dk, 0, -0.01, 0.01);
    m.add(rbox(0.04, 0.09, 0.06, 0.012), dk, 0.09, -0.2, 0.19);
  }
  if (k === 'bat') {
    m.add(cylG, wd, 0, -0.01, 0.2, 1.5708, 0, 0, 0.04, 0.45, 0.04);
    m.add(new T.CylinderGeometry(0.05, 0.025, 0.55, 10), '#b98b57', 0, -0.01, 0.66, 1.5708, 0, 0);
    m.add(cylG, dk, 0, -0.01, 0.02, 1.5708, 0, 0, 0.05, 0.13, 0.05);
  }
  if (k === 'grenade') {
    m.add(sphereG, '#3c4a30', 0, -0.03, 0.02, 0, 0, 0, 0.065, 0.075, 0.065);
    m.add(cylG, '#9aa1ab', 0, 0.05, 0.02, 0, 0, 0, 0.04, 0.05, 0.04);
  }
  return (gunGeo[k] = m.empty ? null : m.build());
}
function holdIn(model, k) {
  const hand_ = model.userData.elbows[0];
  if (model.userData.gun) {
    hand_.remove(model.userData.gun);
    model.userData.gun = null;
  }
  const g = k && weaponGeo(k);
  if (g) {
    const o = mesh(g, vMat, hand_, 0, -0.31, 0);
    model.userData.gun = o;
  }
  model.userData.gunK = k || null;
}
const equip = () => holdIn(me.m, weapon() === 'snow' || weapon() === 'fist' ? null : weapon());

const tracers = [],
  tracerM = new T.MeshBasicMaterial({
    color: 0xffd690,
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
function tracer(a, b) {
  const len = a.distanceTo(b),
    o = new T.Mesh(unitBox, tracerM);
  o.position.copy(a).lerp(b, 0.5);
  o.scale.set(0.022, 0.022, len);
  o.lookAt(b);
  scene.add(o);
  tracers.push({ o, t: 0.05 });
}
const fxLight = new T.PointLight(0xff9a3c, 0, 34, 2);
scene.add(fxLight);
function glowPuff(p, v, size, life, color, grow = 0, o = 1) {
  particle(p, v, size, life, 0, color, o, grow);
  const f = fx[fx.length - 1];
  f.m.material.blending = T.AdditiveBlending;
}
function noiseHit(dur, freq, vol, type = 'lowpass') {
  if (!ac || !save.sound) return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = noiseBuf;
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.15), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t, Math.random());
  s.stop(t + dur);
}
const gunSound = {
  pistol: () => {
    noiseHit(0.16, 2600, 0.35);
    tone(170, 0.09, 'square', 0.07, 60);
  },
  smg: () => {
    noiseHit(0.08, 3200, 0.22);
    tone(220, 0.05, 'square', 0.04, 90);
  },
  shotgun: () => {
    noiseHit(0.4, 1500, 0.6);
    tone(100, 0.25, 'square', 0.1, 40);
  },
  rocket: () => noiseHit(0.7, 900, 0.4),
  boom: v => {
    noiseHit(1.9, 520, 0.95 * v);
    noiseHit(0.5, 3400, 0.35 * v, 'highpass');
    tone(62, 1.1, 'sine', 0.38 * v, 24);
    setTimeout(() => noiseHit(1.2, 900, 0.4 * v), 140);
  },
};
const scorches = [],
  scorchM = new T.MeshBasicMaterial({
    map: puffTex,
    color: 0x07070a,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  }),
  scorchG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const debris = [],
  shocks = [],
  fires = [],
  holes = [],
  brassM = mat('#c79a3a');
let recoil = 0;
const shockG = new T.RingGeometry(0.84, 1, 56).rotateX(-Math.PI / 2);
const holeM = new T.MeshBasicMaterial({
    map: puffTex,
    color: 0x08090b,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  }),
  holeG = new T.PlaneGeometry(0.22, 0.22);
function spark(p, v, size, life, color = 0xffcc70) {
  particle(p.clone(), v, size, life, 11, color, 1, 0);
  const f = fx[fx.length - 1];
  f.m.material.blending = T.AdditiveBlending;
}
function surfaceN(p) {
  const e = 0.15,
    n = V(
      (inBox(p.x - e, p.y, p.z) ? 1 : 0) - (inBox(p.x + e, p.y, p.z) ? 1 : 0),
      (inBox(p.x, p.y - e, p.z) ? 1 : 0) - (inBox(p.x, p.y + e, p.z) ? 1 : 0),
      (inBox(p.x, p.y, p.z - e) ? 1 : 0) - (inBox(p.x, p.y, p.z + e) ? 1 : 0)
    );
  if (n.lengthSq() < 0.01) n.set(0, 1, 0);
  return n.normalize();
}
function hitFx(p, kind, n) {
  n = n || surfaceN(p);
  const o = p.clone().addScaledVector(n, 0.04);
  if (kind === 'flesh') {
    for (let i = 0; i < 6; i++)
      particle(
        o,
        V(rnd(-1, 1), rnd(-0.2, 1.2), rnd(-1, 1)).multiplyScalar(2.4),
        rnd(0.1, 0.22),
        rnd(0.3, 0.6),
        13,
        pick([0x8c1c1c, 0xa82a24, 0x6e1414]),
        0.9,
        0.3
      );
    return;
  }
  const ground = n.y > 0.7 && p.y < 0.4;
  for (let i = 0; i < (kind === 'car' ? 7 : 5); i++)
    spark(
      o,
      n
        .clone()
        .multiplyScalar(rnd(1.5, 4))
        .add(V(rnd(-1.6, 1.6), rnd(0, 2.2), rnd(-1.6, 1.6))),
      0.07,
      rnd(0.12, 0.28)
    );
  particle(
    o,
    n
      .clone()
      .multiplyScalar(0.7)
      .add(V(0, 0.3, 0)),
    0.55,
    0.55,
    -0.1,
    ground ? 0xeef3f8 : kind === 'car' ? 0xc9ced6 : 0xb4b8c0,
    0.55,
    1.7
  );
  if (ground) {
    for (let i = 0; i < 4; i++)
      particle(o, V(rnd(-1, 1), rnd(0.8, 2.2), rnd(-1, 1)), 0.2, 0.5, 9, 0xf4f8fc, 0.9, 0.3);
    return;
  }
  if (kind === 'wall') {
    const h = new T.Mesh(holeG, holeM);
    h.position.copy(o).addScaledVector(n, 0.012);
    h.lookAt(o.clone().add(n));
    scene.add(h);
    holes.push(h);
    if (holes.length > 40) scene.remove(holes.shift());
  }
}
function glassFx(p) {
  for (let i = 0; i < 10; i++)
    particle(
      p.clone(),
      V(rnd(-1, 1), rnd(0.2, 2), rnd(-1, 1)).multiplyScalar(2.6),
      rnd(0.06, 0.13),
      rnd(0.5, 0.9),
      13,
      pick([0xdff1ff, 0xbfd8ee, 0xffffff]),
      0.95,
      0
    );
  spark(p, V(rnd(-1, 1), 1, rnd(-1, 1)), 0.22, 0.1, 0xffffff);
}
function muzzleFx(k, o, d) {
  const big = k === 'shotgun' || k === 'rocket';
  glowPuff(o.clone().addScaledVector(d, 0.1), V(), big ? 1.25 : 0.8, 0.055, 0xffe0a0, 3);
  glowPuff(o.clone().addScaledVector(d, 0.34), V(), big ? 0.9 : 0.5, 0.045, 0xff9a3c, 2.6);
  for (let i = 0; i < (big ? 6 : 3); i++)
    spark(
      o,
      d
        .clone()
        .multiplyScalar(rnd(6, 13))
        .add(V(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2))),
      0.07,
      rnd(0.07, 0.16)
    );
  particle(
    o.clone().addScaledVector(d, 0.25),
    d
      .clone()
      .multiplyScalar(1.3)
      .add(V(0, 0.7, 0)),
    0.2,
    0.9,
    -0.2,
    0xc2c7cf,
    0.32,
    1.7
  );
  fxLight.color.set(0xffb060);
  fxLight.position.copy(o);
  fxLight.intensity = big ? 7 : 4;
  if (k !== 'rocket') {
    const lat = V(-Math.cos(me.face), 0, Math.sin(me.face)),
      b = mesh(unitBox, brassM, scene, o.x, o.y - 0.1, o.z, false);
    b.scale.set(0.022, 0.022, 0.06);
    debris.push({
      o: b,
      v: lat
        .multiplyScalar(rnd(1.6, 2.8))
        .add(V(0, rnd(2.2, 3.4), 0))
        .addScaledVector(d, -0.6),
      t: 1.6,
      s: V(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)),
      fl: 0.04,
    });
  }
}
function blast(k) {
  const e = $('blast');
  if (!e) return;
  e.style.transition = 'none';
  e.style.opacity = clamp(k, 0, 1) * 0.85;
  void e.offsetWidth;
  e.style.transition = 'opacity .8s ease-out';
  e.style.opacity = 0;
}
function explode(p, R = 7, power = 120, byMe = true) {
  const d = Math.hypot(p.x - me.pos.x, p.z - me.pos.z),
    S = R / 7,
    g = p.y < 1.5,
    up = y => p.clone().add(V(0, y, 0));
  gunSound.boom(clamp(1 - d / 110, 0.12, 1));
  shake = Math.max(shake, 1.15 * clamp(1 - d / 46, 0, 1));
  if (d < 26 && !me.inside) blast(1 - d / 26);
  fxLight.color.set(0xffa648);
  fxLight.position.set(p.x, p.y + 2.5, p.z);
  fxLight.intensity = 16;
  glowPuff(up(0.9), V(), R * 0.5, 0.14, 0xfffbe6, R * 8);
  glowPuff(up(1.3), V(), R * 0.4, 0.34, 0xffa030, R * 5.5, 0.9);
  for (let i = 0; i < 30; i++) {
    const a = rnd(0, 6.283),
      r = rnd(0, 1.6) * S,
      sp = rnd(2, 9) * S;
    glowPuff(
      up(rnd(0.3, 1.8)).add(V(Math.cos(a) * r, 0, Math.sin(a) * r)),
      V(Math.cos(a) * sp, rnd(1.5, 7) * S, Math.sin(a) * sp),
      rnd(1.3, 3) * S,
      rnd(0.35, 0.9),
      pick([0xff7a18, 0xffb02e, 0xe8430f, 0xffd060]),
      3.2 * S,
      0.95
    );
  }
  for (let i = 0; i < 14; i++)
    particle(
      up(rnd(0.4, 2)).add(V(rnd(-2, 2), 0, rnd(-2, 2))),
      V(rnd(-2, 2), rnd(1.5, 4.5), rnd(-2, 2)),
      rnd(1.6, 3) * S,
      rnd(1, 2),
      -0.3,
      pick([0x6b2a10, 0x2a2220, 0x3b2a22]),
      0.85,
      2 * S
    );
  for (let i = 0; i < 26; i++)
    particle(
      up(rnd(0.6, 2.4)).add(V(rnd(-1.6, 1.6) * S, 0, rnd(-1.6, 1.6) * S)),
      V(rnd(-1.8, 1.8), rnd(2, 6.5), rnd(-1.8, 1.8)),
      rnd(2, 3.8) * S,
      rnd(3.2, 6.5),
      -0.3,
      pick([0x17181c, 0x26282d, 0x3a3d44, 0x4a4d55]),
      0.72,
      1.9 * S
    );
  for (let i = 0; i < 40; i++) {
    const a = rnd(0, 6.283),
      sp = rnd(8, 22) * S;
    spark(
      up(rnd(0.3, 1.2)),
      V(Math.cos(a) * sp, rnd(3, 14), Math.sin(a) * sp),
      rnd(0.08, 0.17),
      rnd(0.5, 1.3),
      pick([0xffc860, 0xff9a3c, 0xffe9a8])
    );
  }
  for (let i = 0; i < 14; i++) {
    const a = rnd(0, 6.283),
      sp = rnd(7, 12) * S;
    particle(
      up(0.4),
      V(Math.cos(a) * sp, rnd(0.2, 1), Math.sin(a) * sp),
      rnd(1, 1.8) * S,
      rnd(0.7, 1.2),
      0,
      0xdde3ea,
      0.4,
      3.4 * S
    );
  }
  {
    const m = new T.Mesh(
      shockG,
      new T.MeshBasicMaterial({
        color: 0xfff0d0,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      })
    );
    m.position.set(p.x, (g ? groundY(p.x, p.z) : p.y) + 0.25, p.z);
    m.scale.setScalar(0.5);
    scene.add(m);
    shocks.push({ m, t: 0, R: R * 2.8 });
  }
  for (let i = 0; i < 22; i++) {
    const o = mesh(
      unitBox,
      mat(pick(['#17181c', '#3a3d44', '#8a4a22', '#5a5d66'])),
      scene,
      p.x,
      p.y + 0.5,
      p.z,
      false
    );
    o.scale.set(rnd(0.08, 0.34), rnd(0.05, 0.18), rnd(0.08, 0.36));
    debris.push({
      o,
      v: V(rnd(-1, 1) * 10 * S, rnd(4, 14), rnd(-1, 1) * 10 * S),
      t: rnd(1.4, 2.8),
      s: V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)),
      burn: Math.random() < 0.35 ? rnd(0.6, 1.6) : 0,
    });
  }
  if (g) {
    const s = new T.Mesh(scorchG, scorchM);
    s.position.set(p.x, groundY(p.x, p.z) + 0.05, p.z);
    s.scale.setScalar(R * 1.1);
    scene.add(s);
    scorches.push(s);
    if (scorches.length > 12) scene.remove(scorches.shift());
    for (let i = 0; i < 4; i++)
      fires.push({ x: p.x + rnd(-R * 0.5, R * 0.5), z: p.z + rnd(-R * 0.5, R * 0.5), t: rnd(3, 6) });
  }
  for (const q of [...peds, ...gang]) {
    const dist = Math.hypot(q.pos.x - p.x, q.pos.z - p.z);
    if (dist < R) {
      const k = 1 - dist / R;
      hurtActor(
        q,
        power * (0.4 + k),
        V(((q.pos.x - p.x) / (dist || 1)) * 10 * k, 5 + 4 * k, ((q.pos.z - p.z) / (dist || 1)) * 10 * k),
        byMe
      );
    }
  }
  for (const c of cars) {
    const dx = c.x - p.x,
      dz = c.z - p.z,
      dist = Math.hypot(dx, dz);
    if (dist < R + 1.5) {
      const k = 1 - dist / (R + 1.5);
      c.vx += (dx / (dist || 1)) * 14 * k;
      c.vz += (dz / (dist || 1)) * 14 * k;
      c.hit = 0.8;
      c.pop = Math.max(c.pop || 0, 6 * k);
      if (!c.dead) damageCar(c, power * (0.35 + k), byMe);
    }
  }
  if (!me.inside && !me.car && d < R) {
    const k = 1 - d / R;
    hurtMe(power * 0.5 * (0.3 + k));
    me.down = 1.4;
    me.vel.set(((me.pos.x - p.x) / (d || 1)) * 8 * k, 5, ((me.pos.z - p.z) / (d || 1)) * 8 * k);
  }
  for (const q of peds)
    if (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 35 && q.down <= 0) {
      q.flee = 5;
      q.fx = q.pos.x - p.x;
      q.fz = q.pos.z - p.z;
    }
  if (byMe) addHeat(22);
}
function hurtMe(v) {
  if (me.inv > 1 || cine) return;
  me.hp -= v;
  flash();
}
function meleeHit(src, { dmg = 0, push = 3, club = false, soft = false, down = false } = {}) {
  if (me.car || me.inside || cine || me.entering || me.down > 0) return false;
  const dx = me.pos.x - src.pos.x,
    dz = me.pos.z - src.pos.z,
    l = Math.hypot(dx, dz) || 1,
    ux = dx / l,
    uz = dz / l;
  if (dmg) hurtMe(dmg);
  me.hitT = 0.45;
  me.hitDir = V(ux, 0, uz);
  me.stagDir = V(ux, 0, uz);
  me.stag = me.stagMax = soft ? 0.4 : club ? 0.95 : 0.7;
  me.stagI = soft ? 0.55 : 1;
  me.stagClub = club;
  me.stagV.set(ux * push, 0, uz * push);
  if (down) {
    me.stag = 0;
    me.down = 1.1;
    me.vel.set(ux * push * 1.3, 3.4, uz * push * 1.3);
  }
  sfx.hit();
  shake = Math.max(shake, soft ? 0.12 : club ? 0.3 : 0.2);
  for (let i = 0; i < 4; i++)
    particle(
      V(me.pos.x - ux * 0.3, me.pos.y + 1.2, me.pos.z - uz * 0.3),
      V(rnd(-1, 1) + ux, rnd(0.2, 1.2), rnd(-1, 1) + uz),
      0.14,
      0.3,
      6,
      0xeef3f8,
      0.7,
      0.6
    );
  return true;
}
function damageCar(c, v, byMe) {
  if (c.dead) return;
  c.hp = Math.max(0, c.hp - v);
  if (byMe) {
    c.byMe = true;
    if (c.police) addHeat(8);
  }
}
function hurtActor(q, dmg, push, byMe) {
  if (q.ko || q.story) return;
  const wasDown = q.down > 0;
  if (byMe) hitMarker((q.hp ?? 50) - dmg <= 0);
  q.hp = (q.hp ?? 50) - dmg;
  if (wasDown) {
    q.jolt = 0.45;
    hitFx(V(q.pos.x, q.pos.y + 0.3, q.pos.z), 'flesh', V(0, 1, 0));
  } else {
    q.hitT = 0.45;
    const hx = push ? push.x : q.pos.x - me.pos.x,
      hz = push ? push.z : q.pos.z - me.pos.z,
      hl = Math.hypot(hx, hz) || 1;
    q.hitDir = V(hx / hl, 0, hz / hl);
  }
  q.down = Math.max(q.down, q.hp <= 0 ? 9 : push ? 2.6 : 0);
  if (push) q.vel.copy(push);
  else if (q.down <= 0) {
    q.flinch = 0.25;
  }
  if (q.hp <= 0) {
    q.ko = true;
    if (!push) q.vel.set(0, 2, 0);
    if (q.gang) {
      dropCash(q.pos, (20 + Math.random() * 40) | 0);
      dropGun(q);
    }
  }
  q.act = null;
  if (q.gang) {
    if (q.cop && byMe) q.prov = 7;
    if (byMe) angerGang(q);
  } else {
    if (!q.ko) {
      if (byMe && (q.fight > 0 || q.tough) && q.hp > 20) {
        if (!(q.fight > 0)) say(q, pick(LINES.brawl));
        q.fight = 11;
        q.flee = 0;
      } else {
        q.fight = 0;
        q.flee = 6;
        q.fx = q.pos.x - me.pos.x;
        q.fz = q.pos.z - me.pos.z;
        if (Math.random() < 0.5) say(q, pick(LINES.hurt));
      }
    }
    if (byMe) addHeat(q.ko ? 34 : 10);
  }
}
const drops = [],
  dropGeo = (() => {
    const m = merger();
    m.add(rbox(0.34, 0.1, 0.18, 0.03), '#4c8a5e');
    m.add(unitBox, '#e8dcae', 0, 0, 0, 0, 0, 0, 0.08, 0.11, 0.19);
    return m.build();
  })();
function dropCash(p, v) {
  const o = mesh(dropGeo, vMat, scene, p.x + rnd(-0.6, 0.6), 0.5, p.z + rnd(-0.6, 0.6));
  drops.push({ o, v, t: 30 });
}
const gunDrops = [],
  gunRingM = new T.MeshBasicMaterial({
    color: 0xffd257,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: T.DoubleSide,
  }),
  gunRingG = new T.RingGeometry(0.42, 0.56, 28).rotateX(-Math.PI / 2);
function dropGun(q) {
  if (q.gunGone) return;
  q.gunGone = 1;
  const k = q.cop ? 'pistol' : q.bat ? 'bat' : q.gang === 'crew' ? null : 'pistol';
  if (!k) return;
  holdIn(q.m, null);
  const g = weaponGeo(k);
  if (!g) return;
  const grp = new T.Group();
  grp.position.set(q.pos.x + rnd(-0.8, 0.8), groundY(q.pos.x, q.pos.z) + 0.3, q.pos.z + rnd(-0.8, 0.8));
  scene.add(grp);
  const o = mesh(g, vMat, grp, 0, 0, 0);
  o.rotation.x = -Math.PI / 2;
  o.scale.setScalar(2.6);
  const ring = new T.Mesh(gunRingG, gunRingM);
  ring.position.y = -0.24;
  grp.add(ring);
  gunDrops.push({
    o: grp,
    k,
    n: k === 'bat' ? 1 : Math.ceil(WEAPONS[k].pack / 4),
    t: 26,
    ph: Math.random() * 6,
  });
}

const muzzle = () =>
  V(
    me.pos.x - Math.cos(me.face) * 0.3 + Math.sin(me.face) * 0.78,
    me.pos.y + 1.45 - Math.sin(pitch) * 0.5,
    me.pos.z + Math.sin(me.face) * 0.3 + Math.cos(me.face) * 0.78
  );
function rayHit(o, d, max = 60) {
  let best = max,
    what = null;
  for (const q of [...peds, ...gang]) {
    if (q.ko || q.story) continue;
    const rx = q.pos.x - o.x,
      rz = q.pos.z - o.z,
      hl = Math.hypot(d.x, d.z);
    if (hl < 0.01) continue;
    const t = (rx * d.x + rz * d.z) / (hl * hl);
    if (t < 0 || t >= best) continue;
    const cx = o.x + d.x * t - q.pos.x,
      cz = o.z + d.z * t - q.pos.z,
      y = o.y + d.y * t;
    if (Math.hypot(cx, cz) < (touchDev ? 0.65 : 0.48) && y > q.pos.y && y < q.pos.y + (q.down > 0 ? 0.8 : 2))
      ((best = t), (what = { actor: q }));
  }
  for (const c of cars) {
    if (c === me.car) continue;
    const dx = c.x - o.x,
      dz = c.z - o.z;
    if (dx * dx + dz * dz > (best + 4) ** 2) continue;
    for (const off of [-1.2, 0, 1.2]) {
      const px = c.x + Math.sin(c.h) * off - o.x,
        pz = c.z + Math.cos(c.h) * off - o.z,
        t = px * d.x + (1 - o.y) * d.y + pz * d.z;
      if (t < 0 || t >= best) continue;
      if (Math.hypot(px - d.x * t, 1 - o.y - d.y * t, pz - d.z * t) < 1.05) ((best = t), (what = { car: c }));
    }
  }
  for (let s = 0.5; s < best; s += 0.45) {
    const y = o.y + d.y * s;
    if (y < 0 || inBox(o.x + d.x * s, y, o.z + d.z * s)) {
      let lo = s - 0.45,
        hi = s;
      for (let i = 0; i < 6; i++) {
        const m = (lo + hi) / 2,
          ym = o.y + d.y * m;
        ym < 0 || inBox(o.x + d.x * m, ym, o.z + d.z * m) ? (hi = m) : (lo = m);
      }
      best = Math.max(0.05, lo);
      what = { wall: true };
      break;
    }
  }
  for (const c of cars) {
    if (c === me.car || c.dead || !c.m.visible || !c.m.userData.driver.visible) continue;
    const dx = c.x - o.x,
      dz = c.z - o.z;
    if (dx * dx + dz * dz > (best + 5) ** 2) continue;
    for (const ch of c.m.userData.driver.children) {
      if (ch.userData.dead) continue;
      const k = ch.scale.x,
        cs = Math.cos(c.h),
        sn = Math.sin(c.h),
        wx = c.x + ch.position.x * cs + ch.position.z * sn,
        wz = c.z - ch.position.x * sn + ch.position.z * cs;
      for (const [hy, r, head] of [
        [0.78, 0.19, true],
        [0.42, 0.24, false],
      ]) {
        const rx = wx - o.x,
          ry = ch.position.y + hy * k - o.y,
          rz = wz - o.z,
          t = rx * d.x + ry * d.y + rz * d.z;
        if (t < 0 || t > best + (what && what.car ? 2.6 : 0)) continue;
        if (Math.hypot(rx - d.x * t, ry - d.y * t, rz - d.z * t) < r * k + (touchDev ? 0.2 : 0.1)) {
          best = t;
          what = { car: c, occ: ch, head };
          break;
        }
      }
    }
  }
  return { t: best, what, p: o.clone().addScaledVector(d, best) };
}
function occupant(c) {
  if (c.dead || !c.ai || !c.m.visible) return null;
  const dr = c.m.userData.driver;
  if (!dr.visible) return null;
  const ch = dr.children[0];
  if (!ch || ch.userData.dead) return null;
  const k = ch.scale.x,
    cs = Math.cos(c.h),
    sn = Math.sin(c.h),
    sx = ch.position.x,
    sz = ch.position.z;
  return V(c.x + sx * cs + sz * sn, ch.position.y + 0.6 * k, c.z - sx * sn + sz * cs);
}
function slump(ch, drv) {
  const u = ch.userData;
  if (!u.home) u.home = { y: ch.position.y };
  ch.position.y = u.home.y - 0.07;
  ch.rotation.set(0.62, 0, (drv ? -1 : 1) * 0.38);
}
function unslump(ch) {
  const u = ch.userData;
  if (u.home) {
    ch.position.y = u.home.y;
    u.home = null;
  }
  ch.rotation.set(0, 0, 0);
  u.dead = false;
  u.hp = 44;
}
function shootOccupant(c, ch, dmg, p, head) {
  const u = ch.userData;
  if (u.dead) return;
  if (u.armored) {
    hitFx(p, 'car', V(0, 1, 0));
    spark(p, V(0, 1, 0), 0.25, 0.1, 0xffffff);
    hitMarker();
    if (!u.said) {
      u.said = 1;
      banner('', 'Armoured glass. Aim at the van itself', 2400);
    }
    return;
  }
  u.hp = (u.hp ?? 44) - dmg * (head ? 2.2 : 1);
  glassFx(p);
  hitFx(p, 'flesh', V(0, 1, 0));
  hitMarker(u.hp <= 0);
  sfx.hit();
  c.byMe = true;
  addHeat(c.police ? 34 : u.hp <= 0 ? 26 : 14);
  const drv = ch.position.x > 0;
  if (u.hp <= 0) {
    u.dead = true;
    slump(ch, drv);
    if (drv) {
      c.ai = null;
      c.route = null;
      c.coast = true;
    }
    for (const q of peds)
      if (q.down <= 0 && Math.hypot(q.pos.x - c.x, q.pos.z - c.z) < 30) {
        q.flee = 6;
        q.fx = q.pos.x - c.x;
        q.fz = q.pos.z - c.z;
        if (Math.random() < 0.4) say(q, pick(LINES.hurt));
      }
  } else if (drv) c.panic = 6;
}
function fireGun(k) {
  const W = WEAPONS[k];
  if (save.guns[k] <= 0) return;
  save.guns[k]--;
  me.fireT = W.rate;
  me.aimT = 1.1;
  me.kick = 1;
  me.face = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
  const o = muzzle(),
    aim = findAim().point,
    dir0 = aim.clone().sub(o).normalize();
  gunSound[k]();
  muzzleFx(k, o, dir0);
  recoil += { pistol: 0.02, smg: 0.011, shotgun: 0.07, rocket: 0.09 }[k] || 0.02;
  shake = Math.max(shake, k === 'shotgun' || k === 'rocket' ? 0.24 : 0.07);
  if (k === 'rocket') {
    const v = aim.clone().sub(o).normalize().multiplyScalar(38),
      m = mesh(weaponGeo('grenade'), vMat, scene);
    m.position.copy(o);
    m.scale.setScalar(2);
    balls.push({ m, v, life: 3, trail: 0, kind: 'rocket' });
  } else
    for (let i = 0; i < W.pellets; i++) {
      const d = aim
          .clone()
          .sub(o)
          .normalize()
          .add(V(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1)).multiplyScalar(W.spread * (adsK > 0.5 ? 0.55 : 1)))
          .normalize(),
        h = rayHit(o, d, k === 'shotgun' ? 30 : 60);
      tracer(o, h.p);
      if (!h.what) continue;
      const back = d.clone().negate();
      if (h.what.actor) {
        hurtActor(h.what.actor, W.dmg, null, true);
        hitFx(h.p, 'flesh', back);
      } else if (h.what.car) {
        const c = h.what.car;
        if (h.what.occ) shootOccupant(c, h.what.occ, W.dmg, h.p, h.what.head);
        else {
          damageCar(c, W.dmg * 0.5, true);
          hitMarker();
          hitFx(h.p, 'car', back);
        }
      } else hitFx(h.p, 'wall');
    }
  for (const q of peds)
    if (q.down <= 0 && Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z) < 28) {
      if (q.flee <= 0 && Math.random() < 0.18) say(q, pick(LINES.shots));
      q.flee = 4;
      q.fx = q.pos.x - me.pos.x;
      q.fz = q.pos.z - me.pos.z;
    }
  if (cars.some(c => c.police && c.ai && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) < 55)) addHeat(9);
  else if (Math.random() < W.rate * 0.7) addHeat(4);
  if (save.guns[k] <= 0) {
    banner('', W.name + ': out of ammo', 1600);
    me.trigger = false;
    save.weapon = 'fist';
    equip();
  }
  store();
}
function punch() {
  const lyingNear = [...peds, ...gang].some(
    q =>
      q.down > 0 &&
      !q.ko &&
      Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z) < 1.7 &&
      (q.pos.x - me.pos.x) * -Math.sin(yaw) + (q.pos.z - me.pos.z) * -Math.cos(yaw) > 0
  );
  const n = lyingNear ? 2 : me.comboT > 0 ? ((me.combo || 0) + 1) % 3 : 0;
  me.combo = n;
  me.comboT = 0.8;
  me.fireT = n === 2 ? 0.5 : 0.3;
  me.punchT = n === 2 ? 0.42 : 0.28;
  me.punchDur = me.punchT;
  me.aimT = 0.6;
  me.face = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
  me.hitAt = me.punchT * 0.5;
  sfx.throw();
}
function swing() {
  me.fireT = WEAPONS.bat.rate;
  me.swingT = 0.4;
  me.aimT = 0.5;
  if (!me.car) me.face = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
  me.hitAt = 0.2;
  sfx.throw();
}
function batHit() {
  const bat = weapon() === 'bat',
    n = me.combo || 0,
    dmg = bat ? WEAPONS.bat.dmg : n === 2 ? 30 : WEAPONS.fist.dmg,
    force = bat ? 5 : n === 2 ? 6 : 1.6;
  const fx_ = Math.sin(me.face),
    fz = Math.cos(me.face);
  for (const q of [...peds, ...gang]) {
    const dx = q.pos.x - me.pos.x,
      dz = q.pos.z - me.pos.z,
      d = Math.hypot(dx, dz);
    if (d < (bat ? 2.2 : 1.8) && (dx * fx_ + dz * fz) / (d || 1) > 0.35 && !q.ko) {
      const ly = q.down > 0;
      hurtActor(
        q,
        ly ? 14 : dmg,
        !ly && (bat || n === 2) ? V((dx / d) * force, 3.2, (dz / d) * force) : null,
        true
      );
      if (!bat && n < 2) {
        q.pos.x += (dx / d) * 0.22;
        q.pos.z += (dz / d) * 0.22;
      }
      sfx.hit();
      {
        const hp_ = V(q.pos.x, 1.35, q.pos.z),
          big = bat ? 1.5 : 1;
        for (let k = 0; k < 5; k++)
          particle(
            hp_,
            V(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).multiplyScalar(2.2),
            rnd(0.07, 0.15) * big,
            rnd(0.22, 0.4),
            11,
            0xf0f4f8,
            0.85,
            0.5
          );
        for (let k = 0; k < 4; k++)
          spark(
            hp_,
            V(rnd(-1, 1), rnd(0, 1.2), rnd(-1, 1)).multiplyScalar(3.5),
            0.06,
            rnd(0.1, 0.22),
            0xfff2c0
          );
      }
    }
  }
  for (const c of cars) {
    const dx = c.x - me.pos.x,
      dz = c.z - me.pos.z,
      d = Math.hypot(dx, dz);
    if (d < (bat ? 3.6 : 3) && (dx * fx_ + dz * fz) / (d || 1) > 0.3) {
      damageCar(c, bat ? 8 : 3, true);
      sfx.crash(0.3);
      glowPuff(V(me.pos.x + fx_ * 1.4, 1, me.pos.z + fz * 1.4), V(), 0.4, 0.1, 0xffffff, 2);
    }
  }
}

function stepArms(dt) {
  me.fireT = (me.fireT || 0) - dt;
  me.aimT = (me.aimT || 0) - dt;
  me.swingT = (me.swingT || 0) - dt;
  me.punchT = (me.punchT || 0) - dt;
  me.comboT = (me.comboT || 0) - dt;
  me.kick = Math.max(0, (me.kick || 0) - dt * 7);
  fxLight.intensity = Math.max(0, fxLight.intensity - dt * 18);
  recoil *= Math.exp(-9 * dt);
  if (ads && !me.car && !me.inside) me.aimT = Math.max(me.aimT, 0.3);
  if (me.hitAt > 0) {
    me.hitAt -= dt;
    if (me.hitAt <= 0) batHit();
  }
  const k = weapon(),
    W = WEAPONS[k];
  if (me.trigger && playing && !me.car && !me.inside && me.down <= 0 && me.fireT <= 0) {
    if (k === 'fist') punch();
    else if (W.melee) swing();
    else if (k !== 'snow' && k !== 'grenade') fireGun(k);
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.t -= dt;
    if (t.t < 0) {
      scene.remove(t.o);
      tracers.splice(i, 1);
    }
  }
  for (let i = debris.length - 1; i >= 0; i--) {
    const b = debris[i],
      fl = b.fl || 0.1;
    b.t -= dt;
    b.v.y -= 22 * dt;
    b.o.position.addScaledVector(b.v, dt);
    if (b.o.position.y < fl) {
      b.o.position.y = fl;
      b.v.multiplyScalar(0.5);
      b.v.y *= -0.5;
      b.s.multiplyScalar(0.6);
    }
    b.o.rotation.x += b.s.x * dt;
    b.o.rotation.z += b.s.z * dt;
    b.o.rotation.y += b.s.y * dt * 0.5;
    if (b.burn > 0) {
      b.burn -= dt;
      if (Math.random() < dt * 30) {
        glowPuff(b.o.position.clone(), V(0, 0.6, 0), 0.35, 0.3, 0xff7a18, 0.8, 0.8);
        particle(b.o.position.clone(), V(0, 0.8, 0), 0.45, 0.9, -0.2, 0x2a2c31, 0.5, 1.2);
      }
    }
    if (b.t < 0) {
      scene.remove(b.o);
      debris.splice(i, 1);
    }
  }
  for (let i = shocks.length - 1; i >= 0; i--) {
    const s = shocks[i];
    s.t += dt / 0.5;
    const e = 1 - (1 - Math.min(1, s.t)) ** 3;
    s.m.scale.setScalar(0.5 + s.R * e);
    s.m.material.opacity = 0.55 * (1 - Math.min(1, s.t));
    if (s.t >= 1) {
      scene.remove(s.m);
      s.m.material.dispose();
      shocks.splice(i, 1);
    }
  }
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i];
    f.t -= dt;
    if (f.t < 0) {
      fires.splice(i, 1);
      continue;
    }
    if (Math.hypot(f.x - me.pos.x, f.z - me.pos.z) > 90) continue;
    if (Math.random() < dt * 12)
      glowPuff(
        V(f.x + rnd(-0.4, 0.4), 0.3, f.z + rnd(-0.4, 0.4)),
        V(0, rnd(1, 2.4), 0),
        rnd(0.5, 1),
        0.5,
        0xff7a18,
        0.7,
        0.85
      );
    if (Math.random() < dt * 3)
      particle(V(f.x, 0.8, f.z), V(rnd(-0.3, 0.3), 2, rnd(-0.3, 0.3)), 0.9, 2.2, -0.2, 0x23252a, 0.5, 1.5);
  }
  for (let i = gunDrops.length - 1; i >= 0; i--) {
    const c = gunDrops[i];
    c.t -= dt;
    c.o.rotation.y += dt * 1.6;
    c.o.children[0].position.y = Math.sin(time * 3 + c.ph) * 0.05;
    c.o.visible = c.t > 4 || ((c.t * 6) | 0) % 2 === 0;
    const got =
      !me.car &&
      !me.inside &&
      !me.entering &&
      me.down <= 0 &&
      !(c.k === 'bat' && save.guns.bat) &&
      Math.hypot(me.pos.x - c.o.position.x, me.pos.z - c.o.position.z) < 1.5;
    if (got) {
      save.guns[c.k] = (save.guns[c.k] || 0) + c.n;
      store();
      sfx.tick();
      banner('', c.k === 'bat' ? 'Picked up a hockey bat' : `Picked up ${WEAPONS[c.k].name} +${c.n}`, 1500);
    }
    if (got || c.t < 0) {
      scene.remove(c.o);
      gunDrops.splice(i, 1);
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const c = drops[i];
    c.t -= dt;
    c.o.rotation.y += dt * 3;
    const got = Math.hypot(me.pos.x - c.o.position.x, me.pos.z - c.o.position.z) < 1.3;
    if (got) {
      save.money += c.v;
      store();
      sfx.cash();
      banner('', '+$' + c.v, 900);
    }
    if (got || c.t < 0) {
      scene.remove(c.o);
      drops.splice(i, 1);
    }
  }
  for (const c of cars.slice()) {
    c.pop = c.pop || 0;
    if (c.pop > 0 || c.lift > 0) {
      c.lift = Math.max(0, (c.lift || 0) + c.pop * dt);
      c.pop -= 22 * dt;
      if (c.lift <= 0) c.pop = 0;
    }
    if (c.dead) {
      c.deadT += dt;
      const far = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
      if (c.deadT < 14 && far < 70 && Math.random() < dt * 9) {
        glowPuff(
          V(c.x + rnd(-1, 1), 1, c.z + rnd(-1, 1)),
          V(0, rnd(1, 2), 0),
          rnd(0.4, 0.9),
          0.45,
          0xff6a14,
          0.8,
          0.8
        );
        particle(V(c.x, 1.4, c.z), V(rnd(-0.4, 0.4), 2, rnd(-0.4, 0.4)), 0.8, 2, -0.3, 0x22242a, 0.6, 1.4);
      }
      if (c.deadT > 25 && far > 45) removeCar(c);
      continue;
    }
    if (c.hp <= 0) {
      if (c.burn == null) {
        c.burn = 4;
        if (c === me.car) banner('Get out', 'The car is on fire', 2200);
      }
      c.burn -= dt;
      if (Math.random() < dt * 22)
        glowPuff(
          V(c.x + Math.sin(c.h) * 1.6 + rnd(-0.5, 0.5), 1.1, c.z + Math.cos(c.h) * 1.6 + rnd(-0.5, 0.5)),
          V(0, rnd(1.5, 3), 0),
          rnd(0.4, 0.8),
          0.4,
          0xff7a18,
          0.6
        );
      if (c.burn <= 0) blowCar(c);
    } else c.burn = null;
  }
}
const charMat = new T.MeshStandardMaterial({ color: col('#141315'), roughness: 0.95 });
function carParts(c) {
  const u = c.m.userData;
  c.m.updateMatrixWorld(true);
  const paintM = u.painted[0].material,
    tmp = V();
  u.wheels.forEach(w => {
    w.getWorldPosition(tmp);
    const o = mesh(w.geometry, rimMat, scene, tmp.x, tmp.y, tmp.z, true);
    o.rotation.y = c.h;
    const a = rnd(0, 6.283),
      sp = rnd(5, 11);
    debris.push({
      o,
      v: V(Math.cos(a) * sp + c.vx, rnd(5, 10), Math.sin(a) * sp + c.vz),
      t: rnd(12, 20),
      s: V(rnd(-8, 8), rnd(-6, 6), rnd(-8, 8)),
      fl: 0.35,
    });
  });
  const W = c.spec.W;
  for (const [w, h, l, m] of [
    [W * 0.82, 0.07, 1.25, paintM],
    [W * 0.82, 0.07, 0.95, paintM],
    [0.07, 0.7, 1.05, paintM],
    [0.07, 0.7, 1.05, paintM],
    [W, 0.22, 0.3, charMat],
    [W * 0.8, 0.05, 0.8, charMat],
  ]) {
    const o = mesh(unitBox, m, scene, c.x + rnd(-0.5, 0.5), 0.9, c.z + rnd(-0.5, 0.5), true);
    o.scale.set(w, h, l);
    o.rotation.y = c.h;
    const a = rnd(0, 6.283),
      sp = rnd(4, 10);
    debris.push({
      o,
      v: V(Math.cos(a) * sp, rnd(6, 13), Math.sin(a) * sp),
      t: rnd(14, 22),
      s: V(rnd(-7, 7), rnd(-5, 5), rnd(-7, 7)),
      fl: 0.08,
      burn: rnd(1, 3),
    });
  }
}
function blowCar(c) {
  const mine = me.car === c;
  if (!c.dead) carParts(c);
  c.dead = true;
  c.deadT = 0;
  c.ai = null;
  c.route = null;
  c.burn = null;
  c.m.userData.driver.visible = false;
  c.m.userData.chassis.traverse(o => {
    if (o.isMesh) o.material = charMat;
  });
  c.m.userData.chassis.rotation.set(rnd(-0.1, 0.1), 0, rnd(-0.2, 0.2));
  c.pop = 8;
  if (mine) {
    me.inv = 1.8;
    me.car = null;
    me.m.visible = true;
    me.pos.set(c.x + Math.cos(c.h) * 2.4, groundY(c.x, c.z), c.z - Math.sin(c.h) * 2.4);
    me.hp -= 45;
    me.down = 2;
    me.vel.set(Math.cos(c.h) * 5, 6, -Math.sin(c.h) * 5);
  }
  explode(V(c.x, 0.6, c.z), 7, 110, c.byMe || mine);
}
