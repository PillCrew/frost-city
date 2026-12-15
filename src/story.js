let cine = null;
const CAST = {
  jay: { name: 'Jay' },
  dex: {
    name: 'Dex',
    look: {
      jacket: '#b0822f',
      pants: '#34425a',
      hat: 'cap',
      hatC: '#7a2f35',
      skin: '#c99a7a',
      hair: '#5a3a20',
      beard: false,
      long: false,
      scarf: null,
    },
  },
  rosa: {
    name: 'Rosa Pike',
    look: {
      jacket: '#7a3830',
      pants: '#2b2e36',
      hat: 'none',
      skin: '#a8724f',
      hair: '#8d8d92',
      long: true,
      beard: false,
      scarf: '#d6a13c',
      gloves: '#4a362b',
    },
  },
  duke: {
    name: 'Duke Frost',
    scale: 1.1,
    look: {
      jacket: '#d8e8f2',
      pants: '#1c2c40',
      hat: 'none',
      skin: '#e8c3a4',
      hair: '#e9edf2',
      beard: true,
      long: false,
      scarf: '#2d6c9c',
      gloves: '#101114',
    },
  },
  morty: {
    name: 'Big Morty',
    scale: 1.17,
    look: {
      jacket: '#d8742c',
      pants: '#1c1d21',
      hat: 'none',
      skin: '#e2b597',
      hair: '#17110d',
      beard: true,
      long: false,
      scarf: '#e9e1cf',
    },
  },
};
function playScene({ at: o, cast, lines, side = 1, title }, done) {
  const actors = {};
  clearBubbles();
  closeShop();
  if (me.car) {
    const c = me.car;
    c.vx = c.vz = c.vf = 0;
    c.m.userData.driver.visible = false;
    me.car = null;
  }
  const spots = [
      [-0.85, 0],
      [0.85, 0],
      [1.7, -side * 1.1],
    ],
    y = groundY(o.x, o.z);
  cast.forEach((id, i) => {
    const [sx, sz] = spots[i],
      pos = V(o.x + sx, y, o.z + sz);
    let m;
    if (id === 'jay') {
      m = me.m;
      me.pos.copy(pos);
      me.vel.set(0, 0, 0);
      me.down = 0;
      holdIn(m, null);
    } else {
      const C = CAST[id];
      m = person({ ...randomLook(), ...C.look });
      if (C.scale) m.scale.setScalar(C.scale);
      scene.add(m);
    }
    m.visible = true;
    actors[id] = { id, m, pos, face: i ? -Math.PI / 2 : Math.PI / 2 };
  });
  const hidden = [...peds, ...gang].filter(q => Math.hypot(q.pos.x - o.x, q.pos.z - o.z) < 9);
  for (const q of hidden) q.cineHide = true;
  cine = { actors, lines, o: V(o.x, y, o.z), side, i: -1, t: 0, done, hidden };
  for (const k in keys) keys[k] = false;
  me.trigger = false;
  charge = -1;
  unlock();
  $('cine').hidden = false;
  $('hud').hidden = true;
  $('title').innerHTML = title || '';
  $('title').classList.toggle('show', !!title);
  nextLine();
}
function nextLine() {
  const c = cine;
  if (!c) return;
  c.i++;
  c.t = 0;
  if (c.i >= c.lines.length) return endScene();
  const [who, text] = c.lines[c.i];
  $('who').textContent = CAST[who].name;
  $('who').className = who;
  $('line').textContent = text;
  if (c.i > 0) $('title').classList.remove('show');
  c.dur = 1.8 + text.length * 0.055;
  const a = c.actors[who];
  if (a) c.speaker = a;
  c.shot = c.i === 0 || c.i % 5 === 4 ? 'wide' : 'close';
  sfx.tick();
}
function endScene() {
  const c = cine;
  if (!c) return;
  cine = null;
  lightsOff();
  for (const id in c.actors) if (id !== 'jay') scene.remove(c.actors[id].m);
  for (const q of c.hidden) {
    q.cineHide = false;
    q.m.visible = true;
  }
  me.face = c.actors.jay ? c.actors.jay.face : me.face;
  yaw = me.face + Math.PI;
  camReady = false;
  camera.fov = camera.aspect < 1 ? 76 : 60;
  camera.updateProjectionMatrix();
  $('cine').hidden = true;
  $('hud').hidden = !playing;
  equip();
  if (playing) lock();
  c.done && c.done();
}
function skipScene() {
  if (cine) {
    cine.i = cine.lines.length;
    endScene();
  }
}
function stepScene(dt) {
  const c = cine;
  c.t += dt;
  if (c.t > c.dur) return nextLine();
  const who = c.speaker,
    ids = Object.keys(c.actors);
  for (const q of c.hidden) q.m.visible = false;
  for (const id of ids) {
    const a = c.actors[id],
      talking = a === who,
      g = talking ? c.lines[c.i][2] || 'talk' : 'listen';
    if (!talking && who) {
      a.face += angDiff(Math.atan2(who.pos.x - a.pos.x, who.pos.z - a.pos.z), a.face) * Math.min(1, dt * 5);
    } else {
      const other = c.actors[ids.find(k => k !== id)];
      if (other)
        a.face +=
          angDiff(Math.atan2(other.pos.x - a.pos.x, other.pos.z - a.pos.z), a.face) * Math.min(1, dt * 5);
    }
    a.m.position.copy(a.pos);
    a.m.rotation.set(0, a.face, 0);
    pose(a.m, dt, 0, { gesture: g });
  }
}
function sceneCamera() {
  const c = cine,
    w = c.speaker,
    k = clamp(c.t / c.dur, 0, 1),
    tall = camera.aspect < 1;
  camera.fov = tall ? 62 : 40;
  camera.updateProjectionMatrix();
  if (c.shot === 'wide' || !w) {
    camera.position.set(c.o.x - 0.9 + k * 0.9, c.o.y + 1.75, c.o.z + c.side * (tall ? 6.2 : 4.8 - k * 0.35));
    camera.lookAt(c.o.x + 0.2, c.o.y + 1.05, c.o.z);
    keyLight(c);
    return;
  }
  const dir = w.pos.x > c.o.x ? -1 : 1,
    scale = w.m.scale.y,
    head = 1.58 * scale;
  camera.position.set(
    w.pos.x + dir * (1.75 - k * 0.18),
    c.o.y + head + 0.12,
    w.pos.z + c.side * (tall ? 2.7 : 2.05)
  );
  camera.lookAt(w.pos.x + dir * 0.12, c.o.y + head - (tall ? 0.35 : 0.14), w.pos.z);
  keyLight(c);
}
function keyLight(c) {
  roomLight.position.set(c.o.x - 0.6, c.o.y + 2.6, c.o.z + c.side * 2.4);
  roomLight.intensity = 0.55;
  roomLight.distance = 10;
}

const G_ = places.garage,
  gStage = { x: G_.x + 1, z: G_.z + 6 },
  startSpot = { x: rd(3) + P / 2 - 5, z: rd(3) + RW + 2 };
const OUTFIT = 3,
  GUNSHOP = 5;
const S = () => (mission && mission.type === 'story' ? mission : null);
function mark(p, r = 3.2) {
  setTarget(p, 0xf2d34d, r);
}
const reach = (p, r = 4.5) => Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < r && !me.inside;
function foes(list, group, g = 'rats') {
  return list.map(([x, z], i) => spawnMember(g, x, z, { group, mission: true, bat: i % 3 === 2 }));
}
const STORY = [
  {
    name: 'Welcome Home',
    reward: 200,
    at: startSpot,
    intro: {
      title: 'Chapter 1<small>Cold Start</small>',
      at: startSpot,
      cast: ['jay', 'dex'],
      side: -1,
      lines: [
        ['dex', 'JAY! Five years! You look terrible. I love it.', 'cheer'],
        ['jay', 'Hi, Dex. You said Aunt Rosa was sick.'],
        ['dex', 'She is. Sick of me. Which is basically medical.'],
        ['jay', 'I rode a bus for nineteen hours. Next to a man with a ferret.', 'shrug'],
        ['dex', "Great, so you're used to bad company. Listen. Hypothetically.", 'point'],
        ['jay', 'No.'],
        ['dex', 'Hypothetically, a guy borrows twenty grand to open a hot tub taxi.', 'talk'],
        ['jay', 'A what.'],
        ['dex', 'A taxi. With a hot tub. In winter! It sells itself. It also sinks.', 'shrug'],
        ['dex', "And hypothetically he used Rosa's garage as the deposit.", 'phone'],
        ['jay', 'Get in no car with me. Go away. Where is she?', 'point'],
        ['dex', "At the garage! Take my red coupe. It's mostly paid for. Emotionally.", 'point'],
      ],
    },
    steps: [
      {
        text: 'Get in a <b>car</b>',
        begin: () => mark(starter.dead ? startSpot : { x: starter.x, z: starter.z }, 2.4),
        done: () => !!me.car,
      },
      { text: 'Drive to <b>Pike Garage</b>', begin: () => mark(gStage, 4), done: () => reach(gStage, 6) },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        ['rosa', 'Well, look what the plough dragged in.', 'cross'],
        ['jay', 'Dex told me about the garage.'],
        ['rosa', 'Did he tell you he named the hot tub? He NAMED it, Jay.', 'shrug'],
        [
          'rosa',
          'The money belongs to Big Morty and his Rust Rats. He wants it Friday, or he takes the shop.',
          'cross',
        ],
        ['jay', "Okay. I'll talk to him."],
        [
          'rosa',
          "Dressed like that? He'd charge you for looking at him. Come back when you're ready.",
          'point',
        ],
      ],
    },
  },
  {
    name: 'Dress Code',
    reward: 150,
    at: gStage,
    intro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        ['rosa', 'Rule one of Frost City: nobody negotiates in a bus jacket.', 'cross'],
        ['rosa', "Here's a hundred and fifty. Arctic Outfit. Buy something with dignity.", 'point'],
        ['jay', 'Then what?'],
        ['rosa', 'Then Boom Brothers. They owe me for a transmission. Collect something persuasive.', 'talk'],
        ['jay', 'Is it legal?'],
        ['rosa', 'Sweetheart, this is a garage. Nothing here is legal. The coffee is a crime.', 'shrug'],
      ],
    },
    begin: () => {
      save.money += 150;
      save.bought = {};
      store();
    },
    steps: [
      {
        text: 'Buy a new jacket at <b>Arctic Outfit</b>',
        begin: m => mark(nearestDoor(OUTFIT, G_), 1.4),
        done: () => save.bought && save.bought.jacket,
      },
      { text: 'Walk out of the shop', done: () => !me.inside },
      {
        text: 'Visit <b>Boom Brothers Arms</b>',
        begin: () => mark(nearestDoor(GUNSHOP, me.pos), 1.4),
        done: () => me.inside && me.inside.r.i === GUNSHOP,
        end: () => {
          giveWeapon('pistol', 96);
          giveWeapon('bat');
          save.weapon = 'pistol';
          holdIn(me.m, null);
          store();
          setTimeout(
            () => banner('Pistol and bat', 'Rosa’s tab. Keys 1 to 7 or the Weapon button switch', 3600),
            400
          );
        },
      },
      { text: 'Return to <b>Pike Garage</b>', begin: () => mark(gStage, 4), done: () => reach(gStage, 6) },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'dex'],
      lines: [
        ['dex', 'Look at you! New coat, new gun. You look like a divorced action figure.', 'cheer'],
        ['jay', 'Were you following me?'],
        ['dex', 'I was supervising. From behind a bin. Morty hangs out at the Dead Pump Station.', 'point'],
        ['dex', "Talk to Rosa when you're ready to be brave. Take your time. I take mine.", 'phone'],
      ],
    },
  },
  {
    name: 'Soup Money',
    reward: 600,
    at: gStage,
    intro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        ['rosa', "Morty's at the old pumps on the west side. Talk first.", 'talk'],
        ['jay', 'And if talking fails?'],
        [
          'rosa',
          "It's Morty. Talking fails before you arrive. Eat something, wear armour, don't be a hero.",
          'cross',
        ],
      ],
    },
    steps: [
      {
        text: 'Drive to the <b>Dead Pump Station</b>',
        begin: m => {
          m.stage = { x: places.gas.x + 3, z: places.gas.z + 12 };
          mark(m.stage, 5);
        },
        done: m => reach(m.stage, 8),
        end: m => {
          const t = TURF[0];
          for (const q of (t.members || []).slice()) removeMember(q);
          t.members = null;
          m.scene = {
            at: m.stage,
            cast: ['jay', 'morty'],
            lines: [
              ['morty', 'Who dares walk into my office?', 'point'],
              ['jay', "It's a petrol station."],
              ['morty', "It's a petrol station with VISION. You're the cousin.", 'talk'],
              ['jay', "I need more time on Dex's loan."],
              [
                'morty',
                "Time? I gave that boy time. I gave him my mother's soup recipe as a bonding thing.",
                'cross',
              ],
              ['morty', 'He put it on the internet. With his OWN name on it.', 'cheer'],
              ['jay', "...That's actually really bad."],
              ['morty', 'RATS! Explain to this man how we feel about soup!', 'point'],
            ],
          };
        },
      },
      {
        text: '',
        begin: m =>
          playScene(m.scene, () => {
            const c = m.stage;
            m.enemies = foes(
              [
                [c.x - 14, c.z + 1],
                [c.x + 13, c.z - 1],
                [c.x - 8, c.z + 9],
                [c.x + 9, c.z + 8],
                [c.x + 1, c.z - 9],
              ],
              'soup'
            );
            for (const q of m.enemies) {
              collideBody(q.pos, 0.5);
              q.home = { x: q.pos.x, z: q.pos.z };
              q.angry = true;
            }
            me.pos.set(c.x, 0, c.z + 3);
            me.hp = 100;
            me.inv = 2.5;
            save.guns.pistol = Math.max(save.guns.pistol || 0, 72);
            selectWeapon('pistol');
          }),
        done: () => true,
      },
      {
        text: 'Teach the <b>Rust Rats</b> some manners',
        calm: true,
        done: m => m.enemies.every(q => q.ko),
        count: m => `${m.enemies.filter(q => q.ko).length} of ${m.enemies.length}`,
      },
      {
        text: 'Grab Morty’s <b>cash tin</b>',
        begin: m => mark({ x: m.stage.x - 3, z: m.stage.z }, 1.4),
        done: m => !me.car && reach({ x: m.stage.x - 3, z: m.stage.z }, 2),
        end: () => {
          sfx.cash();
          addHeat(30);
        },
      },
      {
        text: 'Lose the police and return to <b>Rosa</b>',
        begin: () => mark(gStage, 4),
        done: () => !wanted() && reach(gStage, 6),
      },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'rosa', 'dex'],
      lines: [
        ['dex', "Is that his tin? You took his TIN? That's where he keeps his feelings.", 'cheer'],
        ['rosa', "There's four grand in here. And a photo of a ladle.", 'phone'],
        ['jay', 'Does that cover it?'],
        ['rosa', "It covers a fifth. And now he's angry. Angry Morty buys vans.", 'cross'],
        ['dex', "On the bright side, nobody's talking about the hot tub.", 'shrug'],
        ['rosa', 'I am ALWAYS talking about the hot tub.', 'point'],
      ],
    },
  },
  {
    name: 'Special Delivery',
    reward: 1500,
    at: gStage,
    intro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        ['rosa', 'Morty parked three vans at the Overflow Lot. Full of his Friday collection gear.', 'talk'],
        ['jay', 'You want me to slash the tyres?'],
        ['rosa', "I want you to be creative. This was my late husband's. He used it on moles.", 'point'],
        ['jay', 'Rosa, this is a rocket launcher.'],
        ['rosa', 'They were very rude moles.', 'shrug'],
      ],
    },
    begin: () => {
      save.guns.rocket = Math.max(save.guns.rocket || 0, 6);
      save.guns.grenade = Math.max(save.guns.grenade || 0, 6);
      save.guns.pistol = Math.max(save.guns.pistol || 0, 72);
      selectWeapon('rocket');
      me.armor = 100;
    },
    steps: [
      {
        text: 'Go to the <b>Overflow Lot</b>',
        begin: m => {
          const p = places.parking;
          for (const q of gang.filter(q => q.turf === 'parking')) removeMember(q);
          TURF[1].members = null;
          for (const c of cars.filter(
            c => c !== me.car && Math.abs(c.x - p.x) < 22 && Math.abs(c.z - p.z) < 8
          ))
            removeCar(c);
          m.vans = [-11, 0, 11].map(x =>
            spawnCar('van', p.x + x, p.z - 1, (0.1 * x) / 11, { color: '#a5571f' })
          );
          m.enemies = foes(
            [
              [p.x - 6, p.z + 2],
              [p.x + 6, p.z - 2],
              [p.x + 14, p.z + 2],
            ],
            'vans'
          );
          m.stage = { x: p.x - 19, z: p.z + 1 };
          mark(m.stage, 5);
        },
        done: m => reach(m.stage, 12) || m.vans.some(c => c.hp < 100),
        end: m => {
          for (const q of m.enemies) q.angry = true;
          setTarget(null);
          heat = 0;
          lastStars = 0;
          for (const c of cars.filter(c => c.police && c.ai === 'police')) removeCar(c);
        },
      },
      {
        text: 'Destroy the <b>three vans</b>',
        calm: true,
        done: m => m.vans.every(c => c.dead),
        count: m => `${m.vans.filter(c => c.dead).length} of 3`,
        tick: m => {
          if ((save.guns.rocket || 0) + (save.guns.grenade || 0) < 1) {
            save.guns.rocket = 3;
            store();
            banner('', 'Rosa left spare rockets in your pocket', 2200);
          }
        },
        end: () => setTimeout(() => addHeat(70), 0),
      },
      { text: '<b>Lose the police</b>', done: () => !wanted() },
      { text: 'Return to <b>Pike Garage</b>', begin: () => mark(gStage, 4), done: () => reach(gStage, 6) },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'rosa', 'morty'],
      title: '',
      lines: [
        ['morty', 'My vans. MY VANS. One of them had a sofa in it!', 'cheer'],
        ['jay', 'We can call it even.'],
        ['morty', 'Even? We call it even when I say... is that the mole launcher?', 'point'],
        ['rosa', 'Fully reloaded.', 'cross'],
        [
          'morty',
          "...Even is a beautiful word. I've always loved it. This isn't over. It is today. Goodbye.",
          'shrug',
        ],
        ['jay', 'So we keep the garage?'],
        ['rosa', 'We keep the garage. You keep the cousin.', 'talk'],
        ['jay', 'That feels like a punishment.'],
        ['rosa', "It's family. Same thing. Welcome home, Jay.", 'talk'],
      ],
    },
  },
  {
    name: 'Ice Breaker',
    reward: 2500,
    at: gStage,
    intro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        [
          'rosa',
          "Dex hasn't answered his phone in two hours. His phone IS answering, though. From the Ice Rink.",
          'talk',
        ],
        ['jay', "Maybe he's skating?"],
        ['rosa', 'Dex has two left feet and one of them is in a cast. Morty took him.', 'point'],
        ['jay', 'Over soup?'],
        [
          'rosa',
          'Over soup, vans and the ladle photo. Take the Micro SMG. Bring Dex back with every toe he left with.',
          'cross',
        ],
      ],
    },
    begin: () => {
      save.guns.smg = Math.max(save.guns.smg || 0, 200);
      save.guns.pistol = Math.max(save.guns.pistol || 0, 96);
      save.guns.grenade = Math.max(save.guns.grenade || 0, 6);
      save.guns.rocket = Math.max(save.guns.rocket || 0, 3);
      selectWeapon('smg');
      me.armor = 100;
    },
    steps: [
      {
        text: 'Drive to the <b>Ice Rink</b>',
        begin: m => {
          const r = places.rink;
          m.stage = { x: r.x, z: r.z + 19 };
          for (const q of gang.filter(q => Math.hypot(q.pos.x - r.x, q.pos.z - r.z) < 30 && !q.mission))
            removeMember(q);
          mark(m.stage, 5);
        },
        done: m => reach(m.stage, 14),
        end: m => {
          m.scene = {
            at: m.stage,
            cast: ['jay', 'morty'],
            lines: [
              ['morty', 'Jay! You came! I made a banner.', 'cheer'],
              ['jay', "Where's Dex?"],
              ['morty', 'In the penalty box. For crimes against soup.', 'point'],
              ['jay', "There is no penalty box. It's a pond with a fence."],
              [
                'morty',
                "It's an ICE RINK and you will respect the rink. Boys, give him the Welcome To Hockey.",
                'cross',
              ],
            ],
          };
        },
      },
      {
        text: '',
        begin: m =>
          playScene(m.scene, () => {
            const c = m.stage,
              r = places.rink;
            m.enemies = foes(
              [
                [r.x - 13, r.z - 5],
                [r.x + 13, r.z - 4],
                [r.x - 9, r.z + 7],
                [r.x + 10, r.z + 6],
                [r.x + 1, r.z - 9],
                [r.x - 4, r.z + 12],
              ],
              'rink'
            );
            for (const q of m.enemies) {
              collideBody(q.pos, 0.5);
              q.home = { x: q.pos.x, z: q.pos.z };
              q.angry = true;
            }
            me.pos.set(c.x, 0, c.z + 3);
            me.hp = 100;
            me.inv = 2.5;
          }),
        done: () => true,
      },
      {
        text: 'Win the <b>hockey match</b>',
        calm: true,
        done: m => m.enemies.every(q => q.ko),
        count: m => `${m.enemies.filter(q => q.ko).length} of ${m.enemies.length}`,
      },
      {
        text: 'Free <b>Dex</b> from the penalty box',
        begin: m => {
          m.box = { x: places.rink.x + 17, z: places.rink.z - 14 };
          mark(m.box, 1.8);
        },
        done: m => !me.car && reach(m.box, 2.4),
        end: m => {
          m.scene = {
            at: m.box,
            cast: ['jay', 'dex'],
            lines: [
              ['dex', "Jay! I knew you'd come. I told them, my cousin is basically a professional.", 'cheer'],
              ['jay', "I've been unemployed for four months."],
              [
                'dex',
                "Professionally unemployed. Listen, Morty's gone. He took the armoured van and my good scarf.",
                'shrug',
              ],
              ['jay', 'Which way?'],
              [
                'dex',
                "Anywhere with a red light, because he'll ignore it. Go. I'll stay here and be rescued some more.",
                'point',
              ],
            ],
          };
        },
      },
      {
        text: '',
        begin: m =>
          playScene(m.scene, () => {
            const v = spawnCar('van', 0, 0, 0, { ai: 'traffic', color: '#c4631d' });
            let ok = false;
            for (let k = 0; k < 8 && !ok; k++) ok = placeTraffic(v, 34, 80);
            v.hp = 340;
            v.keep = true;
            v.panic = 1e6;
            v.byMe = true;
            v.m.userData.driver.children[0].userData.armored = true;
            m.van = v;
            m.vans = [v];
            mark({ x: v.x, z: v.z }, 3);
          }),
        done: () => true,
      },
      {
        text: "Take down <b>Morty's armoured van</b>",
        calm: true,
        tick: m => {
          const v = m.van;
          if (v && !v.dead && target) {
            target.x = v.x;
            target.z = v.z;
            target.m.position.set(v.x, 0, v.z);
          }
        },
        done: m => m.van.dead,
        end: () => setTimeout(() => addHeat(40), 0),
      },
      { text: '<b>Lose the police</b>', done: () => !wanted() },
      { text: 'Return to <b>Pike Garage</b>', begin: () => mark(gStage, 4), done: () => reach(gStage, 6) },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'rosa', 'morty'],
      lines: [
        ['morty', 'Before anyone shoots: I come in peace. And with a limp.', 'point'],
        ['rosa', 'You look terrible, Morty.', 'cross'],
        ['morty', "Jay blew up my van. It's fine. It was a rental. In a dead man's name.", 'shrug'],
        ['jay', 'Why are you here?'],
        [
          'morty',
          "The Frost Kings bought every debt in this town last night. Mine, yours, Dex's, even the soup tin. By Friday they own Frost City.",
          'talk',
        ],
        ['rosa', 'So we have a common enemy.', 'point'],
        ['morty', 'A truce. I bring the Rats, you bring the rockets.', 'cross'],
        ['jay', "When's Friday?"],
        ['morty', "Tonight. It's been Friday for a while. Stadium.", 'cheer'],
      ],
    },
  },
  {
    name: "Frost Kings' Cup",
    reward: 5000,
    at: gStage,
    intro: {
      at: gStage,
      cast: ['jay', 'rosa'],
      lines: [
        ['rosa', "The Kings hire the stadium every Friday. For sport. It's not sport.", 'talk'],
        ['jay', 'What is it?'],
        ['rosa', "Two hundred men in matching scarves being sad together. Tonight it's an ambush.", 'cross'],
        ['jay', 'Do we have a plan?'],
        ['rosa', 'Morty has the Rats, I have the rockets, you have the face.', 'point'],
        ['jay', 'What is my face for?'],
        ['rosa', 'Distraction.', 'shrug'],
      ],
    },
    begin: () => {
      save.guns.rocket = Math.max(save.guns.rocket || 0, 6);
      save.guns.grenade = Math.max(save.guns.grenade || 0, 8);
      save.guns.smg = Math.max(save.guns.smg || 0, 240);
      save.guns.shotgun = Math.max(save.guns.shotgun || 0, 40);
      save.guns.pistol = Math.max(save.guns.pistol || 0, 120);
      selectWeapon('smg');
      me.armor = 100;
    },
    steps: [
      {
        text: 'Drive to <b>Frostbite Stadium</b>',
        begin: m => {
          const s = places.stadium;
          m.stage = { x: s.x, z: s.z };
          for (const q of gang.filter(q => Math.hypot(q.pos.x - s.x, q.pos.z - s.z) < 32 && !q.mission))
            removeMember(q);
          mark(m.stage, 6);
        },
        done: m => reach(m.stage, 18),
        end: m => {
          m.scene = {
            at: m.stage,
            cast: ['jay', 'duke'],
            lines: [
              [
                'duke',
                "Ah. The cousin. I've been reading your debt all morning. It's very small. Like you.",
                'talk',
              ],
              ['jay', "I'm average height."],
              ['duke', 'In my head you were taller. Boys, bring the good scarves.', 'point'],
              ['jay', 'You wear scarves to a gunfight?'],
              ['duke', "Warm necks, cold hearts. It's on our banner.", 'cheer'],
            ],
          };
        },
      },
      {
        text: '',
        begin: m =>
          playScene(m.scene, () => {
            const s = places.stadium;
            m.enemies = foes(
              [
                [s.x - 15, s.z - 6],
                [s.x + 15, s.z - 5],
                [s.x - 12, s.z + 7],
                [s.x + 13, s.z + 8],
                [s.x, s.z - 9],
                [s.x + 2, s.z + 9],
              ],
              'cup',
              'kings'
            );
            for (const q of m.enemies) {
              collideBody(q.pos, 0.5);
              q.home = { x: q.pos.x, z: q.pos.z };
              q.angry = true;
            }
            me.pos.set(m.stage.x, 0, m.stage.z + 3);
            me.hp = 100;
            me.inv = 2.5;
          }),
        done: () => true,
      },
      {
        text: 'Win the <b>first half</b>',
        calm: true,
        done: m => m.enemies.every(q => q.ko),
        count: m => `${m.enemies.filter(q => q.ko).length} of ${m.enemies.length}`,
      },
      {
        text: 'Win the <b>second half</b>',
        calm: true,
        begin: m => {
          const s = places.stadium,
            w = foes(
              [
                [s.x - 16, s.z + 2],
                [s.x + 16, s.z - 2],
                [s.x - 6, s.z - 9],
                [s.x + 7, s.z + 9],
                [s.x - 14, s.z + 8],
                [s.x + 12, s.z - 8],
                [s.x, s.z + 3],
              ],
              'cup',
              'kings'
            );
          for (const q of w) {
            collideBody(q.pos, 0.5);
            q.home = { x: q.pos.x, z: q.pos.z };
            q.angry = true;
          }
          m.enemies = m.enemies.concat(w);
          banner('Second half', 'The Kings call for backup', 2200);
          if (me.hp < 45) me.hp = 70;
        },
        done: m => m.enemies.every(q => q.ko),
        count: m => `${m.enemies.filter(q => q.ko).length} of ${m.enemies.length}`,
      },
      {
        text: 'Take down <b>Duke Frost</b>',
        calm: true,
        begin: m => {
          const s = places.stadium,
            d = spawnMember('kings', s.x, s.z - 4, {
              group: 'cup',
              mission: true,
              bat: false,
              hp: 300,
              boss: true,
            });
          d.m.scale.setScalar(1.12);
          collideBody(d.pos, 0.5);
          d.home = { x: d.pos.x, z: d.pos.z };
          d.angry = true;
          m.boss = d;
          m.enemies.push(d);
          const g = foes(
            [
              [s.x - 9, s.z - 2],
              [s.x + 9, s.z + 2],
              [s.x + 1, s.z + 9],
            ],
            'cup',
            'kings'
          );
          for (const q of g) {
            q.home = { x: q.pos.x, z: q.pos.z };
            q.angry = true;
          }
          m.enemies = m.enemies.concat(g);
          banner('Duke Frost', 'Final round', 2400);
          me.hp = 100;
          me.armor = Math.max(me.armor, 60);
          save.guns.rocket = Math.max(save.guns.rocket || 0, 3);
        },
        done: m => m.boss.ko,
        count: m => `${m.enemies.filter(q => q.ko).length} of ${m.enemies.length}`,
        end: m => {
          m.scene = {
            at: m.stage,
            cast: ['jay', 'duke'],
            lines: [
              [
                'duke',
                'I surrender. Obviously. I have a very understanding mother and a very bad knee.',
                'shrug',
              ],
              ['jay', 'Where are the debts?'],
              ['duke', "In my briefcase. By the touchline. Please don't read my emails.", 'talk'],
              ['jay', "I wasn't going to."],
              ['duke', "Don't read the drafts folder. It's mostly poems about scarves.", 'cross'],
            ],
          };
        },
      },
      {
        text: '',
        begin: m =>
          playScene(m.scene, () => {
            for (const q of m.enemies) if (!q.ko) hurtActor(q, 999, null, true);
          }),
        done: () => true,
      },
      {
        text: 'Grab the <b>briefcase</b> on the touchline',
        begin: m => {
          const s = places.stadium;
          m.case = { x: s.x + 13, z: s.z + 8 };
          mark(m.case, 1.8);
        },
        done: m => !me.car && reach(m.case, 2.4),
        end: () => {
          sfx.cash();
          addHeat(45);
        },
      },
      { text: '<b>Lose the police</b>', done: () => !wanted() },
      { text: 'Return to <b>Pike Garage</b>', begin: () => mark(gStage, 4), done: () => reach(gStage, 6) },
    ],
    outro: {
      at: gStage,
      cast: ['jay', 'rosa', 'morty'],
      lines: [
        ['morty', 'I want it on record: I carried that stadium. Emotionally.', 'cheer'],
        ['rosa', 'You hid behind a scoreboard.', 'point'],
        ['morty', "Emotionally BEHIND a scoreboard. It's a leadership style.", 'cross'],
        ['jay', 'So what happens to the debts?'],
        ['rosa', "Duke's briefcase had every note in town. I burned them. In the hot tub.", 'talk'],
        ['jay', 'You have a hot tub?'],
        ['rosa', 'I have a hot tub. I will never discuss the hot tub.', 'point'],
        ['morty', '...Can I use the hot tub?', 'shrug'],
        ['rosa', 'No.', 'cross'],
        ['jay', "Frost City's quiet again."],
        ['rosa', 'Until Tuesday. Welcome to the family, Jay. Garage keys are on the hook.', 'talk'],
        ['jay', 'Which hook?'],
        ['rosa', 'The one with the soup stain. Obviously.', 'cheer'],
      ],
    },
  },
];
const storyMarker = marker(0xf2d34d, 1.5, 2.2);
function startStory() {
  if (mission || cine || me.inside) return;
  const n = save.story,
    Q = STORY[n];
  if (!Q) return;
  waypoint = null;
  heat = 0;
  lastStars = 0;
  for (const c of cars.filter(c => c.police && c.ai)) removeCar(c);
  for (const q of gang.filter(q => q.cop)) removeMember(q);
  mission = { type: 'story', name: Q.name, n, Q, step: -1 };
  setTarget(null);
  playScene(Q.intro, () => {
    if (!S()) return;
    Q.begin && Q.begin();
    banner(Q.name, '', 2400);
    advance();
  });
}
function advance() {
  const m = S();
  if (!m) return;
  const old = m.Q.steps[m.step];
  old && old.end && old.end(m);
  m.step++;
  const s = m.Q.steps[m.step];
  if (!s) return finishStory();
  setTarget(null);
  s.begin && s.begin(m);
  sfx.tick();
}
function finishStory() {
  const m = S(),
    Q = m.Q;
  setTarget(null);
  playScene(Q.outro, () => {
    cleanStory(m);
    mission = null;
    save.story = m.n + 1;
    save.money += Q.reward;
    store();
    sfx.cash();
    bigScreen(
      m.n === STORY.length - 1 ? 'The End' : 'Mission passed',
      m.n === STORY.length - 1
        ? `Frost City is yours. ${money(Q.reward)} &middot; ${completion().pct}% complete`
        : `${money(Q.reward)} and a little respect`,
      'good',
      m.n === STORY.length - 1 ? 7000 : 4600
    );
  });
}
function cleanStory(m) {
  for (const q of m.enemies || []) if (gang.includes(q)) removeMember(q);
  for (const c of m.vans || []) if (cars.includes(c) && !c.dead) removeCar(c);
  TURF.forEach(t => {
    if (!t.members) fillTurf(t);
  });
}
function stepStory(dt) {
  const m = S();
  if (!m || m.step < 0) return;
  const s = m.Q.steps[m.step];
  if (!s) return;
  s.tick && s.tick(m);
  if (S() === m && !cine && m.Q.steps[m.step] === s && s.done(m)) advance();
}
function storyText() {
  const m = S();
  if (!m || m.step < 0) return '';
  const s = m.Q.steps[m.step];
  return s ? s.text + (s.count ? ` &middot; ${s.count(m)}` : '') : '';
}
TURF.forEach(fillTurf);
