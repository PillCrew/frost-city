const LINES = {
  near: [
    "Nice jacket. Did it come in 'less ugly'?",
    "I'm walking here. Slowly, because ice.",
    'My ex drives a van like that. Hate vans now.',
    'Is it Tuesday? It feels like a Tuesday.',
    'I put my life savings into a snow shovel company.',
    "Don't look at me. I owe people.",
    'Minus twelve. My nose resigned.',
    'You ever just stare at a hydrant? Highly recommend.',
    'I do yoga now. Mostly the lying down one.',
    'Buy local! Steal local! Whatever!',
    'My therapist is a pigeon. Cheap, though.',
  ],
  hurt: [
    'Ow! I have a dentist appointment!',
    "My lawyer is also my uncle and he's FURIOUS!",
    'Not the face! I just moisturised!',
    'This is going straight in my podcast!',
    'I felt that in my taxes!',
  ],
  shots: [
    'Nope! Nope nope nope!',
    "I'm only here for noodles!",
    'Somebody call somebody!',
    'Why is it always MY block?',
    'I left my courage at home!',
  ],
  gang: [
    "Kyle, that's MY soup.",
    'Boss says no more crimes before breakfast.',
    "I'm not cold. My face is just doing that.",
    'We need a scarier name for the group chat.',
    'Who ate the evidence? It was a sandwich.',
    'I joined for the dental plan. There is no plan.',
    "If anyone asks, we're a book club.",
  ],
  angry: [
    'You picked the wrong parking lot!',
    "Get him! Gently, I'm wearing new boots!",
    'Nobody disrespects the soup!',
    'Hey! We have a REPUTATION!',
    "I'm telling Morty!",
  ],
  crew: [
    'Boss! We cleaned the block. Well, we looked at it.',
    'Pike Crew for life! Or until Friday.',
    "Block's quiet. Suspiciously quiet. I like it.",
  ],
  brawl: [
    'You wanna go? I did a yoga class once!',
    'Come on then! I have a gym membership!',
    'Nobody pushes Gary!',
    'Hold my coffee. Hold. My. Coffee.',
    "I'll take my gloves off for this!",
    'I know karate! Well, I watched it!',
    "Hit the face, not the jacket! It's new!",
  ],
  bump: [
    "Hey! I'm walking here!",
    'Watch it, pal!',
    'Rude! In THIS economy?',
    'Did you just shoulder me?!',
    "Slow down, it's not a marathon!",
  ],
  cop: [
    'Back off, mittens!',
    'Personal space! Look it up!',
    "Stop resisting! It's cold and I'm tired!",
    'I have PAPERWORK for this baton!',
    'Hands where I can see them! Both of them!',
  ],
  cuff: [
    "Hold still, I'm bad at this!",
    'Hands behind your back!',
    "Don't make me chase you in these boots!",
  ],
};
const bubbles = [];
function say(who, text, dur = 2.6) {
  if (cine || bubbles.length > 3 || bubbles.some(b => b.who === who)) return;
  const d = document.createElement('div');
  d.className = 'bub';
  d.textContent = text;
  $('bubbles').appendChild(d);
  bubbles.push({ who, d, t: dur });
}
function stepBubbles(dt) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.t -= dt;
    const p = V(b.who.pos.x, b.who.pos.y + 2.25, b.who.pos.z),
      far = p.distanceTo(camera.position);
    p.project(camera);
    const on = p.z < 1 && far < 26 && Math.abs(p.x) < 1.1;
    b.d.style.display = on ? '' : 'none';
    if (on) {
      const w = $('app').clientWidth,
        h = $('app').clientHeight;
      b.d.style.left = clamp(((p.x + 1) / 2) * w, 110, w - 110) + 'px';
      b.d.style.top = clamp(((1 - p.y) / 2) * h, 60, h - 40) + 'px';
    }
    if (b.t < 0) {
      b.d.remove();
      bubbles.splice(i, 1);
    }
  }
}
const clearBubbles = () => {
  for (const b of bubbles) b.d.remove();
  bubbles.length = 0;
};
let barkT = 3;
function stepBarks(dt) {
  barkT -= dt;
  if (barkT > 0 || me.car || me.inside) return;
  barkT = 1;
  const q = [...peds, ...gang].find(
    q =>
      !q.ko &&
      !q.cop &&
      q.down <= 0 &&
      !q.angry &&
      !q.story &&
      Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z) < 5.5
  );
  if (q && Math.random() < 0.6) {
    say(q, pick(q.gang ? (q.gang === 'crew' ? LINES.crew : LINES.gang) : LINES.near), 3.2);
    barkT = rnd(5, 9);
  }
}

const GANGS = {
  rats: {
    name: 'Rust Rats',
    color: '#d8742c',
    look: () => ({
      jacket: '#a5531c',
      pants: '#2b2a28',
      hat: 'beanie',
      hatC: '#d8742c',
      scarf: null,
      beard: Math.random() < 0.5,
    }),
  },
  kings: {
    name: 'Frost Kings',
    color: '#58a8d8',
    look: () => ({ jacket: '#bcd6e6', pants: '#1c2c40', hat: 'cap', hatC: '#2d6c9c', scarf: '#2d6c9c' }),
  },
  cops: {
    name: 'Police',
    color: '#4d8dff',
    look: () => ({
      jacket: '#1d2f52',
      pants: '#141a28',
      police: true,
      hat: 'none',
      scarf: null,
      beard: false,
      gloves: '#101114',
    }),
  },
  crew: {
    name: 'Pike Crew',
    color: '#6fd08a',
    look: () => ({ jacket: '#2f6b45', pants: '#1c1d21', hat: 'hood', hatC: '#2f6b45', scarf: null }),
  },
};
const at = (k, x, z) => ({ x: places[k].x + x, z: places[k].z + z });
const TURF = [
  { id: 'gas', gang: 'rats', name: 'Dead Pump Station', c: at('gas', -9, 11) },
  { id: 'parking', gang: 'kings', name: 'Overflow Lot', c: at('parking', 3, 0) },
  { id: 'park', gang: 'kings', name: 'Frozen Pond', c: at('park', 13, 13) },
];
const gang = [];
function spawnMember(g, x, z, o = {}) {
  const m = person({ ...randomLook(), ...GANGS[g].look() });
  scene.add(m);
  const bat = o.bat ?? Math.random() < 0.3;
  holdIn(m, g === 'crew' ? null : bat ? 'bat' : 'pistol');
  if (g === 'cops') addBaton(m);
  const q = {
    m,
    pos: V(x, groundY(x, z), z),
    vel: V(),
    face: rnd(0, 6),
    down: 0,
    hp: 60,
    gang: g,
    bat,
    angry: false,
    shootT: rnd(0.8, 2),
    idle: pick(['talk', 'cross', 'phone', 'cold', 'dance']),
    home: { x, z },
    speed: 0,
    ...o,
  };
  gang.push(q);
  return q;
}
function removeMember(q) {
  scene.remove(q.m);
  const i = gang.indexOf(q);
  if (i >= 0) gang.splice(i, 1);
}
function fillTurf(t) {
  const g = save.turf.includes(t.id) ? 'crew' : t.gang;
  t.members = [];
  for (let i = 0; i < (g === 'crew' ? 3 : 5); i++) {
    const a = (i / 5) * 6.283,
      q = spawnMember(g, t.c.x + Math.cos(a) * (2.2 + (i % 2)), t.c.z + Math.sin(a) * (2.2 + (i % 2)), {
        turf: t.id,
      });
    collideBody(q.pos, 0.4);
    q.face = Math.atan2(t.c.x - q.pos.x, t.c.z - q.pos.z);
    t.members.push(q);
  }
  t.cool = 0;
}
function angerGang(q) {
  if (q.cop) return;
  const group = q.turf || q.group;
  for (const o of gang)
    if (o.gang !== 'crew' && (o === q || (group && (o.turf || o.group) === group))) {
      if (!o.angry) {
        o.angry = true;
        if (Math.random() < 0.4) say(o, pick(LINES.angry));
      }
    }
}
const sight = (a, b) => {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  for (let s = 0.8; s < d - 0.5; s += 0.8)
    if (inBox(a.x + (dx * s) / d, 1.4, a.z + (dz * s) / d)) return false;
  return true;
};
function stepGang(dt) {
  for (const t of TURF) {
    const alive = t.members ? t.members.filter(q => !q.ko && gang.includes(q)).length : 0;
    if (t.members && !alive) {
      if (!t.cool) {
        t.cool = 45;
        if (!save.turf.includes(t.id) && t.members.some(q => q.ko)) {
          save.turf.push(t.id);
          save.money += 400;
          store();
          sfx.cash();
          banner('Block taken', t.name + ': +$400', 3200);
        }
      }
      t.cool -= dt;
      if (t.cool <= 0 && Math.hypot(t.c.x - me.pos.x, t.c.z - me.pos.z) > 60) {
        for (const q of t.members.slice()) removeMember(q);
        fillTurf(t);
      }
    }
  }
  for (const q of gang.slice()) {
    const dx = me.pos.x - q.pos.x,
      dz = me.pos.z - q.pos.z,
      d = Math.hypot(dx, dz);
    q.speed = 0;
    q.flinch = (q.flinch || 0) - dt;
    q.swing = (q.swing || 0) - dt;
    q.fired = (q.fired || 0) - dt;
    if (q.hitIn > 0) {
      q.hitIn -= dt;
      if (q.hitIn <= 0 && q.down <= 0 && !q.ko) {
        if (!me.car) {
          if (d < 2.6) meleeHit(q, { dmg: 9, push: 3.4, club: true, down: Math.random() < 0.2 });
        } else if (d < 3.8) {
          damageCar(me.car, 4);
          sfx.hit();
        }
      }
    }
    if (q.down > 0) {
      q.down -= dt;
      q.vel.y -= 18 * dt;
      q.pos.addScaledVector(q.vel, dt);
      const g = groundY(q.pos.x, q.pos.z);
      if (q.pos.y <= g) {
        q.pos.y = g;
        q.vel.set(q.vel.x * 0.86, 0, q.vel.z * 0.86);
      }
      collideBody(q.pos, 0.4);
      if (q.ko && q.down <= 0.1) {
        if (q.turf) ((q.down = 0.1), (q.m.visible = false));
        else removeMember(q);
      }
      continue;
    }
    if (q.cop) continue;
    if (q.angry && (d > 55 || me.inside)) {
      q.angry = false;
    }
    if (q.angry) {
      q.face += angDiff(Math.atan2(dx, dz), q.face) * Math.min(1, dt * 9);
      const see = sight(q.pos, me.pos),
        want = q.bat ? 1.5 : 9;
      if (d > want || !see) {
        q.speed = q.bat ? 5 : 3.2;
        q.pos.x += (dx / d) * q.speed * dt;
        q.pos.z += (dz / d) * q.speed * dt;
      }
      q.shootT -= dt;
      if (q.shootT <= 0 && see && playing) {
        if (q.bat) {
          if (d < 2.1) {
            q.swing = 0.4;
            q.shootT = 1.1;
            q.hitIn = 0.2;
          }
        } else if (d < 24) {
          q.shootT = rnd(1.1, 2.2);
          q.fired = 0.35;
          const o = V(q.pos.x + Math.sin(q.face) * 0.8, 1.45, q.pos.z + Math.cos(q.face) * 0.8),
            hit = Math.random() < clamp(0.75 - d * 0.022 - Math.hypot(me.vel.x, me.vel.z) * 0.04, 0.12, 0.7),
            to = V(
              me.pos.x + (hit ? 0 : rnd(-2, 2)),
              1.2 + (hit ? 0 : rnd(-0.5, 1)),
              me.pos.z + (hit ? 0 : rnd(-2, 2))
            );
          tracer(o, to);
          glowPuff(o, V(), 0.45, 0.07, 0xffc060, 2);
          gunSound.pistol();
          if (hit) {
            if (me.car) damageCar(me.car, 3);
            else hurtMe(5);
          }
        }
      }
    } else {
      const h = q.home,
        hd = Math.hypot(h.x - q.pos.x, h.z - q.pos.z);
      if (hd > 0.8) {
        q.speed = 1.6;
        q.pos.x += ((h.x - q.pos.x) / hd) * 1.6 * dt;
        q.pos.z += ((h.z - q.pos.z) / hd) * 1.6 * dt;
        q.face = Math.atan2(h.x - q.pos.x, h.z - q.pos.z);
      }
    }
    q.pos.y = groundY(q.pos.x, q.pos.z);
    collideBody(q.pos, 0.35);
    carHits(q, false);
  }
}

const COPSAY = [
  "Stop! My coffee's getting cold!",
  'Hands where I can see your mittens!',
  "You're under arrest-ish!",
  "Out of the car! Gently, it's icy!",
  'I did NOT stretch for this!',
];
function deploy(c) {
  c.ai = 'deployed';
  c.vx *= 0.3;
  c.vz *= 0.3;
  c.m.userData.driver.visible = false;
  const sides = wanted() > 1 ? [1, -1] : [1];
  for (const s of sides) {
    const x = c.x + Math.cos(c.h) * s * (c.spec.W / 2 + 0.7),
      z = c.z - Math.sin(c.h) * s * (c.spec.W / 2 + 0.7),
      q = spawnMember('cops', x, z, {
        cop: c,
        bat: false,
        idle: null,
        hp: 70,
        shootT: rnd(0.9, 1.5),
        face: Math.atan2(me.pos.x - x, me.pos.z - z),
      });
    collideBody(q.pos, 0.4);
    if (s === 1) {
      q.say = true;
      say(q, pick(COPSAY));
    }
  }
  c.doorT = 0.7;
  sfx.door();
}
function copMelee(q, dt, d, dx, dz, w, see) {
  q.mT = (q.mT || 0) - dt;
  q.prov = Math.max(0, (q.prov || 0) - dt);
  const a = q.act;
  if (a) {
    a.t += dt;
    q.speed = 0;
    q.face += angDiff(Math.atan2(dx, dz), q.face) * Math.min(1, dt * (a.t < a.hit ? 12 : 4));
    if (!a.done && a.t >= a.hit) {
      a.done = 1;
      const fx = Math.sin(q.face),
        fz = Math.cos(q.face),
        front = (dx * fx + dz * fz) / (d || 1) > 0.5;
      if (me.car) {
        if (d < 3.6 && front) {
          damageCar(me.car, a.type === 'baton' ? 4 : 1);
          sfx.hit();
          if (a.type === 'baton') glassFx(V(me.car.x, 1.2, me.car.z));
        }
      } else if (d < 2.3 && front) {
        if (a.type === 'shove') meleeHit(q, { dmg: 2, push: 5.4 });
        else
          meleeHit(q, {
            dmg: a.n ? 7 : 6,
            push: a.n ? 3.6 : 2.4,
            club: true,
            down: a.n === 1 && Math.random() < 0.35,
          });
      }
    }
    if (a.t >= a.dur) {
      q.act = null;
      q.mT = a.cool;
    }
    return true;
  }
  if (q.mT > 0 || !see || !playing || me.inside || cine || me.down > 0 || me.entering) return false;
  if (!me.car) {
    if (d < 1.75) {
      const prov = q.prov > 0,
        slow = Math.hypot(me.vel.x, me.vel.z) < 4;
      if (prov || w >= 3 || (w >= 2 && Math.random() < 0.4)) {
        q.act = {
          type: 'baton',
          n: Math.random() < 0.45 ? 1 : 0,
          t: 0,
          dur: 0.85,
          hit: 0.46,
          cool: 1.5,
          done: 0,
        };
        if (Math.random() < 0.6) say(q, pick(LINES.cop));
      } else if (w >= 2 || !slow) {
        q.act = { type: 'shove', t: 0, dur: 0.75, hit: 0.42, cool: 2.6, done: 0 };
        if (Math.random() < 0.4) say(q, pick(LINES.cop));
      }
    }
  } else if (d < 3.2 && (w >= 2 || q.prov > 0) && Math.hypot(me.car.vx, me.car.vz) < 2.5) {
    q.act = { type: 'baton', n: 0, t: 0, dur: 0.85, hit: 0.46, cool: 2.2, done: 0 };
    if (Math.random() < 0.5) say(q, pick(LINES.cop));
  }
  return false;
}
function stepCops(dt) {
  const w = wanted();
  for (const c of cars) {
    if (c.doorT > 0) {
      c.doorT -= dt;
      const d = c.m.userData.door;
      d.visible = c.doorT > 0;
      d.rotation.y = -1.15 * Math.sin(clamp(c.doorT / 0.7, 0, 1) * Math.PI);
    }
    if (!w || c.dead || !c.police || c.ai !== 'police' || me.inside) continue;
    const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z),
      slow = Math.hypot(me.vel.x, me.vel.z) < (me.car ? 4 : 8);
    if (d < (me.car ? 11 : 17) && slow && Math.abs(c.vf) < 9 && gang.filter(q => q.cop).length < 6) deploy(c);
  }
  let grabbing = false,
    gripper = null;
  for (const q of gang.slice()) {
    if (!q.cop || q.ko || q.down > 0) continue;
    const c = q.cop,
      dx = me.pos.x - q.pos.x,
      dz = me.pos.z - q.pos.z,
      d = Math.hypot(dx, dz) || 0.01,
      alive = cars.includes(c) && !c.dead;
    q.speed = 0;
    q.fired = (q.fired || 0) - dt;
    q.flinch = (q.flinch || 0) - dt;
    if (c.block && d < 46) q.engaged = 1;
    const back = !w || me.inside || (c.block ? q.engaged && d > 85 : d > 34);
    if (back) {
      q.angry = false;
      if (!alive) {
        removeMember(q);
        continue;
      }
      const bx = c.x - q.pos.x,
        bz = c.z - q.pos.z,
        bd = Math.hypot(bx, bz) || 0.01;
      q.backT = (q.backT || 0) + 1 / 60;
      if (bd < 2.4 || q.backT > 6) {
        removeMember(q);
        if (!gang.some(o => o.cop === c)) {
          c.block = 0;
          c.keep = 0;
          c.m.userData.driver.visible = true;
          c.doorT = 0.6;
          if (wanted()) ((c.ai = 'police'), (c.goal = null));
          else ((c.ai = 'traffic'), placeRoute(c));
        }
        continue;
      }
      q.speed = 4.4;
      q.face = Math.atan2(bx, bz);
      q.pos.x += (bx / bd) * q.speed * dt;
      q.pos.z += (bz / bd) * q.speed * dt;
    } else if (c.block && !q.engaged) {
      q.backT = 0;
      q.face += angDiff(Math.atan2(dx, dz), q.face) * Math.min(1, dt * 6);
      q.pos.y = groundY(q.pos.x, q.pos.z);
      continue;
    } else {
      q.backT = 0;
      const shoot = w > 1,
        see = sight(q.pos, me.pos),
        want = shoot ? (me.car ? 5 : 8) : me.car ? 2.4 : 1.15;
      q.angry = shoot;
      if (copMelee(q, dt, d, dx, dz, w, see)) {
        q.angry = false;
        q.grip = false;
        q.pos.y = groundY(q.pos.x, q.pos.z);
        collideBody(q.pos, 0.35);
        continue;
      }
      q.face += angDiff(Math.atan2(dx, dz), q.face) * Math.min(1, dt * 10);
      if (d > want || !see) {
        q.speed = 5.2;
        q.pos.x += (dx / d) * q.speed * dt;
        q.pos.z += (dz / d) * q.speed * dt;
      }
      q.grip = d < (me.car ? 3.2 : 1.8) && Math.hypot(me.vel.x, me.vel.z) < (me.car ? 1.5 : 4);
      if (q.grip) {
        grabbing = true;
        gripper = q;
        if (!q.cuffSaid && me.cuff > 0.3 && Math.random() < 0.5) {
          q.cuffSaid = 1;
          say(q, pick(LINES.cuff));
        }
      }
      q.shootT -= dt;
      if (shoot && q.shootT <= 0 && see && d < 26 && playing) {
        q.shootT = rnd(1, 2) / (w > 2 ? 1.35 : 1);
        q.fired = 0.35;
        const hit = Math.random() < clamp(0.65 - d * 0.02 - Math.hypot(me.vel.x, me.vel.z) * 0.04, 0.1, 0.6),
          o = V(q.pos.x + Math.sin(q.face) * 0.8, 1.45, q.pos.z + Math.cos(q.face) * 0.8);
        tracer(
          o,
          V(
            me.pos.x + (hit ? 0 : rnd(-2, 2)),
            1.2 + (hit ? 0 : rnd(-0.4, 1)),
            me.pos.z + (hit ? 0 : rnd(-2, 2))
          )
        );
        glowPuff(o, V(), 0.45, 0.07, 0xffc060, 2);
        gunSound.pistol();
        if (hit) {
          if (me.car) damageCar(me.car, 3);
          else hurtMe(5);
        }
      }
    }
    q.pos.y = groundY(q.pos.x, q.pos.z);
    collideBody(q.pos, 0.35);
    carHits(q, false);
  }
  me.cuff = grabbing && playing ? (me.cuff || 0) + dt : Math.max(0, (me.cuff || 0) - dt * 2);
  if (gripper && me.cuff > 0.3 && !me.car && !me.inside)
    me.face +=
      angDiff(Math.atan2(me.pos.x - gripper.pos.x, me.pos.z - gripper.pos.z), me.face) * Math.min(1, dt * 5);
  if (me.cuff > 1.5) {
    me.cuff = 0;
    respawn('police', 'Busted', 200);
  }
}

const SHOPINFO = [
  {
    kind: 'market',
    wall: '#6f8a72',
    floor: '#827c6c',
    goods: ['#c0453a', '#e0a52e', '#4a86b0', '#6fa055'],
    hi: 'Welcome to Nova Market. Everything is fresh-ish.',
    items: [
      ['Energy bar', '+25 health', 15, () => heal(25)],
      ['Family bucket of crisps', '+50 health', 28, () => heal(50)],
    ],
  },
  {
    kind: 'diner',
    wall: '#8d4a44',
    floor: '#857c70',
    goods: ['#e8e0d0', '#b6452f'],
    hi: "Pike's Diner. Soup's hot, the waiter is not.",
    items: [
      ['Soup of the day', 'Which day? Unknown. +40 health', 20, () => heal(40)],
      ['Triple lumberjack', '+100 health', 45, () => heal(100)],
    ],
  },
  {
    kind: 'coffee',
    wall: '#3f5472',
    floor: '#8a6f58',
    goods: ['#e8e0d0', '#7a5236'],
    hi: "Blue Line. Name for the cup? I'll misspell it anyway.",
    items: [
      [
        'Double espresso',
        'Run faster for 60 seconds',
        25,
        () => {
          me.boost = 60;
        },
      ],
      ['Cinnamon bun', '+30 health', 18, () => heal(30)],
    ],
  },
  {
    kind: 'outfit',
    wall: '#59664a',
    floor: '#6d5844',
    goods: ['#2f4a63', '#6f2f35', '#b0822f', '#cfc6b4'],
    hi: "Arctic Outfit. You're wearing THAT outside? Brave.",
    items: [
      ['Rust puffer', 'Warm and loud', 60, () => wear('jacket', '#9a4f2a')],
      ['Midnight parka', 'For serious people', 60, () => wear('jacket', '#2a2d33')],
      ['Mustard shell', 'Visible from space', 60, () => wear('jacket', '#b0822f')],
      ['Cream expedition', 'Spills love it', 80, () => wear('jacket', '#cfc6b4')],
      ['Teal windbreaker', 'Very 1994', 60, () => wear('jacket', '#1e5b60')],
      ['Wool beanie', 'Your ears say thanks', 20, () => wear('hat', 'beanie')],
    ],
  },
  {
    kind: 'pharmacy',
    wall: '#c4ccd2',
    floor: '#868f96',
    goods: ['#e8f0f4', '#5aa07a', '#c0453a'],
    hi: "Luna Pharmacy. We don't ask about the bruises.",
    items: [
      ['First aid kit', 'Full health', 60, () => heal(100)],
      [
        'Body armour',
        'Takes the hits first',
        250,
        () => {
          me.armor = 100;
        },
      ],
    ],
  },
  {
    kind: 'guns',
    wall: '#4b4a44',
    floor: '#55504a',
    goods: ['#16171b', '#4a4f58', '#7a4f2e'],
    hi: "Boom Brothers. I'm Boom. He was also Boom. Long story.",
    items: ['bat', 'pistol', 'smg', 'shotgun', 'grenade', 'rocket'].map(k => [
      WEAPONS[k].name,
      WEAPONS[k].pack ? `${WEAPONS[k].pack} rounds` : 'No ammo needed',
      WEAPONS[k].price,
      () => giveWeapon(k),
      k,
    ]),
  },
  {
    kind: 'noodles',
    wall: '#7e3b30',
    floor: '#8a6a48',
    goods: ['#e8d8b0', '#b6452f', '#2d6b4f'],
    hi: 'Harbor Noodles. Slurping is mandatory.',
    items: [
      ['Spicy ramen', '+60 health', 30, () => heal(60)],
      ['Mystery dumpling', 'Could be anything. +15', 8, () => heal(15)],
    ],
  },
  {
    kind: 'barber',
    wall: '#33363d',
    floor: '#6f685f',
    goods: ['#e8e0d0', '#a33b32', '#2d4470'],
    hi: "Iron Barbers. Sit down. I've only cut one ear this week.",
    items: [
      ['Raven black', '', 30, () => wear('hair', '#17110d')],
      ['Chestnut', '', 30, () => wear('hair', '#5a3a20')],
      ['Dirty blond', '', 30, () => wear('hair', '#a07a45')],
      ['Ginger panic', '', 30, () => wear('hair', '#7a2f1c')],
      ['Silver fox', '', 45, () => wear('hair', '#8d8d92')],
    ],
  },
  {
    kind: 'gas',
    wall: '#667682',
    floor: '#8c8878',
    goods: ['#d94f3d', '#f0b83a', '#3f8fd0', '#58b36a', '#c7c7cf'],
    hi: "Frost Fuel. Pay at the pump. Or don't. I'm on break.",
    items: [
      ['Hot dog', 'Rolled since Tuesday. +35 health', 12, () => heal(35)],
      ['Gas-station sushi', 'Bold choice. +70 health, probably', 20, () => heal(70)],
      [
        'Frost Cola 1L',
        'Run faster for 45 seconds',
        14,
        () => {
          me.boost = 45;
        },
      ],
      ['Scratch card', 'Win up to $250. Or nothing.', 6, () => scratch()],
    ],
  },
];
let shopNote = null;
function scratch() {
  const r = Math.random(),
    win = r < 0.55 ? 0 : r < 0.8 ? 12 : r < 0.95 ? 30 : r < 0.99 ? 100 : 250;
  if (win) {
    save.money += win;
    store();
    sfx.cash();
  }
  shopNote = win
    ? `Winner! $${win}. Do not tell the other customers.`
    : pick([
        'Nothing. Statistically, it was always going to be nothing.',
        'So close. Not really, but it sounds nice.',
        'Not a winner. Try again. The pumps are watching.',
      ]);
}
function lightsOff() {
  roomLight.distance = 24;
  if (me.inside) {
    const r = me.inside.r;
    roomLight.position.set(r.x, 3.4, r.z + 0.5);
    roomLight.intensity = 0.95;
  } else roomLight.intensity = 0;
}
function heal(v) {
  me.hp = Math.min(100, me.hp + v);
}
function wear(k, v) {
  save[k] = v;
  if (k === 'hair') save.hat = 'none';
  save.bought = save.bought || {};
  save.bought[k] = true;
  store();
  dressMe();
}
const ROOM = { w: 14, d: 11, h: 4.2 };
const roomLight = new T.PointLight(0xffe2b8, 0, 24, 1.4);
scene.add(roomLight);
const rooms = [];
function buildRoom(i) {
  if (rooms[i]) return rooms[i];
  const I = SHOPINFO[i],
    ox = i * 60,
    oz = 2000,
    g = new T.Group();
  g.position.set(ox, 0, oz);
  scene.add(g);
  const m = merger(),
    { w, d, h } = ROOM,
    colliders = [];
  const solid = (x, z, hw, hd, top) => colliders.push(addBox(ox + x, oz + z, hw, hd, top));
  m.add(unitBox, I.floor, 0, -0.06, 0, 0, 0, 0, w, 0.12, d);
  for (let a = -w / 2 + 1; a < w / 2; a += 1.4)
    m.add(unitBox, shade(I.floor, 0.86), a, 0.004, 0, 0, 0, 0, 0.03, 0.004, d);
  for (const [x, z, sx, sz] of [
    [0, -d / 2 - 0.15, w + 0.6, 0.3],
    [0, d / 2 + 0.15, w + 0.6, 0.3],
    [-w / 2 - 0.15, 0, 0.3, d],
    [w / 2 + 0.15, 0, 0.3, d],
  ]) {
    m.add(unitBox, I.wall, x, h / 2, z, 0, 0, 0, sx, h, sz);
    m.add(
      unitBox,
      shade(I.wall, 0.55),
      x * 0.992,
      0.5,
      z * 0.99,
      0,
      0,
      0,
      sx === 0.3 ? 0.32 : sx,
      1,
      sz === 0.3 ? 0.32 : sz
    );
  }
  m.add(unitBox, '#2a2826', 0, h + 0.1, 0, 0, 0, 0, w, 0.2, d);
  m.add(rbox(1.9, 3, 0.14, 0.05), '#201a17', 0, 1.5, d / 2 - 0.04);
  m.add(unitBox, '#8fb4d0', 0, 1.8, d / 2 - 0.13, 0, 0, 0, 1.45, 1.9, 0.03);
  m.add(unitBox, '#d9b46a', 0.55, 1.35, d / 2 - 0.18, 0, 0, 0, 0.08, 0.35, 0.06);
  m.add(rbox(6.4, 1.05, 0.9, 0.08), '#4a382a', 0, 0.53, -d / 2 + 2.2);
  m.add(rbox(6.7, 0.1, 1.1, 0.04), '#c9b48e', 0, 1.1, -d / 2 + 2.2);
  solid(0, -d / 2 + 2.2, 3.35, 0.55, 1.2);
  m.add(rbox(0.5, 0.35, 0.35, 0.06), '#17181c', 2.2, 1.33, -d / 2 + 2.2);
  m.add(unitBox, '#7fd0a0', 2.2, 1.38, -d / 2 + 2.39, 0, 0, 0, 0.34, 0.16, 0.02);
  const shelf = (x, z, ry, len) => {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      P_ = (a, y, b, hex, sx, sy, sz) =>
        m.add(unitBox, hex, x + a * c + b * s, y, z - a * s + b * c, 0, ry, 0, sx, sy, sz);
    for (let r = 0; r < 4; r++) {
      const y = 0.7 + r * 0.65;
      P_(0, y, 0, '#2e2621', len, 0.07, 0.55);
      for (let a = -len / 2 + 0.25; a < len / 2 - 0.2; a += 0.34 + hash(r, a) * 0.16) {
        if (hash(a, r + i) < 0.15) continue;
        const hh = 0.18 + hash(r + a, i) * 0.28;
        P_(
          a,
          y + 0.04 + hh / 2,
          0.03,
          I.goods[(hash(a * 3, r) * I.goods.length) | 0],
          0.2 + hash(a, i) * 0.08,
          hh,
          0.26
        );
      }
    }
    for (const a of [-len / 2, len / 2]) P_(a, 1.5, 0, '#2e2621', 0.09, 2.9, 0.6);
  };
  shelf(-3.6, -d / 2 + 0.45, 0, 5.4);
  shelf(3.6, -d / 2 + 0.45, 0, 5.4);
  if (I.kind === 'diner' || I.kind === 'noodles' || I.kind === 'coffee') {
    for (const x of [-4.8, 4.8])
      for (const z of [-0.2, 2.8]) {
        m.add(cylG, '#2a2c31', x, 0.4, z, 0, 0, 0, 0.14, 0.8, 0.14);
        m.add(new T.CylinderGeometry(0.75, 0.75, 0.08, 24), '#c9b48e', x, 0.82, z);
        m.add(sphereG, '#e8e0d0', x + 0.15, 0.94, z, 0, 0, 0, 0.14, 0.08, 0.14);
        for (const q of [-1.15, 1.15]) {
          m.add(rbox(0.55, 0.14, 0.55, 0.05), '#8d3a34', x + q, 0.5, z);
          m.add(rbox(0.12, 0.8, 0.55, 0.05), '#8d3a34', x + q * 1.22, 0.9, z);
          m.add(cylG, '#2a2c31', x + q, 0.22, z, 0, 0, 0, 0.1, 0.45, 0.1);
        }
        solid(x, z, 1.55, 0.5, 1);
      }
  } else if (I.kind === 'barber') {
    for (const x of [-4.6, -1.9, 4.2]) {
      m.add(cylG, '#8d939c', x, 0.3, 1, 0, 0, 0, 0.35, 0.6, 0.35);
      m.add(rbox(0.75, 0.2, 0.75, 0.08), '#8d3a34', x, 0.65, 1);
      m.add(rbox(0.75, 0.9, 0.18, 0.07), '#8d3a34', x, 1.15, 1.36);
      solid(x, 1.1, 0.45, 0.5, 1.4);
    }
    for (let z = -1; z < 3; z += 2) {
      m.add(unitBox, '#a9c4d4', -w / 2 + 0.06, 2, z, 0, 0, 0, 0.04, 1.4, 1.2);
    }
  } else if (I.kind === 'outfit') {
    for (const x of [-4.4, 4.4])
      for (const z of [0, 2.8]) {
        m.add(unitBox, '#aab0b8', x, 1.75, z, 0, 0, 0, 2.6, 0.05, 0.05);
        for (const q of [-1.3, 1.3]) m.add(unitBox, '#aab0b8', x + q, 0.9, z, 0, 0, 0, 0.05, 1.75, 0.05);
        for (let k = 0; k < 7; k++)
          m.add(rbox(0.2, 1, 0.55, 0.09), I.goods[(k + (z | 0) + (x > 0)) % 4], x - 1.05 + k * 0.35, 1.18, z);
        solid(x, z, 1.35, 0.35, 1.8);
      }
  } else {
    if (I.kind !== 'gas') shelf(-w / 2 + 0.45, 0.8, 1.5708, 5);
    shelf(w / 2 - 0.45, 0.8, -1.5708, 5);
    for (const x of [-3.4, 3.4]) {
      m.add(rbox(1, 0.9, 3, 0.08), '#3b342e', x, 0.45, 1);
      for (let k = 0; k < 8; k++)
        m.add(
          rbox(0.34, 0.3, 0.3, 0.06),
          I.goods[k % I.goods.length],
          x + (k % 2 ? -0.22 : 0.22),
          1.05,
          -0.1 + (k >> 1) * 0.7
        );
      solid(x, 1, 0.55, 1.55, 1.2);
    }
  }
  if (I.kind === 'gas') {
    for (let k = 0; k < 4; k++) {
      m.add(unitBox, '#dfe6ec', -w / 2 + 0.7, 1.15, -3.2 + k * 1.5 + 1.4, 0, 0, 0, 0.9, 2.3, 1.35);
      m.add(unitBox, '#9fd2ea', -w / 2 + 1.16, 1.2, -3.2 + k * 1.5 + 1.4, 0, 0, 0, 0.04, 2.0, 1.2);
      for (let r = 0; r < 4; r++)
        for (let q = 0; q < 4; q++)
          m.add(
            rbox(0.12, 0.3, 0.16, 0.04),
            I.goods[(r + q + k) % I.goods.length],
            -w / 2 + 1.1,
            0.45 + r * 0.5,
            -3.2 + k * 1.5 + 1.4 - 0.45 + q * 0.3
          );
    }
    m.add(rbox(1.1, 0.5, 0.7, 0.06), '#8d939c', -2.6, 1.4, -d / 2 + 2.2);
    m.add(unitBox, '#b8362e', -2.6, 1.75, -d / 2 + 2.2, 0, 0, 0, 0.9, 0.14, 0.55);
    m.add(rbox(0.6, 0.7, 0.5, 0.06), '#2a2c31', -1.2, 1.4, -d / 2 + 2.2);
    for (let k = 0; k < 5; k++)
      m.add(unitBox, I.goods[k], -4.8 + k * 0.34, 1.3, -d / 2 + 2.55, 0, 0, 0, 0.26, 0.34, 0.05);
    solid(-w / 2 + 0.8, 0.45, 0.55, 3.05, 2.2);
  }
  if (I.kind === 'guns')
    ['pistol', 'smg', 'shotgun', 'rocket', 'bat'].forEach((k, n) =>
      m.add(unitBox, '#2b2620', -4 + n * 2, 2.66, -d / 2 + 0.8, 0, 0, 0, 1.3, 0.08, 0.1)
    );
  const o = new T.Mesh(m.build(), roomMat);
  o.receiveShadow = false;
  g.add(o);
  if (I.kind === 'guns')
    ['pistol', 'smg', 'shotgun', 'rocket', 'bat'].forEach((k, n) => {
      const w_ = mesh(weaponGeo(k), roomMat, g, -4 + n * 2, 2.86, -d / 2 + 0.9, false);
      w_.rotation.set(k === 'bat' ? 0 : 0, 0, 1.5708);
      if (k !== 'bat') w_.rotation.set(1.5708, 0, 1.5708);
      else w_.rotation.set(0, 1.5708, 0);
      w_.scale.setScalar(k === 'rocket' ? 1.1 : 1.8);
    });
  const sign = tex(
    1024,
    128,
    (c, W, H) => {
      c.fillStyle = '#15120f';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#f4ead8';
      c.font = '800 76px "Barlow Condensed",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(SHOPS[i], W / 2, H / 2 + 4);
    },
    false
  );
  mesh(
    new T.PlaneGeometry(5.6, 0.7),
    new T.MeshBasicMaterial({ map: sign }),
    g,
    0,
    3.65,
    -d / 2 + 0.8,
    false
  );
  for (const x of [-3, 3]) {
    mesh(rbox(1.6, 0.08, 0.5, 0.03), lampMat, g, x, h - 0.04, 0.5, false);
  }
  const keeper = person({
    ...randomLook(),
    jacket: pick(['#e0d8c8', '#7a3830', '#2f5a63']),
    hat: i === 5 ? 'cap' : 'none',
    beard: i === 5 || i === 7,
    gloves: null,
  });
  keeper.position.set(0, 0, -d / 2 + 1.25);
  g.add(keeper);
  return (rooms[i] = { i, I, x: ox, z: oz, g, keeper, line: '', talk: 0 });
}
const roomMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
  emissive: col('#2a2018'),
  emissiveIntensity: 0.5,
});
function enterShop(door) {
  if (me.car || me.inside) return;
  fade(() => {
    const r = buildRoom(door.shop);
    me.inside = { r, door };
    me.pos.set(r.x, 0, r.z + ROOM.d / 2 - 1.5);
    me.vel.set(0, 0, 0);
    me.face = Math.PI;
    yaw = 0;
    pitch = 0.18;
    camReady = false;
    charge = -1;
    me.trigger = false;
    holdIn(me.m, null);
    roomLight.distance = 24;
    roomLight.position.set(r.x, 3.4, r.z + 0.5);
    roomLight.intensity = 0.95;
    clearBubbles();
    say({ pos: V(r.x, 0, r.z - ROOM.d / 2 + 1.25) }, r.I.hi, 4.5);
    sfx.door();
  });
}
function leaveShop(instant) {
  if (!me.inside) return;
  const go = () => {
    if (!me.inside) return;
    const d = me.inside.door;
    me.inside = null;
    closeShop();
    clearBubbles();
    robAbort();
    me.pos.set(d.x + d.nx * 1.3, 0.15, d.z + d.nz * 1.3);
    me.vel.set(0, 0, 0);
    me.face = Math.atan2(d.nx, d.nz);
    yaw = me.face + Math.PI;
    camReady = false;
    roomLight.intensity = 0;
    equip();
    sfx.door();
    if (ROB.heat > 0) {
      addHeat(ROB.heat);
      ROB.heat = 0;
      banner('', 'Police alerted', 1800);
    }
  };
  instant ? go() : fade(go);
}
let fading = false;
function fade(fn) {
  if (fading) return;
  fading = true;
  const e = $('fade');
  e.classList.add('on');
  setTimeout(() => {
    fn();
    e.classList.remove('on');
    fading = false;
  }, 260);
}
let shopOpen = false;
function openShop() {
  const r = me.inside && me.inside.r;
  if (!r) return;
  shopOpen = true;
  $('app').classList.add('shopping');
  for (const k in keys) keys[k] = false;
  endStick();
  unlock();
  const box = $('shop');
  box.hidden = false;
  renderShop();
}
function renderShop(note) {
  const r = me.inside.r,
    box = $('shop');
  box.innerHTML = `<h2>${SHOPS[r.i]}</h2><p>${note || r.I.hi}</p><div id="items"></div><div class="shopfoot"><b>${money(save.money)}</b><button id="shopX">Done</button></div>`;
  for (const [name, sub, price, run, k] of r.I.items) {
    const b = document.createElement('button');
    b.className = 'item';
    const have = k && (k === 'bat' ? save.guns.bat : save.guns[k]);
    b.innerHTML = `<span>${name}<small>${sub}${have && k !== 'bat' ? ` · you have ${save.guns[k]}` : ''}</small></span><em>${k === 'bat' && have ? 'Owned' : money(price)}</em>`;
    b.disabled = save.money < price || (k === 'bat' && !!have);
    b.onclick = () => {
      if (save.money < price) return;
      save.money -= price;
      run();
      if (k) holdIn(me.m, null);
      store();
      sfx.cash();
      const nn = shopNote;
      shopNote = null;
      renderShop(
        nn ||
          pick([
            'Excellent choice. Terrible, but excellent.',
            'No refunds. Not even emotional ones.',
            'Pleasure doing business.',
            'Tell your friends. If you have any.',
          ])
      );
    };
    $('items').appendChild(b);
  }
  $('shopX').onclick = closeShop;
}
function closeShop() {
  if (!shopOpen) return;
  shopOpen = false;
  $('app').classList.remove('shopping');
  $('shop').hidden = true;
  if (playing) lock();
}
const doorNear = () => doors.find(d => Math.hypot(me.pos.x - d.x, me.pos.z - d.z) < 1.7);

const ROB = { state: null, t: 0, loot: 0, resist: false, duck: 0, heat: 0 };
const FIREARMS = ['pistol', 'smg', 'shotgun'];
const armed = () => {
  const k = weapon();
  return FIREARMS.includes(k) && (save.guns[k] || 0) > 0;
};
const robCool = d => d && d.robT && Date.now() - d.robT < 240000;
const keeperPos = r => V(r.x, 0, r.z - ROOM.d / 2 + 1.25);
const rsay = (pos, t, d) => {
  clearBubbles();
  say({ pos }, t, d);
};
function canRob() {
  const s = me.inside;
  return !!s && s.r.i === 8 && armed() && !ROB.state;
}
function startRob() {
  const s = me.inside;
  if (!s || ROB.state) return;
  const r = s.r;
  if (robCool(s.door)) {
    rsay(
      keeperPos(r),
      pick([
        "Register's empty, pal. You were just here.",
        'Come back later. Like, never.',
        "There's only lottery tickets left. Take one. Please.",
      ]),
      3.2
    );
    return;
  }
  ROB.state = 'aim';
  ROB.t = 0;
  ROB.loot = Math.round(rnd(320, 820) / 10) * 10;
  ROB.resist = Math.random() < 0.22;
  ROB.duck = 0;
  me.rob = true;
  holdIn(me.m, weapon());
  sfx.tick();
  rsay(keeperPos(r), pick(['Whoa, whoa, whoa!', 'Nope nope nope!', "Oh, come ON, it's my first week!"]), 1.6);
}
function robBar(p, txt) {
  const e = $('rob');
  if (!e) return;
  e.hidden = p == null;
  if (p != null) {
    e.firstChild.textContent = txt;
    e.lastChild.style.width = Math.round(clamp(p, 0, 1) * 100) + '%';
  }
}
function robAbort() {
  const r = me.inside && me.inside.r;
  if (ROB.state === 'till' || ROB.state === 'aim') {
    ROB.heat = Math.max(ROB.heat, 45);
    if (me.inside) me.inside.door.robT = Date.now();
  }
  ROB.state = null;
  me.rob = false;
  robBar(null);
  if (r) {
    holdIn(r.keeper, null);
  }
  if (me.inside) holdIn(me.m, null);
  if (ROB.heat > 0 && !me.inside) {
  }
}
function stepRob(dt, r) {
  const k = r.keeper;
  if (ROB.duck > 0) ROB.duck -= dt;
  if (!ROB.state) {
    if (ROB.duck > 0) return 'duck';
    return null;
  }
  ROB.t += dt;
  const kp = keeperPos(r),
    d = Math.hypot(me.pos.x - kp.x, me.pos.z - kp.z);
  me.face = Math.atan2(kp.x - me.pos.x, kp.z - me.pos.z);
  me.aimT = Math.max(me.aimT || 0, 0.2);
  if (d > 9 || me.pos.z > r.z + ROOM.d / 2 - 1.9 || !armed()) {
    if (ROB.state === 'aim' || ROB.state === 'till') {
      rsay(kp, 'Security! Somebody help!', 2.4);
      banner('', 'Alarm raised', 1500);
      ROB.heat = Math.max(ROB.heat, 55);
      me.inside.door.robT = Date.now();
      ROB.state = null;
      me.rob = false;
      robBar(null);
      holdIn(me.m, null);
      ROB.duck = 8;
      return 'duck';
    }
  }
  if (ROB.state === 'aim') {
    if (ROB.t > 0.35) robBar(0, 'Hands up');
    if (ROB.t > 1.1) {
      ROB.state = 'till';
      ROB.t = 0;
      sfx.door();
      rsay(
        kp,
        pick(['Taking it out. Slowly. SLOWLY.', "It's all in the till! I swear!", 'Take the money, not me!']),
        2.6
      );
    }
    return 'handsup';
  }
  if (ROB.state === 'till') {
    robBar(ROB.t / 3.4, 'Emptying the till');
    if (ROB.t > 3.4) {
      if (ROB.resist) {
        ROB.state = 'shot';
        ROB.t = 0;
        holdIn(k, 'shotgun');
        rsay(kp, 'Not today, kid!', 1.4);
        robBar(null);
      } else ROB.state = 'loot';
    }
    return 'till';
  }
  if (ROB.state === 'shot') {
    if (ROB.t > 0.8 && !ROB.shotDone) {
      ROB.shotDone = true;
      gunSound.shotgun();
      const o = V(kp.x + Math.sin(k.rotation.y) * 0.8, 1.4, kp.z + Math.cos(k.rotation.y) * 0.8);
      glowPuff(o, V(), 0.8, 0.1, 0xffc060, 3);
      shake = Math.max(shake, 0.3);
      hurtMe(26);
      me.vel.set(Math.sin(k.rotation.y) * 5, 2, Math.cos(k.rotation.y) * 5);
    }
    if (ROB.t > 1.5) {
      ROB.shotDone = false;
      holdIn(k, null);
      ROB.state = 'loot';
    }
    return 'point';
  }
  if (ROB.state === 'loot') {
    const g = ROB.loot;
    save.money += g;
    save.robs = (save.robs || 0) + 1;
    store();
    sfx.cash();
    banner('Held up', '+' + money(g), 2600);
    me.inside.door.robT = Date.now();
    ROB.heat = Math.max(ROB.heat, ROB.resist ? 95 : 80);
    ROB.state = null;
    me.rob = false;
    robBar(null);
    holdIn(me.m, null);
    ROB.duck = 22;
    rsay(
      kp,
      pick([
        'Please leave. PLEASE.',
        "I'm calling the police. Right now.",
        "You'll never work in this town again.",
      ]),
      3.2
    );
    for (let i = 0; i < 6; i++)
      glowPuff(
        V(r.x + rnd(-0.5, 0.5), 1.5, r.z - ROOM.d / 2 + 2.2),
        V(rnd(-1, 1), rnd(1.5, 3), rnd(-1, 1)),
        0.18,
        0.8,
        0x9fe0a0,
        0
      );
    return 'duck';
  }
  return null;
}
const nearestDoor = (shop, from) =>
  doors
    .filter(d => d.shop === shop)
    .sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))[0];
