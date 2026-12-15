let playing = false,
  started = false,
  time = 0,
  heat = 0,
  calm = 0,
  bustT = 0,
  mission = null,
  waypoint = null;
const keys = {},
  stick = { x: 0, y: 0 },
  hold = {};
let yaw = 0,
  pitch = 0.2,
  camFree = 0;
const cars = [],
  peds = [];
const CARC = [
  '#7a1f26',
  '#1f3f66',
  '#c9ced4',
  '#17191d',
  '#31544a',
  '#a5571f',
  '#4b4f58',
  '#8a7a4a',
  '#2c6f86',
  '#5d2d55',
];
function lookOfMe() {
  return {
    skin: save.skin,
    hair: save.hair,
    jacket: save.jacket,
    pants: save.pants,
    hat: save.hat,
    hatC: '#6f2f35',
    scarf: null,
    gloves: '#1b1c20',
    beard: false,
  };
}
const me = {
  pos: V(0, 0, 0),
  vel: V(),
  face: 0,
  ground: true,
  hp: 100,
  down: 0,
  car: null,
  throwT: 0,
  inv: 0,
  m: person(lookOfMe()),
  inside: null,
  armor: 0,
  trigger: false,
  boost: 0,
  stag: 0,
  stagMax: 1,
  stagI: 1,
  stagV: V(),
  stagDir: V(),
  stagClub: false,
};
scene.add(me.m);
const heldBall = new T.Mesh(new T.IcosahedronGeometry(0.1, 2), mat('#eef5fb', 0.95));
heldBall.position.set(0, -0.37, 0.03);
function giveBall() {
  me.m.userData.elbows[0].add(heldBall);
  heldBall.visible = false;
}
giveBall();
function dressMe() {
  scene.remove(me.m);
  me.m = person(lookOfMe());
  scene.add(me.m);
  giveBall();
  equip();
  if (me.inside) holdIn(me.m, null);
}

const nodeAt = (x, z) => [clamp(Math.round((x + HALF) / P), 0, NB), clamp(Math.round((z + HALF) / P), 0, NB)];
const DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  valid = (i, j) => i >= 0 && j >= 0 && i <= NB && j <= NB;
function lane(a, b, atEnd) {
  const dx = Math.sign(b[0] - a[0]),
    dz = Math.sign(b[1] - a[1]),
    n = atEnd ? b : a,
    o = atEnd ? -10 : 10;
  return { x: road(n[0]) + dx * o - dz * 3.2, z: road(n[1]) + dz * o + dx * 3.2 };
}
function nextNode(a, b) {
  const opts = DIRS.map(([x, z]) => [b[0] + x, b[1] + z]).filter(
    c => valid(...c) && !(c[0] === a[0] && c[1] === a[1])
  );
  const straight = opts.find(c => c[0] - b[0] === b[0] - a[0] && c[1] - b[1] === b[1] - a[1]);
  return straight && Math.random() < 0.55 ? straight : pick(opts);
}
function signal(axis) {
  const t = time % 22,
    z = t < 9 ? 'g' : t < 11 ? 'y' : 'r',
    x = t < 11 ? 'r' : t < 20 ? 'g' : 'y';
  return axis === 'z' ? z : x;
}

function spawnCar(type, x, z, h, o = {}) {
  const police = !!o.police,
    taxi = !!o.taxi,
    color = o.color || pick(CARC),
    m = carModel(type, color, police, taxi);
  scene.add(m);
  const c = {
    type,
    spec: TYPES[type],
    m,
    x,
    z,
    h,
    vx: 0,
    vz: 0,
    vf: 0,
    steer: 0,
    hp: 100,
    ai: o.ai || null,
    police,
    taxi,
    color,
    stuck: 0,
    rev: 0,
    spin: 0,
    hit: 0,
    route: null,
  };
  m.userData.driver.visible = !!c.ai;
  m.position.set(x, 0, z);
  m.rotation.y = h;
  cars.push(c);
  return c;
}
function removeCar(c) {
  scene.remove(c.m);
  const i = cars.indexOf(c);
  if (i >= 0) cars.splice(i, 1);
}
function placeTraffic(c, minD = 0, maxD = 1e9) {
  for (let k = 0; k < 90; k++) {
    const a = [(Math.random() * (NB + 1)) | 0, (Math.random() * (NB + 1)) | 0],
      d = pick(DIRS),
      b = [a[0] + d[0], a[1] + d[1]];
    if (!valid(...b)) continue;
    const p0 = lane(a, b, false),
      p1 = lane(a, b, true),
      t = Math.random(),
      x = lerp(p0.x, p1.x, t),
      z = lerp(p0.z, p1.z, t);
    const md = Math.hypot(x - me.pos.x, z - me.pos.z);
    if (md < minD || md > maxD || cars.some(o => o !== c && Math.hypot(o.x - x, o.z - z) < 9)) continue;
    c.x = x;
    c.z = z;
    c.h = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    c.vx = c.vz = 0;
    c.hp = 100;
    c.burn = null;
    c.byMe = false;
    c.stuck = 0;
    c.route = { a, b, pts: [p1] };
    return true;
  }
  return false;
}
function pushRoute(c) {
  const r = c.route,
    n = nextNode(r.a, r.b),
    s = lane(r.b, n, false),
    e = lane(r.b, n, true),
    last = lane(r.a, r.b, true),
    dir = [Math.sign(r.b[0] - r.a[0]), Math.sign(r.b[1] - r.a[1])];
  const straight = n[0] - r.b[0] === dir[0] && n[1] - r.b[1] === dir[1];
  if (!straight) {
    const ctrl = dir[0] ? { x: s.x, z: last.z } : { x: last.x, z: s.z };
    for (const t of [0.33, 0.66])
      r.pts.push({
        x: (1 - t) * (1 - t) * last.x + 2 * t * (1 - t) * ctrl.x + t * t * s.x,
        z: (1 - t) * (1 - t) * last.z + 2 * t * (1 - t) * ctrl.z + t * t * s.z,
        turn: true,
      });
  }
  r.pts.push({ ...s, turn: !straight }, e);
  r.a = r.b;
  r.b = n;
}
const steerTo = (c, x, z) => {
  const d = angDiff(Math.atan2(x - c.x, z - c.z), c.h);
  return { d, steer: clamp(-d * 2.2, -1, 1) };
};
function blockedAhead(c, len) {
  const fx = Math.sin(c.h),
    fz = Math.cos(c.h);
  const test = (x, z, rad) => {
    const dx = x - c.x,
      dz = z - c.z,
      f = dx * fx + dz * fz;
    return f > 1.5 && f < len + 2.8 && Math.abs(dx * fz - dz * fx) < rad;
  };
  for (const o of cars)
    if (o !== c && test(o.x, o.z, 2.1)) {
      if (!o.ai) o.blockedNow = true;
      return true;
    }
  if (!me.car && test(me.pos.x, me.pos.z, 1.5)) return true;
  for (const p of peds) if (test(p.pos.x, p.pos.z, 1.3)) return true;
  for (const p of gang) if (!p.ko && test(p.pos.x, p.pos.z, 1.3)) return true;
  return false;
}
function trafficAI(c, dt) {
  const r = c.route;
  if (!r) return { gas: 0, brake: 1, steer: 0 };
  let p = r.pts[0];
  if (Math.hypot(p.x - c.x, p.z - c.z) < (p.turn ? 3 : 4.2)) {
    r.pts.shift();
    if (r.pts.length < 2) pushRoute(c);
    p = r.pts[0];
  }
  if (r.pts.length < 2) pushRoute(c);
  const { d, steer } = steerTo(c, p.x, p.z);
  let want = Math.abs(d) > 0.25 || p.turn ? 5 : 10;
  if (c.panic > 0) {
    c.panic -= dt;
    want = Math.max(want, Math.abs(d) > 0.4 ? 7 : 17);
  }
  const bx = road(r.b[0]),
    bz = road(r.b[1]),
    axis = r.a[0] === r.b[0] ? 'z' : 'x',
    inner = r.b[0] > 0 && r.b[0] < NB && r.b[1] > 0 && r.b[1] < NB;
  const lineD = (axis === 'z' ? Math.abs(bz - c.z) : Math.abs(bx - c.x)) - 11;
  let waiting = false;
  if (
    inner &&
    !p.turn &&
    Math.hypot(p.x - lane(r.a, r.b, true).x, p.z - lane(r.a, r.b, true).z) < 0.1 &&
    lineD > -1 &&
    lineD < 9 &&
    signal(axis) !== 'g' &&
    !(c.panic > 0)
  ) {
    want = Math.max(0, lineD - 1);
    waiting = true;
  }
  if (blockedAhead(c, 3 + Math.abs(c.vf) * 0.7)) {
    want = 0;
    c.honk = (c.honk || 0) + dt;
    if (c.honk > 4 && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < 12) {
      c.honk = 0;
      sfx.horn();
    }
  } else c.honk = 0;
  if (Math.abs(c.vf) < 0.6 && !waiting) c.stuck += dt;
  else c.stuck = Math.max(0, c.stuck - dt * 2);
  const far = Math.hypot(me.pos.x - c.x, me.pos.z - c.z) > 75;
  if (c.stuck > 6 && c.rev <= 0 && !blockedBehind(c)) ((c.rev = 1.1), (c.stuck = 3.5));
  c.idle = (c.idle || 0) + dt;
  if (!c.mark || Math.hypot(c.x - c.mark.x, c.z - c.mark.z) > 6) {
    c.mark = { x: c.x, z: c.z };
    c.idle = 0;
  }
  if (
    !c.keep &&
    (far || (c.idle > 18 && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) > 45)) &&
    (c.idle > 14 || c.stuck > 7 || c.hp < 30 || Math.hypot(p.x - c.x, p.z - c.z) > 75)
  )
    (placeTraffic(c, 75), (c.idle = 0), (c.mark = null));
  if (c.rev > 0) {
    c.rev -= dt;
    return { gas: -0.6, brake: 0, steer: -steer };
  }
  return { gas: c.vf < want ? clamp((want - c.vf) * 0.4, 0, 0.6) : 0, brake: c.vf > want + 1 ? 1 : 0, steer };
}
const blockedBehind = c =>
  cars.some(
    o => o !== c && Math.hypot(o.x - (c.x - Math.sin(c.h) * 5), o.z - (c.z - Math.cos(c.h) * 5)) < 2.5
  );
function chaseAI(c, dt) {
  const tx = me.pos.x,
    tz = me.pos.z,
    d = Math.hypot(tx - c.x, tz - c.z);
  let gx = tx,
    gz = tz;
  let clear = d < 70;
  for (let s = 4; clear && s < d; s += 4)
    if (inBox(c.x + ((tx - c.x) * s) / d, 1, c.z + ((tz - c.z) * s) / d, 1)) clear = false;
  if (!clear) {
    if (!c.goal || Math.hypot(road(c.goal[0]) - c.x, road(c.goal[1]) - c.z) < 7) {
      const here = nodeAt(c.x, c.z),
        on = Math.abs(c.x - road(here[0])) < 8,
        onz = Math.abs(c.z - road(here[1])) < 8,
        t = nodeAt(tx, tz);
      if (on && onz) {
        const opts = DIRS.map(([a, b]) => [here[0] + a, here[1] + b]).filter(n => valid(...n));
        opts.sort(
          (a, b) =>
            Math.abs(a[0] - t[0]) + Math.abs(a[1] - t[1]) - Math.abs(b[0] - t[0]) - Math.abs(b[1] - t[1])
        );
        c.goal = opts[0];
      } else c.goal = here;
    }
    gx = road(c.goal[0]);
    gz = road(c.goal[1]);
  } else c.goal = null;
  const { d: a, steer } = steerTo(c, gx, gz),
    limit =
      Math.abs(a) > 0.7
        ? 8
        : !clear
          ? 19
          : d < 12
            ? me.car
              ? Math.hypot(me.car.vx, me.car.vz) + 7
              : 4
            : 17 + wanted() * 4;
  if (Math.abs(c.vf) < 1 && d > 7) c.stuck += dt;
  else c.stuck = 0;
  if (c.stuck > 1.5 && c.rev <= 0) ((c.rev = 1.2), (c.stuck = 0));
  if (c.rev > 0) {
    c.rev -= dt;
    return { gas: -0.8, brake: 0, steer: -steer };
  }
  if (d < 5.5 && !me.car) return { gas: 0, brake: 1, steer };
  return { gas: c.vf < limit ? 1 : 0, brake: c.vf > limit + 3 ? 1 : 0, steer };
}
function raceAI(c, dt) {
  const r = c.racer;
  if (r.i >= r.path.length) return { gas: 0, brake: 1, steer: 0 };
  const p = r.path[r.i],
    d = Math.hypot(p.x - c.x, p.z - c.z);
  if (d < 8) {
    r.i++;
    return raceAI(c, dt);
  }
  const { d: a, steer } = steerTo(c, p.x, p.z),
    turnAhead =
      d < 20 &&
      r.path[r.i + 1] &&
      Math.abs(
        angDiff(
          Math.atan2(r.path[r.i + 1].x - p.x, r.path[r.i + 1].z - p.z),
          Math.atan2(p.x - c.x, p.z - c.z)
        )
      ) > 0.5,
    limit = Math.abs(a) > 0.5 || turnAhead ? 9 : r.skill;
  if (Math.abs(c.vf) < 1) c.stuck += dt;
  else c.stuck = 0;
  if (c.stuck > 1.5) ((c.rev = 1), (c.stuck = 0));
  if (c.rev > 0) {
    c.rev -= dt;
    return { gas: -0.8, brake: 0, steer: -steer };
  }
  return { gas: c.vf < limit ? 1 : 0, brake: c.vf > limit + 2 ? 1 : 0, steer };
}

function playerInput() {
  const k = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  const gas = clamp(
    k('KeyW', 'ArrowUp') -
      k('KeyS', 'ArrowDown') +
      (hold.A ? 1 : 0) -
      (hold.B ? 1 : 0) +
      (touchDev && !hold.A && !hold.B && stick.y < -0.75 ? 1 : 0),
    -1,
    1
  );
  return {
    gas,
    brake: 0,
    steer: clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + stick.x, -1, 1),
    hand: keys.Space || hold.C,
  };
}
function driveCar(c, dt) {
  let i = { gas: 0, brake: 0, steer: 0, hand: false };
  const mine = me.car === c;
  if (c.dead) {
    i.brake = 1;
  } else if (mine) {
    if (playing && me.down <= 0) i = playerInput();
  } else if (c.ai === 'traffic') i = trafficAI(c, dt);
  else if (c.ai === 'deployed') i = { gas: 0, brake: 1, steer: 0, hand: false };
  else if (c.ai === 'police') i = chaseAI(c, dt);
  else if (c.ai === 'race') i = mission && mission.go ? raceAI(c, dt) : { gas: 0, brake: 1, steer: 0 };
  const fx = Math.sin(c.h),
    fz = Math.cos(c.h),
    rx = -fz,
    rz = fx;
  let vf = c.vx * fx + c.vz * fz,
    vl = c.vx * rx + c.vz * rz;
  const s = c.spec,
    power = c.hp <= 0 ? 0.25 : 1,
    max = s.max * power * (mine ? 1 : 0.8);
  if (i.gas > 0) {
    if (vf < -0.5) vf += 26 * dt;
    else vf += s.acc * i.gas * Math.max(0, 1 - vf / max) * dt;
  } else if (i.gas < 0) {
    if (vf > 0.5) vf -= 26 * -i.gas * dt;
    else vf += s.acc * 0.7 * i.gas * Math.max(0, 1 + vf / (max * 0.35)) * dt;
  }
  if (i.brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 24 * dt);
  if (i.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 9 * dt);
  vf -= vf * 0.22 * dt;
  if (!i.gas && !mine && Math.abs(vf) < 0.3) vf = 0;
  if (!c.ai && !mine) {
    const kk = c.coast ? 0.55 : 3;
    vf *= Math.exp(-kk * dt);
    vl *= Math.exp(-kk * dt);
  }
  vl *= Math.exp(-(i.hand ? 1.4 : c.hit > 0 ? 2 : mine ? 6.5 : 10) * dt);
  c.hit -= dt;
  c.steer += (i.steer - c.steer) * Math.min(1, dt * 9);
  const grip = clamp(vf / 6, -1, 1),
    damp = 1 / (1 + Math.max(0, Math.abs(vf) - 10) * 0.035);
  c.h -= c.steer * s.turn * grip * damp * (i.hand ? 1.45 : 1) * dt;
  const nx = Math.sin(c.h),
    nz = Math.cos(c.h);
  c.vx = fx * vf + rx * vl;
  c.vz = fz * vf + rz * vl;
  if (!i.hand && c.hit <= 0) {
    const a = Math.min(1, dt * (mine ? 5 : 9));
    const tvx = nx * vf - nz * vl,
      tvz = nz * vf + nx * vl;
    c.vx += (tvx - c.vx) * a;
    c.vz += (tvz - c.vz) * a;
  }
  c.vf = vf;
  c.x += c.vx * dt;
  c.z += c.vz * dt;
  c.slip = Math.abs(vl);
  c.braking = i.brake || (i.gas < 0 && vf > 0.5) || i.hand;
  collideCar(c);
}
function impact(c, v) {
  if (v < 4) return;
  {
    const mine = c === me.car || c.byMe,
      floor = mine ? 0 : 8;
    if (c.hp > floor) c.hp = Math.max(floor, c.hp - (v - 3) * (mine ? 1.6 : 1.5));
  }
  const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
  if (d < 30) sfx.crash(clamp(v / 18, 0.15, 1) * (c === me.car ? 1 : 0.4));
  if (c === me.car) {
    if (v > 6) shake = Math.min(0.6, v * 0.024);
    if (v > 13) {
      me.hp = Math.max(1, me.hp - (v - 13) * 1.2);
      flash();
    }
  }
}
function collideCar(c) {
  const hl = c.spec.L / 2 - 1,
    fx = Math.sin(c.h),
    fz = Math.cos(c.h);
  for (const o of [-hl, 0, hl]) {
    let px = c.x + fx * o,
      pz = c.z + fz * o;
    const R = c.spec.W / 2 + 0.02;
    const push = (nx, nz, depth) => {
      c.x += nx * depth;
      c.z += nz * depth;
      px += nx * depth;
      pz += nz * depth;
      const vn = c.vx * nx + c.vz * nz;
      if (vn < 0) {
        impact(c, -vn);
        c.vx -= nx * vn * 1.25;
        c.vz -= nz * vn * 1.25;
        c.vx *= 0.985;
        c.vz *= 0.985;
        if (Math.abs(o) > 0.1) c.h += clamp((nx * fz - nz * fx) * Math.sign(o) * -vn * 0.004, -0.05, 0.05);
      }
    };
    for (const b of near(gridB, px, pz)) {
      const qx = clamp(px, b.x - b.hw, b.x + b.hw),
        qz = clamp(pz, b.z - b.hd, b.z + b.hd),
        dx = px - qx,
        dz = pz - qz,
        d = Math.hypot(dx, dz);
      if (d < R) {
        if (d > 0.001) push(dx / d, dz / d, R - d);
        else {
          const ox = b.hw - Math.abs(px - b.x),
            oz = b.hd - Math.abs(pz - b.z);
          if (ox < oz) push(Math.sign(px - b.x) || 1, 0, ox + R);
          else push(0, Math.sign(pz - b.z) || 1, oz + R);
        }
      }
    }
    for (const q of near(gridC, px, pz)) {
      const dx = px - q.x,
        dz = pz - q.z,
        d = Math.hypot(dx, dz),
        m = R + q.r;
      if (d < m && d > 0.001) push(dx / d, dz / d, m - d);
    }
    const lim = SPAN - 0.8;
    if (px > lim) push(-1, 0, px - lim);
    if (px < -lim) push(1, 0, -lim - px);
    if (pz > lim) push(0, -1, pz - lim);
    if (pz < -lim) push(0, 1, -lim - pz);
  }
}
function carPairs() {
  for (let a = 0; a < cars.length; a++)
    for (let b = a + 1; b < cars.length; b++) {
      const A = cars[a],
        B = cars[b],
        dx = B.x - A.x,
        dz = B.z - A.z;
      if (dx > 7 || dx < -7 || dz > 7 || dz < -7) continue;
      let best = 0,
        nx = 0,
        nz = 0;
      for (const oa of [-1.35, 0, 1.35])
        for (const ob of [-1.35, 0, 1.35]) {
          const x = B.x + Math.sin(B.h) * ob - (A.x + Math.sin(A.h) * oa),
            z = B.z + Math.cos(B.h) * ob - (A.z + Math.cos(A.h) * oa),
            d = Math.hypot(x, z),
            pen = 2.05 - d;
          if (pen > best && d > 0.001) ((best = pen), (nx = x / d), (nz = z / d));
        }
      if (!best) continue;
      A.x -= (nx * best) / 2;
      A.z -= (nz * best) / 2;
      B.x += (nx * best) / 2;
      B.z += (nz * best) / 2;
      const rel = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz;
      if (rel < 0) {
        const j = -rel * 0.65;
        A.vx -= nx * j;
        A.vz -= nz * j;
        B.vx += nx * j;
        B.vz += nz * j;
        if (-rel > 4) {
          A.hit = B.hit = 0.5;
          impact(A, -rel);
          impact(B, -rel);
          if (A === me.car || B === me.car) {
            const o = A === me.car ? B : A;
            o.byMe = true;
            if (-rel > 6) {
              if (o.police) addHeat(18);
              else if (o.ai === 'traffic') addHeat(6);
            }
          }
        }
      }
    }
}

const PEDS = touchDev ? 60 : 140;
function spawnPed(minD = 0, maxD = 95) {
  let i,
    j,
    loop,
    k,
    t,
    dir,
    n,
    x,
    z,
    ok = false;
  for (let tries = 0; tries < 14 && !ok; tries++) {
    const a = Math.random() * 6.283,
      r = rnd(minD, maxD),
      px = me.pos.z > 1500 ? 0 : me.pos.x,
      pz = me.pos.z > 1500 ? 0 : me.pos.z;
    i = clamp(Math.floor((px + Math.cos(a) * r + HALF) / P), 0, NB - 1);
    j = clamp(Math.floor((pz + Math.sin(a) * r + HALF) / P), 0, NB - 1);
    const cx = road(i) + P / 2,
      cz = road(j) + P / 2,
      R = BLOCK / 2 - 2.1 + rnd(-0.7, 0.5);
    loop = [
      [cx - R, cz - R],
      [cx + R, cz - R],
      [cx + R, cz + R],
      [cx - R, cz + R],
    ];
    k = (Math.random() * 4) | 0;
    t = Math.random();
    dir = Math.random() < 0.5 ? 1 : 3;
    n = (k + dir) % 4;
    x = lerp(loop[k][0], loop[n][0], t);
    z = lerp(loop[k][1], loop[n][1], t);
    const d = Math.hypot(x - px, z - pz);
    ok = d >= minD && d <= maxD + 20 && !inBox(x, 1, z, 0.4);
  }
  if (!ok) return null;
  const m = person(randomLook());
  m.scale.setScalar(rnd(0.93, 1.05));
  scene.add(m);
  const roll = Math.random();
  const p = {
    hp: 50,
    m,
    pos: V(x, 0.15, z),
    vel: V(),
    face: rnd(0, 6),
    loop,
    i: n,
    dir,
    sp: rnd(1.1, 1.7),
    down: 0,
    flee: 0,
    fx: 0,
    fz: 0,
    idle: null,
    carry: null,
    tough: Math.random() < 0.16,
  };
  if (p.tough) {
    p.hp = 70;
    m.scale.setScalar(rnd(1.04, 1.1));
  }
  if (roll < 0.08) p.sp = rnd(3.4, 4.4);
  else if (roll < 0.2) p.carry = 'phone';
  else if (roll < 0.28) {
    p.carry = 'bag';
    holdIn(m, null);
    mesh(
      rbox(0.14, 0.32, 0.34, 0.05),
      mat(pick(['#8a6a45', '#35506b', '#7a2f35'])),
      m.userData.elbows[1],
      0.02,
      -0.46,
      0
    );
  } else if (roll < 0.36) {
    p.idle = p.idleK = pick(['phone', 'cold', 'look', 'dance', 'stretch', 'wave']);
    p.idleT = rnd(4, 20);
  } else if (roll < 0.42) {
    p.idle = p.idleK = 'shovel';
    p.idleT = rnd(10, 30);
    addShovel(m);
  }
  peds.push(p);
  return p;
}
function spawnChat(minD) {
  const a = spawnPed(minD);
  if (!a) return;
  a.idle = 'talk';
  a.idleK = pick(['phone', 'cold', 'look', 'stretch']);
  a.carry = null;
  const T = rnd(20, 50);
  a.idleT = T;
  const n = Math.random() < 0.35 ? 2 : 1;
  for (let i = 1; i <= n; i++) {
    const b = spawnPed(minD);
    if (!b) break;
    b.pos.set(a.pos.x + (i === 1 ? 1.1 : 0.5), 0.15, a.pos.z + (i === 1 ? 0 : 1.05));
    collideBody(b.pos, 0.35);
    b.idle = i === 1 ? 'listen' : 'laugh';
    b.idleK = pick(['phone', 'cold', 'look', 'stretch']);
    b.idleT = T;
    b.carry = null;
    b.loop = a.loop;
    b.i = a.i;
    b.dir = a.dir;
    b.face = Math.atan2(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
    a.face = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  }
}
const removePed = p => {
  scene.remove(p.m);
  const i = peds.indexOf(p);
  if (i >= 0) peds.splice(i, 1);
};
const benches = [];
{
  const pk = places.park,
    pl = places.plaza;
  benches.push([pk.x - 10, pk.z + 3, 1.571], [pk.x + 10, pk.z - 3, -1.571], [pk.x + 3, pk.z + 10.5, 3.14]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) benches.push([pl.x + a * 9, pl.z + b * 3, a * -1.571]);
}
function seatPeople() {
  for (const [x, z, a] of benches) {
    const m = person(randomLook());
    scene.add(m);
    peds.push({
      hp: 50,
      m,
      pos: V(x + Math.sin(a) * 0.05, 0.15, z + Math.cos(a) * 0.05),
      vel: V(),
      face: a,
      seat: true,
      idle: 'sit',
      loop: [
        [x, z],
        [x, z],
        [x, z],
        [x, z],
      ],
      i: 0,
      dir: 1,
      sp: 1.3,
      down: 0,
      flee: 0,
      fx: 0,
      fz: 0,
    });
  }
}
let popT = 0;
function stepCrowd(dt) {
  popT -= dt;
  if (popT > 0 || me.inside) return;
  popT = 0.2;
  for (const p of peds) {
    if (!p.wait && !p.seat && p.down <= 0 && Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z) > 105) {
      removePed(p);
      break;
    }
  }
  const near = peds.reduce(
    (n, p) => n + (!p.seat && Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z) < 105 ? 1 : 0),
    0
  );
  if (near < PEDS) {
    const far = near < PEDS * 0.6 ? 14 : 45;
    if (Math.random() < 0.14) spawnChat(far);
    else spawnPed(far);
  }
  for (const c of cars)
    if (c.ai === 'traffic' && !c.keep && Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 165) {
      placeTraffic(c, 70, 130);
      break;
    }
  for (const c of cars) {
    if (!(c.dumped || c.dead) || c.ai || c === me.car || c.keep || (me.entering && me.entering.c === c))
      continue;
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
    if (!onRoad(c) || d < 42) {
      c.blocks = 0;
      c.dumpAge = 0;
      c.blockedNow = false;
      continue;
    }
    c.blocks = c.blockedNow ? (c.blocks || 0) + 0.2 : Math.max(0, (c.blocks || 0) - 0.1);
    c.blockedNow = false;
    c.dumpAge = (c.dumpAge || 0) + 0.2;
    if (c.blocks > 8 || c.dumpAge > 50) {
      removeCar(c);
      break;
    }
  }
}
const onRoad = c => {
  const m = v => {
    const r = (((v + HALF) % P) + P) % P;
    return Math.min(r, P - r);
  };
  return m(c.x) < 5.6 || m(c.z) < 5.6;
};
function separate() {
  const L = [...peds, ...gang];
  for (let a = 0; a < L.length; a++) {
    const A = L[a];
    if (A.seat) continue;
    for (let b = a + 1; b < L.length; b++) {
      const B = L[b];
      if (B.seat) continue;
      const dx = B.pos.x - A.pos.x;
      if (dx > 0.95 || dx < -0.95) continue;
      const dz = B.pos.z - A.pos.z,
        la = A.down > 0,
        lb = B.down > 0,
        r = la || lb ? 0.9 : 0.65;
      if (dz > r || dz < -r) continue;
      const d = Math.hypot(dx, dz);
      if (d < r && d > 0.001) {
        const k = (r - d) / 2 / d,
          wa = la ? 0.5 : 1,
          wb = lb ? 0.5 : 1;
        A.pos.x -= dx * k * wa;
        A.pos.z -= dz * k * wa;
        B.pos.x += dx * k * wb;
        B.pos.z += dz * k * wb;
      }
    }
  }
  for (const c of cars) {
    const sp = Math.hypot(c.vx, c.vz),
      fx = Math.sin(c.h),
      fz = Math.cos(c.h),
      hl = c.spec.L / 2 + 0.3,
      hw = c.spec.W / 2 + 0.3;
    for (const p of L) {
      if (!(p.down > 0) || p.seat) continue;
      const ox = (p.fd || 0) * Math.sin(p.face) * 0.85,
        oz = (p.fd || 0) * Math.cos(p.face) * 0.85,
        dx = p.pos.x + ox - c.x,
        dz = p.pos.z + oz - c.z;
      if (dx * dx + dz * dz > 30) continue;
      const f = dx * fx + dz * fz,
        l = dx * -fz + dz * fx;
      if (Math.abs(f) < hl && Math.abs(l) < hw) {
        const ol = hw - Math.abs(l),
          of = hl - Math.abs(f);
        if (ol < of) {
          const s = Math.sign(l || 1) * ol;
          p.pos.x += -fz * s;
          p.pos.z += fx * s;
        } else {
          const s = Math.sign(f || 1) * of;
          p.pos.x += fx * s;
          p.pos.z += fz * s;
        }
        if (sp > 2.5 && !(p.jolt > 0.2)) {
          p.jolt = 0.45;
          if (Math.random() < 0.5) sfx.hit();
        }
      }
    }
  }
}
function collideBody(p, r) {
  if (p.z > 1500) {
    const rx = Math.round(p.x / 60) * 60;
    p.x = clamp(p.x, rx - ROOM.w / 2 + r, rx + ROOM.w / 2 - r);
    p.z = clamp(p.z, 2000 - ROOM.d / 2 + r, 2000 + ROOM.d / 2 - r);
  }
  for (const b of near(gridB, p.x, p.z)) {
    const dx = p.x - b.x,
      dz = p.z - b.z,
      ox = b.hw + r - Math.abs(dx),
      oz = b.hd + r - Math.abs(dz);
    if (ox > 0 && oz > 0 && p.y < b.top) {
      if (ox < oz) p.x += Math.sign(dx || 1) * ox;
      else p.z += Math.sign(dz || 1) * oz;
    }
  }
  for (const o of near(gridC, p.x, p.z)) {
    const dx = p.x - o.x,
      dz = p.z - o.z,
      m = o.r + r,
      d = Math.hypot(dx, dz);
    if (d < m && d > 0.001 && p.y < o.top) ((p.x = o.x + (dx / d) * m), (p.z = o.z + (dz / d) * m));
  }
  if (p.z < 1500) {
    p.x = clamp(p.x, -SPAN + 0.6, SPAN - 0.6);
    p.z = clamp(p.z, -SPAN + 0.6, SPAN - 0.6);
  }
}
const groundY = (x, z) => {
  const u = (((x + HALF) % P) + P) % P,
    v = (((z + HALF) % P) + P) % P;
  return u > RW && u < P - RW && v > RW && v < P - RW && Math.abs(x) < HALF && Math.abs(z) < HALF ? 0.15 : 0;
};
function carHits(p, isMe) {
  for (const c of cars) {
    if (c === me.car) if (isMe) continue;
    const dx = p.pos.x - c.x,
      dz = p.pos.z - c.z;
    if (dx * dx + dz * dz > 16) continue;
    const fx = Math.sin(c.h),
      fz = Math.cos(c.h),
      f = dx * fx + dz * fz,
      l = dx * -fz + dz * fx,
      hl = c.spec.L / 2 + 0.35,
      hw = c.spec.W / 2 + 0.35;
    if (Math.abs(f) < hl && Math.abs(l) < hw && p.pos.y < 1.5) {
      const sp = Math.hypot(c.vx, c.vz);
      if (sp > 4.5 && p.down <= 0 && !(p.inv > 0)) {
        p.down = isMe ? 2.2 : rnd(4, 6);
        p.vel.set(c.vx * 0.8, Math.min(5, sp * 0.22), c.vz * 0.8);
        burst(p.pos.clone().add(V(0, 0.8, 0)), 8, 3);
        sfx.hit();
        if (isMe) {
          me.hp -= sp * 1.8;
          me.inv = 1.5;
          flash();
        } else if (c === me.car) {
          addHeat(32);
          c.vx *= 0.9;
          c.vz *= 0.9;
        }
      } else if (p.down <= 0) {
        const ol = hw - Math.abs(l),
          of = hl - Math.abs(f);
        if (ol < of) {
          const s = Math.sign(l || 1) * ol;
          p.pos.x += -fz * s;
          p.pos.z += fx * s;
        } else {
          const s = Math.sign(f || 1) * of;
          p.pos.x += fx * s;
          p.pos.z += fz * s;
        }
      }
    }
  }
}
function stepPed(p, dt) {
  const d = Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z);
  p.flinch = (p.flinch || 0) - dt;
  if (p.ko && p.down <= 0.1) {
    removePed(p);
    return;
  }
  if (p.seat) {
    if (p.flee > 0) {
      p.seat = false;
      p.idle = null;
    } else if (p.down <= 0) return;
    else ((p.seat = false), (p.idle = null));
  }
  if (p.down > 0) {
    p.down -= dt;
    p.vel.y -= 18 * dt;
    p.pos.addScaledVector(p.vel, dt);
    const g = groundY(p.pos.x, p.pos.z);
    if (p.pos.y <= g) {
      p.pos.y = g;
      p.vel.set(p.vel.x * 0.88, 0, p.vel.z * 0.88);
    }
    collideBody(p.pos, 0.4);
    if (p.down <= 0 && !(p.fight > 0))
      ((p.flee = 4), (p.fx = p.pos.x - me.pos.x), (p.fz = p.pos.z - me.pos.z));
    return;
  }
  p.mad = Math.max(0, (p.mad || 0) - dt);
  p.mT = (p.mT || 0) - dt;
  if (p.fight > 0) return fightPed(p, dt);
  if (p.idleT !== undefined && !(p.flee > 0)) {
    p.idleT -= dt;
    if (p.idleT <= 0) {
      if (p.idle) {
        p.idle = null;
        p.idleT = p.idleK ? rnd(14, 45) : 1e9;
        if (p.idleK === 'shovel') p.carry = 'shovel';
      } else if (p.idleK) {
        p.idle = p.idleK;
        p.idleT = rnd(5, 16);
        if (p.idleK === 'shovel') p.carry = null;
      }
    }
  }
  if (me.car && d < 11 && Math.hypot(me.car.vx, me.car.vz) > 9 && p.flee <= 0) {
    const dx = p.pos.x - me.pos.x,
      dz = p.pos.z - me.pos.z;
    if (dx * me.car.vx + dz * me.car.vz > 0) {
      const s = Math.sign(dx * -me.car.vz + dz * me.car.vx) || 1,
        l = Math.hypot(me.car.vx, me.car.vz);
      p.flee = 1.3;
      p.fx = (-me.car.vz / l) * s;
      p.fz = (me.car.vx / l) * s;
    }
  }
  let mx,
    mz,
    sp = p.sp;
  if (p.flee > 0) {
    p.idle = null;
    p.flee -= dt;
    const l = Math.hypot(p.fx, p.fz) || 1;
    mx = p.fx / l;
    mz = p.fz / l;
    sp = 5.4;
  } else {
    const [tx, tz] = p.loop[p.i];
    const dx = tx - p.pos.x,
      dz = tz - p.pos.z,
      l = Math.hypot(dx, dz);
    if (l < 1) p.i = (p.i + p.dir) % 4;
    p.checkT = (p.checkT || 0) + dt;
    if (p.checkT > 1) {
      if (p.last && p.speed > 0 && Math.hypot(p.pos.x - p.last.x, p.pos.z - p.last.z) < 0.35) {
        p.dir = 4 - p.dir;
        p.i = (p.i + p.dir) % 4;
        p.side = -(p.side || 1);
      }
      p.last = { x: p.pos.x, z: p.pos.z };
      p.checkT = 0;
    }
    mx = dx / (l || 1);
    mz = dz / (l || 1);
    if (!me.car && !me.inside && d < 1.9) {
      const nx = (p.pos.x - me.pos.x) / (d || 1),
        nz = (p.pos.z - me.pos.z) / (d || 1),
        into = -(mx * nx + mz * nz);
      if (into > 0) {
        const sd = p.side || (p.side = Math.random() < 0.5 ? 1 : -1),
          k = clamp((1.9 - d) / 0.8, 0, 1) * into;
        mx += (nx - nz * sd * 1.15) * k;
        mz += (nz + nx * sd * 1.15) * k;
      }
      if (d < 0.9) {
        const k = clamp((0.9 - d) / 0.5, 0, 1);
        mx += nx * k;
        mz += nz * k;
      }
      const l2 = Math.hypot(mx, mz) || 1;
      mx /= l2;
      mz /= l2;
    }
    if (p.wait || p.idle || p.mad > 0) {
      sp = 0;
    }
  }
  p.speed = sp;
  p.pos.x += mx * sp * dt;
  p.pos.z += mz * sp * dt;
  if (sp > 0) p.face += angDiff(Math.atan2(mx, mz), p.face) * Math.min(1, dt * 10);
  p.pos.y = groundY(p.pos.x, p.pos.z);
  collideBody(p.pos, 0.35);
  carHits(p, false);
  if (p.mad > 0)
    p.face += angDiff(Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z), p.face) * Math.min(1, dt * 8);
}
function fightPed(p, dt) {
  p.idle = null;
  p.fight -= dt;
  p.flee = 0;
  const dx = me.pos.x - p.pos.x,
    dz = me.pos.z - p.pos.z,
    l = Math.hypot(dx, dz) || 1;
  let sp = 0;
  if (me.inside || l > 28 || p.hp <= 20 || p.fight <= 0 || (me.car && l > 7)) {
    p.fight = 0;
    p.act = null;
    if (l < 28) {
      p.flee = 4;
      p.fx = -dx;
      p.fz = -dz;
    }
    return;
  }
  p.face += angDiff(Math.atan2(dx, dz), p.face) * Math.min(1, dt * (p.act ? 5 : 10));
  const a = p.act;
  if (a) {
    a.t += dt;
    if (!a.done && a.t >= a.hit) {
      a.done = 1;
      const fx = Math.sin(p.face),
        fz = Math.cos(p.face);
      if (me.car) {
        if (l < 3.2) damageCar(me.car, 2);
      } else if (l < 1.9 && (dx * fx + dz * fz) / l > 0.5) {
        if (a.type === 'shove') meleeHit(p, { push: 4.6 });
        else meleeHit(p, { dmg: a.n ? 4 : 3, push: a.n ? 2.2 : 1.2, soft: !a.n });
      }
    }
    if (a.t >= a.dur) {
      p.act = null;
      p.mT = a.type === 'shove' ? 1.8 : a.n === 1 ? 1.1 : 0.3;
    }
  } else if (l > (me.car ? 2.6 : 1.45)) {
    sp = 3.9;
    p.pos.x += (dx / l) * sp * dt;
    p.pos.z += (dz / l) * sp * dt;
  } else if (p.mT <= 0 && me.down <= 0 && !cine) {
    const shove = !me.car && Math.random() < 0.3;
    p.combo = ((p.combo || 0) + 1) % 2;
    p.act = shove
      ? { type: 'shove', t: 0, dur: 0.75, hit: 0.42 }
      : { type: 'punch', n: p.combo, t: 0, dur: p.combo ? 0.4 : 0.34, hit: 0.16 };
    if (Math.random() < 0.22) say(p, pick(LINES.brawl));
  }
  p.speed = sp;
  p.pos.y = groundY(p.pos.x, p.pos.z);
  collideBody(p.pos, 0.35);
  carHits(p, false);
}

const wanted = () =>
  heat >= 150 ? 5 : heat >= 120 ? 4 : heat >= 90 ? 3 : heat >= 58 ? 2 : heat >= 25 ? 1 : 0;
let lastStars = 0;
function addHeat(v) {
  if (mission && mission.type === 'story' && mission.Q.steps[mission.step]?.calm) return;
  if (mission && mission.type === 'race') v *= 0.4;
  heat = Math.min(170, heat + v);
  calm = 0;
}
function stepPolice(dt) {
  const w = wanted(),
    cops = cars.filter(c => c.police && (c.ai === 'police' || c.ai === 'deployed'));
  if (w > lastStars) {
    sfx.star();
    banner('Wanted', w === 1 ? 'Lose the police' : 'More units are coming', 1800);
  }
  if (w === 0 && lastStars > 0 && heat < 25) banner('Escaped', 'The police lost you', 2000);
  lastStars = w;
  const want = w ? w + 2 : 0;
  if (cops.length < want && Math.random() < dt * 1.2) {
    for (let k = 0; k < 30; k++) {
      const i = (Math.random() * (NB + 1)) | 0,
        j = (Math.random() * (NB + 1)) | 0,
        x = road(i),
        z = road(j),
        d = Math.hypot(x - me.pos.x, z - me.pos.z);
      if (d > 55 && d < 130 && !cars.some(c => Math.hypot(c.x - x, c.z - z) < 8)) {
        spawnCar('sedan', x, z, Math.atan2(me.pos.x - x, me.pos.z - z), { police: true, ai: 'police' });
        break;
      }
    }
  }
  let nearest = 1e9;
  for (const q of gang)
    if (q.cop && !q.ko) nearest = Math.min(nearest, Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z));
  for (const c of cops) {
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z);
    nearest = Math.min(nearest, d);
    if (!w && c.ai !== 'deployed') {
      c.ai = 'traffic';
      c.route = null;
      if (d > 45) removeCar(c);
      else placeRoute(c);
    } else if (d > 190) removeCar(c);
  }
  if (w) {
    if (nearest > 55) {
      calm += dt;
      if (calm > 6) {
        heat = Math.max(0, heat - dt * 9);
        if (heat < 25) heat = 0;
      }
    } else calm = 0;
    const slow = me.car ? Math.hypot(me.car.vx, me.car.vz) < 2.5 : Math.hypot(me.vel.x, me.vel.z) < 5;
    if (nearest < (me.car ? 6.5 : 4.2) && slow) bustT += dt;
    else bustT = Math.max(0, bustT - dt * 2);
    if (bustT > (me.car ? 3.4 : 2.6)) respawn('police', 'Busted', 200);
  } else {
    bustT = 0;
    if (heat > 0) {
      calm += dt;
      if (calm > 5) heat = Math.max(0, heat - dt * 5);
    }
  }
}
function placeRoute(c) {
  const a = nodeAt(c.x, c.z),
    d = pick(DIRS),
    b = [a[0] + d[0], a[1] + d[1]],
    bb = valid(...b) ? b : [a[0] - d[0], a[1] - d[1]];
  c.route = { a, b: bb, pts: [lane(a, bb, true)] };
}
let respawnT = 0;
function respawn(where, title, fee) {
  const pl = places[where];
  if (cine) {
    cine = null;
    $('cine').hidden = true;
    lightsOff();
  }
  if (me.inside) leaveShop(true);
  me.trigger = false;
  for (const q of gang) q.angry = false;
  fee = Math.min(save.money, fee);
  save.money -= fee;
  store();
  if (mission) endMission(false);
  if (me.car) {
    me.car.ai = null;
    me.car = null;
  }
  me.m.visible = true;
  me.pos.set(pl.x, 0.15, pl.z + 4);
  me.vel.set(0, 0, 0);
  me.hp = 100;
  me.armor = 0;
  me.down = 0;
  me.inv = 2;
  heat = 0;
  lastStars = 0;
  bustT = 0;
  me.cuff = 0;
  for (const c of cars.filter(c => c.police && c.ai)) removeCar(c);
  for (const q of gang.filter(q => q.cop)) removeMember(q);
  yaw = Math.PI;
  camReady = false;
  sfx.fail();
  bigScreen(title, fee ? `You paid $${fee}` : '', 'bad', 3000);
}

function armorSoak() {
  if (me.armor > 0 && me.hp < me.lastHp) {
    const lost = me.lastHp - me.hp,
      soak = Math.min(me.armor, lost * 0.75);
    me.armor -= soak;
    me.hp += soak;
  }
  me.lastHp = me.hp;
}
function flash() {
  $('hurt').style.opacity = 0.7;
  setTimeout(() => ($('hurt').style.opacity = 0), 200);
}
let shake = 0,
  jumpQ = false,
  charge = -1,
  ads = false,
  adsK = 0,
  adsLvl = 0.35,
  camZoom = 1;
function nearCar() {
  let best = null,
    bd = 3.6;
  for (const c of cars) {
    if (c.ai === 'race' || c.dead) continue;
    const dx = me.pos.x - c.x,
      dz = me.pos.z - c.z,
      fx = Math.sin(c.h),
      fz = Math.cos(c.h),
      f = clamp(dx * fx + dz * fz, -1.5, 1.5),
      d = Math.hypot(dx - fx * f, dz - fz * f);
    if (d < bd) ((bd = d), (best = c));
  }
  return best;
}
function ejectDriver(c) {
  const dr = c.m.userData.driver,
    seat = dr.children[0],
    corpse = dr.visible && seat && seat.userData.dead;
  if (c.ai || corpse) {
    const lx = Math.cos(c.h),
      lz = -Math.sin(c.h),
      fx = Math.sin(c.h),
      fz = Math.cos(c.h),
      p = spawnPed(0);
    if (p) {
      p.pos.set(c.x + lx * 2.1 - fx * 2.3, 0, c.z + lz * 2.1 - fz * 2.3);
      p.down = corpse ? 9 : 2.5;
      if (corpse) {
        p.hp = 0;
        p.ko = true;
      }
      p.vel.set(lx * 2.6 - fx * 1.4, 2, lz * 2.6 - fz * 1.4);
    }
    if (c.ai) addHeat(c.police ? 70 : 22);
  }
  if (seat) unslump(seat);
  dr.visible = false;
  c.ai = null;
  c.route = null;
  c.held = null;
}
function enter(c) {
  charge = -1;
  me.trigger = false;
  me.entering = null;
  me.m.scale.setScalar(1);
  ads = false;
  c.m.userData.door.rotation.y = 0;
  ejectDriver(c);
  c.dumped = 0;
  c.coast = false;
  c.panic = 0;
  c.ai = null;
  c.route = null;
  me.car = c;
  c.m.userData.driver.visible = true;
  c.m.userData.driver.children[0].geometry = seatedGeo(lookOfMe());
  me.m.visible = false;
  camFree = 0;
  sfx.door();
  banner('', c.police ? 'Police Cruiser' : c.taxi ? 'City Cab' : c.spec.name, 1400);
}
function leave() {
  const c = me.car;
  if (!c) return;
  if (Math.hypot(c.vx, c.vz) > 9) {
    toastHint('Slow down to get out');
    return;
  }
  if (
    Math.hypot(c.vx, c.vz) < 2.5 &&
    !inBox(c.x + Math.cos(c.h) * (c.spec.W / 2 + 0.8), 1, c.z - Math.sin(c.h) * (c.spec.W / 2 + 0.8), 0.4)
  )
    return leaveAnim(c);
  const lx = Math.cos(c.h),
    lz = -Math.sin(c.h);
  let ok = null;
  for (const s of [1, -1]) {
    const x = c.x + lx * s * (c.spec.W / 2 + 0.8),
      z = c.z + lz * s * (c.spec.W / 2 + 0.8);
    if (!inBox(x, 1, z, 0.4)) {
      ok = [x, z];
      break;
    }
  }
  if (!ok) ok = [c.x - Math.sin(c.h) * 4, c.z - Math.cos(c.h) * 4];
  me.pos.set(ok[0], groundY(...ok), ok[1]);
  me.vel.set(0, 0, 0);
  me.face = c.h;
  me.car = null;
  c.dumped = 1;
  c.dumpAge = 0;
  c.blocks = 0;
  c.m.userData.driver.visible = false;
  me.m.visible = true;
  me.door = { c, t: 0.55 };
  sfx.door();
}
const ENTER_T = 1.42,
  HEADTOP = 0.255,
  _hv = V();
function seatPlace(c, t) {
  const sp = c.spec,
    lx = Math.cos(c.h),
    lz = -Math.sin(c.h),
    fx = Math.sin(c.h),
    fz = Math.cos(c.h),
    hx = c.m.userData.door.position.x,
    dz = (sp.cab[1] + sp.cab[2]) / 2,
    zc = cabZ(sp) - 0.05,
    hip = sp.body[0] + 0.34,
    k = clamp((sp.cab[4] - 0.1 - hip) / 0.9, 0.72, 0.92),
    u = lerp(hx + 0.62, 0.43, smooth(0.55, 1.2, t)),
    z = lerp(dz, zc, smooth(0.6, 1.15, t)),
    s = smooth(0.92, 1.28, t),
    gy = groundY(c.x, c.z),
    go = groundY(c.x + lx * (hx + 0.62) + fx * dz, c.z + lz * (hx + 0.62) + fz * dz),
    y0 = lerp(go, gy, smooth(0.6, 0.9, t));
  return {
    pos: V(c.x + lx * u + fx * z, lerp(y0, gy + hip - 0.91 * k, s), c.z + lz * u + fz * z),
    s,
    scale: lerp(1, k, smooth(0.7, 1.28, t)),
    duck: smooth(0.42, 0.7, t) * (1 - smooth(1.08, 1.3, t)),
    step: smooth(0.62, 0.86, t) * (1 - smooth(0.9, 1.1, t)),
    swing: smooth(0.3, 0.6, t) * (1 - smooth(1.12, 1.42, t)),
  };
}
function enterAnim(c) {
  if (me.entering || me.car || me.down > 0) return;
  const lx = Math.cos(c.h),
    lz = -Math.sin(c.h),
    side = (me.pos.x - c.x) * lx + (me.pos.z - c.z) * lz;
  if (
    Math.hypot(c.vx, c.vz) > 2 ||
    (side < 0 && inBox(c.x + lx * (c.spec.W / 2 + 0.7), 1, c.z + lz * (c.spec.W / 2 + 0.7), 0.2))
  )
    return enter(c);
  me.entering = { c, t: 0, from: me.pos.clone(), reach: 0, duck: 0, step: 0, seat: 0 };
  charge = -1;
  me.trigger = false;
  c.vx = c.vz = c.vf = 0;
  ejectDriver(c);
}
function leaveAnim(c) {
  charge = -1;
  me.trigger = false;
  c.vx = c.vz = c.vf = 0;
  c.coast = false;
  const P = seatPlace(c, ENTER_T - 0.02);
  me.pos.copy(P.pos);
  me.vel.set(0, 0, 0);
  me.face = c.h;
  me.car = null;
  c.dumped = 1;
  c.dumpAge = 0;
  c.blocks = 0;
  c.m.userData.driver.visible = false;
  me.m.visible = true;
  me.entering = { c, t: 0, out: true, reach: 0, duck: 0, step: 0, seat: 1 };
  sfx.door();
}
function stepEntering(dt) {
  const E = me.entering,
    c = E.c,
    dn = c.m.userData.door;
  E.t += dt;
  if (!cars.includes(c) || c.dead || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 7) {
    me.entering = null;
    me.m.scale.setScalar(1);
    dn.rotation.y = 0;
    return;
  }
  const tt = E.out ? ENTER_T - E.t : E.t,
    P = seatPlace(c, Math.max(tt, 0.55));
  if (E.out || tt >= 0.55) me.pos.copy(P.pos);
  else {
    const o = seatPlace(c, 0.55),
      a = smooth(0, 0.4, tt);
    me.pos.copy(E.from).lerp(o.pos, a);
    me.pos.y = lerp(E.from.y, o.pos.y, a);
  }
  me.vel.set(0, 0, 0);
  me.face +=
    angDiff(c.h + (((E.out ? 1 : -1) * Math.PI) / 2) * (1 - smooth(0.82, 1.28, tt)), me.face) *
    Math.min(1, dt * 16);
  me.m.scale.setScalar(P.scale);
  E.reach = clamp((tt - 0.22) / 0.3, 0, 1) * (1 - smooth(0.5, 0.68, tt));
  E.duck = P.duck;
  E.step = P.step;
  E.seat = P.s;
  dn.rotation.y = -1.15 * P.swing;
  if (!E.out && E.t >= ENTER_T) {
    me.m.scale.setScalar(1);
    me.pos.set(c.x, 0, c.z);
    enter(c);
    return;
  }
  if (E.out && tt <= 0.55) {
    me.entering = null;
    me.m.scale.setScalar(1);
    me.pos.y = groundY(me.pos.x, me.pos.z);
    me.ground = true;
    me.door = { c, t: 0.3 };
  }
}
function clearRoof() {
  const E = me.entering,
    c = E.c,
    m = me.m,
    u = m.userData;
  m.updateMatrixWorld(true);
  u.head.getWorldPosition(_hv);
  const lx = Math.cos(c.h),
    lz = -Math.sin(c.h),
    uu = (_hv.x - c.x) * lx + (_hv.z - c.z) * lz,
    hx = c.m.userData.door.position.x,
    lim = c.spec.cab[4] - 0.07 + 1.4 * smooth(hx - 0.05, hx + 0.5, uu),
    topY = _hv.y + HEADTOP * m.scale.y;
  if (topY > lim) {
    const sc = m.scale.x,
      rel = topY - m.position.y,
      ns = Math.max(0.74, sc * (1 - (topY - lim) / rel));
    m.scale.setScalar(ns);
    const left = m.position.y + (rel * ns) / sc - lim;
    if (left > 0 && uu < hx + 0.3) m.position.y -= Math.min(left, 0.5);
  }
}
function stepMe(dt) {
  me.inv -= dt;
  me.throwT -= dt;
  if (charge >= 0) charge += dt * 1.7;
  me.land = (me.land || 0) - dt;
  me.boost = Math.max(0, me.boost - dt);
  armorSoak();
  if (me.door) {
    const d = me.door,
      m = d.c.m.userData.door;
    d.t -= dt;
    m.visible = d.t > 0;
    m.rotation.y = -1.15 * Math.sin(clamp(d.t / 0.55, 0, 1) * Math.PI);
    if (d.t <= 0) me.door = null;
  }
  if (me.entering) return stepEntering(dt);
  if (me.car) {
    const c = me.car;
    me.pos.set(c.x, 0, c.z);
    me.vel.set(c.vx, 0, c.vz);
    me.face = c.h;
    if (me.hp <= 1) respawn('hospital', 'Wrecked', 150);
    return;
  }
  if (me.down > 0) {
    me.down -= dt;
    me.vel.y -= 18 * dt;
    me.pos.addScaledVector(me.vel, dt);
    const g = groundY(me.pos.x, me.pos.z);
    if (me.pos.y <= g) {
      me.pos.y = g;
      me.vel.set(me.vel.x * 0.88, 0, me.vel.z * 0.88);
      me.ground = true;
    }
    collideBody(me.pos, 0.4);
    if (me.down <= 0) me.inv = 1.2;
  } else {
    let x = 0,
      y = 0;
    if (playing && !shopOpen) {
      x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
      y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
    }
    const l = Math.hypot(x, y);
    if (l > 1) ((x /= l), (y /= l));
    const hold = me.cuff > 0.5 ? 0.35 : me.stag > 0 ? 0.3 : 1;
    x *= hold;
    y *= hold;
    const run = keys.ShiftLeft || keys.ShiftRight || (touchDev && l > 0.93),
      sp = (run ? (me.boost > 0 ? 9.2 : 7) : 3.4) * (charge >= 0 || me.aimT > 0 ? 0.55 : 1),
      c = Math.cos(yaw),
      n = Math.sin(yaw),
      mx = x * c + y * n,
      mz = -x * n + y * c,
      k = 1 - Math.exp(-(me.ground ? 11 : 2) * dt);
    me.vel.x += (mx * sp - me.vel.x) * k;
    me.vel.z += (mz * sp - me.vel.z) * k;
    const want = charge >= 0 || me.aimT > 0 ? Math.atan2(-n, -c) : l > 0.1 ? Math.atan2(mx, mz) : null;
    if (want != null) me.face += angDiff(want, me.face) * Math.min(1, dt * 13);
    if (jumpQ && me.ground) {
      me.vel.y = 6.6;
      me.ground = false;
      sfx.jump();
    }
    me.vel.y -= 19 * dt;
    me.pos.addScaledVector(me.vel, dt);
    collideBody(me.pos, 0.38);
    const g = groundY(me.pos.x, me.pos.z);
    if (me.pos.y <= g || (me.ground && me.vel.y <= 0 && me.pos.y - g < 0.3)) {
      if (!me.ground && me.vel.y < -3) me.land = 0.28;
      me.pos.y = g;
      me.vel.y = 0;
      me.ground = true;
    } else me.ground = false;
    if (me.stag > 0) {
      me.stag -= dt;
      me.pos.addScaledVector(me.stagV, dt);
      me.stagV.multiplyScalar(Math.exp(-4.2 * dt));
      collideBody(me.pos, 0.38);
    }
    carHits(me, true);
    for (const p of peds) {
      const dx = me.pos.x - p.pos.x,
        dz = me.pos.z - p.pos.z,
        d = Math.hypot(dx, dz);
      if (d < 0.7 && d > 0.001 && p.down <= 0) {
        me.pos.x += (dx / d) * (0.7 - d);
        me.pos.z += (dz / d) * (0.7 - d);
        if (
          Math.hypot(me.vel.x, me.vel.z) > 4.6 &&
          !(p.mad > 0) &&
          !(p.fight > 0) &&
          !p.seat &&
          !p.wait &&
          !p.ko
        ) {
          p.mad = 1.9;
          if (p.tough && Math.random() < 0.6) {
            p.fight = 9;
            say(p, pick(LINES.brawl));
          } else if (Math.random() < 0.55) say(p, pick(LINES.bump));
        }
      }
    }
  }
  if (me.hp <= 0) respawn('hospital', 'Knocked out', 150);
}

const balls = [],
  G = 18,
  ballG = new T.IcosahedronGeometry(0.17, 2),
  snowM = new T.MeshStandardMaterial({
    color: col('#f4f8fc'),
    roughness: 0.9,
    emissive: col('#6f8aa8'),
    emissiveIntensity: 0.25,
  });
const aimDir = () => V(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
const hand = () =>
  V(
    me.pos.x - Math.cos(me.face) * 0.38 + Math.sin(me.face) * 0.3,
    me.pos.y + 1.65,
    me.pos.z + Math.sin(me.face) * 0.38 + Math.cos(me.face) * 0.3
  );
function lob(from, to, speed) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    d = Math.hypot(dx, dz) || 0.01,
    y = to.y - from.y,
    s2 = speed * speed,
    disc = s2 * s2 - G * (G * d * d + 2 * y * s2),
    a = disc > 0 ? Math.atan((s2 - Math.sqrt(disc)) / (G * d)) : Math.PI / 4.2;
  return V((dx / d) * Math.cos(a) * speed, Math.sin(a) * speed, (dz / d) * Math.cos(a) * speed);
}
function findAim() {
  const o = camera.position.clone(),
    d = V();
  camera.getWorldDirection(d);
  let best = null,
    bs = 1e9;
  const assist = touchDev ? 0.14 : 0.04;
  const list = [
    ...[...peds, ...gang]
      .filter(p => p.down <= 0)
      .map(p => ({ p: V(p.pos.x, p.pos.y + 1.15, p.pos.z), r: 0.5 })),
    ...cars
      .filter(c => c !== me.car)
      .map(c => {
        const o = occupant(c);
        return o ? { p: o, r: 0.42 } : { p: V(c.x, 1, c.z), r: 1 };
      }),
  ];
  for (const t of list) {
    if (t.p.distanceTo(me.pos) > (charge >= 0 ? 38 : 55)) continue;
    const rel = t.p.clone().sub(o),
      l = rel.length(),
      a = Math.acos(clamp(rel.dot(d) / l, -1, 1)) - Math.atan(t.r / l);
    if (a < assist && a + l * 0.001 < bs) ((bs = a + l * 0.001), (best = t));
  }
  if (best) return { point: best.p, t: best };
  for (let s = o.distanceTo(me.pos); s < 55; s += 0.5) {
    const p = o.clone().addScaledVector(d, s);
    if (p.y < 0 || inBox(p.x, p.y, p.z)) return { point: p };
  }
  return { point: o.addScaledVector(d, 40) };
}
const myVel = c => lob(hand(), findAim().point, 17 + c * 16);
function startCharge() {
  if (!playing || cine || me.car || me.inside || me.entering || me.down > 0) return;
  const k = weapon();
  if (k === 'fist') {
    me.trigger = true;
    return;
  }
  if (k === 'snow' || k === 'grenade') {
    if (charge < 0) charge = 0;
  } else me.trigger = true;
}
function release() {
  me.trigger = false;
  if (charge < 0) return;
  const c = Math.min(charge, 1);
  charge = -1;
  if (!playing || me.car || me.down > 0) return;
  me.face = Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
  const nade = weapon() === 'grenade',
    v = myVel(c),
    m = mesh(nade ? weaponGeo('grenade') : ballG, nade ? vMat : snowM, scene);
  if (nade) {
    m.scale.setScalar(1.7);
    save.guns.grenade--;
    if (save.guns.grenade <= 0) {
      save.weapon = 'fist';
      equip();
    }
    store();
  }
  m.position.copy(hand());
  balls.push({ m, v, life: nade ? 2.1 : 4, trail: 0, kind: nade ? 'grenade' : 'snow' });
  me.throwT = 0.3;
  sfx.throw();
}
const arcN = 18,
  arc = new T.InstancedMesh(
    lowG,
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }),
    arcN
  );
arc.frustumCulled = false;
arc.visible = false;
scene.add(arc);
function showArc() {
  arc.visible = charge >= 0;
  if (!arc.visible) return;
  const q = myVel(Math.min(charge, 1)),
    p = hand();
  let end = false;
  for (let i = 0; i < arcN; i++) {
    for (let k = 0; k < 3; k++) {
      q.y -= G / 45;
      p.addScaledVector(q, 1 / 45);
    }
    if (p.y < 0 || inBox(p.x, p.y, p.z)) end = true;
    dummy.position.copy(p);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(end ? 0 : 0.055 - i * 0.0015);
    dummy.updateMatrix();
    arc.setMatrixAt(i, dummy.matrix);
  }
  arc.instanceMatrix.needsUpdate = true;
}
function stepBalls(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i],
      p = b.m.position,
      nade = b.kind === 'grenade',
      rk = b.kind === 'rocket';
    let dead = false;
    b.life -= dt;
    for (let k = 0; k < 3 && !dead; k++) {
      const s = dt / 3;
      if (!rk) b.v.y -= G * s;
      const px = p.x,
        pz = p.z;
      p.addScaledVector(b.v, s);
      if (nade) {
        if (p.y < groundY(p.x, p.z) + 0.12) {
          p.y = groundY(p.x, p.z) + 0.12;
          b.v.y = Math.abs(b.v.y) * 0.38;
          b.v.x *= 0.72;
          b.v.z *= 0.72;
        }
        if (inBox(p.x, p.y, p.z)) {
          p.x = px;
          p.z = pz;
          b.v.x *= -0.4;
          b.v.z *= -0.4;
        }
        continue;
      }
      for (const q of [...peds, ...gang])
        if (
          q.down <= 0 &&
          Math.hypot(p.x - q.pos.x, p.z - q.pos.z) < 0.55 &&
          p.y > q.pos.y &&
          p.y < q.pos.y + 1.9
        ) {
          dead = true;
          if (!rk) {
            sfx.hit();
            if (q.gang) {
              hurtActor(q, 8, null, true);
            } else {
              q.flee = 4;
              q.fx = q.pos.x - me.pos.x;
              q.fz = q.pos.z - me.pos.z;
              if (Math.random() < 0.6) say(q, pick(LINES.hurt));
              addHeat(cars.some(c => c.police && Math.hypot(c.x - q.pos.x, c.z - q.pos.z) < 40) ? 30 : 5);
            }
          }
          break;
        }
      if (!dead)
        for (const c of cars) {
          const dx = p.x - c.x,
            dz = p.z - c.z;
          if (dx * dx + dz * dz < 3.2 && p.y < 2.2) {
            if (c.police && !rk) addHeat(26);
            dead = true;
            if (!rk) sfx.hit();
            break;
          }
        }
      if (!dead && (p.y < groundY(p.x, p.z) + 0.08 || inBox(p.x, p.y, p.z))) dead = true;
    }
    b.trail -= dt;
    if (b.trail <= 0) {
      b.trail = rk ? 0.012 : 0.035;
      if (rk) {
        particle(p, V(), 0.4, 0.6, -0.3, 0x9aa0a8, 0.6, 1.4);
        glowPuff(p, V(), 0.5, 0.1, 0xff8a20);
      } else if (!nade) particle(p, V(), 0.14, 0.2, 0, undefined, 0.45);
    }
    if (nade) b.m.rotation.x += dt * 8;
    if (rk) b.m.lookAt(p.clone().add(b.v));
    if (dead || b.life < 0) {
      if (nade) explode(p.clone(), 6.5, 100, true);
      else if (rk) explode(p.clone(), 7.5, 140, true);
      else burst(p, 8, 2.6);
      scene.remove(b.m);
      balls.splice(i, 1);
    }
  }
}

const money = v => '$' + Math.round(v).toLocaleString('en-US');
const spot = (i, j) => ({ x: road(i) + P / 2, z: road(j) + 3.6 });
const JOBS = [
  {
    type: 'courier',
    name: 'Courier',
    desc: 'Drive four parcels across town before the clock runs out.',
    x: places.parking.x - P / 2 + 4,
    z: places.parking.z + 8,
    color: 0xf2b33d,
  },
  {
    type: 'taxi',
    name: 'Cab Shift',
    desc: 'Pick up passengers and get them there fast for a bigger fare.',
    x: places.plaza.x - 8,
    z: rd(3) - 3.6,
    color: 0x8fd6a0,
  },
  {
    type: 'race',
    name: 'Ice Circuit',
    desc: 'Street race against three drivers through eight checkpoints.',
    x: rd(1) + 20,
    z: rd(3) + 3.6,
    color: 0xe0564a,
  },
];
const markerGeo = new T.CylinderGeometry(1, 1, 1, 28, 1, true);
function marker(color, r = 2, h = 2.4) {
  const g = new T.Group(),
    m = new T.MeshBasicMaterial({
      fog: false,
      color,
      transparent: true,
      opacity: 0.32,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    });
  const a = mesh(markerGeo, m, g, 0, h / 2, 0, false);
  a.scale.set(r, h, r);
  a.receiveShadow = false;
  const ring = mesh(
    new T.TorusGeometry(r, 0.1, 8, 40),
    new T.MeshBasicMaterial({ color }),
    g,
    0,
    0.22,
    0,
    false
  );
  ring.rotation.x = Math.PI / 2;
  const arrow = mesh(
    new T.ConeGeometry(0.6, 1.1, 4),
    new T.MeshBasicMaterial({ color }),
    g,
    0,
    h + 2,
    0,
    false
  );
  arrow.rotation.x = Math.PI;
  g.userData.arrow = arrow;
  scene.add(g);
  return g;
}
for (const j of JOBS) {
  j.m = marker(j.color, 1.6, 2);
  j.m.position.set(j.x, 0, j.z);
}
let target = null;
function setTarget(p, color = 0xf2b33d, r = 3.2) {
  if (target) {
    scene.remove(target.m);
    target = null;
  }
  if (p) {
    target = { x: p.x, z: p.z, r, m: marker(color, r, 3) };
    target.m.position.set(p.x, 0, p.z);
  }
  route();
}
function randomSpot(from, min = 90) {
  for (let k = 0; k < 80; k++) {
    const horiz = Math.random() < 0.5,
      i = 1 + ((Math.random() * (NB - 1)) | 0),
      a = (Math.random() * NB) | 0,
      reach = k < 60,
      off = (Math.random() < 0.5 ? 1 : -1) * 3.4,
      t = road(a) + P / 2 + rnd(-12, 12),
      p = horiz ? { x: t, z: road(i) + off } : { x: road(i) + off, z: t };
    if (
      Math.hypot(p.x - from.x, p.z - from.z) > min &&
      (!reach || Math.hypot(p.x - from.x, p.z - from.z) < 330)
    )
      return p;
  }
  return { x: rd(3) + P / 2, z: rd(3) + 3.4 };
}
function startMission(j) {
  if (mission || cine) return;
  if (!me.car) {
    toastHint('Get in a car first');
    return;
  }
  waypoint = null;
  const lvl = save.done[j.type] || 0;
  if (j.type === 'courier') {
    mission = { type: 'courier', name: j.name, n: 0, total: 4, t: 0, pay: 300 + lvl * 60 };
    nextDrop();
    banner('Courier', 'Deliver four parcels', 2200);
  }
  if (j.type === 'taxi') {
    mission = { type: 'taxi', name: j.name, n: 0, total: 3, earned: 0, t: 0 };
    nextFare();
    banner('Cab Shift', 'Three fares', 2200);
  }
  if (j.type === 'race') {
    const nodes = [
      [1, 3],
      [3, 3],
      [3, 1],
      [5, 1],
      [5, 4],
      [3, 4],
      [3, 5],
      [1, 5],
      [1, 3],
    ];
    const path = [];
    for (let k = 1; k < nodes.length; k++) {
      const b = nodes[k];
      path.push({ x: rd(b[0]), z: rd(b[1]), cp: true });
    }
    mission = { type: 'race', name: j.name, path, i: 0, t: 0, count: 3.6, go: false, rivals: [] };
    const c = me.car;
    c.x = rd(1) + 14;
    c.z = rd(3) + 3.2;
    c.h = Math.PI / 2;
    c.vx = c.vz = 0;
    c.hp = 100;
    for (const o of cars.filter(o => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 30)) {
      if (o.ai === 'traffic') placeTraffic(o, 90);
      else removeCar(o);
    }
    [
      [14, -3.2],
      [7, 3.2],
      [7, -3.2],
    ].forEach(([x, z], k) => {
      const r = spawnCar(['coupe', 'sedan', 'coupe'][k], rd(1) + x, rd(3) + z, Math.PI / 2, {
        ai: 'race',
        color: ['#b3202a', '#1f5fae', '#d9a21f'][k],
      });
      r.racer = { path, i: 0, skill: 17 + k * 1.8 + Math.min(lvl, 5) };
      mission.rivals.push(r);
    });
    yaw = Math.PI / 2 + Math.PI;
    setTarget(path[0], 0xe0564a, 6);
  }
  hint = 0;
}
function nextDrop() {
  const from = me.pos,
    p = randomSpot(from);
  mission.t += 14 + Math.hypot(p.x - from.x, p.z - from.z) / 9;
  setTarget(p);
}
function nextFare() {
  const p = randomSpot(me.pos, 50);
  mission.stage = 'pick';
  mission.t = 45 + Math.hypot(p.x - me.pos.x, p.z - me.pos.z) / 8;
  const ped = spawnPed(0);
  ped.wait = true;
  ped.pos.set(p.x, 0, p.z);
  const dx = (((p.x + HALF) % P) + P) % P,
    onx = dx > RW + 1 && dx < P - RW - 1;
  if (onx) ped.pos.z += Math.sign(((((p.z + HALF + P / 2) % P) + P) % P) - P / 2 || 1) * 5.4;
  else ped.pos.x += Math.sign(((((p.x + HALF + P / 2) % P) + P) % P) - P / 2 || 1) * 5.4;
  ped.fare = true;
  mission.ped = ped;
  setTarget(p, 0x8fd6a0, 4);
}
function endMission(ok, pay = 0) {
  const m = mission;
  if (!m) return;
  mission = null;
  setTarget(null);
  if (m.type === 'story') {
    cleanStory(m);
    sfx.fail();
    setTimeout(() => bigScreen('Mission failed', 'Return to the yellow star to retry', 'bad', 3000), 3100);
    return;
  }
  if (m.ped) {
    scene.remove(m.ped.m);
    const i = peds.indexOf(m.ped);
    if (i >= 0) peds.splice(i, 1);
  }
  if (m.rivals)
    for (const r of m.rivals) {
      if (Math.hypot(r.x - me.pos.x, r.z - me.pos.z) > 60) removeCar(r);
      else {
        r.ai = 'traffic';
        placeRoute(r);
      }
    }
  if (ok) {
    save.money += pay;
    save.done[m.type] = (save.done[m.type] || 0) + 1;
    store();
    sfx.cash();
    bigScreen('Job complete', '+ ' + money(pay), 'good', 3000);
  } else {
    if (m.earned) {
      save.money += m.earned;
      store();
    }
    sfx.fail();
    banner('Job failed', m.earned ? 'You keep ' + money(m.earned) : '', 2600);
  }
}
function stepMission(dt) {
  const m = mission;
  if (!m) return;
  if (m.type === 'story') return stepStory(dt);
  if (m.type === 'race') {
    if (!m.go) {
      const n = Math.ceil(m.count);
      m.count -= dt;
      if (me.car) {
        me.car.vx *= 0.5;
        me.car.vz *= 0.5;
      }
      if (m.count <= 0) {
        m.go = true;
        banner('Go', '', 700);
        sfx.cash();
      } else if (Math.ceil(m.count) < n && m.count < 3) {
        banner(String(Math.ceil(m.count)), '', 700);
        sfx.tick();
      }
      return;
    }
    m.t += dt;
    if (!me.car) return endMission(false);
    if (target && Math.hypot(me.pos.x - target.x, me.pos.z - target.z) < 9) {
      m.i++;
      sfx.tick();
      if (m.i >= m.path.length) {
        const place = 1 + m.rivals.filter(r => r.racer.i >= m.path.length).length;
        return place === 1
          ? endMission(true, 800 + (save.done.race || 0) * 100)
          : (endMission(false),
            banner(
              `Finished ${place}${place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'}`,
              'Only first place pays',
              2600
            ));
      }
      setTarget(m.path[m.i], 0xe0564a, 6);
    }
    if (m.rivals.every(r => r.racer.i >= m.path.length)) endMission(false);
    return;
  }
  m.t -= dt;
  if (m.t <= 0) return endMission(false);
  if (!target || !me.car) return;
  const d = Math.hypot(me.pos.x - target.x, me.pos.z - target.z),
    slow = Math.hypot(me.car.vx, me.car.vz) < (m.type === 'taxi' ? 3 : 9);
  if (d < target.r + 1.2 && slow) {
    if (m.type === 'courier') {
      m.n++;
      sfx.cash();
      if (m.n >= m.total) return endMission(true, m.pay);
      nextDrop();
    } else if (m.stage === 'pick') {
      const p = m.ped;
      scene.remove(p.m);
      peds.splice(peds.indexOf(p), 1);
      m.ped = null;
      m.stage = 'drop';
      const q = randomSpot(me.pos, 110);
      m.t = 12 + Math.hypot(q.x - me.pos.x, q.z - me.pos.z) / 9;
      m.fare = Math.round(60 + Math.hypot(q.x - me.pos.x, q.z - me.pos.z) * 0.7);
      setTarget(q, 0x8fd6a0);
      sfx.door();
    } else {
      const tip = Math.round(m.t * 3);
      m.earned += m.fare + tip;
      m.n++;
      sfx.cash();
      banner('Fare paid', `${money(m.fare)} + ${money(tip)} tip`, 2000);
      if (m.n >= m.total) {
        const total = m.earned;
        m.earned = 0;
        return endMission(true, total);
      }
      nextFare();
    }
  }
}
const CASH = [
  ...[
    [0, 0],
    [1, 2],
    [2, 5],
    [3, 0],
    [5, 5],
    [4, 2],
    [0, 4],
    [2, 3],
    [5, 0],
    [1, 0],
    [3, 3],
    [4, 5],
  ].map(([i, j]) => [i + O, j + O]),
  [0, 0],
  [11, 0],
  [0, 11],
  [11, 11],
  [2, 1],
  [9, 10],
  [10, 2],
  [5, 0],
  [11, 5],
  [1, 8],
  [6, 11],
  [8, 1],
].map(([i, j], k) => ({
  k,
  x: road(i) + RW + 1.4 + (k % 3 ? 0 : BLOCK - 2.8),
  z: road(j) + P / 2 + ((k % 5) - 2) * 4,
}));
for (const c of CASH) {
  const m = merger();
  m.add(rbox(0.7, 0.46, 0.34, 0.08), '#2f5a46');
  m.add(unitBox, '#d6a24f', 0, 0, 0, 0, 0, 0, 0.14, 0.48, 0.36);
  m.add(new T.TorusGeometry(0.17, 0.035, 6, 16, Math.PI), '#1b1d22', 0, 0.23, 0);
  c.m = mesh(m.build(), vMat, scene, c.x, 1, c.z);
  c.m.visible = !save.cash.includes(c.k);
}
const garageM = marker(0x66a6e8, 3.2, 1.6);
garageM.position.set(places.garage.x, 0, places.garage.z);
garageM.userData.arrow.visible = false;
let garageCd = 0;
function stepServices(dt) {
  garageCd -= dt;
  const g = places.garage;
  if (
    me.car &&
    garageCd <= 0 &&
    !cine &&
    Math.hypot(me.pos.x - g.x, me.pos.z - g.z) < 3.4 &&
    Math.hypot(me.car.vx, me.car.vz) < 6
  ) {
    garageCd = 6;
    const c = me.car;
    if (c.hp > 95 && !heat) return;
    if (mission && mission.type === 'race') return;
    if (save.money < 150) {
      banner('Pike Garage', 'You need $150', 2200);
      return;
    }
    save.money -= 150;
    store();
    c.hp = 100;
    heat = 0;
    for (const p of cars.filter(p => p.police && p.ai)) removeCar(p);
    if (!c.police && !c.taxi) {
      c.color = pick(CARC);
      for (const o of c.m.userData.painted) {
        o.material = paint(c.color);
        if (o.userData.dbl) {
          o.material = o.material.clone();
          o.material.side = T.DoubleSide;
        }
      }
    }
    sfx.cash();
    banner('Good as new', 'Repaired and resprayed for $150', 2600);
  }
  if (playing)
    for (const c of CASH)
      if (c.m.visible && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < (me.car ? 2.6 : 1.2)) {
        c.m.visible = false;
        save.cash.push(c.k);
        save.money += 200;
        store();
        sfx.cash();
        banner('', `Stash ${save.cash.length} of ${CASH.length}: +$200`, 2000);
      }
  if (!me.car && me.down <= 0) {
    me.hp = Math.min(
      100,
      me.hp + dt * (Math.hypot(me.pos.x - places.hospital.x, me.pos.z - places.hospital.z) < 8 ? 25 : 1.2)
    );
  } else if (me.car) me.hp = Math.min(100, me.hp + dt * 0.8);
}

let hint = 0,
  hintText = '';
function toastHint(t) {
  hintText = t;
  hint = 2.2;
}
function action() {
  if (!playing || me.down > 0 || cine || me.entering || shopOpen) return null;
  if (me.inside) {
    const r = me.inside.r;
    if (ROB.state) return null;
    if (me.pos.z > r.z + ROOM.d / 2 - 2) return { label: 'Leave shop', run: () => leaveShop() };
    if (me.pos.z < r.z - ROOM.d / 2 + 4.4 && Math.abs(me.pos.x - r.x) < 4)
      return canRob() ? { label: 'Hold up the clerk', run: startRob } : { label: 'Shop', run: openShop };
    return null;
  }
  if (!me.car) {
    const d = doorNear();
    if (d) return { label: 'Enter ' + SHOPS[d.shop], run: () => enterShop(d) };
  }
  if (!mission && save.story < STORY.length) {
    const p = STORY[save.story].at;
    if (Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < (me.car ? 4.5 : 2.6))
      return { label: 'Start ' + STORY[save.story].name, run: startStory, story: true };
  }
  const j = !mission && JOBS.find(j => Math.hypot(me.pos.x - j.x, me.pos.z - j.z) < (me.car ? 4.5 : 2.5));
  if (me.car)
    return j
      ? { label: 'Start ' + j.name, run: () => startMission(j) }
      : { label: 'Get out', run: leave, quiet: true };
  const c = me.entering ? null : nearCar();
  if (c)
    return {
      label: c.ai ? 'Take this car' : 'Drive ' + (c.police ? 'cruiser' : c.taxi ? 'cab' : c.spec.name),
      run: () => enterAnim(c),
    };
  if (j) return { label: j.name + ': bring a car', run: () => toastHint('Get in a car first') };
  return null;
}
function use() {
  if (shopOpen) return closeShop();
  const a = action();
  if (!a) return;
  if (me.car) {
    if (a.label.startsWith('Start')) a.run();
    else leave();
  } else a.run();
}

function stepWorldCine(dt) {
  const o = cine.o,
    far = (x, z, r) => (x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) > r * r;
  for (const c of cars.slice()) if (far(c.x, c.z, 26)) driveCar(c, dt);
  carPairs();
  for (const c of cars) if (far(c.x, c.z, 26)) collideCar(c);
  for (const p of peds.slice()) if (!p.wait && far(p.pos.x, p.pos.z, 12)) stepPed(p, dt);
  separate();
  stepCrowd(dt);
}
function sim(dt) {
  if (cine) {
    stepWorldCine(dt);
    return stepScene(dt);
  }
  time += dt;
  stepMe(dt);
  jumpQ = false;
  if (cine) return;
  for (const c of cars.slice()) driveCar(c, dt);
  carPairs();
  for (const c of cars) collideCar(c);
  if (me.car) me.pos.set(me.car.x, 0, me.car.z);
  for (const p of peds.slice()) if (!p.wait) stepPed(p, dt);
  separate();
  stepCrowd(dt);
  if (playing) {
    if (!me.inside) stepPolice(dt);
    else heat = Math.max(0, heat - dt * 8);
    stepEscalation(dt);
    stepMission(dt);
    if (
      mission &&
      mission.type !== 'story' &&
      !me.car &&
      mission.type !== 'race' &&
      Math.hypot(me.vel.x, me.vel.z) > 20
    )
      endMission(false);
  }
  stepBalls(dt);
  stepServices(dt);
  stepArms(dt);
  stepGang(dt);
  stepCops(dt);
  stepBarks(dt);
}
me.pos.set(rd(3) + P / 2 - 6, 0.15, rd(3) + RW + 1.8);
me.face = Math.PI / 2;
const starter = spawnCar('coupe', rd(3) + P / 2 + 3, rd(3) + 3.4, Math.PI / 2, { color: '#8f1d26' });
spawnCar('suv', places.parking.x - P / 2 + 4, places.parking.z + 14, 0, { color: '#31544a' });
for (const l of lots) spawnCar(pick(['sedan', 'suv', 'pickup', 'coupe', 'van']), l.x, l.z, l.h);
spawnCar('sedan', places.police.x - 8, places.police.z, 1.571, { police: true });
for (let i = 0; i < (touchDev ? 18 : 34); i++) {
  const taxi = i % 6 === 0,
    c = spawnCar(taxi ? 'sedan' : pick(['sedan', 'sedan', 'suv', 'coupe', 'pickup', 'van']), 0, 0, 0, {
      ai: 'traffic',
      taxi,
    });
  if (!placeTraffic(c, 22)) removeCar(c);
}
seatPeople();
for (let i = 0; i < 6; i++) spawnChat(7);
while (peds.length < PEDS + benches.length) if (!spawnPed(6, 90)) break;
