import { WIDTH, HEIGHT, TAU, RANKS } from './data.js';

// Hit radii are deliberately tighter than visual sprites (Touhou-style fair hitboxes)
export const FORMS = {
  orb:   { hit: 2.5, r: 6 },
  ball:  { hit: 4.4, r: 10 },
  big:   { hit: 9.5, r: 20 },
  rice:  { hit: 2.3, r: 8.5, dir: true },
  kunai: { hit: 2.3, r: 9.5, dir: true },
  petal: { hit: 2.6, r: 9.5, dir: true },
  star:  { hit: 3.4, r: 9.5, spin: true },
  note:  { hit: 3.4, r: 10.5 }
};

export const HUES = {
  red: '#ff385c', orange: '#ff8a2a', gold: '#ffd84a', green: '#4cf29a',
  cyan: '#3ce6ff', blue: '#587cff', purple: '#b85cff', pink: '#ff6ad8', white: '#d8e6ff'
};

const FULL_COLORS = new Set(['white', 'gold', 'cyan', 'green']);
export function phaseForColor(color) {
  return FULL_COLORS.has(color) ? 'full' : 'new';
}

const spriteCache = new Map();

export function bulletSprite(form, color, phase = phaseForColor(color)) {
  const key = form + '_' + color + '_' + phase;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const { r } = FORMS[form];
  const pad = Math.round(r * 0.85) + 4;
  const half = r + pad;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = half * 4;
  const g = sheet.getContext('2d');
  g.scale(2, 2);
  g.translate(half, half);
  const hue = HUES[color] || '#ffffff';
  const isFull = phase === 'full';

  // Soft outer aura for contrast against dark/busy backgrounds
  const glow = g.createRadialGradient(0, 0, r * 0.25, 0, 0, r + pad);
  glow.addColorStop(0, hue + 'ee');
  glow.addColorStop(0.5, hue + '66');
  glow.addColorStop(1, hue + '00');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(0, 0, r + pad, 0, TAU);
  g.fill();

  const drawShape = (scale, fill, stroke, lineW = 1.2) => {
    g.fillStyle = fill;
    g.beginPath();
    const s = r * scale;
    if (form === 'rice') {
      g.ellipse(0, 0, s, s * 0.46, 0, 0, TAU);
    } else if (form === 'kunai') {
      g.moveTo(s * 1.05, 0);
      g.lineTo(s * 0.05, s * 0.44);
      g.lineTo(-s, s * 0.25);
      g.lineTo(-s * 0.72, 0);
      g.lineTo(-s, -s * 0.25);
      g.lineTo(s * 0.05, -s * 0.44);
    } else if (form === 'petal') {
      g.moveTo(s * 1.05, 0);
      g.quadraticCurveTo(0, s * 0.82, -s, 0);
      g.quadraticCurveTo(0, -s * 0.82, s * 1.05, 0);
    } else if (form === 'star') {
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10 - Math.PI / 2;
        const d = i % 2 ? s * 0.46 : s;
        if (i === 0) g.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        else g.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
    } else if (form === 'note') {
      g.ellipse(-s * 0.16, s * 0.3, s * 0.5, s * 0.38, -0.4, 0, TAU);
      g.rect(s * 0.2, -s * 0.85, s * 0.17, s * 1.15);
    } else {
      g.arc(0, 0, s, 0, TAU);
    }
    g.closePath();
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lineW;
      g.stroke();
    }
  };

  if (isFull) {
    // Full Moon (陽・白): bright pearl-white core with luminous halo
    drawShape(1, hue, '#ffffffaa', 1.3);
    drawShape(form === 'big' ? 0.72 : 0.62, '#fffffff8');
  } else {
    // New Moon (陰・黒): vivid outer rim with deep eclipse-obsidian core (instantly readable!)
    drawShape(1, hue, '#ffccf588', 1.4);
    drawShape(form === 'big' ? 0.66 : 0.58, '#10071f', hue + 'cc', 0.9);
  }

  if (form === 'big') {
    g.strokeStyle = isFull ? '#ffffffcc' : hue + 'ee';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, 0, r - 1.2, 0, TAU);
    g.stroke();
  }
  if (form === 'note') {
    g.fillStyle = isFull ? '#ffffff' : hue;
    g.fillRect(r * 0.2, -r * 0.85, r * 0.58, r * 0.22);
  }
  spriteCache.set(key, sheet);
  return sheet;
}

export const SPIRITS = {
  mob2:          { size: 48, hp: 7,  speed: 148, interval: 2.9 },
  mob3:          { size: 48, hp: 6,  speed: 145, interval: 2.8 },
  mob4:          { size: 52, hp: 8,  speed: 135, interval: 3.1 },
  mob5:          { size: 54, hp: 9,  speed: 124, interval: 3.3 },
  fox:           { size: 46, hp: 5,  speed: 125, interval: 3.1 },
  moth:          { size: 54, hp: 6,  speed: 142, interval: 3.3 },
  crane:         { size: 50, hp: 4,  speed: 158, interval: 2.8 },
  turtle:        { size: 56, hp: 11, speed: 100, interval: 3.8 },
  umbrella:      { size: 48, hp: 6,  speed: 131, interval: 3.2 },
  // Stage 1: 夜の参道
  st1_lantern:   { size: 62, hp: 13, speed: 108, interval: 2.6, elite: true },
  st1_koi:       { size: 54, hp: 6,  speed: 152, interval: 2.7 },
  // Stage 2: 水晶の底流
  st2_jelly:     { size: 56, hp: 8,  speed: 120, interval: 2.7 },
  st2_prism:     { size: 64, hp: 15, speed: 105, interval: 2.5, elite: true },
  // Stage 3: 紅葉の渡廊
  st3_tengu:     { size: 54, hp: 7,  speed: 165, interval: 2.5 },
  st3_biwa:      { size: 64, hp: 15, speed: 104, interval: 2.6, elite: true },
  // Stage 4: 雪鐘の峠
  st4_owl:       { size: 58, hp: 8,  speed: 155, interval: 2.6 },
  st4_bell:      { size: 64, hp: 16, speed: 102, interval: 2.7, elite: true },
  // Stage 5: 蝕月の浮宮
  st5_astrolabe: { size: 66, hp: 18, speed: 100, interval: 2.4, elite: true },
  st5_seraph:    { size: 62, hp: 13, speed: 138, interval: 2.5, elite: true }
};

export const CONVOYS = ['fox', 'crane', 'moth', 'turtle', 'umbrella'];

// Stage-specific handcrafted wave rosters (kind + formation) so every act feels distinct!
export const STAGE_ROSTERS = [
  // Stage 1: 夜の参道 (Shrine lanterns, spectral koi, shrine spirits)
  [
    { kind: 'st1_koi',     form: 'stream' },
    { kind: 'fox',         form: 'flank'  },
    { kind: 'st1_lantern', form: 'elite'  },
    { kind: 'umbrella',    form: 'vform'  },
    { kind: 'st1_koi',     form: 'flank'  },
    { kind: 'crane',       form: 'stream' },
    { kind: 'st1_lantern', form: 'elite'  },
    { kind: 'fox',         form: 'vform'  }
  ],
  // Stage 2: 水晶の底流 (Crystal jellyfish, mirror prisms, deepwater spirits)
  [
    { kind: 'st2_jelly',   form: 'stream' },
    { kind: 'mob2',        form: 'flank'  },
    { kind: 'st2_prism',   form: 'elite'  },
    { kind: 'st2_jelly',   form: 'vform'  },
    { kind: 'turtle',      form: 'flank'  },
    { kind: 'mob2',        form: 'stream' },
    { kind: 'st2_prism',   form: 'elite'  },
    { kind: 'st2_jelly',   form: 'flank'  }
  ],
  // Stage 3: 紅葉の渡廊 (Crow tengu, haunted biwa, autumn spirits)
  [
    { kind: 'st3_tengu',   form: 'flank'  },
    { kind: 'mob3',        form: 'stream' },
    { kind: 'st3_biwa',    form: 'elite'  },
    { kind: 'st3_tengu',   form: 'vform'  },
    { kind: 'moth',        form: 'stream' },
    { kind: 'st3_biwa',    form: 'elite'  },
    { kind: 'mob3',        form: 'flank'  },
    { kind: 'st3_tengu',   form: 'stream' }
  ],
  // Stage 4: 雪鐘の峠 (Frost owls, frosted bells, snow spirits)
  [
    { kind: 'st4_owl',     form: 'flank'  },
    { kind: 'mob4',        form: 'stream' },
    { kind: 'st4_bell',    form: 'elite'  },
    { kind: 'st4_owl',     form: 'vform'  },
    { kind: 'crane',       form: 'flank'  },
    { kind: 'st4_bell',    form: 'elite'  },
    { kind: 'mob4',        form: 'vform'  },
    { kind: 'st4_owl',     form: 'stream' }
  ],
  // Stage 5: 蝕月の浮宮 (Celestial astrolabes, lunar seraphs, eclipse spirits)
  [
    { kind: 'mob5',          form: 'stream' },
    { kind: 'st5_seraph',    form: 'elite'  },
    { kind: 'st5_astrolabe', form: 'elite'  },
    { kind: 'moth',          form: 'flank'  },
    { kind: 'st5_seraph',    form: 'flank'  },
    { kind: 'mob5',          form: 'vform'  },
    { kind: 'st5_astrolabe', form: 'elite'  },
    { kind: 'st5_seraph',    form: 'elite'  }
  ]
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const rnd = (a, b) => a + Math.random() * (b - a);

export function createBulletEngine(getState) {
  let spawned = [];

  const densityScale = () => RANKS[getState().rank].density;
  const speedScale = () => RANKS[getState().rank].speed;
  const count = (base, min = 3) => Math.max(min, Math.round(base * densityScale()));
  const byRank = list => list[getState().rank];
  const aimFrom = (x, y) => {
    const p = getState().player;
    return Math.atan2(p.y - y, p.x - x);
  };

  function shoot(x, y, a, v, form, color, o) {
    const s = speedScale();
    const b = { x, y, a, v: v * s, form, color, phase: phaseForColor(color), t: 0, ...o };
    if (b.vmax) b.vmax *= s;
    if (b.aimMax) b.aimMax *= s;
    if (b.swing) b.base = a;
    spawned.push(b);
    return b;
  }

  function ringOf(x, y, n, offset, v, form, color, o) {
    for (let i = 0; i < n; i++) shoot(x, y, offset + i * TAU / n, v, form, color, o);
  }

  function fanOf(x, y, center, n, spread, v, form, color, o) {
    for (let i = 0; i < n; i++) shoot(x, y, center + (i - (n - 1) / 2) * spread, v, form, color, o);
  }

  function advanceBullet(b, dt) {
    if (b.delay > 0) { b.delay -= dt; return; }
    b.t += dt;
    if (b.hold && b.t < b.hold) return;
    if (b.acc) b.v = clamp(b.v + b.acc * dt, b.vmin ?? 0, b.vmax ?? 900);
    if (b.w) {
      b.a += b.w * dt;
      if (b.flipAt && b.t >= b.flipAt) { b.w = -b.w; b.flipAt = 0; }
      if (b.wEnd && b.t >= b.wEnd) b.w = 0;
    }
    if (b.swing) b.a = b.base + b.swing.amp * Math.sin(b.t * b.swing.freq + b.swing.ph);
    if (b.aimAt && b.t >= b.aimAt) {
      b.a = aimFrom(b.x, b.y) + (b.jitter ? rnd(-b.jitter, b.jitter) : 0);
      b.v = b.aimV ?? b.v;
      b.acc = b.aimAcc ?? b.acc;
      b.vmax = b.aimMax ?? b.vmax;
      if (b.recolor) {
        b.color = b.recolor;
        b.phase = phaseForColor(b.color);
      }
      b.aimAt = 0;
    }
    if (b.g) {
      const vx = Math.cos(b.a) * b.v;
      let vy = Math.sin(b.a) * b.v + b.g * dt;
      if (b.vfall) vy = Math.min(vy, b.vfall);
      b.v = Math.hypot(vx, vy);
      b.a = Math.atan2(vy, vx);
    }
    b.x += Math.cos(b.a) * b.v * dt;
    b.y += Math.sin(b.a) * b.v * dt;
    if (b.bounce && (b.x < 4 || b.x > WIDTH - 4)) {
      b.a = Math.PI - b.a;
      b.x = clamp(b.x, 4, WIDTH - 4);
      b.bounce--;
    }
    if (b.split && b.t >= b.split.at) {
      const s = b.split;
      b.dead = true;
      ringOf(b.x, b.y, s.n, b.a + Math.PI / s.n, s.v, s.form, s.color);
      if (s.inner) ringOf(b.x, b.y, s.inner.n, b.a, s.inner.v, s.inner.form, s.inner.color);
    }
  }

  function flushSpawned(bullets) {
    if (!spawned.length) return;
    for (const b of spawned) bullets.push(b);
    spawned = [];
  }

  function clearSpawned() { spawned = []; }

  const patternBook = [
    { // Stage 1: 夜の参道
      mid: { move: 'wander', fire(e, k) {
        if (k % 3 < 2) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 5, 5, 7]), 0.17, 172, 'rice', 'cyan');
        else ringOf(e.x, e.y, count(18), k * 0.2, 108, 'orb', 'blue');
        return byRank([0.82, 0.68, 0.58, 0.48]);
      }},
      spells: [
        { move: 'center', fire(e, k) { // 潮の六重奏
          const r = getState().rank;
          const arms = r === 0 ? 4 : r === 3 ? 8 : 6;
          const base = 1.5 * Math.sin(e.t * 0.85) + e.t * 0.25;
          for (let i = 0; i < arms; i++) shoot(e.x, e.y, base + i * TAU / arms, 148, 'rice', 'blue');
          if (k % 2) for (let i = 0; i < arms; i++) shoot(e.x, e.y, -base + (i + 0.5) * TAU / arms, 114, 'rice', 'cyan');
          if (r >= 2 && k % 16 === 0) ringOf(e.x, e.y, count(12, 8), aimFrom(e.x, e.y), 95, 'orb', 'white');
          return byRank([0.18, 0.135, 0.11, 0.095]);
        }},
        { move: 'center', fire(e, k) { // 薄明の星時計
          const r = getState().rank;
          const hands = r >= 3 ? 3 : 2;
          for (let h = 0; h < hands; h++) shoot(e.x, e.y, e.t * 1.15 + h * TAU / hands, 140, 'orb', 'gold');
          if (k % 3 === 0) for (let i = 0; i < 3; i++) shoot(e.x, e.y, -e.t * 0.48 + i * TAU / 3, 102, 'rice', 'purple');
          if (k % 12 === 0) for (const v of r ? [84, 110, 136] : [92, 126]) ringOf(e.x, e.y, count(12, 8), e.t * 0.2, v, 'star', 'white');
          return byRank([0.145, 0.115, 0.098, 0.086]);
        }},
        { move: 'center', fire(e, k) { // 宵宮・双つの灯籠
          e.sats = [];
          for (const side of [-1, 1]) {
            const x = e.x + side * 78 * Math.cos(e.t * 0.82), y = e.y + 20 + 18 * Math.sin(e.t * 1.6);
            e.sats.push([x, y, side < 0 ? 'orange' : 'gold']);
            ringOf(x, y, count(14), side * k * 0.17, 104, 'ball', side < 0 ? 'orange' : 'gold', { w: side * 0.32 });
          }
          if (k % 3 === 2) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([1, 3, 5, 7]), 0.13, 192, 'kunai', 'red');
          return byRank([0.92, 0.72, 0.58, 0.48]);
        }},
        { move: 'wander', fire(e, k) { // 満潮・星渡り
          ringOf(e.x, e.y, count(24), k * 0.13, 228, 'star', 'gold',
            { acc: -300, aimAt: 0.95, aimV: 0, aimAcc: 220, aimMax: 235, jitter: 0.09, recolor: 'white' });
          if (k % 2) ringOf(e.x, e.y, count(14), -k * 0.2, 88, 'orb', 'blue');
          return byRank([1.28, 1.02, 0.88, 0.76]);
        }},
        { move: 'center', fire(e, k) { // 終奏・逆巻く月輪
          const r = getState().rank;
          const spin = e.t * (1.6 + 0.3 * Math.sin(e.t * 0.4));
          const arms = r >= 3 ? 4 : 3;
          for (let i = 0; i < arms; i++) {
            shoot(e.x, e.y, spin + i * TAU / arms, 150, 'orb', 'gold');
            shoot(e.x, e.y, -spin + i * TAU / arms + 0.5, 150, 'orb', 'purple');
          }
          if (k % 14 === 0) {
            const n = count(10, 6);
            ringOf(e.x, e.y, n, aimFrom(e.x, e.y) + Math.PI / n, 80, 'big', k % 28 === 0 ? 'white' : 'pink', { w: 0.18 });
          }
          return byRank([0.145, 0.115, 0.098, 0.085]);
        }}
      ]
    },
    { // Stage 2: 水晶の底流
      mid: { move: 'wander', fire(e, k) {
        if (k % 2 === 0) ringOf(e.x, e.y, count(20), aimFrom(e.x, e.y), 140, 'kunai', 'cyan');
        else fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 3, 5, 5]), 0.26, 114, 'ball', 'purple');
        return byRank([0.92, 0.78, 0.68, 0.58]);
      }},
      spells: [
        { move: 'center', fire(e, k) { // 水鏡のカノン
          const r = getState().rank;
          const lead = e.t * 1.55, echo = (e.t - 0.5) * 1.55;
          e.sats = [[e.x - 64, e.y, 'cyan'], [e.x + 64, e.y, 'purple']];
          const spokes = r >= 3 ? 3 : 2;
          for (let i = 0; i < spokes; i++) {
            const s = i * TAU / spokes;
            shoot(e.x - 64, e.y, lead + s, 138, 'rice', 'cyan');
            if (e.t > 0.5) shoot(e.x + 64, e.y, Math.PI - echo + s, 138, 'rice', 'purple');
          }
          return byRank([0.145, 0.108, 0.088, 0.078]);
        }},
        { move: 'wander', fire(e, k) { // 反射する水脈
          const n = count(7, 4);
          fanOf(e.x, e.y, Math.PI * 0.86, n, 0.07, 200, 'kunai', 'cyan', { bounce: 1 });
          fanOf(e.x, e.y, Math.PI * 0.14, n, 0.07, 200, 'kunai', 'blue', { bounce: 1 });
          if (k % 2) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 3, 5, 5]), 0.24, 114, 'ball', 'white');
          return byRank([0.82, 0.64, 0.53, 0.44]);
        }},
        { move: 'center', fire(e, k) { // 双晶回廊
          const lane = t => WIDTH / 2 + 130 * Math.sin(t * 0.55) + 30 * Math.sin(t * 1.3);
          const half = byRank([98, 82, 70, 60]);
          const spacing = byRank([56, 48, 42, 36]);
          const floor = HEIGHT - 90;
          const fall = 210 * speedScale();
          const travel = (floor + 12) / fall;
          const gate = lane(e.t + travel);
          for (let x = (k % 2) * spacing / 2 + 8; x < WIDTH; x += spacing) {
            if (Math.abs(x - gate) > half) shoot(x, -12, Math.PI / 2, 210, 'kunai', 'cyan', { grace: 1 });
          }
          e.sats = [];
          for (const s of [-1, 1]) {
            const x = WIDTH / 2 + s * 150, y = 150, tx = gate + s * half;
            const color = s < 0 ? 'purple' : 'white';
            e.sats.push([x, y, color]);
            const d = Math.hypot(tx - x, floor - y);
            shoot(x, y, Math.atan2(floor - y, tx - x), d / ((floor - y) / fall) / speedScale(), 'orb', color);
          }
          if (k % 6 === 3) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([1, 1, 3, 3]), 0.2, 142, 'ball', 'blue');
          return byRank([0.31, 0.26, 0.23, 0.21]);
        }},
        { move: 'wander', fire(e, k) { // 硝子の奔流
          ringOf(e.x, e.y, count(8, 5), k * 0.37, 170, 'ball', 'white',
            { acc: -160, vmin: 25, split: { at: 0.85, n: count(6, 4), v: 115, form: 'kunai', color: 'cyan' } });
          fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([1, 3, 3, 5]), 0.12, 245, 'kunai', 'purple');
          return byRank([1.02, 0.82, 0.69, 0.59]);
        }},
        { move: 'center', fire(e, k) { // 深層・万華鏡
          const r = getState().rank;
          const sym = r === 0 ? 4 : r === 3 ? 8 : 6;
          const off = 0.85 * Math.sin(e.t * 1.2);
          for (let i = 0; i < sym; i++) {
            const base = i * TAU / sym + e.t * 0.22;
            shoot(e.x, e.y, base + off, 145, 'rice', 'cyan');
            shoot(e.x, e.y, base - off, 145, 'rice', 'purple');
          }
          if (k % 15 === 0) ringOf(e.x, e.y, count(12, 8), k * 0.1, 68, 'big', 'white');
          return byRank([0.165, 0.128, 0.105, 0.092]);
        }}
      ]
    },
    { // Stage 3: 紅葉の渡廊
      mid: { move: 'wander', fire(e, k) {
        fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 5, 5, 7]), 0.2, 165, 'petal', k % 2 ? 'gold' : 'red', { g: 40 });
        return byRank([0.8, 0.66, 0.56, 0.48]);
      }},
      spells: [
        { move: 'sway', fire(e, k) { // 紅葉の舞曲
          for (let i = 0; i < count(2, 1); i++) {
            shoot(rnd(10, WIDTH - 10), -12, Math.PI / 2, rnd(55, 95), 'petal', ['red', 'orange', 'gold'][(k + i) % 3],
              { swing: { amp: 0.7, freq: rnd(1.6, 2.4), ph: rnd(0, TAU) }, grace: 1 });
          }
          if (k % 10 === 0) ringOf(e.x, e.y, count(18), k * 0.07, 114, 'rice', 'red');
          return byRank([0.115, 0.1, 0.092, 0.082]);
        }},
        { move: 'center', fire(e, k) { // 落葉の輪舞
          const s = k % 2 ? 1 : -1;
          ringOf(e.x, e.y, count(16), k * 0.11, 135, 'petal', s > 0 ? 'orange' : 'gold', { w: s * 1.15, flipAt: 0.75, wEnd: 1.5 });
          if (getState().rank >= 2 && k % 3 === 0) fanOf(e.x, e.y, aimFrom(e.x, e.y), 3, 0.2, 155, 'rice', 'red');
          return byRank([0.64, 0.5, 0.42, 0.35]);
        }},
        { move: 'wander', fire(e, k) { // 紅橋の送り火
          fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 3, 3, 5]), 0.48, 150, 'big', 'orange',
            { acc: -120, vmin: 18, split: { at: 1.15, n: count(14, 8), v: 100, form: 'orb', color: 'red',
              inner: { n: count(7, 4), v: 60, form: 'orb', color: 'gold' } } });
          return byRank([1.48, 1.15, 0.98, 0.86]);
        }},
        { move: 'center', fire(e, k) { // 錦秋の時雨
          for (let i = 0; i < count(2, 1); i++) {
            shoot(rnd(0, WIDTH), -12, Math.PI / 2 + 0.18 * Math.sin(e.t * 0.8), rnd(205, 248), 'rice', 'red', { grace: 1 });
          }
          if (k % 9 === 0) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 5, 5, 7]), 0.16, 152, 'petal', 'gold');
          return byRank([0.135, 0.105, 0.088, 0.078]);
        }},
        { move: 'center', fire(e, k) { // 千樹・逆さ紅葉
          for (let i = 0; i < count(5, 3); i++) {
            shoot(e.x, e.y, -Math.PI / 2 + rnd(-1.05, 1.05), rnd(190, 270), 'petal', ['red', 'orange', 'gold'][i % 3], { g: 170, vfall: 170, grace: 3 });
          }
          if (k % 6 === 0) ringOf(e.x, e.y, count(20), k * 0.09, 108, 'rice', 'red', { w: 0.25, wEnd: 2 });
          return byRank([0.27, 0.2, 0.168, 0.145]);
        }}
      ]
    },
    { // Stage 4: 雪鐘の峠
      mid: { move: 'wander', fire(e, k) {
        const n = count(18);
        ringOf(e.x, e.y, n, k * 0.2, 100, 'orb', 'white');
        ringOf(e.x, e.y, n, k * 0.2 + Math.PI / n, 128, 'orb', 'cyan');
        if (k % 2) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 3, 5, 5]), 0.18, 152, 'ball', 'blue');
        return byRank([1.15, 1.0, 0.9, 0.8]);
      }},
      spells: [
        { move: 'center', fire(e, k) { // 雪鈴の余韻
          const n = count(20), o = k * 0.13;
          [150, 125, 100, 78].forEach((v, i) => ringOf(e.x, e.y, n, o, v, 'ball', ['cyan', 'blue', 'white', 'white'][i], { delay: i * 0.16 }));
          return byRank([1.52, 1.2, 1.04, 0.92]);
        }},
        { move: 'center', fire(e, k) { // 初雪の和音
          const n = count(16), st = TAU / n, o = k * 0.21;
          ringOf(e.x, e.y, n, o, 100, 'orb', 'white');
          ringOf(e.x, e.y, n, o + st / 3, 125, 'orb', 'cyan');
          ringOf(e.x, e.y, n, o + st * 2 / 3, 150, 'orb', 'blue');
          return byRank([1.02, 0.8, 0.69, 0.6]);
        }},
        { move: 'center', fire(e, k) { // 双鐘共鳴
          const s = k % 2 ? 1 : -1;
          e.sats = [[e.x - 125, e.y + 20, 'white'], [e.x + 125, e.y + 20, 'blue']];
          ringOf(e.x + s * 125, e.y + 20, count(22), k * 0.1, 120, 'ball', s > 0 ? 'blue' : 'white');
          if (getState().rank >= 2 && k % 3 === 0) ringOf(e.x, e.y, count(10, 6), aimFrom(e.x, e.y), 95, 'note', 'gold');
          return byRank([0.82, 0.62, 0.52, 0.44]);
        }},
        { move: 'center', fire(e, k) { // 氷柱の五線譜
          const p = getState().player;
          const y = 64 + (k % 5) * 34;
          const gap = clamp(p.x + rnd(-60, 60), 50, WIDTH - 50);
          const spacing = byRank([54, 45, 38, 33]);
          const rowColor = k % 2 ? 'blue' : 'white';
          for (let x = 12; x < WIDTH; x += spacing) {
            if (Math.abs(x - gap) > 52) shoot(x, y, Math.PI / 2, 0, 'kunai', rowColor, { hold: 0.75, acc: 280, vmax: 320 });
          }
          ringOf(e.x, e.y, count(8, 6), k * 0.4, 86, 'note', 'gold');
          return byRank([1.28, 1.0, 0.84, 0.72]);
        }},
        { move: 'center', fire(e, k) { // 残響・白夜の大鐘
          for (const s of [0, Math.PI]) shoot(e.x, e.y, e.t * 1.25 + s, 125, 'orb', 'blue');
          if (Math.random() < 0.6 * densityScale()) {
            shoot(rnd(0, WIDTH), -10, Math.PI / 2 + rnd(-0.2, 0.2), rnd(50, 80), 'orb', 'white',
              { swing: { amp: 0.35, freq: 2, ph: rnd(0, TAU) }, grace: 1 });
          }
          if (k % 11 === 0) {
            const n = count(34, 18);
            ringOf(e.x, e.y, n, k * 0.05, 118, 'ball', 'white');
            ringOf(e.x, e.y, n, k * 0.05 + Math.PI / n, 96, 'ball', 'cyan');
          }
          return byRank([0.145, 0.12, 0.106, 0.095]);
        }}
      ]
    },
    { // Stage 5: 蝕月の浮宮
      mid: { move: 'wander', fire(e, k) {
        ringOf(e.x, e.y, count(12), k * 0.3, 120, 'star', 'gold');
        if (k % 2) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 5, 5, 7]), 0.14, 172, 'rice', 'purple');
        return byRank([0.92, 0.78, 0.68, 0.58]);
      }},
      spells: [
        { move: 'center', fire(e, k) { // 黄道の夜想曲
          const n = getState().rank ? 12 : 8;
          for (let i = 0; i < n; i++) {
            const a = i * TAU / n + k * 0.13;
            shoot(e.x, e.y, a, 122, 'star', 'gold');
            shoot(e.x, e.y, a - 0.05, 108, 'orb', 'purple');
            shoot(e.x, e.y, a + 0.05, 108, 'orb', 'purple');
          }
          return byRank([1.06, 0.85, 0.72, 0.6]);
        }},
        { move: 'center', fire(e, k) { // 欠けゆく天蓋
          const n = count(40, 24);
          const gap = Math.PI / 2 + 1.25 * Math.sin(e.t * 0.7);
          const w = Math.max(0.42, 0.88 - e.t * 0.012);
          for (let i = 0; i < n; i++) {
            const a = i * TAU / n + k * 0.05;
            if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) > w / 2) {
              shoot(e.x, e.y, a, 140, 'orb', k % 2 ? 'purple' : 'gold');
            }
          }
          return byRank([0.43, 0.33, 0.27, 0.23]);
        }},
        { move: 'center', fire(e, k) { // 双星の軌道
          e.sats = [];
          for (const s of [-1, 1]) {
            const x = e.x + s * 92 * Math.cos(e.t * 1.35);
            const y = e.y + 10 + s * 48 * Math.sin(e.t * 1.35);
            const color = s > 0 ? 'gold' : 'purple';
            e.sats.push([x, y, color]);
            shoot(x, y, e.t * 2.3, 130, 'orb', color);
            shoot(x, y, e.t * 2.3 + Math.PI, 130, 'orb', color);
          }
          if (k % 13 === 0) ringOf(e.x, e.y, count(16), k * 0.1, 96, 'ball', 'white');
          return byRank([0.135, 0.102, 0.085, 0.074]);
        }},
        { move: 'wander', fire(e, k) { // 紫紺の流星群
          shoot(rnd(30, WIDTH - 30), -15, Math.PI / 2 + rnd(-0.35, 0.35), rnd(190, 240), 'big', 'purple',
            { split: { at: rnd(0.55, 0.95), n: count(10, 6), v: 95, form: 'star', color: 'gold' }, grace: 1 });
          if (k % 3 === 0) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([1, 3, 5, 7]), 0.14, 200, 'kunai', 'blue');
          return byRank([0.6, 0.46, 0.38, 0.32]);
        }},
        { move: 'center', fire(e, k) { // 終蝕・夜明けの環
          const n = count(20);
          ringOf(e.x, e.y, n, k * 0.11, 120, 'ball', 'gold', { w: 0.42, wEnd: 2.5 });
          ringOf(e.x, e.y, n, -k * 0.11, 120, 'ball', 'purple', { w: -0.42, wEnd: 2.5 });
          if (k % 3 === 0) {
            ringOf(e.x, e.y, count(16), k * 0.2, 220, 'kunai', 'white',
              { acc: -280, aimAt: 1, aimV: 0, aimAcc: 200, aimMax: 230, jitter: 0.08, recolor: 'gold' });
          }
          return byRank([0.82, 0.65, 0.54, 0.46]);
        }}
      ]
    }
  ];

  const codaBook = [
    null,
    { move: 'center', fire(e, k) { // 逆さの産声
      if (k % 5 === 0) {
        const n = count(16), o = k * 0.19;
        for (let i = 0; i < n; i++) {
          const a = o + i * TAU / n;
          shoot(e.x + Math.cos(a) * 300, e.y + Math.sin(a) * 300, a + Math.PI, 0, 'orb', 'pink',
            { hold: 0.55, acc: 180, vmax: 122, grace: 5 });
        }
      }
      for (const s of [0, Math.PI]) shoot(e.x, e.y, -e.t * 1.4 + s, 118, 'rice', k % 2 ? 'purple' : 'white');
      return byRank([0.145, 0.12, 0.1, 0.088]);
    }},
    { move: 'center', fire(e, k) { // 双子の心拍
      const n = count(28, 16);
      ringOf(e.x, e.y, n, k * 0.17, 150, 'ball', 'red');
      ringOf(e.x, e.y, n, k * 0.17 + Math.PI / n, 150, 'ball', 'white', { delay: 0.2 });
      if (k % 2 === 0) fanOf(e.x, e.y, aimFrom(e.x, e.y), byRank([3, 3, 5, 5]), 0.26, 108, 'big', 'pink');
      return byRank([1.42, 1.15, 0.98, 0.86]);
    }},
    { move: 'center', fire(e, k) { // 喰月の輪唱
      ['pink', 'purple', 'cyan'].forEach((color, v) => {
        if (e.t < v * 0.6) return;
        const a = (e.t - v * 0.6) * 1.7 + v * TAU / 9;
        const arms = getState().rank >= 3 ? 4 : 3;
        for (let i = 0; i < arms; i++) shoot(e.x, e.y, a + i * TAU / arms, 138, 'rice', color);
      });
      if (k % 18 === 0) ringOf(e.x, e.y, count(12, 8), k * 0.1, 88, 'note', 'gold');
      return byRank([0.16, 0.125, 0.1, 0.088]);
    }},
    { move: 'center', fire(e, k) { // 明け渡す空
      const r = getState().rank;
      const sym = r === 0 ? 4 : r >= 3 ? 6 : 5;
      const off = 0.9 * Math.sin(e.t * 1.1);
      for (let i = 0; i < sym; i++) {
        const base = i * TAU / sym - e.t * 0.3;
        shoot(e.x, e.y, base + off, 140, 'rice', 'pink');
        shoot(e.x, e.y, base - off, 140, 'rice', 'gold');
      }
      if (k % 16 === 0) {
        ringOf(e.x, e.y, count(24), k * 0.1, 230, 'star', 'white',
          { acc: -300, aimAt: 1, aimV: 0, aimAcc: 210, aimMax: 220, jitter: 0.1, recolor: 'pink' });
      }
      return byRank([0.165, 0.128, 0.105, 0.092]);
    }}
  ];

  const mobStyles = {
    fox:      (e, a) => fanOf(e.x, e.y, a, byRank([1, 3, 3, 5]), 0.2, 150, 'orb', 'pink'),
    crane:    (e, a) => fanOf(e.x, e.y, a, byRank([1, 1, 2, 3]), 0.1, 212, 'kunai', 'cyan'),
    moth:     (e, a) => ringOf(e.x, e.y, byRank([5, 8, 9, 12]), rnd(0, TAU), 100, 'orb', 'purple'),
    turtle:   (e, a) => fanOf(e.x, e.y, a, byRank([1, 1, 3, 3]), 0.35, 95, 'big', 'green'),
    umbrella: (e, a) => fanOf(e.x, e.y, a, byRank([3, 3, 5, 7]), 0.28, 128, 'star', 'gold'),
    mob2:     (e, a) => fanOf(e.x, e.y, a, byRank([1, 3, 3, 5]), 0.16, 168, 'rice', 'cyan'),
    mob3:     (e, a) => fanOf(e.x, e.y, a, byRank([2, 3, 4, 5]), 0.3, 150, 'petal', 'orange', { g: 45 }),
    mob4:     (e, a) => ringOf(e.x, e.y, byRank([6, 8, 10, 12]), a, 105, 'orb', 'white'),
    mob5:     (e, a) => fanOf(e.x, e.y, a, byRank([1, 3, 3, 5]), 0.18, 140, 'star', 'purple'),
    // Stage 1: Lantern (dual-polarity shrine ring) & Lunar Koi (sweeping wave)
    st1_lantern: (e, a, k) => {
      const n = byRank([6, 8, 10, 12]);
      ringOf(e.x, e.y, n, a, 112, 'orb', k % 2 ? 'orange' : 'gold');
      fanOf(e.x, e.y, a, byRank([1, 3, 3, 5]), 0.18, 158, 'rice', k % 2 ? 'gold' : 'red');
    },
    st1_koi: (e, a, k) => {
      fanOf(e.x, e.y, a, byRank([2, 3, 4, 5]), 0.22, 152, 'petal', k % 2 ? 'white' : 'blue');
    },
    // Stage 2: Crystal Jellyfish (expanding bi-polarity pulse) & Mirror Prism (ricochet kunai)
    st2_jelly: (e, a, k) => {
      ringOf(e.x, e.y, byRank([6, 8, 10, 12]), k * 0.35, 108, 'ball', k % 2 ? 'purple' : 'cyan');
    },
    st2_prism: (e, a, k) => {
      fanOf(e.x, e.y, a, byRank([3, 3, 5, 5]), 0.15, 178, 'kunai', 'cyan', { bounce: 1 });
      fanOf(e.x, e.y, a, byRank([1, 2, 3, 4]), 0.32, 122, 'orb', 'purple');
    },
    // Stage 3: Crow Tengu (fast swooping feathers) & Haunted Biwa (musical note + petal chord)
    st3_tengu: (e, a, k) => {
      fanOf(e.x, e.y, a, byRank([2, 3, 5, 5]), 0.14, 188, 'petal', k % 2 ? 'gold' : 'red');
    },
    st3_biwa: (e, a, k) => {
      const n = byRank([6, 8, 10, 12]);
      ringOf(e.x, e.y, n, a, 118, 'note', k % 2 ? 'gold' : 'orange');
      fanOf(e.x, e.y, a, byRank([2, 3, 3, 5]), 0.24, 150, 'petal', 'red', { g: 35 });
    },
    // Stage 4: Frost Owl (wing-spread ice feathers) & Frosted Bell (delayed echo rings)
    st4_owl: (e, a, k) => {
      fanOf(e.x, e.y, a, byRank([3, 3, 5, 5]), 0.22, 168, 'kunai', k % 2 ? 'white' : 'blue');
    },
    st4_bell: (e, a, k) => {
      const n = byRank([8, 10, 12, 14]);
      ringOf(e.x, e.y, n, k * 0.22, 116, 'ball', 'white');
      ringOf(e.x, e.y, n, k * 0.22 + Math.PI / n, 96, 'orb', 'blue', { delay: 0.18 });
    },
    // Stage 5: Astrolabe (counter-rotating eclipse spiral) & Lunar Seraph (aimed gold+purple lance)
    st5_astrolabe: (e, a, k) => {
      const n = byRank([6, 8, 10, 12]);
      ringOf(e.x, e.y, n, k * 0.4, 122, 'star', 'gold', { w: 0.28, wEnd: 1.8 });
      ringOf(e.x, e.y, n, -k * 0.4, 102, 'orb', 'purple', { w: -0.28, wEnd: 1.8 });
    },
    st5_seraph: (e, a, k) => {
      fanOf(e.x, e.y, a, byRank([3, 3, 5, 5]), 0.16, 178, 'rice', k % 2 ? 'gold' : 'purple');
      fanOf(e.x, e.y, a, byRank([1, 2, 3, 3]), 0.34, 128, 'star', k % 2 ? 'purple' : 'white');
    }
  };

  function currentPattern(e) {
    const s = getState();
    if (e.kind === 'mid') return e.phase === 1 ? patternBook[s.chapterIndex].mid : patternBook[s.chapterIndex].spells[0];
    return s.hiddenBoss ? codaBook[e.phase] : patternBook[s.chapterIndex].spells[e.phase];
  }

  function volley(enemy) {
    const n = enemy.volley++;
    if (enemy.kind === 'boss' || enemy.kind === 'mid') {
      enemy.cooldown = currentPattern(enemy).fire(enemy, n);
      return;
    }
    const r = getState().rank;
    mobStyles[enemy.kind](enemy, aimFrom(enemy.x, enemy.y), n);
    enemy.cooldown = SPIRITS[enemy.kind].interval * RANKS[r].cooldown - 0.1 * r;
  }

  return { advanceBullet, flushSpawned, clearSpawned, currentPattern, volley };
}

export function followConvoy(enemy) {
  const t = enemy.age * 1.24, side = enemy.side;
  if (enemy.elite) {
    // Elite enemies glide smoothly down to a hover altitude, sway gracefully, then depart
    const hoverY = enemy.hoverY || 145;
    const enter = Math.min(1, t / 1.4);
    const leave = Math.max(0, t - 6.2);
    enemy.x = enemy.baseX + side * 38 * Math.sin(t * 1.05);
    enemy.y = -40 + (hoverY + 40) * (1 - (1 - enter) ** 2) + leave * leave * 38;
    return;
  }
  if (enemy.kind === 'st1_koi') {
    enemy.x = enemy.baseX + side * 86 * Math.sin(t * 1.8);
    enemy.y = -36 + 106 * t + 18 * Math.cos(t * 3.2);
  } else if (enemy.kind === 'st2_jelly') {
    enemy.x = enemy.baseX + side * 52 * Math.sin(t * 1.1);
    enemy.y = -40 + 78 * t + 26 * Math.sin(t * 2.6);
  } else if (enemy.kind === 'st3_tengu') {
    enemy.x = WIDTH / 2 + side * (250 - 155 * t) + side * 35 * Math.sin(t * 2.4);
    enemy.y = 42 + 64 * t + 42 * Math.sin(t * 1.4);
  } else if (enemy.kind === 'st4_owl') {
    enemy.x = enemy.baseX + side * 124 * Math.sin(t * 1.35);
    enemy.y = -38 + 94 * t + 36 * Math.abs(Math.cos(t * 1.6));
  } else if (enemy.kind === 'mob2') {
    enemy.x = enemy.baseX + side * 72 * Math.sin(2 * t);
    enemy.y = -35 + t * 94 + 22 * Math.sin(3 * t);
  } else if (enemy.kind === 'mob3') {
    enemy.x = WIDTH / 2 + side * 170 * Math.sin(t * 1.5);
    enemy.y = -48 + 87 * t + 53 * Math.abs(Math.sin(t * 2));
  } else if (enemy.kind === 'mob4') {
    enemy.x = enemy.baseX + side * 91 * Math.sin(t * 0.8);
    enemy.y = -45 + 71 * Math.min(t, 2.5) + 143 * Math.max(0, t - 4.1);
  } else if (enemy.kind === 'mob5') {
    enemy.x = WIDTH / 2 + side * (72 * Math.cos(t * 1.7) + 107 * Math.sin(t * 0.6));
    enemy.y = -60 + 86 * t + 54 * Math.sin(t * 1.7);
  } else if (enemy.kind === 'fox') {
    enemy.x = enemy.baseX + side * 99 * Math.sin(t * 1.35);
    enemy.y = -35 + 99 * t;
  } else if (enemy.kind === 'crane') {
    enemy.x = WIDTH / 2 + side * (310 - 132 * t);
    enemy.y = 54 + 30 * t + 54 * Math.sin(t * 0.85);
  } else if (enemy.kind === 'moth') {
    enemy.x = enemy.baseX + 107 * Math.sin(t * 1.45) * side;
    enemy.y = -40 + 92 * t + 47 * Math.sin(2.9 * t);
  } else if (enemy.kind === 'turtle') {
    enemy.x = enemy.baseX + side * 48 * Math.sin(t * 0.9);
    enemy.y = -40 + 77 * Math.min(t, 2.6) + 92 * Math.max(0, t - 5.3);
  } else {
    enemy.x = enemy.baseX + side * 97 * Math.sin(t * 0.82);
    enemy.y = -45 + 31 * t + 104 * Math.abs(Math.sin(t * 0.79)) + 96 * Math.max(0, t - 5);
  }
}
