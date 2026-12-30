import {
  WIDTH, HEIGHT, TAU, MAX_POWER,
  ECLIPSE_DURATION, ECLIPSE_MAX, EXTEND_INTERVAL, SEAL_DURATION,
  ASSET_PATHS, OPTIONAL_ASSETS, ART_SCALE2,
  LOADOUTS, RANKS, CHAPTERS, CODA, PROLOGUES, EXCHANGES, ENDINGS
} from './data.js';
import { createAudioEngine, OVERTURE, MUSIC_BOOK, HIDDEN_THEME } from './audio.js';
import { FORMS, SPIRITS, STAGE_ROSTERS, clamp, rnd, createBulletEngine, followConvoy } from './patterns.js';
import { createRenderer } from './render.js';

// ---- DOM References -------------------------------------------------------
const canvas = document.querySelector('#game');
const scoreLabel = document.querySelector('#score');
const lifeLabel = document.querySelector('#life');
const phaseBadgeEl = document.querySelector('#phase-badge');
const eclipseGaugeBar = document.querySelector('#eclipse-bar');
const eclipsePctLabel = document.querySelector('#eclipse-pct');
const powerLabel = document.querySelector('#power');
const chordLabel = document.querySelector('#chord-label');
const beatPulseEl = document.querySelector('#beat-pulse');
const chapterNameEl = document.querySelector('#chapter-name');
const extendTargetEl = document.querySelector('#extend-target');
const extendNoticeEl = document.querySelector('#extend-notice');
const captureNoticeEl = document.querySelector('#capture');
const bgmToastEl = document.querySelector('#bgm-toast');

const bossPanel = document.querySelector('#boss');
const bossNameEl = document.querySelector('#boss-name');
const bossStarsEl = document.querySelector('#boss-stars');
const spellBonusEl = document.querySelector('#spell-bonus');
const meterLabelEl = document.querySelector('#meter-label');
const bossHP = document.querySelector('#boss-hp');

const overlay = document.querySelector('#overlay');
const titlePortrait = document.querySelector('#title-portrait');
const heading = document.querySelector('#heading');
const description = document.querySelector('#description');
const resultStatsEl = document.querySelector('#result-stats');
const setupControlsEl = document.querySelector('#setup-controls');
const pilotSelect = document.querySelector('#pilot');
const loadoutEl = document.querySelector('#loadout');
const rankSelect = document.querySelector('#rank');
const startStageSelect = document.querySelector('#start-stage');
const actionBtn = document.querySelector('#action');
const skipDialogueBtn = document.querySelector('#skip-dialogue');
const resumeBtn = document.querySelector('#resume');
const secondaryBtn = document.querySelector('#secondary-action');
const folioDetails = document.querySelector('#folio');
const folioSummary = document.querySelector('#folio-summary');
const folioList = document.querySelector('#folio-list');
const saveErrorEl = document.querySelector('#save-error');

const musicBtn = document.querySelector('#music');
const pauseBtn = document.querySelector('#pause');
const phaseBtn = document.querySelector('#phase-flip');
const eclipseBtn = document.querySelector('#eclipse-btn');
const autoBombBtn = document.querySelector('#autobomb');
const autoPilotBtn = document.querySelector('#autopilot');

const dialogueSpeakerWrap = document.querySelector('#dialogue-speaker-wrap');
const dialogueSpeakerEl = document.querySelector('#dialogue-speaker');
const portraitLeftSlot = document.querySelector('#portrait-left');
const portraitRightSlot = document.querySelector('#portrait-right');
const portraitLeftImg = document.querySelector('#portrait-left-img');
const portraitRightImg = document.querySelector('#portrait-right-img');

// ---- Core State -----------------------------------------------------------
const artwork = {};
const keys = new Set();
const movement = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);
const firing = new Set(['KeyZ', 'Space']);

const state = {
  artwork,
  mode: 'title', // title | playing | paused | dialogue | intermission | clear | over | practiceResult
  rank: 1,
  chapterIndex: 0,
  chapter: CHAPTERS[0],
  hiddenBoss: false,
  queenEclipsed: false,
  stage: 'approach', // approach | crossing | midReward | beacon | final | finalReward
  practice: null, // { chapterIndex, spellSlot, isCoda } | null
  player: {
    pilot: 'rabbit', facing: 'north', flip: false, lean: 0,
    x: WIDTH / 2, y: HEIGHT - 88, radius: 2.4,
    life: 3, invincible: 0, hitPending: 0, focus: false,
    phase: 'full', // 'full' (満月・白) | 'new' (新月・黒)
    phaseBlend: 0  // 0 = full, 1 = new
  },
  enemies: [],
  bullets: [],
  shots: [],
  drops: [],
  sparks: [],
  popups: [],
  score: 0,
  graze: 0,
  absorbed: 0,
  power: 0,
  eclipseGauge: ECLIPSE_MAX,
  eclipseLeft: 0,
  eclipseX: WIDTH / 2,
  chordChain: 0,
  chordTimer: 0,
  maxChordChain: 0,
  flipCooldown: 0,
  beat: { bpm: 140, beatDur: 0.428, beatIndex: 0, beatPhase: 0, beatDist: 0, onBeat: false, beatPulse: 0 },
  nextExtendScore: EXTEND_INTERVAL,
  dropIndex: 0,
  powerSlot: 0,
  age: 0,
  routeTime: 0,
  scenery: 0,
  scrollTime: 0,
  nextWave: 0,
  nextShot: 0,
  warning: null,
  rewardTime: 0,
  lastTick: 99,
  captureTime: 0,
  extendTime: 0,
  shakeMag: 0,
  shakeX: 0,
  shakeY: 0,
  hitStop: 0,
  slowMo: 0,
  flash: 0,
  spellBgAlpha: 0,
  stageBanner: null,
  runStats: { misses: 0, eclipsesUsed: 0, goldCaptures: 0, silverCaptures: 0, fullRun: true }
};

let pointer = null;
let touchMode = false;
let bgmToastTimer = null;

// Dialogue queue controller
let dialogueQueue = [];
let dialogueIndex = 0;
let dialogueContext = null; // { enemyArt, enemyName, title, onDone }

// ---- Persistence (Folio Gold/Silver + Checkpoint + Assist) ----------------
const SAVE_PREFIX = 'tideline.v2.';
const LEGACY_PREFIX = 'tideline.v1.';

function storageGet(prefix, key) {
  try {
    const raw = localStorage.getItem(prefix + key);
    return raw == null ? null : JSON.parse(raw);
  } catch {
    saveErrorEl.hidden = false;
    return null;
  }
}

function storageSet(key, val) {
  try {
    if (val === null) localStorage.removeItem(SAVE_PREFIX + key);
    else localStorage.setItem(SAVE_PREFIX + key, JSON.stringify(val));
  } catch {
    saveErrorEl.hidden = false;
  }
}

const folioChapters = [
  ...CHAPTERS.map(c => ({
    index: c.index,
    isCoda: false,
    title: c.title,
    spells: c.spells,
    notes: c.spellNotes
  })),
  {
    index: 4,
    isCoda: true,
    title: CODA.title,
    spells: CODA.spells.slice(1),
    notes: CODA.spellNotes.slice(1)
  }
];

// Map: spellName -> 'gold' | 'silver'
const folioRecords = new Map();
{
  const savedV2 = storageGet(SAVE_PREFIX, 'folio') || {};
  for (const [k, v] of Object.entries(savedV2)) {
    if (v === 'gold' || v === 'silver') folioRecords.set(k, v);
  }
  // Migrate legacy v1 captures as silver if not already present
  for (const ch of folioChapters) {
    for (const sp of ch.spells) {
      if (!folioRecords.has(sp) && storageGet(LEGACY_PREFIX, sp) === true) {
        folioRecords.set(sp, 'silver');
      }
    }
  }
}

function saveFolio() {
  storageSet('folio', Object.fromEntries(folioRecords));
}

function recordSpellTier(name, tier) {
  const prev = folioRecords.get(name);
  if (prev === 'gold') return { improved: false, prev };
  if (prev === 'silver' && tier === 'silver') return { improved: false, prev };
  folioRecords.set(name, tier);
  saveFolio();
  renderFolio();
  return { improved: true, prev };
}

const assist = { bomb: false, pilot: false };
{
  const savedAssist = storageGet(SAVE_PREFIX, 'assist') || storageGet(LEGACY_PREFIX, 'assist');
  if (savedAssist) Object.assign(assist, savedAssist);
}

const SECTIONS = { approach: '', beacon: ' 後半', boss: ' ボス戦', coda: ' 終幕の後' };
let checkpoint = storageGet(SAVE_PREFIX, 'checkpoint') || storageGet(LEGACY_PREFIX, 'checkpoint');

function saveCheckpoint(index, section) {
  if (state.practice) return;
  checkpoint = {
    index, section,
    pilot: state.player.pilot,
    rank: state.rank,
    life: state.player.life,
    power: state.power,
    score: state.score,
    graze: state.graze,
    eclipseGauge: Math.round(state.eclipseGauge),
    dropIndex: state.dropIndex,
    powerSlot: state.powerSlot ?? 0
  };
  storageSet('checkpoint', checkpoint);
}

function validCheckpoint(c) {
  const section = c?.section ?? 'approach';
  return c && Number.isInteger(c.index) && c.index >= 0 && c.index < CHAPTERS.length &&
    Object.hasOwn(SECTIONS, section) && (c.index > 0 || section !== 'approach') &&
    (section !== 'coda' || c.index === CHAPTERS.length - 1) &&
    Object.hasOwn(LOADOUTS, c.pilot) && Number.isInteger(c.rank) && c.rank >= 0 && c.rank < 4 &&
    ['life', 'power', 'score', 'graze', 'dropIndex', 'powerSlot'].every(k => Number.isSafeInteger(c[k]) && c[k] >= 0) &&
    c.life > 0 && c.power <= MAX_POWER && c.dropIndex < 10 && c.powerSlot < 10;
}

// ---- Subsystems -----------------------------------------------------------
function showBgmToast(track) {
  if (!track) return;
  musicBtn.title = '♪ ' + track.title;
  bgmToastEl.textContent = '♪ ' + track.title;
  bgmToastEl.classList.add('visible');
  clearTimeout(bgmToastTimer);
  bgmToastTimer = setTimeout(() => bgmToastEl.classList.remove('visible'), 3600);
}

const audio = createAudioEngine(showBgmToast);
const bulletsEngine = createBulletEngine(() => state);
const renderer = createRenderer(canvas);

function pickCurrentTrack() {
  if (state.mode === 'title') return OVERTURE;
  const boss = state.stage === 'final' || state.stage === 'finalReward';
  if (state.hiddenBoss && boss) return HIDDEN_THEME;
  return MUSIC_BOOK[state.chapterIndex][Number(boss)];
}

function syncAudio() {
  audio.sync(state.mode, pickCurrentTrack);
  if (audio.isReady()) {
    musicBtn.textContent = audio.isEnabled() ? '♪ 音 ON' : '♪ 音 OFF';
    musicBtn.setAttribute('aria-pressed', String(audio.isEnabled()));
  }
}

// ---- Assist helpers -------------------------------------------------------
function assistRank() {
  return ['playing', 'paused', 'dialogue', 'intermission'].includes(state.mode)
    ? state.rank
    : Number(rankSelect.value);
}
const autoPilotOn = () => assist.pilot && assistRank() === 0;
const autoEclipseOn = () => (assist.bomb && assistRank() <= 1) || autoPilotOn();

function refreshAssist() {
  const r = assistRank();
  autoBombBtn.hidden = r > 1;
  autoPilotBtn.hidden = r > 0;
  autoBombBtn.textContent = '自動月蝕 ' + (autoEclipseOn() ? 'ON' : 'OFF');
  autoBombBtn.setAttribute('aria-pressed', String(autoEclipseOn()));
  autoBombBtn.disabled = autoPilotOn();
  autoPilotBtn.textContent = 'オート ' + (autoPilotOn() ? 'ON' : 'OFF');
  autoPilotBtn.setAttribute('aria-pressed', String(autoPilotOn()));
  storageSet('assist', assist);
}

// ---- Artwork Loading ------------------------------------------------------
function getPortraitSrc(key, fallbackKey) {
  if (artwork[key]) return artwork[key].src;
  if (fallbackKey && artwork[fallbackKey]) return artwork[fallbackKey].src;
  return '';
}

function previewPilot() {
  const choice = LOADOUTS[pilotSelect.value];
  loadoutEl.textContent = choice.info;
  const src = getPortraitSrc(choice.portrait, choice.fallbackPortrait);
  if (src) titlePortrait.src = src;
}

async function loadArtwork() {
  const loadOne = async (name, url, optional = false) => {
    try {
      const pic = new Image();
      pic.src = url;
      await pic.decode();
      pic.artScale = ART_SCALE2.has(name) ? 2 : 1;
      artwork[name] = pic;
    } catch (err) {
      if (!optional) throw err;
    }
  };
  await Promise.all([
    ...Object.entries(ASSET_PATHS).map(([k, u]) => loadOne(k, u, false)),
    ...Object.entries(OPTIONAL_ASSETS).map(([k, u]) => loadOne(k, u, true))
  ]);
  previewPilot();
  actionBtn.disabled = false;
  actionBtn.textContent = '出撃';
}

// ---- Folio & Movement Practice UI -----------------------------------------
function renderFolio() {
  const total = folioChapters.reduce((n, c) => n + c.spells.length, 0);
  let gold = 0, silver = 0;
  for (const v of folioRecords.values()) {
    if (v === 'gold') gold++;
    else if (v === 'silver') silver++;
  }
  folioSummary.textContent = `楽章録　◉完奏 ${gold} ／ ◐変奏 ${silver}　（計 ${gold + silver} / ${total}）`;
  folioList.replaceChildren();

  for (const ch of folioChapters) {
    const box = document.createElement('div');
    box.className = 'folio-chapter';
    const chGold = ch.spells.filter(s => folioRecords.get(s) === 'gold').length;
    const chAny = ch.spells.filter(s => folioRecords.has(s)).length;

    const head = document.createElement('div');
    head.className = 'folio-chapter-title';
    head.textContent = (ch.isCoda ? '裏譜　' : `第${ch.index + 1}幕　`) + ch.title + `（◉${chGold} / 計${chAny}/${ch.spells.length}）`;
    box.append(head);

    ch.spells.forEach((spellName, idx) => {
      const tier = folioRecords.get(spellName);
      const row = document.createElement('div');
      row.className = 'folio-item';

      const badge = document.createElement('span');
      badge.className = 'folio-badge ' + (tier || 'none');
      badge.textContent = tier === 'gold' ? '◉' : tier === 'silver' ? '◐' : '○';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'folio-name';
      title.textContent = spellName;
      const note = document.createElement('div');
      note.className = 'folio-note';
      note.textContent = ch.notes[idx] || '';
      info.append(title, note);

      const tryBtn = document.createElement('button');
      tryBtn.type = 'button';
      tryBtn.className = 'folio-try';
      tryBtn.textContent = '練習';
      tryBtn.addEventListener('click', () => {
        const spellSlot = ch.isCoda ? idx + 1 : idx;
        startSpellPractice(ch.index, spellSlot, ch.isCoda);
      });

      row.append(badge, info, tryBtn);
      box.append(row);
    });
    folioList.append(box);
  }
}

// ---- Effects & Chord Chain Helpers ----------------------------------------
function addShake(mag) { state.shakeMag = Math.max(state.shakeMag, mag); }

function spawnSparks(x, y, n, color, speed = 150, time = 0.3, size = 3) {
  if (state.sparks.length > 440) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7);
    state.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, time: time * (0.6 + Math.random() * 0.7), color, size });
  }
}

function spawnRing(x, y, color, r0 = 14, r1 = 150, time = 0.45) {
  state.sparks.push({ ring: true, x, y, color, r0, r1, time, maxTime: time });
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = i * TAU / count + Math.random() * 0.4;
    const speed = 36 + Math.random() * 155;
    state.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, time: 0.52, color });
  }
}

function addPopup(x, y, text, color = '#ffe8a8') {
  if (state.popups.length > 26) state.popups.shift();
  state.popups.push({ x, y, text, color, time: 0.95 });
}

function getChordMultiplier(chain = state.chordChain) {
  return 1 + Math.min(3.0, Math.floor(chain / 4) * 0.25);
}

function getChordTierName(chain = state.chordChain) {
  if (chain >= 40) return '満月協奏';
  if (chain >= 24) return '七和音';
  if (chain >= 12) return '三和音';
  if (chain >= 4) return '二和音';
  return '単音';
}

function addChordResonance(x, y, amount = 1) {
  const prevTier = Math.floor(state.chordChain / 4);
  state.chordChain += amount;
  state.maxChordChain = Math.max(state.maxChordChain, state.chordChain);
  state.chordTimer = 3.2;
  const nextTier = Math.floor(state.chordChain / 4);
  if (nextTier > prevTier && nextTier <= 12) {
    const mul = getChordMultiplier(state.chordChain);
    audio.soundCue('resonance');
    addPopup(x, y - 14, `♪ ${getChordTierName(state.chordChain)} ×${mul.toFixed(2)}`, '#ffe89c');
  }
}

function addEclipseGauge(amount) {
  const wasFull = state.eclipseGauge >= ECLIPSE_MAX;
  state.eclipseGauge = Math.min(ECLIPSE_MAX, state.eclipseGauge + amount);
  if (!wasFull && state.eclipseGauge >= ECLIPSE_MAX) {
    audio.soundCue('resonance');
    spawnRing(state.player.x, state.player.y, '#ffe49e', 16, 120, 0.42);
    addPopup(state.player.x, state.player.y - 26, '月蝕解放 READY!!', '#ffe699');
  }
}

function convertBulletsToNotes(asDrops = false) {
  let n = 0;
  const mul = getChordMultiplier();
  for (const b of state.bullets) {
    if (b.delay > 0) continue;
    n++;
    if (asDrops && n <= 160) {
      state.drops.push({
        kind: 'note',
        x: b.x, y: b.y,
        collect: true,
        noteVal: Math.round(90 * mul),
        color: b.phase === 'full' ? '#fff2b2' : '#d5b3ff'
      });
    } else if (n <= 260) {
      state.sparks.push({ x: b.x, y: b.y, vx: rnd(-45, 45), vy: rnd(-65, 5), time: 0.75, color: '#ffe9a0', home: true, size: 3.5 });
    }
  }
  state.bullets = [];
  bulletsEngine.clearSpawned();
  if (n && !asDrops) {
    state.score += Math.round(n * 20 * mul);
    audio.soundCue('cancel');
    updateHUD();
  } else if (n && asDrops) {
    audio.soundCue('cancel');
  }
}

// ---- HUD & Movement Bonus -------------------------------------------------
function computeSpellBonus(enemy) {
  if (!enemy || !enemy.captureName || enemy.spellState === 'failed') return 0;
  const maxDur = enemy.kind === 'mid' ? SEAL_DURATION : (enemy.phase === 4 ? 55 : 42);
  const left = Math.max(0, (enemy.kind === 'mid' ? enemy.sealLeft : enemy.timer) ?? 0);
  const ratio = 0.3 + 0.7 * (left / maxDur);
  const tierMul = enemy.spellState === 'gold' ? 1 : 0.5;
  return Math.round((enemy.maxBonus * ratio * tierMul) / 10) * 10;
}

function updateBossHP(enemy) {
  bossHP.max = enemy.maxHP;
  bossHP.value = enemy.hp;
  const isBoss = enemy.kind === 'boss';
  const left = isBoss ? enemy.timer : (enemy.phase === 2 ? enemy.sealLeft : null);
  const clock = left != null ? `${Math.ceil(left)}秒` : '前奏';
  meterLabelEl.textContent = `HP ${Math.ceil(enemy.hp)} / ${Math.ceil(enemy.maxHP)} · ${clock}`;

  if (isBoss) {
    const rem = Math.max(1, 5 - enemy.phase);
    bossStarsEl.textContent = '♪'.repeat(rem) + '·'.repeat(4 - rem);
  } else {
    bossStarsEl.textContent = enemy.phase === 2 ? '♪ 楽章' : '◇ 前奏';
  }

  const inSpell = isBoss || enemy.phase === 2;
  if (!inSpell) {
    spellBonusEl.textContent = '';
    spellBonusEl.className = '';
  } else if (enemy.spellState === 'gold' && enemy.captureName) {
    spellBonusEl.textContent = `◉ 完奏ボーナス ${computeSpellBonus(enemy).toLocaleString()}`;
    spellBonusEl.className = 'gold';
  } else if (enemy.spellState === 'silver' && enemy.captureName) {
    spellBonusEl.textContent = `◐ 変奏ボーナス ${computeSpellBonus(enemy).toLocaleString()} (月蝕)`;
    spellBonusEl.className = 'silver';
  } else {
    spellBonusEl.textContent = '× 楽章途絶';
    spellBonusEl.className = 'failed';
  }
}

function updateHUD() {
  if (!state.practice && state.score >= state.nextExtendScore) {
    const gained = 1 + Math.floor((state.score - state.nextExtendScore) / EXTEND_INTERVAL);
    state.nextExtendScore += gained * EXTEND_INTERVAL;
    state.player.life += gained;
    audio.soundCue('extend');
    state.extendTime = 2.2;
    extendNoticeEl.hidden = false;
    extendNoticeEl.textContent = 'EXTEND!! 残機＋' + gained;
  }
  extendTargetEl.textContent = state.practice
    ? `楽章練習（${RANKS[state.rank].name}）`
    : '次の残機 ' + state.nextExtendScore.toLocaleString('ja-JP') + '点';

  const gaugePct = Math.floor(state.eclipseGauge);
  const ready = state.eclipseGauge >= ECLIPSE_MAX;
  eclipseGaugeBar.value = gaugePct;
  eclipseGaugeBar.classList.toggle('ready', ready);
  eclipsePctLabel.textContent = ready ? 'MAX' : `${gaugePct}%`;
  eclipsePctLabel.classList.toggle('ready', ready);

  const isFull = state.player.phase === 'full';
  phaseBadgeEl.textContent = isFull ? '🌕 満月(白)' : '🌑 新月(黒)';
  phaseBadgeEl.className = 'phase-badge ' + (isFull ? 'full' : 'new');
  phaseBtn.textContent = isFull ? '月相反転 [満月]' : '月相反転 [新月]';
  eclipseBtn.textContent = ready ? '月蝕解放 READY' : `月蝕 ${gaugePct}%`;
  eclipseBtn.classList.toggle('ready', ready);

  scoreLabel.textContent = String(state.score).padStart(7, '0');
  const lives = Math.max(0, state.player.life);
  lifeLabel.textContent = lives <= 6 ? '☽'.repeat(lives) || '—' : `☽×${lives}`;

  const mul = getChordMultiplier();
  chordLabel.textContent = state.chordChain > 0 ? `♪${state.chordChain} ×${mul.toFixed(2)}` : '×1.00';
  chordLabel.classList.toggle('chord-hot', state.chordChain >= 12);

  powerLabel.textContent = state.power >= MAX_POWER ? 'MAX' : `${state.power + 1}/10`;
  powerLabel.classList.toggle('power-max', state.power >= MAX_POWER);
}

// ---- Movement Completion / Gold(完奏) & Silver(変奏) ----------------------
function finishSpell(enemy) {
  const name = enemy.captureName;
  const tier = enemy.spellState;
  enemy.captureName = null;
  if (!name) return;

  if (tier === 'failed') {
    captureNoticeEl.className = 'failed';
    captureNoticeEl.textContent = `楽章終結「${name}」（被弾／時間切れ）`;
    captureNoticeEl.hidden = false;
    state.captureTime = 2.4;
    return;
  }

  const bonus = computeSpellBonus(enemy);
  state.score += bonus;
  updateHUD();

  if (tier === 'gold') {
    state.runStats.goldCaptures++;
    audio.soundCue('captureGold');
  } else {
    state.runStats.silverCaptures++;
    audio.soundCue('captureSilver');
  }

  const { improved, prev } = recordSpellTier(name, tier);
  captureNoticeEl.className = tier;
  const badge = tier === 'gold' ? '◉ 完奏（金） FULL CADENCE!!' : '◐ 変奏（銀） VARIATION CLEAR!';
  const suffix = improved
    ? (prev === 'silver' ? ' 【完奏へ昇格！】' : ' 【楽章録収録】')
    : '';
  captureNoticeEl.textContent = `${badge} ＋${bonus.toLocaleString()}${suffix}`;
  captureNoticeEl.hidden = false;
  state.captureTime = 3.2;
}

// ---- Dialogue Engine (Multi-turn with Portraits) --------------------------
function resolveEnemyPortrait(ch, isFinal, isHidden) {
  if (isHidden) return getPortraitSrc('portrait_urone', 'urone') || getPortraitSrc('boss5');
  if (isFinal) return getPortraitSrc(ch.bossPortrait, ch.boss);
  return getPortraitSrc(ch.mid);
}

function startDialogue(lines, ctx) {
  dialogueQueue = lines;
  dialogueIndex = 0;
  dialogueContext = ctx;
  setMode('dialogue');
  renderDialogueStep();
}

function renderDialogueStep() {
  const entry = dialogueQueue[dialogueIndex];
  if (!entry) {
    const done = dialogueContext?.onDone;
    dialogueContext = null;
    if (done) done();
    else setMode('playing');
    return;
  }
  const pilot = LOADOUTS[state.player.pilot];
  heading.textContent = dialogueContext.title || '会敵';

  const leftSrc = getPortraitSrc(pilot.portrait, pilot.fallbackPortrait);
  const rightSrc = dialogueContext.enemyArt || '';

  if (leftSrc) {
    portraitLeftImg.src = leftSrc;
    portraitLeftSlot.hidden = false;
  } else {
    portraitLeftSlot.hidden = true;
  }
  if (rightSrc) {
    portraitRightImg.src = rightSrc;
    portraitRightSlot.hidden = false;
  } else {
    portraitRightSlot.hidden = true;
  }

  const isNarrator = entry.side === 'narrator';
  const isLeft = entry.side === 'left';
  portraitLeftSlot.className = 'portrait-slot left ' + (isLeft ? 'active' : 'inactive');
  portraitRightSlot.className = 'portrait-slot right ' + (!isLeft && !isNarrator ? 'active' : 'inactive');

  dialogueSpeakerWrap.hidden = false;
  dialogueSpeakerEl.textContent = entry.speaker || (isLeft ? pilot.name : dialogueContext.enemyName || '');
  dialogueSpeakerEl.className = 'dialogue-speaker ' + (isNarrator ? 'narrator' : isLeft ? 'player' : 'enemy');

  description.textContent = entry.text;
  const isLast = dialogueIndex >= dialogueQueue.length - 1;
  actionBtn.textContent = isLast ? (dialogueContext.finalBtn || '戦闘開始') : `次へ（${dialogueIndex + 1}/${dialogueQueue.length}）`;
  actionBtn.focus();
}

function advanceDialogue() {
  dialogueIndex++;
  renderDialogueStep();
}

function skipDialogue() {
  const done = dialogueContext?.onDone;
  dialogueQueue = [];
  dialogueContext = null;
  if (done) done();
  else setMode('playing');
}

function startEncounterDialogue(final, farewell, onDone) {
  const id = state.hiddenBoss ? 10 : state.chapterIndex * 2 + Number(final);
  const [arrivalLines, farewellLines] = EXCHANGES[state.player.pilot][id];
  const lines = farewell ? farewellLines : arrivalLines;
  const enemyName = state.chapter.names[Number(final)];
  const enemyArt = resolveEnemyPortrait(state.chapter, final, state.hiddenBoss);
  startDialogue(lines, {
    title: farewell ? '戦いのあと' : (state.hiddenBoss ? '裏譜・会敵' : '会敵'),
    enemyName,
    enemyArt,
    finalBtn: farewell ? '先へ' : '戦闘開始',
    onDone
  });
}

// ---- Drop / Power / Moon Phase / Eclipse Burst Mechanics ------------------
function nextDrop() {
  if (state.dropIndex === 0) state.powerSlot = Math.floor(Math.random() * 10);
  const extraPower = state.chapterIndex <= 1 && state.power < 5 && state.dropIndex === (state.powerSlot + 5) % 10;
  const isPower = state.dropIndex === state.powerSlot || extraPower;
  state.dropIndex = (state.dropIndex + 1) % 10;
  if (isPower) return state.power >= MAX_POWER ? 'starBonus' : 'power';
  return 'coin';
}

function flipPhase() {
  if (state.mode !== 'playing' || state.flipCooldown > 0) return;
  const p = state.player;
  p.phase = p.phase === 'full' ? 'new' : 'full';
  state.flipCooldown = 0.08;
  audio.soundCue('phaseFlip', p.phase);
  const ringCol = p.phase === 'full' ? '#fff4c8' : '#b28cff';
  spawnRing(p.x, p.y, ringCol, 12, 76, 0.28);
  spawnSparks(p.x, p.y, 8, ringCol, 130, 0.25, 2.5);
  // Resonance pull: flipping phase magnetically pulls all items on screen (replaces Touhou top border line)
  for (const item of state.drops) item.collect = true;
  updateHUD();
}

function canEclipse() {
  return state.mode === 'playing' && state.eclipseGauge >= ECLIPSE_MAX && state.eclipseLeft <= 0 && !state.warning &&
    state.stage !== 'finalReward' && state.stage !== 'midReward';
}

function useEclipse() {
  if (!canEclipse()) return;
  if (state.chapterIndex === 4 && state.stage === 'final' && !state.hiddenBoss) {
    state.queenEclipsed = true;
  }
  state.runStats.eclipsesUsed++;
  // Gold (完奏) -> Silver (変奏) downgrade on Eclipse Burst use
  for (const enemy of state.enemies) {
    if (enemy.captureName && enemy.spellState === 'gold') {
      enemy.spellState = 'silver';
      updateBossHP(enemy);
    }
  }
  audio.soundCue('eclipse');
  addShake(8);
  spawnRing(state.player.x, state.player.y, LOADOUTS[state.player.pilot].color, 18, 290, 0.58);
  state.eclipseGauge = 0;
  state.eclipseX = state.player.x;
  state.eclipseLeft = ECLIPSE_DURATION;
  state.player.hitPending = 0;
  state.player.invincible = Math.max(state.player.invincible, ECLIPSE_DURATION + 0.35);
  // Convert all enemy bullets on screen into musical note score items!
  convertBulletsToNotes(true);

  for (const enemy of [...state.enemies]) {
    if (enemy.hp > 0 && enemy.age >= 0 && enemy.x >= 0 && enemy.x <= WIDTH && enemy.y >= 0 && enemy.y <= HEIGHT) {
      const inPillar = Math.abs(enemy.x - state.eclipseX) <= 62 + enemy.radius;
      const dmg = state.player.pilot === 'ember' ? (inPillar ? 210 : 40) : 95;
      damageEnemy(enemy, dmg);
    }
  }
  updateHUD();
}

// ---- Stage & Boss Lifecycle -----------------------------------------------
function resetGame(startStageIdx = 0) {
  state.practice = null;
  state.rank = Number(rankSelect.value);
  queueMicrotask(refreshAssist);
  captureNoticeEl.hidden = true;
  extendNoticeEl.hidden = true;
  state.captureTime = 0;
  state.extendTime = 0;
  audio.resetTrack();

  const rCfg = RANKS[state.rank];
  state.nextExtendScore = EXTEND_INTERVAL;
  state.eclipseGauge = rCfg.startEclipse;
  state.eclipseLeft = 0;
  state.dropIndex = 0;
  state.score = 0;
  state.graze = 0;
  state.absorbed = 0;
  state.chordChain = 0;
  state.chordTimer = 0;
  state.maxChordChain = 0;
  state.flipCooldown = 0;
  state.power = startStageIdx === 0 ? 0 : Math.min(MAX_POWER, startStageIdx * 2 + 1);
  state.player = {
    pilot: pilotSelect.value,
    facing: 'north', flip: false, lean: 0,
    x: WIDTH / 2, y: HEIGHT - 88, radius: 2.4,
    life: rCfg.startLife, invincible: 0, hitPending: 0,
    focus: false, phase: 'full', phaseBlend: 0
  };
  state.runStats = { misses: 0, eclipsesUsed: 0, goldCaptures: 0, silverCaptures: 0, fullRun: startStageIdx === 0 };
  touchMode = matchMedia('(pointer: coarse)').matches;

  if (startStageIdx === 5) {
    state.power = MAX_POWER;
    enterChapter(4);
    spawnBoss(true, true);
    return;
  }
  enterChapter(startStageIdx);
}

function enterChapter(index) {
  state.hiddenBoss = false;
  state.queenEclipsed = false;
  state.chapterIndex = index;
  state.chapter = CHAPTERS[index];
  chapterNameEl.textContent = `${state.chapter.act}　${state.chapter.title}`;
  state.player.x = WIDTH / 2;
  state.player.y = HEIGHT - 88;
  state.player.facing = 'north';
  state.player.flip = false;
  state.player.lean = 0;
  state.player.invincible = 1.2;
  state.eclipseLeft = 0;
  state.rewardTime = 0;
  state.enemies = [];
  state.bullets = [];
  state.shots = [];
  state.sparks = [];
  state.popups = [];
  state.drops = [];
  state.age = 0;
  state.nextWave = 0;
  state.nextShot = 0;
  state.stage = 'approach';
  state.routeTime = 0;
  state.scenery = 0;
  state.warning = null;
  state.scrollTime = 0;
  state.spellBgAlpha = 0;
  state.stageBanner = {
    act: state.chapter.act,
    title: state.chapter.title,
    subtitle: state.chapter.subtitle,
    left: 3.8
  };
  bossPanel.hidden = true;
  keys.clear();
  pointer = null;
  updateHUD();
}

function startSpellPractice(chIdx, spellSlot, isCoda) {
  state.rank = Number(rankSelect.value);
  queueMicrotask(refreshAssist);
  captureNoticeEl.hidden = true;
  extendNoticeEl.hidden = true;
  state.captureTime = 0;
  state.extendTime = 0;
  audio.resetTrack();

  state.practice = { chapterIndex: chIdx, spellSlot, isCoda };
  state.score = 0;
  state.graze = 0;
  state.absorbed = 0;
  state.chordChain = 0;
  state.chordTimer = 0;
  state.maxChordChain = 0;
  state.power = Math.min(MAX_POWER, Math.max(5, chIdx * 2 + 2));
  if (isCoda) state.power = MAX_POWER;
  state.eclipseGauge = ECLIPSE_MAX;
  state.eclipseLeft = 0;
  state.player = {
    pilot: pilotSelect.value,
    facing: 'north', flip: false, lean: 0,
    x: WIDTH / 2, y: HEIGHT - 88, radius: 2.4,
    life: 1, invincible: 1.2, hitPending: 0,
    focus: false, phase: 'full', phaseBlend: 0
  };
  state.runStats = { misses: 0, eclipsesUsed: 0, goldCaptures: 0, silverCaptures: 0, fullRun: false };

  enterChapter(chIdx);
  state.stageBanner = null;
  state.hiddenBoss = isCoda;
  if (isCoda) {
    state.chapter = { ...CHAPTERS[4], names: CODA.names, spells: CODA.spells, theme: CODA.theme, boss: CODA.boss, bossPortrait: CODA.bossPortrait };
    chapterNameEl.textContent = '裏譜練習　' + CODA.title;
  } else {
    chapterNameEl.textContent = `楽章練習　${state.chapter.title}`;
  }

  const isMidSpell = !isCoda && spellSlot === 0;
  const rCfg = RANKS[state.rank];
  const singleHp = isMidSpell
    ? Math.round(CHAPTERS[chIdx].midBaseHp * rCfg.midHpMul * 0.5)
    : Math.round((isCoda ? CODA.bossBaseHp : CHAPTERS[chIdx].bossBaseHp) * rCfg.bossHpMul * 0.25);

  state.stage = isMidSpell ? 'crossing' : 'final';
  const enemy = {
    kind: isMidSpell ? 'mid' : 'boss',
    x: WIDTH / 2, y: 122,
    radius: isMidSpell ? 28 : 34,
    hp: singleHp, maxHP: singleHp,
    volley: 0, age: 0,
    phase: isMidSpell ? 2 : spellSlot,
    t: 0, hitFlash: 0,
    sealLeft: isMidSpell ? SEAL_DURATION : null,
    practiceSingle: true
  };
  state.enemies = [enemy];
  bossPanel.hidden = false;
  announce(enemy, spellSlot);
  updateBossHP(enemy);
  setMode('playing');
}

function announce(enemy, spell) {
  audio.soundCue('spell');
  enemy.captureName = state.chapter.spells[spell];
  enemy.spellState = autoEclipseOn() ? 'failed' : 'gold';
  enemy.maxBonus = Math.round((28000 + state.chapterIndex * 9000 + (state.hiddenBoss ? 16000 : 0)) * RANKS[state.rank].spellBonusMul);
  state.warning = { spell, left: 1.9 };
  convertBulletsToNotes(false);
  state.shots = [];
  enemy.cooldown = 0.28;
  enemy.volley = 0;
  enemy.t = 0;
  enemy.goal = null;
  enemy.sats = null;
  if (enemy.kind === 'boss') {
    enemy.timer = spell === 4 ? 55 : 42;
    state.lastTick = 99;
  }
  bossNameEl.textContent = `${state.chapter.names[spell ? 1 : 0]} ／ ${state.chapter.spells[spell]}`;
  updateBossHP(enemy);
}

function spawnBoss(final, secret = false) {
  state.stageBanner = null;
  state.hiddenBoss = secret;
  if (secret) {
    state.chapter = {
      ...CHAPTERS[4],
      act: CODA.act,
      title: CODA.title,
      subtitle: CODA.subtitle,
      names: CODA.names,
      spells: CODA.spells,
      theme: CODA.theme,
      boss: CODA.boss,
      bossPortrait: CODA.bossPortrait
    };
    chapterNameEl.textContent = `${CODA.act}　${CODA.title}`;
  }
  if (final && !secret) state.queenEclipsed = false;
  if (final) saveCheckpoint(state.chapterIndex, secret ? 'coda' : 'boss');

  state.stage = final ? 'final' : 'crossing';
  const rCfg = RANKS[state.rank];
  const baseHp = secret
    ? CODA.bossBaseHp
    : final ? CHAPTERS[state.chapterIndex].bossBaseHp : CHAPTERS[state.chapterIndex].midBaseHp;
  const hp = Math.round(baseHp * (final ? rCfg.bossHpMul : rCfg.midHpMul));

  const enemy = {
    kind: final ? 'boss' : 'mid',
    x: WIDTH / 2, y: 118,
    radius: final ? 34 : 28,
    hp, maxHP: hp,
    volley: 0, age: 0, phase: 1, t: 0, hitFlash: 0
  };
  state.enemies = [enemy];
  bossPanel.hidden = false;
  bossHP.max = enemy.maxHP;
  updateBossHP(enemy);

  if (final) {
    announce(enemy, 1);
  } else {
    state.shots = [];
    state.bullets = [];
    enemy.cooldown = 1;
    bossNameEl.textContent = state.chapter.names[0];
  }
  startEncounterDialogue(final, false, () => setMode('playing'));
}

function spawnWave(index) {
  const roster = STAGE_ROSTERS[state.chapterIndex] || STAGE_ROSTERS[0];
  const entry = roster[index % roster.length];
  const kind = entry.kind;
  const form = entry.form || 'stream';
  const spec = SPIRITS[kind];
  const side = index % 2 ? 1 : -1;
  const rCfg = RANKS[state.rank];
  const hpScale = 0.9 + state.chapterIndex * 0.14 + state.rank * 0.1;

  if (form === 'elite' || spec.elite) {
    // 2-3 larger hovering stage-themed guardians in balanced positions
    const eliteCnt = state.rank >= 2 ? 3 : 2;
    const xs = eliteCnt === 3 ? [118, WIDTH / 2, WIDTH - 118] : [148, WIDTH - 148];
    for (let i = 0; i < eliteCnt; i++) {
      state.enemies.push({
        kind,
        elite: true,
        side: i % 2 ? -1 : 1,
        baseX: xs[i],
        hoverY: 122 + (i % 2) * 34,
        x: xs[i], y: -60,
        age: -i * 0.28,
        radius: spec.size * 0.34,
        hp: Math.round(spec.hp * hpScale),
        volley: 0,
        cooldown: 0.72 + i * 0.22,
        hitFlash: 0
      });
    }
    return;
  }

  if (form === 'flank') {
    // Dual symmetric streams entering from both left and right flanks
    const perSide = Math.max(2, 3 + Math.floor(rCfg.extra / 2));
    for (let i = 0; i < perSide; i++) {
      for (const s of [-1, 1]) {
        state.enemies.push({
          kind, side: s,
          baseX: s < 0 ? 128 : WIDTH - 128,
          x: -100, y: -90,
          age: -i * rCfg.spacing,
          radius: spec.size * 0.3,
          hp: Math.round(spec.hp * hpScale),
          volley: 0,
          cooldown: 0.62 + (i % 3) * 0.18,
          hitFlash: 0
        });
      }
    }
    return;
  }

  if (form === 'vform') {
    // Spread V-formation descending across the lane
    const cnt = Math.max(3, 5 + rCfg.extra);
    const mid = (cnt - 1) / 2;
    for (let i = 0; i < cnt; i++) {
      const off = i - mid;
      state.enemies.push({
        kind, side: off < 0 ? -1 : 1,
        baseX: clamp(WIDTH / 2 + off * 68, 72, WIDTH - 72),
        x: -100, y: -90,
        age: -Math.abs(off) * 0.22,
        radius: spec.size * 0.3,
        hp: Math.round(spec.hp * hpScale),
        volley: 0,
        cooldown: 0.65 + Math.abs(off) * 0.14,
        hitFlash: 0
      });
    }
    return;
  }

  // Standard sweeping stream
  const cnt = Math.max(3, (kind === 'turtle' ? 4 : 5) + (index % 2) + rCfg.extra);
  for (let i = 0; i < cnt; i++) {
    state.enemies.push({
      kind, side,
      baseX: 130 + (index * 79) % 230,
      x: -100, y: -90,
      age: -i * rCfg.spacing,
      radius: spec.size * 0.3,
      hp: Math.round(spec.hp * hpScale),
      volley: 0,
      cooldown: 0.55 + (i % 3) * 0.16,
      hitFlash: 0
    });
  }
}

function damageEnemy(enemy, amount) {
  if (enemy.hp <= 0) return;
  const mid = enemy.kind === 'mid', final = enemy.kind === 'boss';
  enemy.hp = Math.max(0, enemy.hp - amount);
  enemy.hitFlash = 0.06;

  if (!enemy.practiceSingle) {
    if (mid && enemy.phase === 1 && enemy.hp <= enemy.maxHP / 2) {
      enemy.hp = Math.ceil(enemy.maxHP / 2);
      enemy.phase = 2;
      enemy.sealLeft = SEAL_DURATION;
      announce(enemy, 0);
    } else if (final && enemy.phase < 4 && enemy.hp <= enemy.maxHP * (1 - enemy.phase / 4)) {
      finishSpell(enemy);
      spawnRing(enemy.x, enemy.y, state.chapter.theme.ring, 20, 220, 0.5);
      enemy.phase++;
      announce(enemy, enemy.phase);
    }
  }
  if (mid || final) updateBossHP(enemy);
  if (enemy.hp > 0) return;

  const onBeat = state.beat.onBeat;
  if (!mid && !final) {
    state.drops.push({ x: enemy.x, y: enemy.y, kind: nextDrop() });
    if (enemy.elite) {
      state.drops.push({ x: enemy.x - 14, y: enemy.y - 6, kind: 'coin' });
      state.drops.push({ x: enemy.x + 14, y: enemy.y - 6, kind: state.power < MAX_POWER ? 'power' : 'starBonus' });
      spawnRing(enemy.x, enemy.y, '#ffe4a4', 10, 88, 0.34);
    }
    audio.soundCue('kill');
    if (onBeat) {
      addChordResonance(enemy.x, enemy.y, enemy.elite ? 2 : 1);
      addEclipseGauge(enemy.elite ? 4.5 : 2.2);
      spawnRing(enemy.x, enemy.y, '#ffe89c', 8, 42, 0.24);
    }
  }
  const basePts = final ? 8000 : mid ? 2500 : enemy.elite ? 680 : 320;
  state.score += Math.round(basePts * getChordMultiplier() * (onBeat ? 1.25 : 1));
  burst(enemy.x, enemy.y, final ? '#ffe4a4' : '#91f3cf', final ? 54 : 14);
  if (final) {
    audio.soundCue('bossKill');
    state.flash = 1;
    state.hitStop = Math.max(state.hitStop, 0.09);
    state.slowMo = 0.55;
    addShake(12);
    spawnRing(enemy.x, enemy.y, '#fff5cc', 16, 360, 0.7);
    spawnRing(enemy.x, enemy.y, state.chapter.theme.primary, 10, 260, 0.55);
    burst(enemy.x, enemy.y, '#ffffff', 28);
  } else if (mid) {
    audio.soundCue('bossKill');
    state.flash = Math.max(state.flash, 0.45);
    state.hitStop = Math.max(state.hitStop, 0.06);
    addShake(7);
    spawnRing(enemy.x, enemy.y, '#8bf5e2', 14, 240, 0.5);
  }
  updateHUD();
  if (mid || final) awardShower(enemy, final);
}

function awardShower(enemy, final) {
  finishSpell(enemy);
  bossPanel.hidden = true;
  convertBulletsToNotes(false);
  state.enemies = [];
  state.shots = [];

  if (state.practice) {
    setMode('practiceResult', { won: true, spellName: state.chapter.spells[state.practice.spellSlot] });
    return;
  }

  state.stage = final ? 'finalReward' : 'midReward';
  state.rewardTime = 0;
  const count = final ? 48 : 30;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4;
    const speed = 55 + (i % 7) * 24;
    state.drops.push({
      kind: 'coin', x: enemy.x, y: enemy.y, reward: true,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 72
    });
  }
  startEncounterDialogue(final, true, () => setMode('playing'));
}

// ---- Player Movement, Phase-Driven Formations & Autopilot -----------------
function faceMotion(dx, dy) {
  if (!dx && !dy) return;
  state.player.flip = dx < 0;
  state.player.facing = Math.abs(dx) > Math.abs(dy) ? 'east' : dy < 0 ? 'north' : 'south';
  state.player.lean = dx && dy ? Math.sign(dx) * 0.18 : 0;
}

function autopilotMove() {
  const p = state.player;
  const boss = state.enemies.find(e => e.kind === 'boss' || e.kind === 'mid');
  let target = boss;
  if (!target) {
    let nearest = Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0 || e.age < 0 || e.y < 0) continue;
      const d = Math.abs(e.x - p.x) + Math.max(0, e.y - p.y + 120) * 3;
      if (d < nearest) { nearest = d; target = e; }
    }
  }
  const goalX = target ? target.x : WIDTH / 2, goalY = HEIGHT - 115;
  const near = state.bullets.filter(b => !(b.delay > 0) && !b.dead && b.phase !== p.phase &&
    Math.abs(b.x - p.x) < 230 && Math.abs(b.y - p.y) < 230);
  let best = null;
  for (const speed of [325, 145]) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const step = speed / (Math.hypot(dx, dy) || 1);
        let cost = 0;
        for (let i = 1; i <= 10; i++) {
          const tau = i * 0.05;
          const px = clamp(p.x + dx * step * tau, 16, WIDTH - 16);
          const py = clamp(p.y + dy * step * tau, 25, HEIGHT - 20);
          for (const b of near) {
            const v = b.hold && b.t < b.hold ? 0 : b.v;
            const d = Math.hypot(b.x + Math.cos(b.a) * v * tau - px, b.y + Math.sin(b.a) * v * tau - py) - FORMS[b.form].hit - p.radius;
            if (d < 4) cost += 2000 / i;
            else if (d < 30) cost += (30 - d) ** 2 * 0.5 / i;
          }
          for (const e of state.enemies) {
            if (e.hp > 0 && e.age >= 0 && Math.hypot(e.x - px, e.y - py) < e.radius + 14) cost += 1500 / i;
          }
        }
        const fx = clamp(p.x + dx * step * 0.15, 16, WIDTH - 16);
        const fy = clamp(p.y + dy * step * 0.15, 25, HEIGHT - 20);
        cost += Math.abs(fx - goalX) * 0.5 + Math.abs(fy - goalY) * 0.35;
        if (fx < 40 || fx > WIDTH - 40) cost += 25;
        if (!best || cost < best.cost) best = { cost, dx, dy, focus: speed < 200 };
      }
    }
  }
  return best;
}

function updatePlayer(dt) {
  const p = state.player;
  let dx = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
  let dy = Number(keys.has('ArrowDown') || keys.has('KeyS')) - Number(keys.has('ArrowUp') || keys.has('KeyW'));
  p.focus = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const auto = autoPilotOn();
  if (auto) ({ dx, dy, focus: p.focus } = autopilotMove());

  // Option formation smoothly follows Moon Phase (Full=wide arc, New=forward lance)
  const targetBlend = p.phase === 'new' ? 1 : 0;
  p.phaseBlend += (targetBlend - p.phaseBlend) * Math.min(1, dt * 12);

  faceMotion(dx, dy);
  const speed = (p.focus ? 142 : 325) * dt / (Math.hypot(dx, dy) || 1);
  p.x = clamp(p.x + dx * speed, 16, WIDTH - 16);
  p.y = clamp(p.y + dy * speed, 25, HEIGHT - 20);
  p.invincible = Math.max(0, p.invincible - dt);

  if ((auto || touchMode || keys.has('KeyZ') || keys.has('Space')) && state.age >= state.nextShot) {
    audio.soundCue('shot', p.pilot);
    const pw = state.power; // 0..9
    const isNew = p.phase === 'new'; // Full = wide harmony, New = forward piercing lance

    if (p.pilot === 'ember') {
      const interval = 0.21 - pw * 0.004;
      const coreDmg = (isNew ? 6.4 : 5.4) + pw * (isNew ? 1.05 : 0.9);
      const radius = (isNew ? 5.2 : 4.2) + pw * 0.58;
      state.shots.push({
        x: p.x, y: p.y - 26,
        damage: coreDmg, radius, phase: p.phase,
        hitsLeft: 2 + Math.floor((pw + 1) / 3),
        struck: new Set()
      });
      const pairs = Math.min(3, Math.ceil(pw / 3));
      const sideDmg = isNew ? 1.35 : 1.15;
      for (let i = 1; i <= pairs; i++) {
        for (const side of [-1, 1]) {
          const ox = p.x + side * (isNew ? 10 + i * 5 : 24 + i * 11);
          const oy = p.y + (isNew ? -24 - i * 3 : -4 + i * 5);
          state.shots.push({
            x: ox, y: oy,
            vx: isNew ? 0 : side * i * 18,
            damage: sideDmg, orb: true, phase: p.phase
          });
        }
      }
      state.nextShot = state.age + interval;
      return;
    }

    // Moon Rabbit: Full = wide lunar fan, New = forward rapid stream
    const interval = 0.145 - pw * 0.0045;
    const mainDmg = 1.65 + pw * 0.24;
    for (const offset of [-10, 10]) {
      state.shots.push({ x: p.x + offset, y: p.y - 16, damage: mainDmg, phase: p.phase });
    }
    if (pw >= 5) {
      state.shots.push({ x: p.x, y: p.y - 23, damage: 1.0 + (pw - 5) * 0.28, phase: p.phase });
    }
    const catPairs = Math.min(3, Math.ceil(pw / 3));
    for (let i = 1; i <= catPairs; i++) {
      for (const side of [-1, 1]) {
        const ox = p.x + side * (isNew ? 12 + i * 7 : 22 + i * 14);
        const oy = p.y + (isNew ? -20 - i * 4 : i * 4);
        state.shots.push({
          x: ox, y: oy,
          vx: isNew ? side * i * 4 : side * i * 42,
          damage: isNew ? 1.15 : 1.05,
          phase: p.phase
        });
      }
    }
    state.nextShot = state.age + interval;
  }
}

// ---- Enemies, Shots & Hazards ---------------------------------------------
function updateEnemies(dt) {
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.age += dt;
    if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

    if (enemy.kind === 'boss' || enemy.kind === 'mid') {
      const move = bulletsEngine.currentPattern(enemy).move;
      enemy.t += dt;
      let tx = WIDTH / 2, ty = 128;
      if (move === 'wander') {
        if (!enemy.goal || enemy.t >= enemy.goal.until) {
          enemy.goal = { x: rnd(145, WIDTH - 145), y: rnd(98, 166), until: enemy.t + rnd(2.2, 3.4) };
        }
        tx = enemy.goal.x;
        ty = enemy.goal.y;
      } else if (move === 'sway') {
        tx = WIDTH / 2 + 72 * Math.sin(enemy.t * 0.6);
      }
      const ease = Math.min(1, dt * 2.2);
      enemy.x += (tx - enemy.x) * ease;
      enemy.y += (ty - enemy.y) * ease;
    } else {
      if (enemy.age < 0) continue;
      followConvoy(enemy);
    }

    if (enemy.y > 20 && enemy.y < HEIGHT - 100 && enemy.x > 0 && enemy.x < WIDTH) {
      enemy.cooldown -= dt;
      if (enemy.cooldown <= 0) bulletsEngine.volley(enemy);
    }
  }
}

function updateShots(dt) {
  for (const shot of state.shots) {
    shot.x += (shot.vx || 0) * dt;
    const prevY = shot.y;
    shot.y -= (shot.struck ? 900 : 680) * dt;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || enemy.age < 0 || shot.struck?.has(enemy)) continue;
      const nearestY = clamp(enemy.y, shot.y, prevY);
      if (Math.hypot(enemy.x - shot.x, enemy.y - nearestY) >= enemy.radius + (shot.radius || 5)) continue;
      damageEnemy(enemy, shot.damage || 1);
      spawnSparks(shot.x, shot.y, 2, shot.phase === 'new' ? '#c8a6ff' : '#ffe9b0', 120, 0.22, 2);
      if (shot.struck) {
        shot.struck.add(enemy);
        shot.hitsLeft--;
      }
      if (!shot.hitsLeft) {
        shot.y = -30;
        break;
      }
      if (state.warning || !state.enemies.length) break;
    }
    if (state.warning || state.stage.endsWith('Reward') || state.mode !== 'playing') break;
  }
  state.shots = state.shots.filter(s => s.y > -20);
  state.enemies = state.enemies.filter(e => e.hp > 0 && e.y < HEIGHT + 35 && ((e.kind !== 'crane' && e.kind !== 'st3_tengu') || e.age * 1.24 < 5));
}

function takeHit() {
  if (state.player.hitPending > 0) return;
  state.player.hitPending = 0.16;
  audio.soundCue('hit');
  burst(state.player.x, state.player.y, '#ffffff', 12);
  if (autoEclipseOn() && canEclipse()) useEclipse();
}

function landHit() {
  addShake(7);
  state.runStats.misses++;
  state.chordChain = 0;
  state.chordTimer = 0;
  for (const enemy of state.enemies) {
    if (enemy.captureName) {
      enemy.spellState = 'failed';
      updateBossHP(enemy);
    }
  }
  state.player.life--;
  if (!state.practice) state.eclipseGauge = ECLIPSE_MAX;
  state.player.invincible = 1.8;
  state.bullets = state.bullets.filter(b => Math.hypot(b.x - state.player.x, b.y - state.player.y) > 135);
  burst(state.player.x, state.player.y, '#ffd5a3', 28);
  spawnRing(state.player.x, state.player.y, '#ff9aa8', 12, 135, 0.35);
  updateHUD();
  if (state.player.life <= 0) {
    if (state.practice) {
      setMode('practiceResult', { won: false, spellName: state.chapter.spells[state.practice.spellSlot] });
    } else {
      setMode('over');
    }
  }
}

function updateHazards(dt) {
  const p = state.player;
  const onBeat = state.beat.onBeat;
  const absorbField = 26;
  let hudDirty = false;

  for (const b of state.bullets) {
    bulletsEngine.advanceBullet(b, dt);
    if (b.delay > 0 || b.dead) continue;
    const radius = FORMS[b.form].hit;
    const distance = Math.hypot(b.x - p.x, b.y - p.y);

    // Same Moon Phase -> ABSORB into Eclipse Gauge!
    if (b.phase === p.phase && distance < absorbField + radius) {
      b.dead = true;
      state.absorbed++;
      const gaugeGain = onBeat ? 5.5 : 3.2;
      addEclipseGauge(gaugeGain);
      const pts = Math.round((onBeat ? 95 : 55) * getChordMultiplier());
      state.score += pts;
      if (onBeat) addChordResonance(b.x, b.y, 1);
      else if (state.chordChain > 0) state.chordTimer = Math.max(state.chordTimer, 1.8);
      audio.soundCue('absorb', state.chordChain);
      state.sparks.push({
        x: b.x, y: b.y, vx: (p.x - b.x) * 4, vy: (p.y - b.y) * 4,
        time: 0.36, color: p.phase === 'full' ? '#fff4c8' : '#c9a6ff', home: true, size: 3.2
      });
      hudDirty = true;
      continue;
    }

    if (p.invincible > 0 || p.hitPending > 0) continue;

    // Opposite Moon Phase -> Hazardous! Hit or Resonance Graze
    if (distance < p.radius + radius) {
      takeHit();
      break;
    }
    if (distance < radius + 24 && !b.grazed) {
      b.grazed = true;
      spawnSparks(b.x, b.y, 3, onBeat ? '#ffe99c' : '#bffbff', 110, 0.25, 2.2);
      state.graze++;
      addEclipseGauge(onBeat ? 2.6 : 1.1);
      if (onBeat) addChordResonance(b.x, b.y, 1);
      state.score += Math.round((onBeat ? 75 : 35) * getChordMultiplier());
      audio.soundCue('graze');
      hudDirty = true;
    }
  }
  if (hudDirty) updateHUD();

  if (p.invincible <= 0 && !p.hitPending && state.enemies.some(e =>
    e.age >= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius
  )) {
    takeHit();
  }
  state.bullets = state.bullets.filter(b => !b.dead && (b.delay > 0 || b.t < (b.grace || 0) ||
    (b.x > -40 && b.x < WIDTH + 40 && b.y > -40 && b.y < HEIGHT + 40)));
  bulletsEngine.flushSpawned(state.bullets);
}

// ---- Main Game Update -----------------------------------------------------
function update(dt) {
  if (state.captureTime > 0) {
    state.captureTime = Math.max(0, state.captureTime - dt);
    if (!state.captureTime) captureNoticeEl.hidden = true;
  }
  if (state.extendTime > 0) {
    state.extendTime = Math.max(0, state.extendTime - dt);
    if (!state.extendTime) extendNoticeEl.hidden = true;
  }
  if (state.flipCooldown > 0) state.flipCooldown = Math.max(0, state.flipCooldown - dt);
  if (state.chordTimer > 0) {
    state.chordTimer = Math.max(0, state.chordTimer - dt);
    if (state.chordTimer === 0 && state.chordChain > 0) {
      state.chordChain = 0;
      updateHUD();
    }
  }
  if (state.stageBanner) {
    state.stageBanner.left -= dt;
    if (state.stageBanner.left <= 0) state.stageBanner = null;
  }

  // Smoothly crossfade movement background
  const inSpell = state.enemies.some(e => e.hp > 0 && (e.kind === 'boss' || (e.kind === 'mid' && e.phase === 2)));
  state.spellBgAlpha += ((inSpell ? 1 : 0) - state.spellBgAlpha) * Math.min(1, dt * 3.5);

  state.age += dt;
  state.eclipseLeft = Math.max(0, state.eclipseLeft - dt);

  if (autoEclipseOn()) {
    for (const enemy of state.enemies) {
      if (enemy.captureName && enemy.spellState !== 'failed') {
        enemy.spellState = 'failed';
        updateBossHP(enemy);
      }
    }
  }

  if (state.player.hitPending > 0) {
    state.player.hitPending -= dt;
    if (state.player.hitPending <= 0) {
      state.player.hitPending = 0;
      landHit();
      if (state.mode !== 'playing') return;
    }
  }

  if (state.warning) {
    state.warning.left -= dt;
    if (state.warning.left <= 0) state.warning = null;
    return;
  }

  if (!state.practice && (state.stage === 'approach' || state.stage === 'beacon')) {
    state.routeTime += dt;
    state.scenery += dt;
    const rCfg = RANKS[state.rank];
    const waves = state.stage === 'approach' ? rCfg.before : rCfg.after;
    if (state.nextWave < waves && state.routeTime >= 0.45 + state.nextWave * rCfg.waveInterval) {
      spawnWave(state.nextWave + (state.stage === 'beacon' ? rCfg.before : 0));
      state.nextWave++;
    }
    if (state.routeTime >= waves * rCfg.waveInterval + 3.2) {
      spawnBoss(state.stage === 'beacon');
      return;
    }
  }

  const rewarding = state.stage === 'finalReward' || state.stage === 'midReward';
  if (rewarding) state.rewardTime += dt;

  // Drops & Note Items (Resonance Pull on Phase Flip + Proximity Magnet)
  const chordMul = getChordMultiplier();
  const coinValue = Math.round((500 + Math.min(2000, state.graze * 5)) * chordMul);
  for (const item of state.drops) {
    if (item.reward && state.rewardTime < 0.9) {
      item.x = clamp(item.x + item.vx * dt, 12, WIDTH - 12);
      item.y = clamp(item.y + item.vy * dt, 22, HEIGHT - 12);
      continue;
    }
    if (!item.reward && item.kind !== 'note') item.y += 92 * dt;
    const dx = state.player.x - item.x, dy = state.player.y - item.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 92 || item.reward || item.collect || item.kind === 'note') {
      item.collect = true;
      const pull = item.kind === 'note' ? 12 : 9.5;
      item.x += dx * pull * dt;
      item.y += dy * pull * dt;
    }
    if (distance < 21) {
      audio.soundCue(item.kind === 'power' ? 'power' : 'coin');
      if (item.kind === 'power') {
        const wasMax = state.power >= MAX_POWER;
        state.power = Math.min(MAX_POWER, state.power + 1);
        state.score += Math.round(120 * chordMul);
        if (!wasMax && state.power >= MAX_POWER) {
          addPopup(state.player.x, state.player.y - 24, 'FULL POWER!!', '#ffe27a');
        }
      } else if (item.kind === 'starBonus') {
        const val = Math.round(1500 * chordMul);
        state.score += val;
        addPopup(item.x, item.y, '+' + val, '#ffe27a');
      } else if (item.kind === 'note') {
        state.score += item.noteVal || 100;
      } else {
        state.score += coinValue;
      }
      burst(item.x, item.y, item.color || '#ffe681', item.kind === 'note' ? 3 : 7);
      item.y = HEIGHT + 40;
      updateHUD();
    }
  }
  state.drops = state.drops.filter(item => item.y < HEIGHT + 24);

  updatePlayer(dt);

  if (rewarding) {
    state.shots = [];
    if (state.rewardTime > 1 && !state.drops.some(item => item.reward)) {
      if (state.stage === 'finalReward' && state.chapterIndex === 4 && !state.hiddenBoss && !state.queenEclipsed) {
        spawnBoss(true, true);
      } else if (state.stage === 'finalReward') {
        setMode(state.chapterIndex === CHAPTERS.length - 1 ? 'clear' : 'intermission');
      } else {
        state.stage = 'beacon';
        state.routeTime = 0;
        state.nextWave = 0;
        saveCheckpoint(state.chapterIndex, 'beacon');
      }
    }
    return;
  }

  updateEnemies(dt);

  if (state.stage === 'crossing' && state.enemies[0]?.phase === 2) {
    const mid = state.enemies[0];
    mid.sealLeft = Math.max(0, mid.sealLeft - dt);
    updateBossHP(mid);
    if (mid.sealLeft === 0) {
      mid.spellState = 'failed';
      awardShower(mid, false);
      return;
    }
  }

  if (state.stage === 'final' && state.enemies[0]?.kind === 'boss' && state.enemies[0].timer > 0) {
    const boss = state.enemies[0];
    boss.timer = Math.max(0, boss.timer - dt);
    const whole = Math.ceil(boss.timer);
    if (whole <= 5 && whole < state.lastTick) {
      state.lastTick = whole;
      audio.soundCue('tick');
    }
    updateBossHP(boss);
    if (!boss.timer) {
      boss.spellState = 'failed';
      if (boss.practiceSingle) {
        awardShower(boss, true);
      } else {
        damageEnemy(boss, boss.hp - Math.floor(boss.maxHP * (1 - boss.phase / 4)));
      }
      if (state.mode !== 'playing') return;
    }
  }

  updateShots(dt);
  bulletsEngine.flushSpawned(state.bullets);
  if (state.eclipseLeft > 0) {
    if (state.bullets.length) convertBulletsToNotes(true);
  } else if (state.mode === 'playing' && !state.warning) {
    updateHazards(dt);
  }
}

// ---- Mode & UI State Machine ----------------------------------------------
function renderResultStats() {
  const rs = state.runStats;
  resultStatsEl.innerHTML = `
    <div><span>最終スコア</span><b>${state.score.toLocaleString()}</b></div>
    <div><span>吸収 / 最大和音</span><b>${state.absorbed}弾 / ♪${state.maxChordChain}</b></div>
    <div><span>◉完奏 / ◐変奏</span><b>◉${rs.goldCaptures} / ◐${rs.silverCaptures}</b></div>
    <div><span>被弾 / 月蝕解放</span><b>${rs.misses}回 / ${rs.eclipsesUsed}回</b></div>
  `;
}

function setMode(next, extra = null) {
  state.mode = next;
  overlay.classList.toggle('title-screen', next === 'title');
  overlay.classList.toggle('conversation', next === 'dialogue');

  const isTitle = next === 'title';
  const isEnd = next === 'over' || next === 'clear';
  const isPracticeRes = next === 'practiceResult';
  const picking = isTitle || isEnd;

  setupControlsEl.hidden = !picking;
  titlePortrait.hidden = !picking;
  folioDetails.hidden = next === 'dialogue' || next === 'paused' || next === 'intermission';
  folioDetails.open = false;
  dialogueSpeakerWrap.hidden = next !== 'dialogue';
  skipDialogueBtn.hidden = next !== 'dialogue';
  resultStatsEl.hidden = !isEnd;
  secondaryBtn.hidden = true;
  resumeBtn.hidden = !(isTitle && validCheckpoint(checkpoint));

  if (next === 'intermission') {
    saveCheckpoint(state.chapterIndex + 1, 'approach');
  } else if (isEnd) {
    checkpoint = null;
    storageSet('checkpoint', null);
    renderResultStats();
  }

  if (isTitle && validCheckpoint(checkpoint)) {
    resumeBtn.textContent = `第${checkpoint.index + 1}幕${SECTIONS[checkpoint.section ?? 'approach']}から再開`;
  }

  syncAudio();
  overlay.hidden = next === 'playing';
  pauseBtn.disabled = next !== 'playing' && next !== 'paused';
  pauseBtn.textContent = next === 'paused' ? '再開' : '一時停止';
  keys.clear();
  pointer = null;
  if (next === 'playing' && document.activeElement instanceof HTMLButtonElement) {
    document.activeElement.blur();
  }

  if (next === 'title') {
    heading.textContent = '月蝕奏鳴曲';
    description.textContent = '【月相反転】C / 右クリックで満月(白)⇄新月(黒)を切替。同色弾を吸収して蝕ゲージを溜め、Xで月蝕解放（全弾を音符化）。BGMの拍に合わせた吸収・撃破で和音チェイン倍率が上昇！';
    actionBtn.textContent = '出撃';
  } else if (next === 'paused') {
    heading.textContent = '一時停止';
    description.textContent = 'ここから再開できます。';
    actionBtn.textContent = '再開';
    secondaryBtn.hidden = false;
    secondaryBtn.textContent = 'タイトルへ戻る';
    actionBtn.focus();
  } else if (next === 'intermission') {
    heading.textContent = `${state.chapter.act}　${state.chapter.title}　突破`;
    description.textContent = `獲得スコア累計 ${state.score.toLocaleString()} · 最大和音 ♪${state.maxChordChain} · 次の境へ進みます。`;
    actionBtn.textContent = '次の幕へ';
    actionBtn.focus();
  } else if (next === 'clear') {
    const endData = (state.hiddenBoss ? ENDINGS.true : ENDINGS.normal)[state.player.pilot];
    heading.textContent = endData.title;
    description.textContent = endData.text;
    actionBtn.textContent = 'もう一度出撃';
    actionBtn.focus();
  } else if (next === 'over') {
    heading.textContent = '満ちぬ夜 ― ゲームオーバー';
    description.textContent = `難易度「${RANKS[state.rank].name}」・${state.chapter.title}にて力尽きた。`;
    actionBtn.textContent = 'もう一度挑戦';
    actionBtn.focus();
  } else if (isPracticeRes) {
    heading.textContent = extra?.won ? '楽章練習　突破！' : '楽章練習　失敗';
    description.textContent = `対象：「${extra?.spellName || ''}」（${RANKS[state.rank].name}） / スコア ${state.score.toLocaleString()} · 吸収 ${state.absorbed}弾 · 最大和音 ♪${state.maxChordChain}`;
    actionBtn.textContent = 'もう一度練習';
    secondaryBtn.hidden = false;
    secondaryBtn.textContent = 'タイトルへ戻る';
    actionBtn.focus();
  }
}

function togglePause() {
  if (state.mode === 'playing') setMode('paused');
  else if (state.mode === 'paused') setMode('playing');
}

// ---- Event Listeners ------------------------------------------------------
pilotSelect.addEventListener('change', previewPilot);
rankSelect.addEventListener('change', refreshAssist);
autoBombBtn.addEventListener('click', () => { assist.bomb = !assist.bomb; refreshAssist(); autoBombBtn.blur(); });
autoPilotBtn.addEventListener('click', () => { assist.pilot = !assist.pilot; refreshAssist(); autoPilotBtn.blur(); });
phaseBtn.addEventListener('click', () => { flipPhase(); phaseBtn.blur(); });
eclipseBtn.addEventListener('click', () => { useEclipse(); eclipseBtn.blur(); });
pauseBtn.addEventListener('click', togglePause);
skipDialogueBtn.addEventListener('click', skipDialogue);

musicBtn.addEventListener('click', () => {
  audio.setEnabled(audio.isReady() ? !audio.isEnabled() : true);
  syncAudio();
  musicBtn.blur();
});

actionBtn.addEventListener('click', () => {
  if (state.mode === 'dialogue') {
    advanceDialogue();
    return;
  }
  if (state.mode === 'practiceResult' && state.practice) {
    startSpellPractice(state.practice.chapterIndex, state.practice.spellSlot, state.practice.isCoda);
    return;
  }
  if (state.mode === 'intermission') {
    enterChapter(state.chapterIndex + 1);
    setMode('playing');
    return;
  }
  if (state.mode === 'paused') {
    setMode('playing');
    return;
  }
  checkpoint = null;
  storageSet('checkpoint', null);
  const startStage = Number(startStageSelect.value) || 0;
  resetGame(startStage);
  if (startStage === 0) {
    startDialogue(PROLOGUES[state.player.pilot], {
      title: '序章',
      enemyArt: '',
      finalBtn: '第一幕 出撃',
      onDone: () => setMode('playing')
    });
  } else if (startStage !== 5) {
    setMode('playing');
  }
});

secondaryBtn.addEventListener('click', () => {
  state.practice = null;
  bossPanel.hidden = true;
  setMode('title');
});

resumeBtn.addEventListener('click', () => {
  const c = checkpoint;
  if (!validCheckpoint(c)) return;
  pilotSelect.value = c.pilot;
  rankSelect.value = c.rank;
  previewPilot();
  resetGame(c.index);
  state.player.life = c.life;
  ({ power: state.power, score: state.score, graze: state.graze, dropIndex: state.dropIndex, powerSlot: state.powerSlot } = c);
  state.eclipseGauge = Number.isFinite(c.eclipseGauge) ? clamp(c.eclipseGauge, 0, ECLIPSE_MAX) : ECLIPSE_MAX;
  state.nextExtendScore = (Math.floor(state.score / EXTEND_INTERVAL) + 1) * EXTEND_INTERVAL;
  enterChapter(c.index);
  const section = c.section ?? 'approach';
  if (section === 'beacon') {
    state.stage = 'beacon';
    state.routeTime = 0;
    state.nextWave = 0;
    saveCheckpoint(c.index, 'beacon');
    setMode('playing');
  } else if (section === 'boss') {
    spawnBoss(true, false);
  } else if (section === 'coda') {
    spawnBoss(true, true);
  } else {
    setMode('playing');
  }
});

function unlockTitleAudio(event) {
  if (state.mode === 'title' && !audio.isReady() && audio.isEnabled() &&
      !musicBtn.contains(event.target) && event.target !== actionBtn) {
    syncAudio();
  }
}
document.addEventListener('click', unlockTitleAudio);
document.addEventListener('keydown', event => {
  if (!event.repeat && !['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) unlockTitleAudio(event);
  if (state.mode === 'dialogue') {
    if (event.code === 'ControlLeft' || event.code === 'ControlRight') {
      if (!event.repeat) skipDialogue();
      return;
    }
    if (['KeyZ', 'Space', 'Enter'].includes(event.code)) {
      event.preventDefault();
      if (!event.repeat) advanceDialogue();
      return;
    }
  }
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (!event.repeat) togglePause();
    return;
  }
  if (state.mode !== 'playing') return;
  if (event.code === 'KeyC' || event.code === 'KeyE') {
    event.preventDefault();
    if (!event.repeat) flipPhase();
    return;
  }
  if (event.code === 'KeyX') {
    event.preventDefault();
    if (!event.repeat) useEclipse();
    return;
  }
  if (event.target instanceof HTMLButtonElement && event.code === 'Space') return;
  if (!movement.has(event.code) && !firing.has(event.code) && !event.code.startsWith('Shift')) return;
  event.preventDefault();
  keys.add(event.code);
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  if (state.mode === 'playing') setMode('paused');
});
window.addEventListener('resize', renderer.fitCanvas);

canvas.addEventListener('contextmenu', event => {
  event.preventDefault();
  if (state.mode === 'playing') flipPhase();
});
canvas.addEventListener('pointerdown', event => {
  if (state.mode !== 'playing' || event.button === 2 || pointer) return;
  event.preventDefault();
  touchMode = true;
  canvas.setPointerCapture(event.pointerId);
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
canvas.addEventListener('pointermove', event => {
  if (pointer?.id !== event.pointerId || autoPilotOn()) return;
  faceMotion(event.clientX - pointer.x, event.clientY - pointer.y);
  const rect = canvas.getBoundingClientRect();
  state.player.x = clamp(state.player.x + (event.clientX - pointer.x) * WIDTH / rect.width, 16, WIDTH - 16);
  state.player.y = clamp(state.player.y + (event.clientY - pointer.y) * HEIGHT / rect.height, 25, HEIGHT - 20);
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (pointer?.id === event.pointerId) pointer = null;
  });
}

// ---- Main Animation Loop --------------------------------------------------
let previous = performance.now();
function frame(now) {
  const rawDt = Math.min(0.033, (now - previous) / 1000);
  previous = now;
  renderer.fitCanvas();

  // Sync Beat Resonance clock with current BGM track
  state.beat = audio.getBeatInfo(pickCurrentTrack());
  if (beatPulseEl) {
    beatPulseEl.style.transform = `scale(${(0.72 + state.beat.beatPulse * 0.52).toFixed(3)})`;
    beatPulseEl.style.opacity = (0.35 + state.beat.beatPulse * 0.65).toFixed(3);
  }

  const frozen = state.hitStop > 0;
  if (frozen) state.hitStop -= rawDt;
  if (state.slowMo > 0) state.slowMo = Math.max(0, state.slowMo - rawDt);
  const dt = state.slowMo > 0 ? rawDt * 0.42 : rawDt;

  if (state.flash > 0) state.flash = Math.max(0, state.flash - rawDt * 2.5);
  if (state.shakeMag > 0) {
    state.shakeX = rnd(-state.shakeMag, state.shakeMag);
    state.shakeY = rnd(-state.shakeMag, state.shakeMag);
    state.shakeMag *= Math.exp(-8 * rawDt);
    if (state.shakeMag < 0.15) state.shakeMag = 0;
  } else {
    state.shakeX = 0;
    state.shakeY = 0;
  }

  if (state.mode !== 'paused' && !frozen) {
    state.scrollTime += dt;
    for (const spark of state.sparks) {
      if (spark.ring) {
        spark.time -= rawDt;
        continue;
      }
      if (spark.home && spark.time < 0.48) {
        spark.vx += (state.player.x - spark.x) * 10 * dt;
        spark.vy += (state.player.y - spark.y) * 10 * dt;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.time -= dt;
    }
    state.sparks = state.sparks.filter(s => s.time > 0);

    for (const pop of state.popups) {
      pop.y -= 28 * dt;
      pop.time -= dt;
    }
    state.popups = state.popups.filter(p => p.time > 0);
  }

  if (state.mode === 'playing' && !frozen) update(dt);
  phaseBtn.disabled = state.mode !== 'playing';
  eclipseBtn.disabled = !canEclipse();
  renderer.draw(state);
  requestAnimationFrame(frame);
}

// ---- Boot -----------------------------------------------------------------
renderFolio();
refreshAssist();
if (validCheckpoint(checkpoint)) {
  resumeBtn.hidden = false;
  resumeBtn.textContent = `第${checkpoint.index + 1}幕${SECTIONS[checkpoint.section ?? 'approach']}から再開`;
}
resetGame(0);
setMode('title');
loadArtwork().catch(() => {
  description.textContent = '画像を読み込めませんでした。ページを再読み込みしてください。';
});
requestAnimationFrame(frame);
