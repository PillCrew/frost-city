const MS = 1.6,
  mapBase = document.createElement('canvas');
mapBase.width = mapBase.height = SPAN * 2 * MS;
{
  const g = mapBase.getContext('2d');
  g.scale(MS, MS);
  g.translate(SPAN, SPAN);
  g.fillStyle = '#59616d';
  g.fillRect(-SPAN, -SPAN, SPAN * 2, SPAN * 2);
  g.fillStyle = '#262d37';
  for (let i = 0; i < NB; i++)
    for (let j = 0; j < NB; j++) {
      const k = SPECIAL[i + ',' + j],
        x = road(i) + RW,
        z = road(j) + RW;
      const q = districtOf(i, j);
      g.fillStyle =
        k === 'park'
          ? '#31493f'
          : k === 'plaza'
            ? '#3d4653'
            : k === 'lake'
              ? '#2c4257'
              : q === 'woods'
                ? '#27403a'
                : q === 'suburb'
                  ? '#2d3a3c'
                  : q === 'docks'
                    ? '#332e30'
                    : '#262d37';
      g.fillRect(x, z, BLOCK, BLOCK);
    }
  g.fillStyle = '#414a57';
  for (const b of boxes) g.fillRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2);
  g.fillStyle = '#5f87a3';
  g.beginPath();
  g.arc(places.park.x, places.park.z, 8, 0, 7);
  g.fill();
}
let routePts = [];
function route() {
  const goal = target || waypoint;
  if (!goal) {
    routePts = [];
    return;
  }
  const a = nodeAt(me.pos.x, me.pos.z),
    b = nodeAt(goal.x, goal.z),
    pts = [[me.pos.x, me.pos.z]];
  let [i, j] = a;
  pts.push([road(i), road(j)]);
  const gx = (((goal.x + HALF) % P) + P) % P,
    onVert = gx < RW + 1 || gx > P - RW - 1;
  const goX = () => {
      if (i !== b[0]) {
        i = b[0];
        pts.push([road(i), road(j)]);
      }
    },
    goZ = () => {
      if (j !== b[1]) {
        j = b[1];
        pts.push([road(i), road(j)]);
      }
    };
  if (onVert) (goX(), goZ());
  else (goZ(), goX());
  pts.push([goal.x, goal.z]);
  routePts = pts;
}
const blips = () => {
  const l = [];
  for (const t of TURF)
    l.push({ x: t.c.x, z: t.c.z, c: GANGS[save.turf.includes(t.id) ? 'crew' : t.gang].color, r: 7 });
  for (const s of [OUTFIT, GUNSHOP, 1]) {
    const d = nearestDoor(s, me.pos);
    if (d) l.push({ x: d.x, z: d.z, c: '#d9d4c6', t: { 3: 'A', 5: 'B', 1: 'D' }[s] });
  }
  if (!mission && save.story < STORY.length) {
    const p = STORY[save.story].at;
    l.push({ x: p.x, z: p.z, c: '#f2d34d', t: '★', edge: true });
  }
  if (mission && mission.enemies)
    for (const q of mission.enemies) if (!q.ko) l.push({ x: q.pos.x, z: q.pos.z, c: '#e0564a', r: 3.5 });
  if (mission && mission.vans)
    for (const c of mission.vans) if (!c.dead) l.push({ x: c.x, z: c.z, c: '#e0564a', r: 6, edge: true });
  for (const j of JOBS)
    if (!mission)
      l.push({ x: j.x, z: j.z, c: '#' + j.color.toString(16).padStart(6, '0'), t: j.name[0], edge: false });
  l.push(
    { ...places.garage, c: '#66a6e8', t: 'G' },
    { ...places.police, c: '#8fa8d8', t: 'P' },
    { x: places.hospital.x, z: places.hospital.z, c: '#e58b83', t: 'H' }
  );
  for (const c of CASH) if (c.m.visible) l.push({ x: c.x, z: c.z, c: '#8fd6a0', r: 3 });
  for (const c of cars)
    if (c.police && c.ai)
      l.push({ x: c.x, z: c.z, c: wanted() && ((time * 4) | 0) % 2 ? '#4d8dff' : '#e0564a', r: 4 });
  if (mission && mission.rivals) for (const r of mission.rivals) l.push({ x: r.x, z: r.z, c: '#fff', r: 4 });
  if (waypoint) l.push({ ...waypoint, c: '#c48ce8', r: 6, edge: true });
  if (target) l.push({ x: target.x, z: target.z, c: '#f2b33d', r: 6, edge: true });
  return l;
};
const mapC = $('map').getContext('2d');
function drawLine(g, w) {
  if (routePts.length < 2) return;
  g.strokeStyle = target ? '#f2b33d' : '#c48ce8';
  g.lineWidth = w;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  routePts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
  g.stroke();
}
function drawBig() {
  const cv = $('bigmap');
  if (!cv) return;
  const g = cv.getContext('2d'),
    S = cv.width,
    k = S / (SPAN * 2);
  route();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(mapBase, 0, 0, S, S);
  g.setTransform(k, 0, 0, k, S / 2, S / 2);
  drawLine(g, 4);
  g.font = '800 13px "Barlow Condensed",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const b of blips()) {
    g.fillStyle = b.c;
    g.strokeStyle = '#0b0e12';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(b.x, b.z, b.t ? 8 : b.r || 4, 0, 7);
    g.fill();
    g.stroke();
    if (b.t) {
      g.fillStyle = '#10141a';
      g.fillText(b.t, b.x, b.z + 1);
    }
  }
  g.translate(me.pos.x, me.pos.z);
  g.rotate(Math.PI - me.face);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(0, -11);
  g.lineTo(8, 9);
  g.lineTo(0, 4);
  g.lineTo(-8, 9);
  g.closePath();
  g.fill();
  g.stroke();
}

let tab = null,
  resetArmed = false;
const PAGES = [
  ['story', 'Story'],
  ['map', 'Map'],
  ['jobs', 'Jobs'],
  ['wardrobe', 'Wardrobe'],
  ['settings', 'Settings'],
  ['help', 'Controls'],
];
let ngArm = 0,
  ngT = 0;
function buildNav() {
  const n = $('nav');
  n.innerHTML = '';
  const add = (id, label, fn, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (tab === id) b.className = 'on';
    if (cls) b.classList.add(cls);
    b.onclick = fn;
    n.appendChild(b);
    return b;
  };
  const prog = started || save.story > 0 || save.money !== 250 || (save.seen && save.seen.length > 2);
  add('go', started ? 'Resume' : prog ? 'Continue' : 'New game', play, 'pri');
  if (prog && !started) {
    const b = add(
      'new',
      'New game',
      () => {
        if (!ngArm) {
          ngArm = 1;
          b.textContent = 'Erase save? Click again';
          b.classList.add('warn');
          clearTimeout(ngT);
          ngT = setTimeout(() => {
            ngArm = 0;
            buildNav();
          }, 3500);
          return;
        }
        try {
          localStorage.removeItem('frost-city');
        } catch (e) {}
        location.reload();
      },
      'pri'
    );
  }
  n.appendChild(document.createElement('hr'));
  for (const [id, l] of PAGES)
    add(id, l, () => {
      audio();
      sfx.tick();
      open(tab === id ? null : id);
    });
  const st = $('stat');
  st.hidden = !prog;
  if (prog) {
    const q = STORY[save.story];
    st.innerHTML = `Chapter ${Math.min(save.story + 1, STORY.length)} of ${STORY.length}<b>${q ? q.name : 'The story is told'}</b><div><span class="c">${money(save.money + ((mission && mission.earned) || 0))}</span><span class="g">${completion().pct}% complete</span></div>`;
  }
}
const el = (tag, html, cls) => {
  const e = document.createElement(tag);
  if (html != null) e.innerHTML = html;
  if (cls) e.className = cls;
  return e;
};
function open(id) {
  tab = id;
  $('menu').classList.toggle('dress', id === 'wardrobe' && !me.car);
  buildNav();
  const s = $('sheet');
  s.hidden = !id;
  s.innerHTML = '';
  if (!id) return;
  s.appendChild(el('h2', PAGES.find(p => p[0] === id)[1]));
  const line = (title, sub, right) => {
    const d = el('div', `<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>`, 'line');
    if (right) d.appendChild(right);
    s.appendChild(d);
    return d;
  };
  if (id === 'story') {
    STORY.forEach((q, i) => {
      const st =
        i < save.story ? 'Passed' : i === save.story ? (S() ? 'In progress' : 'Available') : 'Locked';
      let b = null;
      if (i === save.story && !mission) {
        b = el('button', 'Set route');
        b.onclick = () => {
          waypoint = { x: q.at.x, z: q.at.z };
          route();
          open('map');
        };
      } else b = el('div', st);
      line(
        `${i + 1}. ${i <= save.story ? q.name : '???'}`,
        i === save.story ? 'Follow the yellow star on the map' : '',
        b
      );
    });
    {
      const k = completion();
      line(
        'Completion',
        k.parts.map(p => `${p[0]} ${Math.min(p[1], p[2])}/${p[2]}`).join(' &middot; '),
        el('div', `<b style="font-size:1.6em">${k.pct}%</b>`)
      );
    }
    line(
      'Turf',
      `${save.turf.length} of ${TURF.length} blocks belong to the Pike Crew. Knock out a gang block to take it`
    );
    if (mission) {
      const b = el('button', 'Abandon');
      b.onclick = () => {
        endMission(false);
        open('story');
      };
      line('Active: ' + mission.name, '', b);
    } else {
      const b = el('button', resetArmed ? 'Click again to confirm' : 'Restart story');
      b.onclick = () => {
        if (!resetArmed) {
          resetArmed = true;
        } else {
          resetArmed = false;
          save.story = 0;
          store();
        }
        open('story');
      };
      line('Start over', 'Keeps your money and weapons', b);
    }
  }
  if (id === 'map') {
    const c = el('canvas');
    c.id = 'bigmap';
    c.width = c.height = 800;
    c.setAttribute('aria-label', 'City map. Click to set a waypoint.');
    s.appendChild(c);
    c.addEventListener('pointerdown', e => {
      const r = c.getBoundingClientRect(),
        side = Math.min(r.width, r.height),
        x = ((e.clientX - r.left - (r.width - side) / 2) / side - 0.5) * SPAN * 2,
        z = ((e.clientY - r.top - (r.height - side) / 2) / side - 0.5) * SPAN * 2;
      waypoint =
        waypoint && Math.hypot(waypoint.x - x, waypoint.z - z) < 14
          ? null
          : { x: clamp(x, -HALF, HALF), z: clamp(z, -HALF, HALF) };
      drawBig();
    });
    s.appendChild(
      el(
        'p',
        'Click the map to set a route. Yellow C: courier. Green C: cab. Red I: ice circuit. Star: story. A: clothes. B: guns. D: diner. G: garage. P: police. H: hospital.',
        'note'
      )
    );
    drawBig();
  }
  if (id === 'jobs') {
    for (const j of JOBS) {
      const b = el('button', 'Set route');
      b.onclick = () => {
        waypoint = { x: j.x, z: j.z };
        route();
        open('map');
      };
      line(j.name, `${j.desc} Completed: ${save.done[j.type] || 0}`, b);
    }
    line('Hidden stashes', `${save.cash.length} of ${CASH.length} found, $200 each`);
    line('Pike Garage', 'Drive in to repair, respray and lose the police for $150');
    if (mission) {
      const b = el('button', 'Abandon');
      b.onclick = () => {
        endMission(false);
        open('jobs');
      };
      line('Active: ' + mission.name, '', b);
    }
  }
  if (id === 'wardrobe') {
    const row = (title, list, k, label) => {
      const p = el('div', null, 'picks');
      for (const v of list) {
        const b = el('button', label ? label(v) : `<span class="sw" style="background:${v}"></span>`);
        if (!label) b.setAttribute('aria-label', title + ' ' + v);
        if (save[k] === v) b.className = 'on';
        b.onclick = () => {
          save[k] = v;
          store();
          dressMe();
          me.m.visible = !me.car;
          open('wardrobe');
        };
        p.appendChild(b);
      }
      line(title, '', p);
    };
    row('Skin', SKINS, 'skin');
    row('Hair', HAIRS, 'hair');
    row('Jacket', JACKETS, 'jacket');
    row('Trousers', PANTS, 'pants');
    row('Headwear', ['none', 'beanie', 'cap', 'hood'], 'hat', v => v);
  }
  if (id === 'settings') {
    const mk = (label, fn) => {
      const b = el('button', label);
      b.onclick = () => {
        fn();
        store();
        open('settings');
      };
      return b;
    };
    line(
      'Sound',
      '',
      mk(save.sound ? 'On' : 'Off', () => {
        save.sound = !save.sound;
        audio();
      })
    );
    if (post.ok)
      line(
        'Graphics',
        'Cinematic lens, ambient occlusion, bloom',
        mk(['Basic', 'Medium', 'High'][post.q], () => {
          post.setQuality((post.q + 1) % 3);
          save.gfx = post.q;
        })
      );
  }
  if (id === 'help') {
    const rows = touchDev
      ? [
          ['Move and steer', 'Left stick'],
          ['Look around', 'Swipe the screen'],
          ['Fire or throw', 'Hold the yellow button, drag to aim'],
          ['Aim and zoom in', 'Zoom button above the fire button'],
          ['Weapon wheel', 'Tap the weapon box'],
          ['Cars and doors', 'Use button; Gas, Brake, Drift, Exit'],
          ['Cutscenes', 'Tap for next line, or Skip'],
        ]
      : [
          ['Move and drive', 'W A S D or arrows'],
          ['Look', 'Mouse'],
          ['Run', 'Shift'],
          ['Jump / handbrake', 'Space'],
          ['Enter cars, shops, start missions', 'E'],
          ['Fire or throw', 'Left mouse or G'],
          ['Aim and zoom in', 'Hold right mouse (fire with left at the same time), or Z; wheel changes zoom'],
          ['Camera distance', 'Mouse wheel in a car, + and -'],
          ['Weapon wheel', 'Tab'],
          ['Change weapon', '1 to 8, Q or mouse wheel'],
          ['Dance', 'B'],
          ['Horn', 'H'],
          ['Map', 'M'],
          ['Cutscenes', 'Click or Space for next line, Esc to skip'],
          ['Menu', 'Esc or P'],
        ];
    for (const [a, b] of rows) line(a, '', el('div', b));
  }
}
function pause(page = null) {
  if (!playing) return;
  playing = false;
  closeWheel();
  $('cine').hidden = true;
  $('screen').hidden = true;
  $('app').classList.remove('grey');
  charge = -1;
  me.trigger = false;
  closeShop();
  drags.clear();
  endStick();
  for (const k in keys) keys[k] = false;
  for (const k in hold) hold[k] = false;
  if (locked()) document.exitPointerLock();
  $('menu').hidden = false;
  $('hud').hidden = true;
  open(page);
  if (!page) {
    tab = null;
    buildNav();
  }
}
function play() {
  audio();
  menuFade = false;
  $('fade').classList.remove('on');
  const first = !started;
  if (first) {
    started = true;
    yaw = me.face + Math.PI;
    camReady = false;
    equip();
  }
  playing = true;
  tab = null;
  camera.clearViewOffset();
  camReady = false;
  $('menu').hidden = true;
  $('hud').hidden = !!cine;
  $('cine').hidden = !cine;
  $('touch').hidden = !touchDev;
  route();
  document.activeElement && document.activeElement.blur();
  if (first) {
    if (save.story === 0) startStory();
    else banner('Frost City', 'Welcome back', 2600);
  }
  if (!cine) lock();
}

const cv = renderer.domElement,
  locked = () => document.pointerLockElement === cv;
let wasLocked = false,
  camReady = false;
function unlock() {
  if (locked()) {
    wasLocked = false;
    document.exitPointerLock();
  }
}
function lock() {
  if (touchDev || !cv.requestPointerLock) return;
  try {
    const r = cv.requestPointerLock();
    r && r.catch && r.catch(() => {});
  } catch (e) {}
}
function turn(dx, dy, s) {
  s *= 1 - adsK * (0.3 + adsLvl * 0.3);
  yaw -= dx * s;
  pitch = clamp(pitch + dy * s * 0.8, -0.4, 0.9);
  camFree = 1.6;
}
addEventListener('keydown', e => {
  if (playing && cine) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') skipScene();
    else if (/Space|Enter|KeyE/.test(e.code)) nextLine();
    return;
  }
  if (playing && shopOpen) {
    if (e.code === 'Escape' || e.code === 'KeyE') closeShop();
    return;
  }
  if (playing && wheelOpen) {
    e.preventDefault();
    if (/Escape|Tab/.test(e.code)) closeWheel();
    else if (/^Digit[1-8]$/.test(e.code)) {
      selectWeapon(WKEYS[+e.code[5] - 1]);
      closeWheel();
    }
    return;
  }
  if (playing && e.code === 'Tab') {
    e.preventDefault();
    return openWheel();
  }
  if (playing && e.code === 'KeyB') me.emote = 6;
  if (playing && /^Digit[1-8]$/.test(e.code)) selectWeapon(WKEYS[+e.code[5] - 1]);
  if (playing && e.code === 'KeyQ') cycleWeapon(-1);
  if (playing && !e.repeat && e.code === 'KeyZ' && !me.car) ads = !ads;
  if (playing && /^(Equal|NumpadAdd)$/.test(e.code)) camZoom = clamp(camZoom * 0.9, 0.5, 1.7);
  if (playing && /^(Minus|NumpadSubtract)$/.test(e.code)) camZoom = clamp(camZoom * 1.1, 0.5, 1.7);
  if (playing && /Space|Arrow/.test(e.code)) e.preventDefault();
  if (!keys[e.code] && playing) {
    if (e.code === 'Space' && !me.car) jumpQ = true;
    if (e.code === 'KeyG') startCharge();
    if (e.code === 'KeyE' || e.code === 'KeyF') use();
    if (e.code === 'KeyH' && me.car) sfx.horn();
    if (e.code === 'KeyM') return pause('map');
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
    if (playing) pause();
    else if (started) play();
    return;
  }
  keys[e.code] = true;
});
addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code === 'KeyG') release();
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  charge = -1;
  ads = false;
});
const drags = new Map();
cv.addEventListener('pointerdown', e => {
  if (playing && cine) return nextLine();
  if (!playing || shopOpen) return;
  const mouse = e.pointerType === 'mouse';
  if (mouse && locked()) return;
  drags.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, mouse });
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId);
  if (!d || locked()) return;
  turn(e.clientX - d.x, e.clientY - d.y, d.mouse ? 0.006 : 0.0075);
  d.x = e.clientX;
  d.y = e.clientY;
});
const endDrag = e => {
  drags.delete(e.pointerId);
};
let lastPT = 'mouse';
cv.addEventListener(
  'pointerdown',
  e => {
    lastPT = e.pointerType;
  },
  true
);
cv.addEventListener('mousedown', e => {
  if (lastPT !== 'mouse' || !playing || cine || shopOpen) return;
  if (e.button === 0) startCharge();
  if (e.button === 2) ads = true;
  if (!locked()) lock();
});
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
document.addEventListener('mousemove', e => {
  if (locked() && playing) turn(e.movementX, e.movementY, 0.0023);
});
document.addEventListener('mouseup', e => {
  if (e.button === 2) ads = false;
  if (e.button === 0) release();
});
document.addEventListener('pointerlockchange', () => {
  if (locked()) wasLocked = true;
  else if (wasLocked) {
    wasLocked = false;
    if (playing && !cine && !shopOpen && !wheelOpen) pause();
  }
});
addEventListener(
  'wheel',
  e => {
    if (!playing || cine || shopOpen) return;
    if (me.car) camZoom = clamp(camZoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.5, 1.7);
    else if (ads) adsLvl = clamp(adsLvl + (e.deltaY < 0 ? 0.15 : -0.15), 0, 1);
    else cycleWeapon(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true }
);
$('cine').addEventListener('pointerdown', e => {
  if (e.target.id !== 'skip') nextLine();
});
$('skip').addEventListener('click', skipScene);
$('wpn').addEventListener('click', openWheel);
$('wheel').addEventListener('click', e => {
  if (e.target.id === 'wheel' || e.target.className === 'ring') closeWheel();
});
cv.addEventListener('contextmenu', e => e.preventDefault());
const st = $('stick'),
  kn = $('knob');
let sid = null;
function moveStick(e) {
  const r = st.getBoundingClientRect();
  let x = (e.clientX - r.left - r.width / 2) / 48,
    y = (e.clientY - r.top - r.height / 2) / 48;
  const l = Math.hypot(x, y);
  if (l > 1) ((x /= l), (y /= l));
  stick.x = x;
  stick.y = y;
  kn.style.transform = `translate(${x * 40}px,${y * 40}px)`;
}
function endStick(e) {
  if (e && e.pointerId !== sid) return;
  sid = null;
  stick.x = stick.y = 0;
  kn.style.transform = '';
}
st.addEventListener('pointerdown', e => {
  e.preventDefault();
  sid = e.pointerId;
  try {
    st.setPointerCapture(sid);
  } catch (_) {}
  moveStick(e);
});
st.addEventListener('pointermove', e => {
  if (e.pointerId === sid) moveStick(e);
});
st.addEventListener('pointerup', endStick);
st.addEventListener('pointercancel', endStick);
for (const id of ['A', 'B', 'C', 'D']) {
  const b = $('t' + id);
  let tp = null;
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    tp = { id: e.pointerId, x: e.clientX, y: e.clientY, car: !!me.car };
    try {
      b.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (me.car) {
      if (id === 'D') use();
      else hold[id] = true;
    } else {
      if (id === 'A') startCharge();
      if (id === 'B') jumpQ = true;
      if (id === 'C') use();
      if (id === 'D') openWheel();
    }
  });
  b.addEventListener('pointermove', e => {
    if (tp && e.pointerId === tp.id && id === 'A' && !tp.car) {
      turn(e.clientX - tp.x, e.clientY - tp.y, 0.0065);
      tp.x = e.clientX;
      tp.y = e.clientY;
    }
  });
  const up = e => {
    if (!tp || e.pointerId !== tp.id) return;
    hold[id] = false;
    if (id === 'A' && !tp.car) release();
    tp = null;
  };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
}
$('tPause').addEventListener('click', () => pause());
$('tZ').addEventListener('pointerdown', e => {
  e.preventDefault();
  ads = !ads;
  $('tZ').classList.toggle('on', ads);
});
$('mapbox').style.pointerEvents = 'auto';
$('mapbox').addEventListener('click', () => pause('map'));

const camPos = V(),
  camAt = V();
function dressCamera() {
  const W = innerWidth,
    H = innerHeight,
    side = $('side').getBoundingClientRect(),
    sh = $('sheet').getBoundingClientRect(),
    tall = W <= 640;
  const x0 = tall ? 0 : side.right,
    x1 = tall ? W : sh.left,
    y0 = tall ? side.bottom : 0,
    y1 = tall ? sh.top : H,
    gw = Math.max(80, x1 - x0),
    gh = Math.max(80, y1 - y0),
    px = Math.min(gh * 0.82, gw * 2.2),
    dist = (2.05 * H) / (2 * Math.tan((20 * Math.PI) / 180) * px);
  let a = me.face;
  for (let k = 0; k < 8; k++) {
    const t = me.face + (k * Math.PI) / 4;
    let clear = true;
    for (let s = 0.5; s <= dist + 0.3; s += 0.35)
      if (inBox(me.pos.x + Math.sin(t) * s, me.pos.y + 1.2, me.pos.z + Math.cos(t) * s, 0.4)) {
        clear = false;
        break;
      }
    if (clear) {
      a = t;
      break;
    }
  }
  me.m.visible = true;
  me.m.position.copy(me.pos);
  me.m.rotation.set(0, a - 0.22, 0);
  pose(me.m, 0, 0);
  camera.fov = 40;
  camera.setViewOffset(W, H, W / 2 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2, W, H);
  camera.position.set(me.pos.x + Math.sin(a) * dist, me.pos.y + 1.3, me.pos.z + Math.cos(a) * dist);
  camera.lookAt(me.pos.x, me.pos.y + 0.94, me.pos.z);
}
let menuFade = false;
function updateCamera(dt) {
  if (cine && playing) {
    renderer.toneMappingExposure = ATM.exp * 1.2;
    post.dof = 2;
    post.focus = cine.speaker ? camera.position.distanceTo(cine.speaker.pos || camera.position) || 5 : 5;
    return sceneCamera();
  }
  renderer.toneMappingExposure = me.inside
    ? 1
    : ATM.exp * (!playing && tab === 'wardrobe' && !me.car ? 1.35 : 1);
  if (!playing && tab === 'wardrobe' && !me.car) return dressCamera();
  if (camera.view && camera.view.enabled) {
    camera.clearViewOffset();
    camReady = false;
  }
  if (camera.fov === 40 || camera.fov === 62) {
    camera.fov = camera.aspect < 1 ? 76 : 60;
    camera.updateProjectionMatrix();
  }
  if (!started) {
    const T = skyU.t.value,
      SH = 13,
      k = Math.floor(T / SH) % 4,
      ph = (T % SH) / SH,
      cx = places.plaza.x,
      cz = places.plaza.z,
      cut = ph > 0.955 || (ph < 0.03 && T > SH);
    if (cut !== menuFade) {
      menuFade = cut;
      $('fade').classList.toggle('on', cut);
    }
    if (k === 0) {
      const a = T * 0.035 + 2.2;
      camera.position.set(cx + Math.sin(a) * 21, 7.5, cz + Math.cos(a) * 21);
      camera.lookAt(cx, 5, cz);
    } else if (k === 1) {
      const a = 0.8 - T * 0.03;
      camera.position.set(cx + Math.sin(a) * 19, 15, cz + Math.cos(a) * 19);
      camera.lookAt(cx, 2, cz);
    } else if (k === 2) {
      const z = cz - 52 + ph * 104;
      camera.position.set(cx + 31 + Math.sin(T * 0.4) * 1.1, 5.2, z);
      camera.lookAt(cx + 31, 3.4, z + 24);
    } else {
      const x = cx + 52 - ph * 104;
      camera.position.set(x, 2.6, cz + 31 + Math.sin(T * 0.5) * 0.8);
      camera.lookAt(x - 24, 2.4, cz + 31);
    }
    if (camera.aspect > 1) {
      const r = V(1, 0, 0).applyQuaternion(camera.quaternion);
      camera.position.addScaledVector(r, -5);
    }
    return;
  }
  const c = me.car;
  camFree -= dt;
  let focus, dist, d;
  const adsWant = ads && !c && !me.inside && playing && !cine && !wheelOpen && !shopOpen;
  if (c) ads = false;
  adsK += ((adsWant ? 1 : 0) - adsK) * Math.min(1, dt * 10);
  if (adsK < 0.003) adsK = 0;
  if (c) {
    const sp = Math.hypot(c.vx, c.vz);
    if (camFree <= 0 && sp > 1.5) {
      const back = c.vf < -3 ? c.h : c.h + Math.PI;
      yaw += angDiff(back, yaw) * Math.min(1, dt * 3.2);
      pitch += (0.2 - pitch) * Math.min(1, dt * 2);
    }
    d = aimDir();
    focus = V(c.x, c.spec.cab[4] + 0.55, c.z);
    dist = (7.4 + c.spec.L * 0.2 + sp * 0.07) * camZoom;
  } else {
    d = aimDir();
    d.y += recoil;
    d.normalize();
    const r = V(Math.cos(yaw), 0, -Math.sin(yaw));
    focus = me.pos
      .clone()
      .add(V(0, 1.78 + adsK * 0.1, 0))
      .addScaledVector(r, (camera.aspect < 1 ? 0.45 : 0.75) + adsK * 0.32);
    dist = (charge >= 0 || me.aimT > 0 ? 2.9 : me.inside ? 3.4 : 4.3) * camZoom * (1 - adsK * 0.3);
  }
  let want = dist;
  for (let s = 0.6; s <= dist; s += 0.35) {
    const p = focus.clone().addScaledVector(d, -s);
    if (inBox(p.x, p.y, p.z, p.y < 5 ? 1.15 : 0.35)) {
      want = Math.max(1.1, s - 0.45);
      break;
    }
  }
  const goal = focus.clone().addScaledVector(d, -want);
  goal.y = Math.max(goal.y, 0.45);
  if (!camReady || camPos.distanceTo(goal) > 30) {
    camPos.copy(goal);
    camReady = true;
  } else camPos.lerp(goal, 1 - Math.exp(-(c ? 14 : 22) * dt));
  if (me.inside) {
    const r_ = me.inside.r;
    camPos.x = clamp(camPos.x, r_.x - ROOM.w / 2 + 0.3, r_.x + ROOM.w / 2 - 0.3);
    camPos.z = clamp(camPos.z, r_.z - ROOM.d / 2 + 0.3, r_.z + ROOM.d / 2 - 0.3);
    camPos.y = Math.min(camPos.y, ROOM.h - 0.35);
  }
  camera.position.copy(camPos);
  let roll = 0;
  if (shake > 0) {
    shake -= dt;
    const A = Math.min(1, shake),
      a = A * A * 0.34,
      tt = time * 58;
    camera.position.x += Math.sin(tt) * a;
    camera.position.y += Math.cos(tt * 1.3) * a * 0.8;
    camera.position.z += Math.sin(tt * 0.7) * a * 0.5;
    roll = Math.sin(tt * 0.9) * A * A * 0.03;
  }
  camera.lookAt(camAt.copy(camera.position).add(d));
  if (roll) camera.rotateZ(roll);
  {
    let fd = want;
    if (adsK > 0.02) {
      let s = 2;
      for (; s < 90; s += 1.5) {
        const p = camera.position.clone().addScaledVector(d, s);
        if (inBox(p.x, p.y, p.z) || p.y < 0.05) break;
      }
      fd = lerp(want, s, adsK);
    }
    post.focus += (fd - post.focus) * Math.min(1, dt * (adsK > 0.02 ? 5 : 8));
    post.dof = (me.inside ? 0.5 : 1) + adsK * 1.5;
  }
  const fov =
    (camera.aspect < 1 ? 76 : 60) +
    (c ? Math.min(12, Math.hypot(c.vx, c.vz) * 0.35) : 0) -
    adsK * (17 + adsLvl * 21);
  if (Math.abs(fov - camera.fov) > 0.05) {
    camera.fov += (fov - camera.fov) * (1 - Math.exp(-8 * dt));
    camera.updateProjectionMatrix();
  }
}

let bigT;
function banner(t, sub = '', ms = 2000) {
  const e = $('big');
  e.innerHTML = t + (sub ? `<small>${sub}</small>` : '');
  if (!t) e.innerHTML = `<small style="font-size:.45em">${sub}</small>`;
  e.classList.add('show');
  clearTimeout(bigT);
  bigT = setTimeout(() => e.classList.remove('show'), ms);
}
let mapT = 0,
  routeT = 0,
  lastHud = '';
const set = (id, v, k = 'textContent') => {
  const e = $(id);
  if (e['_' + k] !== v) e[k] = e['_' + k] = v;
};
const clockS = t => `${(t / 60) | 0}:${String((Math.max(0, t) % 60) | 0).padStart(2, '0')}`;
const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TICON = {
  Jump: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  Enter: SVG('<path d="M10 4h9v16h-9M3 12h11M10 8l4 4-4 4"/>'),
  Exit: SVG('<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>'),
  Drive: SVG(
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3 11h7M14 11h7M12 14v7"/>'
  ),
  Use: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>'),
  Start: SVG('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.700 19.4l1.2-6L3.400 9.300l6-.7z"/>'),
  Gas: SVG('<path d="M12 4l7 8h-4v8H9v-8H5z"/>'),
  Brake: SVG('<path d="M12 20l-7-8h4V4h6v8h4z"/>'),
  Drift: SVG('<path d="M5 19c9 0 2-14 14-14M15 3l4 2-3 4"/>'),
  Swing: SVG('<path d="M4 20l7-7M11 13l8-9 1 5-7 6z"/>'),
  Punch: SVG('<path d="M6 12V8a2 2 0 014 0 2 2 0 014 0 2 2 0 014 0v6c0 4-3 6-6 6s-6-2-6-5z"/>'),
  Fire: SVG('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
  Throw: SVG('<circle cx="16" cy="8" r="4"/><path d="M3 21c1-7 4-10 8-11"/>'),
};
function hud(dt) {
  hint -= dt;
  const a = action(),
    c = me.car,
    w = wanted();
  set('money', money(save.money + ((mission && mission.earned) || 0)));
  set('stars', [0, 1, 2, 3, 4].map(i => (i < w ? '<b>★</b>' : '★')).join(''), 'innerHTML');
  $('stars').classList.toggle('hot', w > 0 && calm < 6);
  set('clockT', me.boost > 0 ? 'Caffeinated' : '');
  set('wxT', ATM.label);
  const k = weapon();
  set('wicon', icon(k), 'src');
  set('wname', WEAPONS[k].name);
  set('wammo', WEAPONS[k].ammo ? String(save.guns[k] || 0) : '∞');
  $('wpn').hidden = !!c || !!me.inside;
  $('mapbox').hidden = !!me.inside;
  const pr = hint > 0 ? hintText : a && !a.quiet ? (touchDev ? a.label : `<kbd>E</kbd>${a.label}`) : '';
  $('prompt').hidden = !pr;
  set('prompt', pr, 'innerHTML');
  let o = '';
  const m = mission;
  if (m) {
    if (m.type === 'race')
      o = m.go
        ? `<b>${clockS(m.t)}</b> checkpoint ${m.i + 1} of ${m.path.length}, position ${1 + m.rivals.filter(r => r.racer.i > m.i).length} of 4`
        : 'Get ready';
    else if (m.type === 'courier')
      o = `Deliver parcel <b>${m.n + 1} of ${m.total}</b> &middot; ${clockS(m.t)}`;
    else if (m.type === 'taxi')
      o = `${m.stage === 'pick' ? 'Stop next to the <b>passenger</b>' : 'Drive to the <b>destination</b>'} &middot; ${clockS(m.t)}`;
    if (!c && m.type !== 'race' && m.type !== 'story') o = 'Get back in a car &middot; ' + clockS(m.t);
    if (m.type === 'story') o = storyText();
  }
  set('obj', o, 'innerHTML');
  $('speed').hidden = !c;
  if (c) {
    drawGauge();
    set('carName', c.police ? 'Police Cruiser' : c.taxi ? 'City Cab' : c.spec.name);
  }
  $('cross').hidden = !!c || !!me.inside;
  $('cross').classList.toggle('ads', adsK > 0.5);
  {
    const z = $('tZ');
    z.hidden = !touchDev || !!c || !!me.inside || !WEAPONS[k].ammo || k === 'grenade';
    if (!ads) z.classList.remove('on');
    if (z._i !== 1) {
      z._i = 1;
      z.innerHTML =
        SVG('<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5M11 8v6M8 11h6"/>') + '<span>Zoom</span>';
    }
  }
  if (!c) {
    const l = (charge >= 0 || me.aimT > 0 || (WEAPONS[k].ammo && k !== 'grenade')) && !!findAim().t;
    $('cross').classList.toggle('lock', l);
  }
  if (touchDev) {
    const lb = c
      ? ['Gas', 'Brake', 'Drift', 'Exit']
      : [
          me.inside
            ? ''
            : k === 'snow' || k === 'grenade'
              ? 'Throw'
              : k === 'bat'
                ? 'Swing'
                : k === 'fist'
                  ? 'Punch'
                  : 'Fire',
          'Jump',
          a
            ? a.label.startsWith('Take') || a.label.startsWith('Drive')
              ? 'Drive'
              : a.label.startsWith('Enter')
                ? 'Enter'
                : a.label.startsWith('Start')
                  ? 'Start'
                  : a.label.startsWith('Leave')
                    ? 'Exit'
                    : 'Use'
            : '',
          '',
        ];
    if (c && a && a.label.startsWith('Start')) lb[3] = 'Start';
    ['A', 'B', 'C', 'D'].forEach((id, i) => {
      set('t' + id, lb[i] ? (TICON[lb[i]] || '') + `<span>${lb[i]}</span>` : '', 'innerHTML');
      $('t' + id).hidden = !lb[i];
    });
  }
  stepArea();
  routeT -= dt;
  if (routeT <= 0) {
    routeT = 0.6;
    if (waypoint && Math.hypot(me.pos.x - waypoint.x, me.pos.z - waypoint.z) < 8) waypoint = null;
    route();
  }
  mapT -= dt;
  if (mapT <= 0) {
    mapT = 0.05;
    drawRadar();
  }
}

const beamM = new T.MeshBasicMaterial({
    fog: false,
    map: puffTex,
    color: 0xfff0cc,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: T.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  }),
  beam = new T.Mesh(new T.PlaneGeometry(6.5, 15).rotateX(-Math.PI / 2), beamM);
scene.add(beam);
let last = performance.now(),
  acc = 0,
  skidT = 0,
  exhaustT = 0;
function gait(a, dt) {
  if (!a.prev) {
    a.prev = { x: a.pos.x, z: a.pos.z };
    a.av = 0;
  }
  if (dt > 0) {
    let v = Math.hypot(a.pos.x - a.prev.x, a.pos.z - a.prev.z) / dt;
    if (v > 30) v = 0;
    a.av += (v - a.av) * Math.min(1, dt * 9);
    a.prev.x = a.pos.x;
    a.prev.z = a.pos.z;
  }
  return a.av < 0.12 ? 0 : a.av;
}
function tip(a, dt) {
  const t0 = a.tilt || 0;
  a.hitT = Math.max(0, (a.hitT || 0) - dt);
  a.jolt = Math.max(0, (a.jolt || 0) - dt * 2.4);
  if (a.down > 0 && !t0 && !a.fd) {
    const dot = a.vel.x * Math.sin(a.face) + a.vel.z * Math.cos(a.face);
    a.fd = dot > 1.2 ? 1 : dot < -1.2 ? -1 : Math.random() < 0.5 ? 1 : -1;
    a.landed = 0;
  }
  a.tilt = clamp(t0 + (a.down > 0 ? dt * 3.6 : -dt * 1.15), 0, 1);
  const hk = smooth(0, 1, a.hitT / 0.45),
    hd = a.hitDir,
    hit =
      hk > 0 && hd
        ? {
            k: hk,
            x: hd.x * Math.cos(a.face) - hd.z * Math.sin(a.face),
            z: hd.x * Math.sin(a.face) + hd.z * Math.cos(a.face),
          }
        : null;
  if (a.tilt <= 0) {
    a.fd = 0;
    a.lieT = 0;
    a.m.rotation.x = 0;
    return { fall: 0, rise: 0, fd: 0, hit, jolt: 0 };
  }
  const lying = a.down > 0 && a.tilt >= 1,
    e = a.down > 0 ? 1 - (1 - a.tilt) ** 2 : smooth(0, 1, a.tilt);
  if (lying) {
    a.lieT = (a.lieT || 0) + dt;
    if (!a.landed) {
      a.landed = 1;
      const p = a.pos;
      for (let i = 0; i < 5; i++)
        particle(
          V(p.x + rnd(-0.5, 0.5), p.y + 0.2, p.z + rnd(-0.5, 0.5)),
          V(rnd(-1, 1), rnd(0.5, 1.4), rnd(-1, 1)),
          0.3,
          0.5,
          6,
          0xeef3f8,
          0.6,
          1.2
        );
    }
  } else a.lieT = 0;
  a.m.rotation.x = a.fd * 1.5 * e;
  a.m.position.y +=
    0.2 * e +
    (lying
      ? Math.max(0, Math.sin(a.lieT * 15)) * Math.exp(-a.lieT * 8) * 0.06 +
        Math.sin(clamp(a.jolt / 0.45, 0, 1) * Math.PI) * 0.12 * (a.jolt > 0)
      : 0);
  return {
    fall: a.down > 0 && a.tilt < 1 ? a.tilt : 0,
    rise: a.down <= 0 ? 1 - a.tilt : 0,
    fd: a.fd,
    hit,
    jolt: a.jolt,
  };
}
function visuals(dt) {
  skyU.t.value += dt;
  for (const a of ['x', 'z']) {
    const s = signal(a),
      on = { r: 0xff3326, y: 0xffb224, g: 0x39e07a };
    for (const c of ['r', 'y', 'g']) lightMats[a + c].color.set(s === c ? on[c] : 0x16181b);
  }
  const blink = ((performance.now() / 180) | 0) % 2;
  sirenR.color.set(blink && wanted() ? 0xff3020 : 0x6a1410);
  sirenB.color.set(!blink && wanted() ? 0x3a7bff : 0x12285f);
  for (const c of cars) {
    if (c.dead) {
      c.m.position.set(c.x, c.lift || 0, c.z);
      c.m.rotation.y = c.h;
      c.m.visible = true;
      continue;
    }
    const u = c.m.userData,
      d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z);
    c.m.visible = d < (touchDev ? 130 : 200);
    if (!c.m.visible) continue;
    c.m.position.set(c.x, c.lift || 0, c.z);
    c.m.rotation.y = c.h;
    c.spin += (c.vf * dt) / c.spec.wr;
    u.wheels.forEach(w => (w.rotation.x = c.spin));
    u.steer.forEach(s => (s.rotation.y = -c.steer * 0.45));
    const lat = clamp(c.steer * c.vf * 0.004, -0.05, 0.05);
    {
      const dch = u.driver.children[0];
      if (dch && u.driver.visible && !dch.userData.dead && c !== me.car)
        dch.rotation.y += (-c.steer * 0.22 - dch.rotation.y) * 0.15;
    }
    u.chassis.rotation.z += (-lat - u.chassis.rotation.z) * 0.15;
    u.tail.material = c.braking ? brakeMat : tailMat;
    if (d < 60) {
      if (c.slip > 2.5 && Math.random() < dt * 30)
        particle(
          V(c.x - Math.sin(c.h) * 2 + rnd(-1, 1), 0.2, c.z - Math.cos(c.h) * 2 + rnd(-1, 1)),
          V(rnd(-1, 1), rnd(0.5, 1.5), rnd(-1, 1)),
          0.5,
          0.6,
          1,
          undefined,
          0.5,
          1.8
        );
      if (c.hp < 45 && Math.random() < dt * (c.hp < 15 ? 14 : 6))
        particle(
          V(c.x + Math.sin(c.h) * 1.8, 1.1, c.z + Math.cos(c.h) * 1.8),
          V(rnd(-0.3, 0.3), rnd(1, 2), rnd(-0.3, 0.3)),
          0.5,
          1.4,
          -0.3,
          c.hp < 15 ? 0x22242a : 0x8a9099,
          0.55,
          1.3
        );
      if (c.ai && Math.random() < dt * 2.5)
        particle(
          V(c.x - Math.sin(c.h) * c.spec.L * 0.52, 0.45, c.z - Math.cos(c.h) * c.spec.L * 0.52),
          V(rnd(-0.2, 0.2), 0.5, rnd(-0.2, 0.2)),
          0.25,
          0.9,
          -0.1,
          0xc4ccd6,
          0.3,
          0.8
        );
    }
  }
  const far = touchDev ? 55 : 80;
  const shadows = (a, on) => {
    if (a.shadowOn !== on) {
      a.shadowOn = on;
      a.m.traverse(o => {
        if (o.isMesh) o.castShadow = on;
      });
    }
  };
  for (const p of peds) {
    const d = Math.hypot(p.pos.x - camera.position.x, p.pos.z - camera.position.z);
    p.m.visible = d < far && !p.cineHide;
    const v = gait(p, dt);
    if (!p.m.visible) continue;
    shadows(p, d < 26);
    personLOD(p.m, p.m.userData.lo ? d > 24 : d > 32);
    p.m.position.copy(p.pos);
    p.m.rotation.set(0, p.face, 0);
    const bs = tip(p, dt);
    if (d > 38 && (p.skip = !p.skip)) continue;
    pose(p.m, d > 38 ? dt * 2 : dt, p.down > 0 || p.wait || p.seat ? 0 : v, {
      panic: p.flee > 0 && p.down <= 0 && !bs.rise && !bs.hit,
      down: p.down > 0 && !bs.fall,
      dead: p.ko,
      fd: bs.fd,
      fall: bs.fall,
      rise: bs.rise,
      hit: bs.hit,
      jolt: bs.jolt,
      flinch: p.flinch,
      punch: p.act && p.act.type === 'punch' ? { k: clamp(p.act.t / p.act.dur, 0, 1), n: p.act.n } : null,
      shove: p.act && p.act.type === 'shove' ? { k: clamp(p.act.t / p.act.dur, 0, 1) } : null,
      guard: p.fight > 0 && !p.act && p.down <= 0 && v < 0.3,
      gesture:
        p.mad > 0 && !(p.fight > 0)
          ? p.tough
            ? 'yell'
            : 'fume'
          : p.wait
            ? 'wave'
            : v && p.carry
              ? p.carry
              : p.idle,
    });
    if (p.wait) p.face = Math.atan2(me.pos.x - p.pos.x, me.pos.z - p.pos.z);
  }
  for (const q of gang) {
    if (q.ko && q.turf && q.down <= 0.1) {
      q.m.visible = false;
      continue;
    }
    const d = Math.hypot(q.pos.x - camera.position.x, q.pos.z - camera.position.z);
    q.m.visible = d < far + 25 && !q.cineHide;
    const v = gait(q, dt);
    if (!q.m.visible) continue;
    shadows(q, d < 30);
    q.m.position.copy(q.pos);
    q.m.rotation.set(0, q.face, 0);
    const bs = tip(q, dt),
      gun = (q.angry && !q.bat && q.down <= 0 && v < 0.5 && !bs.rise) || (q.fired > 0 && !bs.rise);
    pose(q.m, dt, q.down > 0 ? 0 : v, {
      down: q.down > 0 && !bs.fall,
      dead: q.ko,
      fd: bs.fd,
      fall: bs.fall,
      rise: bs.rise,
      hit: bs.hit,
      jolt: bs.jolt,
      flinch: q.flinch,
      gun: gun && !bs.hit && !q.act ? { pitch: 0.02, kick: q.fired > 0.25 ? 1 : 0 } : null,
      swing: q.swing,
      shove: q.act && q.act.type === 'shove' ? { k: clamp(q.act.t / q.act.dur, 0, 1) } : null,
      baton: q.act && q.act.type === 'baton' ? { k: clamp(q.act.t / q.act.dur, 0, 1), n: q.act.n } : null,
      grab:
        q.cop && q.grip && !q.act && me.cuff > 0.04
          ? { k: clamp(me.cuff / 0.4, 0, 1), cuff: clamp((me.cuff - 0.4) / 1.1, 0, 1) }
          : null,
      gesture: q.angry || q.cop ? null : q.idle,
    });
  }
  stepBubbles(dt);
  if (dt > 0)
    for (const q of smokeStacks) {
      if (Math.hypot(q.x - camera.position.x, q.z - camera.position.z) > (q.fire ? 90 : q.house ? 70 : 260))
        continue;
      if (q.fire) {
        if (Math.random() < dt * 14)
          glowPuff(
            V(q.x + rnd(-0.3, 0.3), q.y, q.z + rnd(-0.3, 0.3)),
            V(0, rnd(0.8, 1.8), 0),
            rnd(0.35, 0.75),
            0.5,
            pick([0xff7a18, 0xffb02e]),
            0.2,
            0.85
          );
      } else if (Math.random() < dt * 3)
        particle(
          V(q.x, q.y, q.z),
          V(rnd(0.3, 1.2), rnd(1.5, 2.5), rnd(-0.3, 0.3)),
          1.6,
          rnd(3, 5),
          -0.05,
          0xaeb8c6,
          0.5,
          1.4
        );
    }
  {
    const g = !mission && !cine && save.story < STORY.length ? STORY[save.story].at : null;
    storyMarker.visible = !!g;
    if (g) {
      storyMarker.position.set(g.x, 0, g.z);
      storyMarker.userData.arrow.position.y = 4 + Math.sin(time * 3) * 0.3;
      storyMarker.userData.arrow.rotation.y = time * 2;
    }
  }
  flakes.visible = !me.inside;
  if (me.inside) {
    const r = me.inside.r;
    const rs = stepRob(dt, r);
    pose(
      r.keeper,
      dt,
      0,
      rs === 'duck'
        ? { duck: 1, gesture: 'cold' }
        : rs
          ? { gesture: rs }
          : { gesture: shopOpen ? 'talk' : time % 14 < 5 ? 'cross' : time % 14 < 9 ? 'look' : 'phone' }
    );
    r.keeper.rotation.y = Math.atan2(me.pos.x - r.x, me.pos.z - (r.z - ROOM.d / 2 + 1.25));
  }
  if (started && !me.inside && Math.random() < dt) {
    const p = peds.find(
      p => !p.wait && p.down <= 0 && Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z) > 110
    );
    if (p) {
      const i = peds.indexOf(p);
      for (let k = 0; k < 8; k++) {
        const q = spawnPed(40);
        if (!q) continue;
        if (Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z) < 95) {
          scene.remove(p.m);
          peds.splice(i, 1);
          break;
        }
        scene.remove(q.m);
        peds.pop();
      }
    }
  }
  if (!me.car && !cine) {
    me.m.visible = true;
    me.m.position.copy(me.pos);
    me.m.rotation.set(0, me.face, 0);
    const v = gait(me, dt),
      sp = me.down > 0 ? 0 : v,
      k = weapon(),
      gun = (me.inside ? !!me.rob : me.aimT > 0) && WEAPONS[k].ammo && k !== 'grenade',
      busy = sp > 0.1 || charge >= 0 || me.aimT > 0 || me.down > 0;
    me.still = busy ? 0 : (me.still || 0) + dt;
    const idle = me.still > 6 ? ['look', 'cold', 'phone', 'stretch'][(((me.still - 6) / 5) | 0) % 4] : null,
      bs = tip(me, dt),
      up = 0;
    pose(me.m, dt, me.entering ? (!me.entering.out && me.entering.t < 0.4 ? 2.4 : 0) : sp, {
      fd: bs.fd,
      fall: bs.fall,
      rise: bs.rise,
      hit: bs.hit,
      jolt: bs.jolt,
      air: !me.ground && me.down <= 0 && !me.entering && !bs.rise,
      land: Math.max(me.land || 0, up),
      aim: charge >= 0 ? Math.min(charge, 1) : null,
      throw: me.throwT,
      down: me.down > 0 && !bs.fall,
      gun: gun && !bs.rise ? { pitch, kick: me.kick, two: WEAPONS[k].two } : null,
      swing: me.swingT,
      punch: me.punchT > 0 ? { k: 1 - me.punchT / me.punchDur, n: me.combo } : null,
      guard: k === 'fist' && me.aimT > 0 && !(me.stag > 0),
      stag:
        me.stag > 0 && me.down <= 0
          ? (() => {
              const d_ = me.stagDir,
                c_ = Math.cos(me.face),
                s_ = Math.sin(me.face);
              return {
                k: smooth(0, 1, me.stag / me.stagMax) * (me.stagI || 1),
                x: d_.x * c_ - d_.z * s_,
                z: d_.x * s_ + d_.z * c_,
                club: me.stagClub,
              };
            })()
          : null,
      cuffed: me.cuff > 0.04 ? clamp(me.cuff / 1.1, 0, 1) : 0,
      reach: me.entering ? me.entering.reach : 0,
      duck: me.entering ? me.entering.duck : 0,
      step: me.entering ? me.entering.step : 0,
      seat: me.entering ? me.entering.seat : 0,
      gesture: me.emote > 0 && !busy ? 'dance' : idle,
    });
    if (me.entering) clearRoof();
    me.emote = busy ? 0 : (me.emote || 0) - dt;
  }
  heldBall.visible = charge >= 0 && weapon() === 'snow';
  beam.visible = !!me.car && ATM.glow > 0.04;
  if (me.car) {
    const c = me.car;
    beam.position.set(c.x + Math.sin(c.h) * 9, 0.2, c.z + Math.cos(c.h) * 9);
    beam.rotation.y = c.h;
    beamM.opacity = 0.45 * ATM.glow;
  }
  for (const j of JOBS) {
    j.m.visible = !mission;
  }
  for (const g of [...JOBS.map(j => j.m), target && target.m]) {
    if (g)
      ((g.userData.arrow.position.y = 4 + Math.sin(time * 3) * 0.3),
        (g.userData.arrow.rotation.y = time * 2));
  }
  for (const c of CASH) {
    c.m.rotation.y = time * 1.5;
    c.m.position.y = 1 + Math.sin(time * 2 + c.k) * 0.15;
  }
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.life -= dt;
    f.v.y -= f.g * dt;
    f.m.position.addScaledVector(f.v, dt);
    f.m.scale.addScalar(f.grow * dt);
    f.m.material.opacity = f.o * clamp((f.life / f.max) * 1.5, 0, 1);
    if (f.life < 0) {
      scene.remove(f.m);
      f.m.material.dispose();
      fx.splice(i, 1);
    }
  }
  const p = camera.position,
    t = skyU.t.value,
    Wx = ATM.W,
    nAct = Math.min(flakeN, Math.round(flakeN * Math.pow(Wx.snow, 0.8))),
    fall = 1 + Wx.snow * 0.5 + Wx.wind * 0.9,
    drift = 0.4 + Wx.wind * 5.2;
  flakes.visible = flakes.visible && nAct > 6;
  flakeG.setDrawRange(0, nAct);
  flakeMat.uniforms.fo.value = 0.45 + 0.55 * Math.min(1, Wx.snow * 1.3);
  flakeMat.uniforms.sz.value = 1 + Wx.wind * 0.7 + Wx.snow * 0.25;
  for (let i = 0; i < nAct; i++) {
    let x = flakeP[i * 3],
      y = flakeP[i * 3 + 1] - dt * (1 + (i % 5) * 0.22) * fall,
      z = flakeP[i * 3 + 2];
    x += Math.sin(t * 0.7 + i) * dt * (0.5 + Wx.wind * 1.6) + dt * drift;
    z += Math.cos(t * 0.5 + i * 1.7) * dt * (0.3 + Wx.wind * 1.3) + dt * drift * 0.25;
    if (y < p.y - 14) y += 26;
    if (y > p.y + 14) y -= 26;
    if (x - p.x > 30) x -= 60;
    if (x - p.x < -30) x += 60;
    if (z - p.z > 30) z -= 60;
    if (z - p.z < -30) z += 60;
    flakeP[i * 3] = x;
    flakeP[i * 3 + 1] = y;
    flakeP[i * 3 + 2] = z;
  }
  flakeG.attributes.position.needsUpdate = true;
  if (ac && audio.city) audio.city.gain.value = save.sound ? 0.045 + Wx.wind * 0.075 + Wx.snow * 0.015 : 0;
  if (ac && engineGain) {
    const c = me.car,
      on = save.sound && playing;
    const sp = c ? Math.abs(c.vf) : 0,
      gear = Math.min(4, (sp / 9) | 0),
      rpm = (sp - gear * 9) / 9;
    engine.frequency.value = 48 + rpm * 60 + gear * 14;
    engineGain.gain.value = on && c ? 0.045 + Math.min(0.03, sp * 0.001) : 0;
    let nd = 1e9;
    for (const q of cars)
      if (q.police && q.ai === 'police') nd = Math.min(nd, Math.hypot(q.x - me.pos.x, q.z - me.pos.z));
    sirenO.frequency.value = 700 + Math.sin(performance.now() / 160) * 220;
    sirenG.gain.value = on && wanted() && nd < 110 ? 0.05 * (1 - nd / 110) : 0;
  }
}
function render() {
  cullCity(camera.position);
  const f = (started ? me.pos : V(places.plaza.x, 0, places.plaza.z)).clone(),
    sx = V(0, 1, 0).cross(sunDir).normalize(),
    sy = sunDir.clone().cross(sx),
    tx = 110 / sun.shadow.mapSize.x,
    a = f.dot(sx),
    b = f.dot(sy);
  f.addScaledVector(sx, Math.round(a / tx) * tx - a).addScaledVector(sy, Math.round(b / tx) * tx - b);
  sun.target.position.copy(f);
  sun.position.copy(f).addScaledVector(sunDir, 110);
  sky.position.copy(camera.position);
  const h = post.q ? post.sceneH : renderer.domElement.height;
  flakeMat.uniforms.scale.value = h;
  glowMat.uniforms.scale.value = h * 0.9;
  post.render();
}
function weather(name, instant) {
  if (!WX[name]) return;
  ATM.wx = name;
  ATM.hold = 120;
  if (instant) {
    const c = WX[name].c;
    Object.assign(ATM.W, { cloud: c[0], snow: c[1], fog: c[2], wind: c[3] });
  }
  setTime();
}
let ldN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const paused = started && !playing;
  stepAtmos(playing && !paused && !cine ? dt : 0);
  if (!paused && !shopOpen && !wheelOpen) {
    acc += dt;
    while (acc >= 1 / 60) {
      for (const c of cars) c.ph = c.h;
      sim(1 / 60);
      acc -= 1 / 60;
    }
  }
  const lead = paused || shopOpen || wheelOpen || cine ? 0 : acc,
    saved = [];
  if (lead > 0) {
    for (const c of cars) {
      if (c.dead) continue;
      saved.push(c, c.x, c.z, c.h);
      c.x += c.vx * lead;
      c.z += c.vz * lead;
      if (c.ph != null) c.h += angDiff(c.h, c.ph) * 60 * lead;
    }
    if (!me.entering && me.down <= 0 && started) {
      me.pos.x += me.vel.x * lead;
      me.pos.z += me.vel.z * lead;
    }
  }
  visuals(paused ? 0 : dt);
  updateCamera(dt);
  camera.updateMatrixWorld();
  if (playing && !cine) {
    showArc();
    hud(dt);
  } else arc.visible = false;
  render();
  if (ldN < 4 && ++ldN === 4) {
    const l = $('load');
    l.classList.add('out');
    setTimeout(() => {
      l.hidden = true;
    }, 900);
  }
  if (lead > 0) {
    for (let i = 0; i < saved.length; i += 4) {
      const c = saved[i];
      c.x = saved[i + 1];
      c.z = saved[i + 2];
      c.h = saved[i + 3];
    }
    if (!me.entering && me.down <= 0 && started) {
      me.pos.x -= me.vel.x * lead;
      me.pos.z -= me.vel.z * lead;
    }
  }
}
setTime();
buildNav();
$('menu').hidden = false;
requestAnimationFrame(frame);
