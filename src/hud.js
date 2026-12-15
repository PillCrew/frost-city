const iconCache = {};
function icon(k) {
  if (iconCache[k]) return iconCache[k];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 72;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f1ea';
  g.strokeStyle = '#f3f1ea';
  g.lineCap = g.lineJoin = 'round';
  const R = (x, y, w, h, r = 3) => {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.fill();
    },
    P = l => {
      g.beginPath();
      l.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
      g.closePath();
      g.fill();
    },
    C = (x, y, r) => {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
  if (k === 'fist') {
    for (let i = 0; i < 4; i++) R(38 + i * 13, 16, 11, 26, 5);
    R(38, 34, 50, 26, 9);
    P([
      [34, 34],
      [48, 30],
      [56, 46],
      [42, 52],
    ]);
  }
  if (k === 'snow') {
    C(64, 38, 22);
    C(32, 22, 6);
    C(98, 56, 5);
    C(96, 20, 3);
  }
  if (k === 'bat') {
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(24, 60);
    g.lineTo(60, 40);
    g.stroke();
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(60, 40);
    g.lineTo(104, 16);
    g.stroke();
    C(24, 60, 6);
  }
  if (k === 'pistol') {
    R(30, 20, 72, 17, 3);
    P([
      [40, 35],
      [62, 35],
      [55, 62],
      [37, 62],
    ]);
    R(62, 36, 16, 10, 4);
    R(96, 15, 6, 7, 1);
  }
  if (k === 'smg') {
    R(26, 22, 66, 18, 3);
    R(90, 27, 22, 7, 2);
    P([
      [38, 38],
      [54, 38],
      [48, 64],
      [34, 64],
    ]);
    R(64, 38, 13, 30, 3);
    R(14, 24, 14, 6, 2);
  }
  if (k === 'shotgun') {
    R(48, 24, 72, 7, 2);
    R(48, 34, 62, 6, 2);
    R(70, 32, 24, 13, 4);
    R(30, 24, 24, 18, 3);
    P([
      [4, 42],
      [32, 26],
      [34, 42],
      [10, 58],
    ]);
  }
  if (k === 'grenade') {
    g.beginPath();
    g.ellipse(62, 44, 21, 24, 0, 0, 7);
    g.fill();
    R(52, 12, 20, 12, 2);
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(70, 14);
    g.quadraticCurveTo(94, 12, 90, 38);
    g.stroke();
  }
  if (k === 'rocket') {
    R(16, 28, 82, 18, 5);
    P([
      [96, 24],
      [122, 37],
      [96, 50],
    ]);
    R(10, 24, 10, 26, 2);
    R(42, 44, 10, 18, 2);
    R(66, 44, 8, 14, 2);
  }
  return (iconCache[k] = c.toDataURL());
}

let wheelOpen = false;
function openWheel() {
  if (!playing || cine || shopOpen || me.inside || me.car || wheelOpen) return;
  wheelOpen = true;
  me.trigger = false;
  charge = -1;
  for (const k in keys) keys[k] = false;
  endStick();
  unlock();
  const w = $('wheel');
  w.hidden = false;
  w.innerHTML = '<div class="ring"></div><div id="wheelName"></div>';
  const list = owned(),
    ring = w.firstChild,
    cur = weapon();
  $('wheelName').textContent = WEAPONS[cur].name;
  list.forEach((k, i) => {
    const a = (i / list.length) * 6.283 - 1.5708,
      b = document.createElement('button');
    b.type = 'button';
    b.style.left = 50 + Math.cos(a) * 38 + '%';
    b.style.top = 50 + Math.sin(a) * 38 + '%';
    if (k === cur) b.className = 'on';
    b.setAttribute('aria-label', WEAPONS[k].name);
    b.innerHTML = `<img alt="" src="${icon(k)}"><small>${WEAPONS[k].ammo ? save.guns[k] : '∞'}</small>`;
    b.onpointerenter = () => ($('wheelName').textContent = WEAPONS[k].name);
    b.onclick = e => {
      e.stopPropagation();
      selectWeapon(k);
      closeWheel();
    };
    ring.appendChild(b);
  });
}
function closeWheel() {
  if (!wheelOpen) return;
  wheelOpen = false;
  $('wheel').hidden = true;
  if (playing) lock();
}

function drawRadar() {
  const g = mapC,
    S = 360,
    cx = S / 2,
    cy = S / 2,
    R = 150,
    k = me.car ? 1.7 : 2.6;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, S, S);
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.clip();
  g.fillStyle = '#59616d';
  g.fillRect(0, 0, S, S);
  g.translate(cx, cy);
  g.rotate(yaw);
  g.scale(k, k);
  g.translate(-me.pos.x, -me.pos.z);
  g.drawImage(mapBase, -SPAN, -SPAN, SPAN * 2, SPAN * 2);
  if (routePts.length) routePts[0] = [me.pos.x, me.pos.z];
  drawLine(g, 4.5);
  g.restore();
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  g.font = '800 20px "Barlow Condensed",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const b of blips()) {
    const dx = (b.x - me.pos.x) * k,
      dz = (b.z - me.pos.z) * k;
    let x = dx * c - dz * s,
      y = dx * s + dz * c;
    const d = Math.hypot(x, y);
    if (d > R - 10) {
      if (!b.edge) continue;
      x *= (R - 6) / d;
      y *= (R - 6) / d;
    }
    g.fillStyle = b.c;
    g.strokeStyle = '#0b0e12';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(cx + x, cy + y, b.t ? 12 : (b.r || 4) * 1.4, 0, 7);
    g.fill();
    g.stroke();
    if (b.t) {
      g.fillStyle = '#10141a';
      g.fillText(b.t, cx + x, cy + y + 1);
    }
  }
  g.save();
  g.translate(cx, cy);
  g.rotate(yaw - me.face + Math.PI);
  g.fillStyle = '#fff';
  g.strokeStyle = '#0b0e12';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -16);
  g.lineTo(11, 12);
  g.lineTo(0, 6);
  g.lineTo(-11, 12);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  const arc = (a0, a1, col_, w) => {
    g.strokeStyle = col_;
    g.lineWidth = w;
    g.lineCap = 'butt';
    g.beginPath();
    g.arc(cx, cy, R + 14, a0, a1);
    g.stroke();
  };
  g.strokeStyle = '#0b0e12';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cy, R + 2, 0, 7);
  g.stroke();
  arc(0, 6.283, '#0b0e12d0', 18);
  const hp = clamp(me.hp / 100, 0, 1),
    other = clamp((me.car ? me.car.hp : me.armor) / 100, 0, 1);
  arc(Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 0.9 * hp, hp < 0.3 ? '#ff4d3d' : '#7fdc8c', 11);
  if (other > 0)
    arc(
      Math.PI * 0.45 - Math.PI * 0.9 * other,
      Math.PI * 0.45,
      me.car ? (other < 0.3 ? '#ff8a30' : '#f2b33d') : '#6bb8f0',
      11
    );
  const nx = cx + Math.sin(yaw) * (R + 14),
    ny = cy - Math.cos(yaw) * (R + 14);
  g.fillStyle = '#0b0e12';
  g.beginPath();
  g.arc(nx, ny, 13, 0, 7);
  g.fill();
  g.fillStyle = '#fff';
  g.fillText('N', nx, ny + 1);
}
function drawGauge() {
  const cv = $('gauge'),
    g = cv.getContext('2d'),
    c = me.car,
    sp = Math.hypot(c.vx, c.vz) * 3.6,
    k = clamp(sp / 160, 0, 1);
  g.clearRect(0, 0, 240, 240);
  const a0 = Math.PI * 0.75,
    a1 = Math.PI * 2.25;
  g.fillStyle = '#0b0e12a8';
  g.beginPath();
  g.arc(120, 120, 112, 0, 7);
  g.fill();
  g.lineWidth = 13;
  g.strokeStyle = '#ffffff24';
  g.beginPath();
  g.arc(120, 120, 96, a0, a1);
  g.stroke();
  g.strokeStyle = k > 0.75 ? '#ff5a3d' : '#f2b33d';
  g.beginPath();
  g.arc(120, 120, 96, a0, a0 + (a1 - a0) * k);
  g.stroke();
  g.strokeStyle = '#f3f1ea';
  g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const a = a0 + ((a1 - a0) * i) / 8;
    g.beginPath();
    g.moveTo(120 + Math.cos(a) * 78, 120 + Math.sin(a) * 78);
    g.lineTo(120 + Math.cos(a) * 86, 120 + Math.sin(a) * 86);
    g.stroke();
  }
  g.fillStyle = '#f3f1ea';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 70px "Barlow Condensed",sans-serif';
  g.fillText(Math.round(sp), 120, 114);
  g.font = '700 22px "Barlow Condensed",sans-serif';
  g.fillStyle = '#a7adb5';
  g.fillText('KM/H', 120, 156);
  g.fillText(sp < 1 ? 'N' : c.vf < -1 ? 'R' : String(Math.min(5, 1 + ((sp / 34) | 0))), 120, 196);
}

const AREA = {
    park: 'Frozen Park',
    police: 'Precinct Row',
    garage: 'Pike Garage',
    hospital: 'St. Luna Hospital',
    plaza: 'Ice Plaza',
    gas: 'Dead Pump Station',
    parking: 'Overflow Lot',
    rink: 'Northside Rink',
    stadium: 'Frostbite Stadium',
    lake: 'Mirror Lake',
    yard: 'Container Yard',
    market: 'Night Market',
  },
  DNAMES = {
    down: ['Downtown', 'Glass District'],
    mid: ['Brickside', 'Old Mill'],
    out: ['Northreach', 'Snowline', 'Harbor End', 'Westfall'],
    suburb: ['Pine Hills'],
    docks: ['Iron Docks'],
    woods: ['Blackpine Woods'],
    old: ['Old Town'],
  };
let areaNow = '',
  areaT;
function areaName(x, z) {
  const i = clamp(Math.floor((x + HALF) / P), 0, NB - 1),
    j = clamp(Math.floor((z + HALF) / P), 0, NB - 1),
    k = SPECIAL[i + ',' + j];
  if (k) return AREA[k];
  const d = districtOf(i, j),
    l = DNAMES[d];
  return l[((i >= NB / 2) + (j >= NB / 2) * 2) % l.length];
}
const ALLAREAS = [...new Set([...Object.values(AREA), ...Object.values(DNAMES).flat()])];
function completion() {
  const seen = (save.seen || []).filter(n => ALLAREAS.includes(n)).length,
    jobs = ['courier', 'taxi', 'race'].reduce((n, k) => n + Math.min(3, save.done[k] || 0), 0),
    parts = [
      ['Story', Math.min(save.story, STORY.length), STORY.length, 40],
      ['Jobs', jobs, 9, 15],
      ['Hidden stashes', save.cash.length, CASH.length, 15],
      ['Territory', save.turf.length, TURF.length, 10],
      ['Districts visited', seen, ALLAREAS.length, 20],
    ];
  return { parts, pct: Math.round(parts.reduce((s, p) => s + p[3] * Math.min(1, p[1] / p[2]), 0)) };
}
let hundoT = 0;
function stepArea() {
  if (me.inside) return;
  if ((hundoT -= 1 / 60) < 0) {
    hundoT = 3;
    if (!save.hundo && completion().pct >= 100) {
      save.hundo = 1;
      store();
      setTimeout(
        () => bigScreen('100% complete', 'Every block, stash and story. Frost City is yours.', 'good', 6000),
        600
      );
    }
  }
  const n = areaName(me.pos.x, me.pos.z);
  if (n === areaNow) return;
  if (!save.seen) save.seen = [];
  if (!save.seen.includes(n)) {
    save.seen.push(n);
    store();
  }
  areaNow = n;
  const e = $('area');
  e.textContent = n;
  e.classList.add('show');
  clearTimeout(areaT);
  areaT = setTimeout(() => e.classList.remove('show'), 3200);
}
let markT;
function hitMarker(kill) {
  const e = $('cross');
  e.classList.add(kill ? 'kill' : 'hit');
  clearTimeout(markT);
  markT = setTimeout(() => e.classList.remove('hit', 'kill'), 140);
}
let screenT;
function bigScreen(title, sub, kind, ms = 3600) {
  const e = $('screen');
  e.className = kind;
  e.innerHTML = `<div><h2>${title}</h2><p>${sub}</p></div>`;
  e.hidden = false;
  $('app').classList.toggle('grey', kind === 'bad');
  $('app').classList.add('big');
  clearTimeout(screenT);
  screenT = setTimeout(() => {
    e.hidden = true;
    $('app').classList.remove('grey', 'big');
  }, ms);
}
