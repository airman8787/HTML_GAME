// Original Web Audio Synthesizer & Sequencer for Eclipse Sonata
// Features: moonlead bowed-reed synth, resonant grand piano, koto, shinobue,
// harpsichord, FM bells, taiko/suzu percussion, warm master saturation,
// counter-melody engine, intro + multi-section looping, and beat-sync clock.

const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC = s => (s === '#' ? 1 : s === 'b' ? -1 : 0);
const midiHz = n => 440 * 2 ** ((n - 69) / 12);

function noteMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('Bad note: ' + name);
  return 12 * (Number(m[3]) + 1) + PITCH[m[1]] + ACC(m[2]);
}

const QUALITIES = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11], dim: [0, 3, 6], dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10], sus4: [0, 5, 7], add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14], '6': [0, 4, 7, 9], m6: [0, 4, 7, 9]
};

function parseChord(token) {
  const [main, slash] = token.split('/');
  const m = /^([A-G])([#b]?)(.*)$/.exec(main);
  if (!m) throw new Error('Bad chord: ' + token);
  const root = (PITCH[m[1]] + ACC(m[2]) + 12) % 12;
  const shape = QUALITIES[m[3]];
  if (!shape) throw new Error('Bad chord quality: ' + token);
  let bass = root;
  if (slash) {
    const bm = /^([A-G])([#b]?)$/.exec(slash);
    if (bm) bass = (PITCH[bm[1]] + ACC(bm[2]) + 12) % 12;
  }
  return { root, bass, fifth: (root + shape[2]) % 12, tones: shape.map(i => (root + i) % 12) };
}

// Parse melody notation: NOTE[:len][!|.] | r[:len] | -[:len]
// ! = accented (vel 1.18), . = staccato (short gate)
function parseLine(title, totalSixteenths, text, octShift = 0) {
  const line = new Array(totalSixteenths).fill(null);
  if (!text) return line;
  let pos = 0, len = 4, last = null;
  for (const raw of text.trim().split(/\s+/)) {
    if (!raw || raw === '|') {
      if (raw === '|' && pos % 16 !== 0) {
        console.warn(`[Audio] ${title}: bar mismatch at ${pos}`);
      }
      continue;
    }
    let token = raw;
    let vel = 1, gate = 0.94;
    if (token.endsWith('!')) { vel = 1.16; token = token.slice(0, -1); }
    else if (token.endsWith('.')) { gate = 0.55; token = token.slice(0, -1); }
    const [name, d] = token.split(':');
    if (d) len = Number(d);
    if (name === '-') {
      if (last) last.len += len;
    } else if (name === 'r') {
      last = null;
    } else {
      last = { midi: noteMidi(name) + octShift * 12, len, vel, gate };
      if (pos < totalSixteenths) line[pos] = last;
    }
    pos += len;
  }
  if (pos !== totalSixteenths) {
    console.warn(`[Audio] ${title}: line length ${pos} !== expected ${totalSixteenths}`);
  }
  return line;
}

function compose(spec) {
  const bars = spec.chords.split('|').map(b => b.trim().split(',').map(parseChord));
  const total = bars.length * 16;
  const lead = parseLine(spec.title, total, spec.melody, spec.oct || 0);
  const counter = spec.counter ? parseLine(spec.title + ' (counter)', total, spec.counter, spec.counterOct || 0) : null;
  return {
    id: spec.id,
    title: spec.title,
    bpm: spec.bpm,
    bars,
    lead,
    counter,
    introBars: spec.introBars || 0,
    sections: spec.sections || null, // per-bar intensity/mode map
    leadVoice: spec.lead || 'moonlead',
    double: spec.double || null,
    counterVoice: spec.counterVoice || 'piano',
    padVoice: spec.pad || 'strings',
    arpVoice: spec.arp || 'piano',
    arpPattern: spec.arpPattern || 'touhou16',
    drums: spec.drums || 'rock',
    bass: spec.bass || 'drive',
    taiko: !!spec.taiko,
    suzu: !!spec.suzu
  };
}

// ---- Section helpers ------------------------------------------------------
// Section letters per bar:
// 'I' intro (light, atmospheric), 'A' verse (steady), 'B' pre-chorus (building),
// 'C' chorus (full power + double + counter), 'D' climax (octave lift + heavy),
// 'X' breakdown (no drums, spotlight piano/bells)

// ---- 12 Re-composed Tracks ------------------------------------------------
export const OVERTURE = compose({
  id: 'title',
  title: '月蝕奏鳴曲 ― 銀の序奏',
  bpm: 112,
  introBars: 4,
  sections: 'IIIIAAAAAAAACCCCCCCC',
  chords:
    'F#m|Dmaj7|Bm7|C#7|' +
    'F#m|Dmaj7|E|A,C#7|Dmaj7|E|C#m7|F#m|' +
    'Dmaj7|E|C#m7|F#m|Bm7|C#7|F#m,D|C#7',
  melody: `
    C#5:2 F#5 G#5 A5:4 G#5:2 F#5 E5 | F#5:4 A5 C#6:4 B5:2 A5 | B5:2 D6 C#6 B5 A5:4 G#5:2 F#5 | G#5:10 r:2 C#5:2 E5 |
    F#5:3! G#5 A5:2 C#6:4 B5:2 A5 | A5:6 F#5:2 D5:4 F#5:2 A5 | G#5:2 B5 E6:4 D6:2 C#6 B5 A5 | A5:8 G#5:4 C#5:2 E5 |
    F#5:3! A5 D6:2 C#6:4 B5:2 A5 | G#5:3 B5 E6:2 D6:4 C#6:2 B5 | G#5:4 C#6 B5:4 A5:2 G#5 | F#5:10 r:2 A5:2 C#6 |
    D6:3! C#6 B5:2 A5:2 D6 F#6:2 E6 | E6:3! D6 C#6:2 B5:2 E6 G#6:2 F#6 | E6:4 C#6 G#5:4 B5:2 C#6 | A5:6 G#5:2 F#5:4 C#6 |
    D6:2! C#6 B5 A5 F#5:2 B5 D6 F#6 | E#6:4 C#6 G#5:4 B5:2 C#6 | A5:4 F#5 D6:4 C#6:2 B5 | C#6:10 r:2 G#5:4
  `,
  counter: `
    r:16 | r:16 | r:16 | r:8 G#4:2 B4 C#5 E#5 |
    A4:4 C#5 F#5 E5 | F#4:4 A4 D5 C#5 | G#4:4 B4 E5 D5 | C#5:8 G#4:4 E#4 |
    A4:4 D5 F#5 E5 | B4:4 E5 G#5 F#5 | E4:4 G#4 C#5 B4 | A4:8 F#4:4 C#5 |
    F#5:2 A5 D6 A5 F#5 A5 D6 A5 | G#5:2 B5 E6 B5 G#5 B5 E6 B5 | G#5:2 C#6 E6 C#6 G#5 C#6 E6 C#6 | A5:2 C#6 F#6 C#6 A5 C#6 F#6 C#6 |
    B5:2 D6 F#6 D6 B5 D6 F#6 D6 | C#6:2 E#6 G#6 E#6 C#6 G#5 E#5 C#5 | A5:2 C#6 F#6 C#6 F#5 A5 D6 A5 | G#5:8 E#5:4 C#5:4
  `,
  lead: 'piano',
  double: ['bell', 12],
  counterVoice: 'moonlead',
  pad: 'strings',
  arp: 'glass',
  arpPattern: 'waltzRoll',
  drums: 'soft',
  bass: 'long',
  suzu: true
});

export const MUSIC_BOOK = [
  // ================= STAGE 1: 夜の参道 =================
  [
    compose({
      id: 'st1_stage',
      title: '水面に灯る道 ― 銀波',
      bpm: 154,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCC',
      chords:
        'Em|C|Am7|B7|' +
        'Em|C|D|Bm7|Em|C|Am7|B7|' +
        'C|D|Bm7|Em|Am7|D|G,B7|Em|' +
        'C|D|Bm7|Em|Am7|B7|Em,D|C,B7',
      melody: `
        E5:2 B5 G5 F#5 E5:2 G5 B5:4 | C6:4 B5 A5 G5:2 E5 | A5:2 B5 C6 E6 D6:4 C6:2 B5 | B5:8 r:4 F#5:2 A5 |
        B5:2! E6 F#6 G6:4 F#6:2 E6 B5 | C6:6 D6:2 C6 B5 A5 G5 | A5:2 F#5 A5 D6:4 C6:2 B5 A5 | B5:10 r:2 A5:2 B5 |
        B5:2! E6 F#6 G6:4 B6:2 A6 G6 | E6:6 D6:2 C6 B5 A5 G5 | A5:2 C6 E6 D6:4 C6:2 B5 A5 | B5:8 F#5:4 B5:4 |
        C6:3 D6 E6:2 D6:4 C6:2 B5 | A5:3 B5 D6:2 C6:4 B5:2 A5 | B5:4 F#5 D6:4 C#6:2 B5 | B5:10 r:2 A5:2 B5 |
        C6:4 B5:2 A5 E6:4 D6:2 C6 | D6:4 C6:2 B5 A5:4 F#5 | G5:4 B5 A5:2 F#5 D#5:4 | E5:10 r:2 B5:2 D6 |
        E6:3! D6 C6:2 G5:2 C6 E6 G6:2 | F#6:3! E6 D6:2 A5:2 D6 F#6 A6:2 | F#6:4 D6 B5:4 A5:2 B5 | G6:6 F#6:2 E6:4 B5 |
        C6:2 E6 A6:4 G6:2 F#6 E6:4 | F#6:4 D#6 B5:4 A5:2 B5 | E6:2 B5 G5 F#5 E5:2 G5 B5 D6 | E6:4 B5 A5 F#5
      `,
      counter: `
        r:16 | r:16 | r:16 | r:8 B4:2 D#5 F#5 B5 |
        r:8 B4:2 E5 G5 B5 | r:8 G4:2 C5 E5 G5 | r:8 A4:2 D5 F#5 A5 | F#5:4 B4:4 F#5:4 D#5:4 |
        r:8 B4:2 E5 G5 B5 | r:8 G4:2 C5 E5 G5 | r:8 A4:2 C5 E5 A5 | B4:2 D#5 F#5 B5 D#6:4 B5:4 |
        G4:4 C5 E5 G5 | A4:4 D5 F#5 A5 | F#4:4 B4 D5 F#5 | G4:4 B4 E5 G5 |
        A4:4 C5 E5 A5 | F#4:4 A4 D5 F#5 | G4:4 D5 F#4:4 B4 | E4:2 G4 B4 E5 G5:4 E5:4 |
        G5:2 C6 E6 G5 A5 C6 E6 A5 | A5:2 D6 F#6 A5 B5 D6 F#6 A5 | B5:2 D6 F#6 B5 A5 C#6 F#6 A5 | G5:2 B5 E6 G5 B5 E6 G6 B5 |
        A5:2 C6 E6 A5 C6 E6 A6 E6 | B5:2 D#6 F#6 B5 A5 D#6 F#6 A5 | G5:2 B5 E6 G5 F#5 A5 D6 F#5 | E5:2 G5 C6 E5 F#5 A5 D#6 B5
      `,
      lead: 'piano',
      double: ['moonlead', 0],
      counterVoice: 'koto',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'waGallop',
      drums: 'rock',
      bass: 'gallop',
      taiko: true
    }),
    compose({
      id: 'st1_boss',
      title: '灯籠、天を灼く',
      bpm: 164,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCCDDDD',
      chords:
        'Am|F|G|E7|' +
        'Am|F|G|E7|Am|F|Dm,E7|Am|' +
        'F|G|Em7|Am|Dm7|G|C,F|E7|' +
        'F|G|Em7|Am|Dm7|E7|Am,G|F,E7|' +
        'F|G|Em7|Am',
      melody: `
        E5:2 A5 B5 C6:4 B5:2 A5 E5 | F5:2 A5 C6:4 B5:2 A5 F5:4 | G5:2 B5 D6:4 C6:2 B5 G5:4 | E5:2 G#5 B5 E6:6 D6:2 B5 |
        E5:2! A5 B5 C6:3 B5:1 A5:2 E5 C5 | F5:2 A5 C6:3 B5:1 A5:4 F5 | G5:2 B5 D6:3 C6:1 B5:2 G5 D5:4 | E5:2 G#5 B5 E6:6 D6:2 B5 |
        C6:3! B5 A5:2 E5:3 A5 B5:2 | C6:3 D6 E6:2 F6:4 E6:2 D6 | D6:4 A5:2 F5 E5 G#5 B5 D6 | C6:2 B5 A5:8 r:4 |
        A5:2! C6 F6:4 E6:2 C6 A5:4 | B5:2 D6 G6:4 F6:2 D6 B5:4 | G5:2 B5 E6:4 D6:2 B5 G5 E5 | A5:6 C6:2 E6:6 D6:2 |
        F6:3 E6 D6:2 A5:4 D6:2 E6 | F6:3 E6 D6:2 B5:4 G5 | E6:4 C6 A5 C6 | B5:4 G#5 E5:2 F5 G#5 B5 |
        A5:2! C6 F6! E6 C6:2 A5 C6 F6 | B5:2! D6 G6! F6 D6:2 B5 D6 G6 | E6:2! G6 B6:4 A6:2 G6 E6:4 | E6:6 C6:2 A5:4 E5 |
        F6:2! E6 D6 C6 B5:2 D6 E6 G#6 | A6:2 G#6 E6 B5 G#5:2 B5 D6 E6 | C6:3 B5 A5:2 G5:3 A5 B5:2 | A5:4 F5 E5:4 G#5 |
        A5:2! C6 F6! A6 G6:2 F6 E6 C6 | B5:2! D6 G6! B6 A6:2 G6 F6 D6 | E6:2! G6 B6! G6 E6:2 B5 E6 G6 | A6:6! E6:2 C6:4 A5
      `,
      counter: `
        r:16 | r:16 | r:16 | r:8 E5:2 G#5 B5 E6 |
        A4:2 C5 E5 A5 C5 E5 A5 C6 | F4:2 A4 C5 F5 A4 C5 F5 A5 | G4:2 B4 D5 G5 B4 D5 G5 B5 | E4:2 G#4 B4 E5 G#4 B4 E5 G#5 |
        A4:2 C5 E5 A5 C5 E5 A5 C6 | F4:2 A4 C5 F5 A4 C5 F5 A5 | D4:2 F4 A4 D5 E4 G#4 B4 E5 | A4:2 C5 E5 A5 E5 C5 A4 E4 |
        F5:2 A5 C6 F5 C6 A5 F5 C5 | G5:2 B5 D6 G5 D6 B5 G5 D5 | E5:2 G5 B5 E5 B5 G5 E5 B4 | A4:2 C5 E5 A5 C6 A5 E5 C5 |
        D5:2 F5 A5 D6 A5 F5 D5 A4 | G4:2 B4 D5 G5 B5 G5 D5 B4 | C5:2 E5 G5 C6 F4 A4 C5 F5 | E4:2 G#4 B4 E5 G#5 B5 E6 G#5 |
        C6:2 A5 F5 C6 A5 F5 C6 A5 | D6:2 B5 G5 D6 B5 G5 D6 B5 | B5:2 G5 E5 B5 G5 E5 B5 G5 | C6:2 A5 E5 C6 A5 E5 C6 A5 |
        A5:2 F5 D5 A5 G#5 E5 B4 G#5 | E5:2 G#5 B5 E6 D6 B5 G#5 E5 | E5:2 A5 C6 E5 D5 G5 B5 D5 | C5:2 F5 A5 C5 B4 E5 G#5 B4 |
        C6:2 F6 A6 F6 C6 A5 F5 C6 | D6:2 G6 B6 G6 D6 B5 G5 D6 | B5:2 E6 G6 E6 B5 G5 E5 B5 | C6:2 E6 A6 E6 C6 A5 E5 A5
      `,
      lead: 'moonlead',
      double: ['piano', 12],
      counterVoice: 'piano',
      pad: 'strings',
      arp: 'koto',
      arpPattern: 'touhou16',
      drums: 'beat',
      bass: 'drive',
      taiko: true
    })
  ],

  // ================= STAGE 2: 水晶の底流 =================
  [
    compose({
      id: 'st2_stage',
      title: '水晶洞の滴',
      bpm: 136,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCC',
      chords:
        'Em|Cmaj7|Am7|B7|' +
        'Em|Cmaj7|Am7|B7|Em|Cmaj7|D|B7|' +
        'Cmaj7|D|Bm7|Em|Am7|D|G,C|B7|' +
        'Cmaj7|D|Bm7|Em|Am7|B7|Em,D|C,B7',
      melody: `
        B5:2 r E6 r D6 B5 G5:4 | E5:2 G5 B5:4 A5:2 G5 E5:4 | C6:2 r B5 A5 G5 A5 E5:4 | D#5:4 F#5 A5 B5 |
        B5:2! r E6 r F#6 G6 E6:4 | G6:4 F#6:2 E6 B5:6 r:2 | C6:2! r B5 A5 G5 A5 E5:4 | D#5:4 F#5 A5 B5 |
        B5:2! r E6 r F#6 G6 E6:4 | G6:4 F#6:2 E6 B5:8 | A5:2 F#5 D6:4 C6:2 A5 F#5:4 | D#6:8 B5:6 r:2 |
        E6:3! D6 B5:2 G5:4 B5 | F#6:3! E6 D6:2 A5:4 D6 | D6:4 F#6 E6:2 D6 B5:4 | E6:10 r:2 B5:2 D6 |
        C6:3 B5 A5:2 E6:4 C6 | D6:3 C6 A5:2 F#6:4 D6 | G6:4 D6 E6 G6 | F#6:8 D#6:4 B5 |
        G6:3! F#6 E6:2 B5:2 E6 G6 B6:2 | A6:3! G6 F#6:2 D6:2 F#6 A6 F#6:2 | F#6:4 D6 B5:4 A5:2 B5 | G6:6 F#6:2 E6:4 B5 |
        C6:2 E6 A6:4 G6:2 F#6 E6:4 | F#6:4 D#6 B5:4 A5:2 B5 | E6:4 B5 D6:4 A5 | G5:2 B5 E6 G6 F#6:4 D#6
      `,
      counter: `
        r:16 | r:16 | r:16 | r:16 |
        E5:4 G5 B5 G5 | E5:4 G5 B5 E6 | E5:4 A5 C6 A5 | F#5:4 A5 B5 D#6 |
        E5:4 G5 B5 G5 | E5:4 G5 B5 E6 | F#5:4 A5 D6 A5 | F#5:4 B5 D#6 B5 |
        G5:2 B5 E6 G5 B5 E6 G6 E6 | A5:2 D6 F#6 A5 D6 F#6 A6 F#6 | F#5:2 B5 D6 F#5 B5 D6 F#6 D6 | G5:2 B5 E6 G5 B5 E6 G6 E6 |
        E5:2 A5 C6 E5 A5 C6 E6 C6 | F#5:2 A5 D6 F#5 A5 D6 F#6 D6 | G5:2 B5 D6 G5 G5 C6 E6 G5 | F#5:2 B5 D#6 F#5 B5 D#6 F#6 D#6 |
        E5:2 G5 C6 E6 G6 E6 C6 G5 | F#5:2 A5 D6 F#6 A6 F#6 D6 A5 | D5:2 F#5 B5 D6 F#6 D6 B5 F#5 | E5:2 G5 B5 E6 G6 E6 B5 G5 |
        E5:2 A5 C6 E6 C6 A5 E5 C5 | F#5:2 B5 D#6 F#6 D#6 B5 F#5 D#5 | E5:2 G5 B5 E6 D5 F#5 A5 D6 | C5:2 E5 G5 C6 B4 D#5 F#5 B5
      `,
      lead: 'glass',
      double: ['shinobue', -12],
      counterVoice: 'piano',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'crystal',
      drums: 'half',
      bass: 'pulse'
    }),
    compose({
      id: 'st2_boss',
      title: '玻璃の分光冠',
      bpm: 170,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCCDDDD',
      chords:
        'Cm|Ab|Bb|G7|' +
        'Cm|Ab|Bb|G7|Cm|Ab|Fm,G7|Cm|' +
        'Ab|Bb|Gm7|Cm|Fm7|Bb|Eb,Ab|G7|' +
        'Ab|Bb|Gm7|Cm|Fm7|G7|Cm,Bb|Ab,G7|' +
        'Ab|Bb|Gm7|Cm',
      melody: `
        G5:2 C6 D6 Eb6 D6 C6 G5:4 | Ab5:2 C6 Eb6 G6 F6 Eb6 C6:4 | Bb5:2 D6 F6 Ab6 G6 F6 D6:4 | B5:4 D6 F6 G6 |
        G5:2! C6 D6 Eb6:3 D6:1 C6:2 G5:4 | Ab5:2 C6 Eb6 G6:3 F6:1 Eb6:2 C6:4 | Bb5:2 D6 F6 Ab6:3 G6:1 F6:2 D6:4 | B5:4 D6 F6 G6 |
        Eb6:3! D6 C6:2 G5 C6 Eb6 G6 | Ab6:6 G6:2 F6 Eb6 C6:4 | F6:2 Eb6 D6 C6 B5 D6 G6:4 | C6:10 r:2 G5:2 B5 |
        C6:2! Eb6 Ab6:4 G6:2 Eb6 C6:4 | D6:2! F6 Bb6:4 Ab6:2 F6 D6:4 | G6:3! F6 D6:2 Bb5:4 D6 | Eb6:3 D6 C6:2 G6:6 F6:2 |
        Ab6:3 G6 F6:2 C6:4 F6 | F6:3 Eb6 D6:2 Bb5:4 D6 | Eb6:4 G6 Ab6 C7 | B6:8 G6:4 D6 |
        Eb6:2! Ab6 C7! Bb6 Ab6:2 Eb6 Ab6 C7 | F6:2! Bb6 D7! C7 Bb6:2 F6 Bb6 D7 | Bb6:2! G6 D6:4 F6:2 G6 Bb6:4 | C7:6! G6:2 Eb6:4 C6 |
        Ab6:2! G6 F6 Eb6 D6:2 F6 Ab6 G6 | G6:4 D6 B5:4 D6:2 G6 | Eb6:3 D6 C6:2 Bb5:3 C6 D6:2 | C6:4 Ab5 G5:4 B5 |
        Eb6:2! Ab6 C7! G6 Ab6:2 Eb6 C6 Eb6 | F6:2! Bb6 D7! Ab6 Bb6:2 F6 D6 F6 | G6:2! Bb6 D7! Bb6 G6:2 D6 G6 Bb6 | C7:6! G6:2 Eb6:4 C6
      `,
      counter: `
        r:16 | r:16 | r:16 | G4:2 B4 D5 G5 B5 G5 D5 B4 |
        C5:2 Eb5 G5 C6 G5 Eb5 C5 G4 | Ab4:2 C5 Eb5 Ab5 Eb5 C5 Ab4 Eb4 | Bb4:2 D5 F5 Bb5 F5 D5 Bb4 F4 | G4:2 B4 D5 G5 D5 B4 G4 D4 |
        C5:2 Eb5 G5 C6 Eb6 C6 G5 Eb5 | Ab4:2 C5 Eb5 Ab5 C6 Ab5 Eb5 C5 | F4:2 Ab4 C5 F5 G4 B4 D5 G5 | C5:2 Eb5 G5 C6 G5 Eb5 C5 G4 |
        Ab5:2 Eb5 C5 Ab5 Eb5 C5 Ab5 Eb5 | Bb5:2 F5 D5 Bb5 F5 D5 Bb5 F5 | G5:2 D5 Bb4 G5 D5 Bb4 G5 D5 | G5:2 Eb5 C5 G5 Eb5 C5 G5 Eb5 |
        F5:2 C5 Ab4 F5 C5 Ab4 F5 C5 | F5:2 D5 Bb4 F5 D5 Bb4 F5 D5 | G5:2 Eb5 Bb4 G5 Ab5 Eb5 C5 Ab5 | G5:2 D5 B4 G5 B5 G5 D5 B4 |
        Ab5:2 C6 Eb6 Ab5 C6 Eb6 Ab6 Eb6 | Bb5:2 D6 F6 Bb5 D6 F6 Bb6 F6 | G5:2 Bb5 D6 G5 Bb5 D6 G6 D6 | G5:2 C6 Eb6 G5 C6 Eb6 G6 Eb6 |
        F5:2 Ab5 C6 F5 Ab5 C6 F6 C6 | G5:2 B5 D6 G5 B5 D6 G6 D6 | G5:2 C6 Eb6 G5 F5 Bb5 D6 F5 | Eb5:2 Ab5 C6 Eb5 D5 G5 B5 D5 |
        Ab5:2 C6 Eb6 Ab6 Eb6 C6 Ab5 Eb5 | Bb5:2 D6 F6 Bb6 F6 D6 Bb5 F5 | G5:2 Bb5 D6 G6 D6 Bb5 G5 D5 | G5:2 C6 Eb6 G6 Eb6 C6 G5 Eb5
      `,
      lead: 'piano',
      oct: -1,
      double: ['moonlead', 0],
      counterVoice: 'glass',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'crystal',
      drums: 'beat',
      bass: 'sync'
    })
  ],

  // ================= STAGE 3: 紅葉の渡廊 =================
  [
    compose({
      id: 'st3_stage',
      title: '錦の渡り拍子',
      bpm: 152,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCC',
      chords:
        'Em|C|D|Bm7|' +
        'Em|C|D|Bm7|Em|C|Am,B7|Em|' +
        'C|D|G|Em|C|D|Bm7,Em|Am7,B7|' +
        'C|D|Bm7|Em|Am7|B7|Em,D|C,B7',
      melody: `
        E5:2 G5 A5 B5:4 A5:2 G5 E5 | G5:2 A5 B5 D6:4 B5:2 A5 G5 | A5:2 B5 A5 F#5 D5:4 E5:2 F#5 | B4:4 D5 F#5:4 B5:4 |
        E5:2! G5 A5 B5:4 A5:2 G5 E5 | G5:2 A5 B5 D6:4 B5:2 A5 G5 | A5:3 B5 A5:2 F#5 D5 E5 F#5 | B4:4 D5 F#5:6 r:2 |
        E5:2! G5 A5 B5:4 D6:2 E6:4 | E6:3 D6 B5:2 G5:4 A5 | C6:2 B5 A5 E5 D#5:4 F#5 | E5:10 r:2 E5:2 F#5 |
        G5:2! E5 G5 A5 B5:4 G5 | A5:2! F#5 A5 B5 D6:4 A5 | B5:3 D6 G6:2 F#6 D6 B5:4 | E6:8 D6:4 B5 |
        C6:3 B5 G5:2 E6:4 D6 | D6:3 B5 A5:2 F#6:4 E6 | D6:4 B5 E6 G6 | A6:4 E6 D#6 B5 |
        G6:2! E6 C6 G5 E6:4 D6:2 C6 | F#6:2! D6 A5 F#5 D6:4 E6:2 F#6 | F#6:4 D6 B5:4 A5:2 B5 | G6:6 F#6:2 E6:4 B5 |
        C6:2 E6 A6:4 G6:2 F#6 E6:4 | F#6:4 D#6 B5:4 A5:2 B5 | E6:2 B5 G5 F#5 E5:2 G5 B5 D6 | E6:4 B5 A5 F#5
      `,
      counter: `
        r:16 | r:16 | r:16 | r:16 |
        E4:2 G4 B4 E5 G4 B4 E5 G5 | C4:2 E4 G4 C5 E4 G4 C5 E5 | D4:2 F#4 A4 D5 F#4 A4 D5 F#5 | B3:2 D4 F#4 B4 D4 F#4 B4 D5 |
        E4:2 G4 B4 E5 G4 B4 E5 G5 | C4:2 E4 G4 C5 E4 G4 C5 E5 | A3:2 C4 E4 A4 B3 D#4 F#4 B4 | E4:2 G4 B4 E5 B4 G4 E4 B3 |
        C5:2 E5 G5 C6 G5 E5 C5 G4 | D5:2 F#5 A5 D6 A5 F#5 D5 A4 | G4:2 B4 D5 G5 D5 B4 G4 D4 | E4:2 G4 B4 E5 B4 G4 E4 B3 |
        C5:2 E5 G5 C6 G5 E5 C5 G4 | D5:2 F#5 A5 D6 A5 F#5 D5 A4 | B4:2 D5 F#5 B5 E5 G5 B5 E6 | A4:2 C5 E5 A5 B4 D#5 F#5 B5 |
        E5:2 G5 C6 E6 C6 G5 E5 C5 | F#5:2 A5 D6 F#6 D6 A5 F#5 D5 | D5:2 F#5 B5 D6 B5 F#5 D5 B4 | E5:2 G5 B5 E6 B5 G5 E5 B4 |
        E5:2 A5 C6 E6 C6 A5 E5 C5 | F#5:2 B5 D#6 F#6 D#6 B5 F#5 D#5 | E5:2 G5 B5 E6 D5 F#5 A5 D6 | C5:2 E5 G5 C6 B4 D#5 F#5 B5
      `,
      lead: 'koto',
      double: ['shinobue', 0],
      counterVoice: 'piano',
      pad: 'strings',
      arp: 'koto',
      arpPattern: 'waGallop',
      drums: 'rock',
      bass: 'run',
      taiko: true,
      suzu: true
    }),
    compose({
      id: 'st3_boss',
      title: '紅角の扇舞',
      bpm: 174,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCCDDDD',
      chords:
        'Dm|Bb|Gm7|A7|' +
        'Dm|Bb|Gm7|A7|Dm|Eb|C,Bb|A7|' +
        'Gm7|Am7|Bb|C|Gm7|Eb|Bb,C|A7|' +
        'Bb|C|Am7|Dm|Gm7|A7|Dm,C|Bb,A7|' +
        'Bb|C|Am7|Dm',
      melody: `
        D6:2 A5 Bb5 A5 F5 D5 A5:4 | Bb5:2 D6 F6:4 Eb6:2 D6 Bb5:4 | G5:2 Bb5 D6 G6:4 F6:2 D6 Bb5 | A5:4 C#6 E6 A6 |
        D6:2! A5 Bb5 A5 F5 D5 A5:4 | Bb5:2 D6 F6:4 Eb6:2 D6 Bb5:4 | G5:2 Bb5 D6 G6:4 F6:2 D6 Bb5 | A5:4 C#6 E6 A6 |
        F6:3! E6 D6:2 A5 D6 F6 A6 | G6:6 F6:2 Eb6 Bb5 G5:4 | E6:2 G6 C6 E6 D6 F6 Bb5:4 | A5:8 C#6:4 E6 |
        D6:3! Bb5 G5:2 D6 G6 Bb6:4 | A6:3! G6 E6:2 C6:4 E6 | F6:3! D6 Bb5:2 F6 Bb6 A6 G6 | G6:6 E6:2 C6:4 E6 |
        D6:2 G6 Bb6:4 A6:2 G6 D6:4 | Eb6:4 G6 Bb6 G6 | F6:4 D6 E6 G6 | C#7:4 A6 G6 E6 |
        F6:2! Bb6 D7! C7 Bb6:2 F6 D6 F6 | G6:2! C7 E7! D7 C7:2 G6 E6 G6 | A6:2! E6 C6:4 D6:2 E6 A6:4 | A6:6! F6:2 D6:4 A5 |
        Bb6:2! A6 G6 F6 E6:2 G6 Bb6 A6 | A6:4 E6 C#6:4 E6:2 A6 | F6:3 E6 D6:2 C6:3 D6 E6:2 | D6:4 Bb5 A5:4 C#6 |
        F6:2! Bb6 D7! A6 Bb6:2 F6 D6 F6 | G6:2! C7 E7! Bb6 C7:2 G6 E6 G6 | A6:2! C7 E7! C7 A6:2 E6 A6 C7 | D7:6! A6:2 F6:4 D6
      `,
      counter: `
        r:16 | r:16 | r:16 | A4:2 C#5 E5 A5 C#6 A5 E5 C#5 |
        D5:2 F5 A5 D6 A5 F5 D5 A4 | Bb4:2 D5 F5 Bb5 F5 D5 Bb4 F4 | G4:2 Bb4 D5 G5 D5 Bb4 G4 D4 | A4:2 C#5 E5 A5 E5 C#5 A4 E4 |
        D5:2 F5 A5 D6 F6 D6 A5 F5 | Eb5:2 G5 Bb5 Eb6 Bb5 G5 Eb5 Bb4 | C5:2 E5 G5 C6 Bb4 D5 F5 Bb5 | A4:2 C#5 E5 A5 E5 C#5 A4 E4 |
        G5:2 Bb5 D6 G5 D6 Bb5 G5 D5 | A5:2 C6 E6 A5 E6 C6 A5 E5 | F5:2 Bb5 D6 F5 D6 Bb5 F5 D5 | G5:2 C6 E6 G5 E6 C6 G5 E5 |
        G5:2 Bb5 D6 G5 Bb5 G5 D5 Bb4 | G5:2 Bb5 Eb6 G5 Bb5 G5 Eb5 Bb4 | F5:2 Bb5 D6 F5 G5 C6 E6 G5 | A5:2 C#6 E6 A6 G6 E6 C#6 A5 |
        Bb5:2 D6 F6 Bb5 D6 F6 Bb6 F6 | C6:2 E6 G6 C6 E6 G6 C7 G6 | A5:2 C6 E6 A5 C6 E6 A6 E6 | A5:2 D6 F6 A5 D6 F6 A6 F6 |
        G5:2 Bb5 D6 G5 Bb5 D6 G6 D6 | A5:2 C#6 E6 A5 C#6 E6 A6 E6 | A5:2 D6 F6 A5 G5 C6 E6 G5 | F5:2 Bb5 D6 F5 E5 A5 C#6 E5 |
        Bb5:2 D6 F6 Bb6 F6 D6 Bb5 F5 | C6:2 E6 G6 C7 G6 E6 C6 G5 | A5:2 C6 E6 A6 E6 C6 A5 E5 | A5:2 D6 F6 A6 F6 D6 A5 F5
      `,
      lead: 'moonlead',
      oct: -1,
      double: ['shinobue', 12],
      counterVoice: 'koto',
      pad: 'strings',
      arp: 'piano',
      arpPattern: 'touhou16',
      drums: 'drive',
      bass: 'gallop',
      taiko: true,
      suzu: true
    })
  ],

  // ================= STAGE 4: 雪鐘の峠 =================
  [
    compose({
      id: 'st4_stage',
      title: '峠に残る鐘',
      bpm: 132,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCC',
      chords:
        'Bm|G|D|A|' +
        'Bm|G|D|A|Bm|G|Em7|F#7|' +
        'G|A|F#m7|Bm|Em7|A|D,G|F#7|' +
        'G|A|F#m7|Bm|Em7|F#7|Bm,A|G,F#7',
      melody: `
        F#5:4 B5 A5:2 F#5 D5:4 | G5:4 B5 D6 B5 | A5:6 F#5:2 D5:4 E5 | E5:8 C#5:6 r:2 |
        F#5:4! B5 A5:2 F#5 D5:4 | G5:4 B5 D6 B5 | A5:6 F#5:2 D5:4 E5 | E5:8 C#5:8 |
        F#5:4! B5 C#6:2 D6 F#6:4 | E6:6 D6:2 B5:8 | G5:4 B5 E6 D6 | C#6:8 A#5:6 r:2 |
        B5:4! D6 G6:6 F#6:2 | E6:4 C#6 A5:6 B5:2 | A5:4! C#6 F#6:6 E6:2 | D6:4 C#6 B5:6 A5:2 |
        B5:4 E6 G6:6 F#6:2 | E6:4 A6 G6 E6 | F#6:6 E6:2 D6:6 B5:2 | A#5:8 C#6:4 E6 |
        D6:3! E6 G6:2 F#6:4 D6:2 B5 | C#6:3! D6 E6:2 A6:4 E6:2 C#6 | C#6:4 A5 F#5:4 A5:2 C#6 | D6:6 C#6:2 B5:4 F#5 |
        G5:2 B5 E6:4 D6:2 C#6 B5:4 | C#6:4 A#5 F#5:4 E5:2 F#5 | B5:4 F#5 A5:4 E5 | D5:2 F#5 B5 D6 C#6:4 A#5
      `,
      counter: `
        r:16 | r:16 | r:16 | r:16 |
        B4:4 D5 F#5 D5 | B4:4 D5 G5 D5 | A4:4 D5 F#5 D5 | A4:4 C#5 E5 C#5 |
        B4:4 D5 F#5 D5 | B4:4 D5 G5 D5 | G4:4 B4 E5 B4 | F#4:4 A#4 C#5 F#5 |
        G5:2 B5 D6 G5 B5 D6 G6 D6 | A5:2 C#6 E6 A5 C#6 E6 A6 E6 | F#5:2 A5 C#6 F#5 A5 C#6 F#6 C#6 | F#5:2 B5 D6 F#5 B5 D6 F#6 D6 |
        G5:2 B5 E6 G5 B5 E6 G6 E6 | A5:2 C#6 E6 A5 C#6 E6 A6 E6 | A5:2 D6 F#6 A5 G5 B5 D6 G5 | F#5:2 A#5 C#6 F#5 A#5 C#6 F#6 C#6 |
        G5:2 B5 D6 G6 D6 B5 G5 D5 | A5:2 C#6 E6 A6 E6 C#6 A5 E5 | F#5:2 A5 C#6 F#6 C#6 A5 F#5 C#5 | F#5:2 B5 D6 F#6 D6 B5 F#5 B4 |
        G5:2 B5 E6 G6 E6 B5 G5 B4 | F#5:2 A#5 C#6 F#6 C#6 A#5 F#5 C#5 | F#5:2 B5 D6 F#5 E5 A5 C#6 E5 | D5:2 G5 B5 D5 C#5 F#5 A#5 C#5
      `,
      lead: 'piano',
      double: ['bell', 12],
      counterVoice: 'harpsi',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'snowBell',
      drums: 'rock',
      bass: 'pulse',
      suzu: true
    }),
    compose({
      id: 'st4_boss',
      title: '六花の大聖鐘',
      bpm: 162,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCCDDDD',
      chords:
        'Em|C|Am7|B7|' +
        'Em|C|Am7|B7|Em|C|D|B7|' +
        'C|D|Bm7|Em|Am7|D|G,C|B7|' +
        'C|D|Bm7|Em|Am7|B7|Em,D|C,B7|' +
        'C|D|Bm7|Em',
      melody: `
        E5:2 B5 G5 B5 E6:4 D6:2 B5 | C6:2 E6 G6:4 F#6:2 E6 C6:4 | A5:2 C6 E6:4 D6:2 C6 A5:4 | B5:4 D#6 F#6 A6 |
        E5:2! B5 G5 B5 E6:4 D6:2 B5 | C6:2 E6 G6:4 F#6:2 E6 C6:4 | A5:2 C6 E6:4 D6:2 C6 A5:4 | B5:4 D#6 F#6 A6 |
        G6:3! F#6 E6:2 B5:4 E6 | G6:3! A6 B6:2 C7:4 B6:2 G6 | A6:3 F#6 D6:2 A5:4 D6 | D#6:8 F#6:4 B6 |
        E6:4! G6 C7:6 B6:2 | A6:4! F#6 D6:6 E6:2 | F#6:4! D6 B5 D6 | E6:8 G6:4 B6 |
        C7:3 B6 A6:2 E6:4 A6 | F#6:3 E6 D6:2 A6:4 F#6 | G6:4 B6 C7 E7 | D#7:4 B6 F#6 D#6 |
        E6:2! G6 C7! B6 G6:2 E6 G6 C7 | F#6:2! A6 D7! C7 A6:2 F#6 A6 D7 | B6:2! F#6 D6:4 E6:2 F#6 B6:4 | B6:6! G6:2 E6:4 B5 |
        C7:2! B6 A6 G6 F#6:2 A6 C7 B6 | B6:4 F#6 D#6:4 F#6:2 B6 | G6:3 F#6 E6:2 D6:3 E6 F#6:2 | E6:4 C6 B5:4 D#6 |
        E6:2! G6 C7! B6 G6:2 E6 C6 E6 | F#6:2! A6 D7! C7 A6:2 F#6 D6 F#6 | B6:2! D7 F#7! D7 B6:2 F#6 B6 D7 | E7:6! B6:2 G6:4 E6
      `,
      counter: `
        r:16 | r:16 | r:16 | B4:2 D#5 F#5 B5 D#6 B5 F#5 D#5 |
        E5:2 G5 B5 E6 B5 G5 E5 B4 | C5:2 E5 G5 C6 G5 E5 C5 G4 | A4:2 C5 E5 A5 E5 C5 A4 E4 | B4:2 D#5 F#5 B5 F#5 D#5 B4 F#4 |
        E5:2 G5 B5 E6 G6 E6 B5 G5 | C5:2 E5 G5 C6 E6 C6 G5 E5 | D5:2 F#5 A5 D6 F#6 D6 A5 F#5 | B4:2 D#5 F#5 B5 D#6 B5 F#5 D#5 |
        G5:2 C6 E6 G5 E6 C6 G5 E5 | A5:2 D6 F#6 A5 F#6 D6 A5 F#5 | F#5:2 B5 D6 F#5 D6 B5 F#5 D5 | G5:2 B5 E6 G5 E6 B5 G5 E5 |
        A5:2 C6 E6 A5 E6 C6 A5 E5 | A5:2 D6 F#6 A5 F#6 D6 A5 F#5 | B5:2 D6 G6 B5 C6 E6 G6 C6 | B5:2 D#6 F#6 B6 A6 F#6 D#6 B5 |
        G5:2 C6 E6 G5 C6 E6 G6 E6 | A5:2 D6 F#6 A5 D6 F#6 A6 F#6 | F#5:2 B5 D6 F#5 B5 D6 F#6 D6 | G5:2 B5 E6 G5 B5 E6 G6 E6 |
        A5:2 C6 E6 A5 C6 E6 A6 E6 | B5:2 D#6 F#6 B5 D#6 F#6 B6 F#6 | G5:2 B5 E6 G5 F#5 A5 D6 F#5 | E5:2 G5 C6 E5 D#5 F#5 B5 D#5 |
        G5:2 C6 E6 G6 E6 C6 G5 E5 | A5:2 D6 F#6 A6 F#6 D6 A5 F#5 | F#5:2 B5 D6 F#6 D6 B5 F#5 D5 | G5:2 B5 E6 G6 E6 B5 G5 E5
      `,
      lead: 'organ',
      oct: -1,
      double: ['moonlead', 0],
      counterVoice: 'harpsi',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'snowBell',
      drums: 'beat',
      bass: 'sync',
      suzu: true
    })
  ],

  // ================= STAGE 5: 蝕月の浮宮 =================
  [
    compose({
      id: 'st5_stage',
      title: '紫天の星図',
      bpm: 148,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBCCCCCCCC',
      chords:
        'Ebmaj7|F|Dm7|Gm|' +
        'Ebmaj7|F|Dm7|Gm|Ebmaj7|F|Gm,F|Eb|' +
        'Cm7|F|Bb|Gm|Cm7|D7|Eb,F|D7|' +
        'Ebmaj7|F|Dm7|Gm|Cm7|D7|Gm,F|Eb,D7',
      melody: `
        G5:2 Bb5 D6:4 C6:2 Bb5 G5:4 | A5:2 C6 F6:4 Eb6:2 C6 A5:4 | F5:2 A5 C6:4 D6:2 F6 D6:4 | D6:8 Bb5:4 A5 |
        G5:2! Bb5 D6:4 C6:2 Bb5 G5:4 | A5:2 C6 F6:4 Eb6:2 C6 A5:4 | F5:2 A5 C6:4 D6:2 F6 D6:4 | D6:8 Bb5:4 A5 |
        G5:2! Bb5 D6:4 Eb6:2 F6 G6:4 | F6:4 Eb6:2 D6 C6:4 A5 | Bb5:4 D6 C6 A5 | G5:10 r:2 G5:2 A5 |
        Eb6:3! D6 C6:2 G5:4 Bb5 | C6:3! Bb5 A5:2 F5:4 A5 | D6:3! F6 Bb6:2 A6:4 F6 | G6:8 D6:6 r:2 |
        Eb6:4 G6 Bb6 G6 | F#6:4 A6 C7 A6 | G6:4 Bb6 A6 F6 | F#6:8 D6:4 A5 |
        Bb6:3! A6 G6:2 Eb6:2 G6 Bb6 G6:2 | A6:3! G6 F6:2 C6:2 F6 A6 F6:2 | F6:4 D6 A5:4 C6:2 D6 | Bb6:6 A6:2 G6:4 D6 |
        Eb6:2 G6 C7:4 Bb6:2 A6 G6:4 | A6:4 F#6 D6:4 C6:2 D6 | G6:2 D6 Bb5 A5 G5:2 Bb5 D6 F6 | G6:4 D6 C6 A5
      `,
      counter: `
        r:16 | r:16 | r:16 | r:16 |
        G4:2 Bb4 Eb5 G5 Bb4 Eb5 G5 Bb5 | A4:2 C5 F5 A5 C5 F5 A5 C6 | F4:2 A4 D5 F5 A4 D5 F5 A5 | G4:2 Bb4 D5 G5 D5 Bb4 G4 D4 |
        G4:2 Bb4 Eb5 G5 Bb4 Eb5 G5 Bb5 | A4:2 C5 F5 A5 C5 F5 A5 C6 | G4:2 Bb4 D5 G5 F4 A4 C5 F5 | Eb4:2 G4 Bb4 Eb5 Bb4 G4 Eb4 Bb3 |
        G5:2 C6 Eb6 G5 Eb6 C6 G5 Eb5 | A5:2 C6 F6 A5 F6 C6 A5 F5 | F5:2 Bb5 D6 F5 D6 Bb5 F5 D5 | G5:2 Bb5 D6 G5 D6 Bb5 G5 D5 |
        G5:2 C6 Eb6 G5 Eb6 C6 G5 Eb5 | A5:2 D6 F#6 A5 F#6 D6 A5 F#5 | G5:2 Bb5 Eb6 G5 A5 C6 F6 A5 | A5:2 D6 F#6 A6 F#6 D6 A5 F#5 |
        G5:2 Bb5 Eb6 G6 Eb6 Bb5 G5 Eb5 | A5:2 C6 F6 A6 F6 C6 A5 F5 | F5:2 A5 D6 F6 D6 A5 F5 D5 | G5:2 Bb5 D6 G6 D6 Bb5 G5 D5 |
        G5:2 C6 Eb6 G6 Eb6 C6 G5 Eb5 | A5:2 D6 F#6 A6 F#6 D6 A5 F#5 | G5:2 Bb5 D6 G5 F5 A5 C6 F5 | Eb5:2 G5 Bb5 Eb5 D5 F#5 A5 D5
      `,
      lead: 'piano',
      oct: -1,
      double: ['glass', 12],
      counterVoice: 'harpsi',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'touhou16',
      drums: 'rock',
      bass: 'gallop'
    }),
    compose({
      id: 'st5_boss',
      title: '朔冠・双月交響',
      bpm: 178,
      introBars: 4,
      sections: 'IIIIAAAAAAAABBBBBBBBXXXXCCCCCCCCDDDD',
      chords:
        // Intro: transposed D-A-F-E motif -> F-C-Ab-G in Fm!
        'Fm|Db|Bbm7|C7|' +
        // A: royal eclipse march
        'Fm|Db|Eb|C7|Fm|Db|Bbm,C7|Fm|' +
        // B: climbing tension
        'Db|Eb|Cm7|Fm|Bbm7|Eb|Ab,Db|C7|' +
        // X: dramatic piano/bell breakdown (no drums!)
        'Fm|Db|Eb|C7|' +
        // C: soaring chorus
        'Db|Eb|Cm7|Fm|Bbm7|C7|Fm,Eb|Db,C7|' +
        // D: final climax
        'Db|Eb|Cm7|Fm',
      melody: `
        F6:4! C7 Ab6 G6 | F6:6 Ab6:2 C7:4 Bb6:2 Ab6 | G6:4 Bb6 Db7 C7 | C7:8 G6:4 E6 |
        C6:2! F6 G6 Ab6:3 G6:1 F6:2 C6:4 | Db6:2 F6 Ab6:3 G6:1 F6:4 Db6 | Eb6:2 G6 Bb6:3 Ab6:1 G6:4 Eb6 | E6:4 G6 C7 Bb6 |
        Ab6:3! G6 F6:2 C6 F6 Ab6 C7 | Db7:6 C7:2 Bb6 Ab6 F6:4 | Bb6:2 Ab6 F6 Db6 E6 G6 C7:4 | F6:10 r:2 C6:2 E6 |
        F6:2! Ab6 Db7:4 C7:2 Ab6 F6:4 | G6:2! Bb6 Eb7:4 Db7:2 Bb6 G6:4 | Eb7:3! Db7 C7:2 G6:4 C7 | Ab6:6 G6:2 F6:6 Eb6:2 |
        Db7:3 C7 Bb6:2 F6:4 Bb6 | Bb6:3 Ab6 G6:2 Eb6:4 G6 | Ab6:4 C7 Db7 F7 | E7:4 C7 G6 E6 |
        F6:4! C7 Ab6 G6 | F6:6 Eb6:2 Db6:4 F6 | G6:4 Bb6 Eb7 Db7 | C7:8 G6:4 E6 |
        Ab6:2! Db7 F7! Eb7 Db7:2 Ab6 F6 Ab6 | Bb6:2! Eb7 G7! F7 Eb7:2 Bb6 G6 Bb6 | C7:2! G6 Eb6:4 F6:2 G6 C7:4 | C7:6! Ab6:2 F6:4 C6 |
        Db7:2! C7 Bb6 Ab6 G6:2 Bb6 Db7 C7 | C7:4 G6 E6:4 G6:2 C7 | Ab6:3 G6 F6:2 Eb6:3 F6 G6:2 | F6:4 Db6 C6:4 E6 |
        Ab6:2! Db7 F7! C7 Db7:2 Ab6 F6 Ab6 | Bb6:2! Eb7 G7! Db7 Eb7:2 Bb6 G6 Bb6 | C7:2! Eb7 G7! Eb7 C7:2 G6 C7 Eb7 | F7:6! C7:2 Ab6:4 F6
      `,
      counter: `
        F5:4 Ab5 C6 Ab5 | F5:4 Ab5 Db6 Ab5 | F5:4 Bb5 Db6 Bb5 | E5:4 G5 C6 G5 |
        F5:2 Ab5 C6 F6 C6 Ab5 F5 C5 | Db5:2 F5 Ab5 Db6 Ab5 F5 Db5 Ab4 | Eb5:2 G5 Bb5 Eb6 Bb5 G5 Eb5 Bb4 | E5:2 G5 C6 E6 C6 G5 E5 C5 |
        F5:2 Ab5 C6 F6 Ab6 F6 C6 Ab5 | Db5:2 F5 Ab5 Db6 F6 Db6 Ab5 F5 | Bb4:2 Db5 F5 Bb5 C5 E5 G5 C6 | F5:2 Ab5 C6 F6 C6 Ab5 F5 C5 |
        Ab5:2 Db6 F6 Ab5 F6 Db6 Ab5 F5 | Bb5:2 Eb6 G6 Bb5 G6 Eb6 Bb5 G5 | G5:2 C6 Eb6 G5 Eb6 C6 G5 Eb5 | Ab5:2 C6 F6 Ab5 F6 C6 Ab5 F5 |
        F5:2 Bb5 Db6 F5 Db6 Bb5 F5 Db5 | G5:2 Bb5 Eb6 G5 Eb6 Bb5 G5 Eb5 | Ab5:2 C6 Eb6 Ab5 Ab5 Db6 F6 Ab5 | G5:2 C6 E6 G6 E6 C6 G5 E5 |
        C6:2 Ab5 F5 C6 Ab5 F5 C6 Ab5 | Db6:2 Ab5 F5 Db6 Ab5 F5 Db6 Ab5 | Eb6:2 Bb5 G5 Eb6 Bb5 G5 Eb6 Bb5 | E6:2 C6 G5 E6 G5 C6 E6 G6 |
        Db6:2 F6 Ab6 Db6 F6 Ab6 Db7 Ab6 | Eb6:2 G6 Bb6 Eb6 G6 Bb6 Eb7 Bb6 | C6:2 Eb6 G6 C6 Eb6 G6 C7 G6 | C6:2 F6 Ab6 C6 F6 Ab6 C7 Ab6 |
        Bb5:2 Db6 F6 Bb5 Db6 F6 Bb6 F6 | C6:2 E6 G6 C6 E6 G6 C7 G6 | C6:2 F6 Ab6 C6 Bb5 Eb6 G6 Bb5 | Ab5:2 Db6 F6 Ab5 G5 C6 E6 G5 |
        Db6:2 F6 Ab6 Db7 Ab6 F6 Db6 Ab5 | Eb6:2 G6 Bb6 Eb7 Bb6 G6 Eb6 Bb5 | C6:2 Eb6 G6 C7 G6 Eb6 C6 G5 | C6:2 F6 Ab6 C7 Ab6 F6 C6 Ab5
      `,
      lead: 'moonlead',
      oct: -1,
      double: ['piano', 12],
      counterVoice: 'piano',
      pad: 'strings',
      arp: 'bell',
      arpPattern: 'touhou16',
      drums: 'drive',
      bass: 'gallop'
    })
  ]
];

// ================= HIDDEN BOSS: 虚音 ― 裏月のフーガ =================
export const HIDDEN_THEME = compose({
  id: 'coda_boss',
  title: '虚音 ― 裏月のフーガ',
  bpm: 184,
  introBars: 4,
  sections: 'IIIIAAAAAAAABBBBBBBBXXXXCCCCCCCCDDDD',
  chords:
    // Intro: D-A-F-E theme in baroque fugue style!
    'Dm|Bb|Gm7|A7|' +
    // A: rapid fugue exposition
    'Dm|Gm|C|F|Bb|Edim|A7|Dm|' +
    // B: dramatic ascent
    'Gm|A7|Dm|Bb|Gm|A7|Dm,Bb|A7|' +
    // X: fragile music-box / piano breakdown (Urone's whisper)
    'Dm|Bb|Gm7|A7|' +
    // C: radiant counter-fugue chorus
    'Bb|C|Am7|Dm|Gm|A7|Dm,C|Bb,A7|' +
    // D: dawn breaks (triumphant climax!)
    'Bb|C|A7|Dm',
  melody: `
    D6:4! A6 F6 E6 | D6:2 E6 F6 G6 A6:4 F6:2 D6 | G6:2 F6 E6 D6 Bb6:4 A6:2 G6 | A6:8 E6:4 C#6 |
    D6:1! A5 F5 A5 D6 E6 F6 E6 D6:2 A5 F5:4 | G6:1 D6 Bb5 D6 G6 A6 Bb6 A6 G6:2 D6 Bb5:4 |
    E6:1 C6 G5 C6 E6 F6 G6 F6 E6:2 C6 G5:4 | F6:1 C6 A5 C6 F6 G6 A6 G6 F6:2 C6 A5:4 |
    D6:2! F6 Bb6:4 A6:2 G6 F6:4 | E6:2 G6 Bb6:4 A6:2 G6 E6:4 | C#6:2 E6 A6:4 G6:2 E6 C#6:4 | D6:1 E6 F6 G6 A6:4 F6:2 D6 A5:4 |
    Bb6:3! A6 G6:2 D6:4 G6 | A6:3! G6 E6:2 C#6:4 E6 | F6:1 E6 D6 C#6 D6 E6 F6 G6 A6:8 | Bb6:4 F6 D6 Bb5 |
    G6:1 F6 E6 D6 Bb6:4 A6:2 G6 D6:4 | C#7:4 A6 E6 G6 | F6:4 A6 D7 F6 | E6:2 G6 C#6 E6 A5:8 |
    D6:4! A6 F6 E6 | D6:6 C6:2 Bb5:4 D6 | G6:4 Bb6 D7 C7 | A6:8 E6:4 C#6 |
    D6:2! F6 Bb6! A6 F6:2 D6 F6 Bb6 | E6:2! G6 C7! Bb6 G6:2 E6 G6 C7 | A6:2! E6 C6:4 D6:2 E6 A6:4 | A6:6! F6:2 D6:4 A5 |
    Bb6:2! A6 G6 F6 E6:2 G6 Bb6 A6 | A6:4 E6 C#6:4 E6:2 A6 | D7:2! A6 F6 E6 D6:2 F6 A6 C7 | Bb6:4 F6 A6:4 E6 |
    D6:2! F6 Bb6! D7 C7:2 Bb6 A6 F6 | E6:2! G6 C7! E7 D7:2 C7 Bb6 G6 | A6:2! C#7 E7! C#7 A6:2 E6 G6 A6 | D7:4! A6 F6 E6
  `,
  counter: `
    r:8 A5:4 G5 | F5:8 D5:4 F5 | Bb5:8 G5:4 Bb5 | A5:4 G5 E5 C#5 |
    F5:2 A5 D6 F5 A5 D6 F6 D6 | G5:2 Bb5 D6 G5 Bb5 D6 G6 D6 | G5:2 C6 E6 G5 C6 E6 G6 E6 | A5:2 C6 F6 A5 C6 F6 A6 F6 |
    F5:2 Bb5 D6 F5 D6 Bb5 F5 D5 | G5:2 Bb5 E6 G5 E6 Bb5 G5 E5 | E5:2 A5 C#6 E5 C#6 A5 E5 C#5 | F5:2 A5 D6 F5 D6 A5 F5 D5 |
    G5:2 Bb5 D6 G5 Bb5 G5 D5 Bb4 | A5:2 C#6 E6 A5 C#6 A5 E5 C#5 | F5:2 A5 D6 F5 A5 F5 D5 A4 | F5:2 Bb5 D6 F5 D6 Bb5 F5 D5 |
    G5:2 Bb5 D6 G5 Bb5 D6 G6 D6 | A5:2 C#6 E6 A5 C#6 E6 A6 E6 | F5:2 A5 D6 F5 F5 Bb5 D6 F5 | E5:2 A5 C#6 E6 C#6 A5 E5 C#5 |
    F5:2 A5 D6 A5 F5 A5 D6 A5 | F5:2 Bb5 D6 Bb5 F5 Bb5 D6 Bb5 | G5:2 Bb5 D6 Bb5 G5 Bb5 D6 Bb5 | A5:2 C#6 E6 C#6 A5 C#6 E6 G6 |
    Bb5:2 D6 F6 Bb5 D6 F6 Bb6 F6 | C6:2 E6 G6 C6 E6 G6 C7 G6 | A5:2 C6 E6 A5 C6 E6 A6 E6 | A5:2 D6 F6 A5 D6 F6 A6 F6 |
    G5:2 Bb5 D6 G5 Bb5 D6 G6 D6 | A5:2 C#6 E6 A5 C#6 E6 A6 E6 | A5:2 D6 F6 A5 G5 C6 E6 G5 | F5:2 Bb5 D6 F5 E5 A5 C#6 E5 |
    Bb5:2 D6 F6 Bb6 F6 D6 Bb5 F5 | C6:2 E6 G6 C7 G6 E6 C6 G5 | A5:2 C#6 E6 A6 G6 E6 C#6 A5 | A5:2 D6 F6 A6 F6 D6 A5 F5
  `,
  lead: 'moonlead',
  oct: -1,
  double: ['organ', 0],
  counterVoice: 'harpsi',
  pad: 'strings',
  arp: 'piano',
  arpPattern: 'fugue16',
  drums: 'beat',
  bass: 'run'
});

// ---- Grooves, Basslines & Arpeggio Patterns -------------------------------
const GROOVES = {
  rock:  { k: 'x.....x.x..x....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', g: '..o.......o....o' },
  beat:  { k: 'x..x..x...x..x..', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx', g: '.o.....o.o......' },
  drive: { k: 'x...x...x...x...', s: '....x.......x...', h: '..o...o...o...o.', g: '..x...x...x...x.' },
  half:  { k: 'x.........x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.', g: '....o.......o...' },
  soft:  { k: 'x.......x.......', s: '................', h: '..x...x...x...x.', g: '................' }
};

const BASSLINES = {
  drive:  { 0: 'R2', 2: 'O2', 4: 'R2', 6: 'O2', 8: 'R2', 10: 'O2', 12: 'R2', 14: 'F2' },
  gallop: { 0: 'R2', 2: 'R1', 3: 'O1', 4: 'R2', 6: 'F2', 8: 'R2', 10: 'R1', 11: 'O1', 12: 'O2', 14: 'F2' },
  run:    { 0: 'R2', 2: 'R2', 4: 'O2', 6: 'R2', 8: 'R2', 10: 'F2', 12: 'O2', 14: 'F2' },
  sync:   { 0: 'R3', 3: 'O3', 6: 'R2', 8: 'R3', 11: 'F3', 14: 'O2' },
  pulse:  { 0: 'R4', 4: 'F4', 8: 'O4', 12: 'F4' },
  long:   { 0: 'R8', 8: 'F8' }
};

const ARP_ORDERS = {
  touhou16:  [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 3, 5, 4, 2, 3, 1],
  waGallop:  [0, 1, 2, 4, 2, 1, 3, 2, 0, 2, 3, 5, 3, 2, 1, 2],
  crystal:   [0, 3, 1, 4, 2, 5, 3, 1, 0, 4, 2, 5, 3, 2, 4, 1],
  snowBell:  [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 5, 3, 2, 1, 2],
  fugue16:   [0, 1, 2, 1, 3, 2, 4, 2, 5, 4, 3, 2, 4, 3, 2, 1],
  waltzRoll: [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 3, 4, 5, 4, 3, 2]
};

// ---- Web Audio Engine -----------------------------------------------------
export function createAudioEngine(onTrackChange) {
  let enabled = true;
  let audio = null, master = null, revIn = null, dlyIn = null, dlyTaps = [], noise = null;
  let timer = null, nextStep = 0, step = 0, currentTrack = null;
  const waves = {};
  let padVoicing = [57, 60, 64];
  const lastCue = {};

  function filter(type, hz, q = 0.7) {
    const f = audio.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    return f;
  }

  function route(node, { pan = 0, rev = 0.16, dly = 0 } = {}) {
    const panner = audio.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner).connect(master);
    if (rev) {
      const g = audio.createGain();
      g.gain.value = rev;
      panner.connect(g).connect(revIn);
    }
    if (dly) {
      const g = audio.createGain();
      g.gain.value = dly;
      panner.connect(g).connect(dlyIn);
    }
  }

  function osc(type, hz, t, end, detune = 0) {
    const o = audio.createOscillator();
    if (typeof type === 'string') o.type = type;
    else o.setPeriodicWave(type);
    o.frequency.setValueAtTime(hz, t);
    o.detune.value = detune;
    o.start(t);
    o.stop(end);
    return o;
  }

  function envelope(t, dur, peak, attack, sustain, decay, release) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(Math.max(0.0001, peak * sustain), t + attack, decay);
    g.gain.setTargetAtTime(0.0001, t + Math.max(dur, attack), release / 4);
    return g;
  }

  function vibrato(t, end, rate, depth, delay) {
    const lfo = audio.createOscillator(), amount = audio.createGain();
    lfo.frequency.value = rate;
    amount.gain.setValueAtTime(0, t);
    amount.gain.linearRampToValueAtTime(depth, t + delay);
    lfo.connect(amount);
    lfo.start(t);
    lfo.stop(end);
    return amount;
  }

  function noiseBurst(t, dur) {
    const src = audio.createBufferSource();
    src.buffer = noise;
    src.start(t, Math.random() * 1.4);
    src.stop(t + dur);
    return src;
  }

  function buildAudio(ctx) {
    audio = ctx;
    master = audio.createGain();
    master.gain.value = 0.54;

    const hp = filter('highpass', 30, 0.7);
    const presence = filter('peaking', 2600, 0.9);
    presence.gain.value = 1.6;
    const air = filter('highshelf', 7500);
    air.gain.value = 2.2;

    // Gentle warm tape saturation for fuller harmonics
    const shaper = audio.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      curve[i] = Math.tanh(x * 1.45) / Math.tanh(1.45);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';

    const comp = audio.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    master.connect(hp).connect(presence).connect(air).connect(shaper).connect(comp).connect(audio.destination);

    // Rich dark stereo hall impulse response
    const sr = audio.sampleRate, length = Math.floor(sr * 2.4);
    const impulse = audio.createBuffer(2, length, sr);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      let y = 0;
      for (let i = 0; i < length; i++) {
        const x = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.55));
        y += (x - y) * (0.52 * Math.exp(-i / (sr * 1.0)) + 0.06);
        data[i] = i < sr * 0.016 ? 0 : y * 2.1;
      }
    }
    const verb = audio.createConvolver();
    verb.buffer = impulse;
    revIn = audio.createGain();
    const revOut = audio.createGain();
    revOut.gain.value = 0.52;
    revIn.connect(filter('highpass', 240)).connect(verb).connect(revOut).connect(master);

    // Ping-pong stereo echo
    dlyIn = audio.createGain();
    const left = audio.createDelay(2), right = audio.createDelay(2);
    const fbL = audio.createGain(), fbR = audio.createGain(), wet = audio.createGain();
    fbL.gain.value = fbR.gain.value = 0.3;
    wet.gain.value = 0.42;
    const panL = audio.createStereoPanner(), panR = audio.createStereoPanner();
    panL.pan.value = -0.72;
    panR.pan.value = 0.72;
    const tone = filter('lowpass', 4200);
    dlyIn.connect(tone).connect(left);
    left.connect(panL).connect(wet);
    right.connect(panR).connect(wet);
    left.connect(fbL).connect(right);
    right.connect(fbR).connect(left);
    wet.connect(master);
    dlyTaps = [left, right];

    noise = audio.createBuffer(1, sr * 2, sr);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Rich custom waveforms
    waves.piano = audio.createPeriodicWave(
      new Float32Array(16),
      new Float32Array([0, 1, 0.56, 0.34, 0.24, 0.16, 0.11, 0.08, 0.06, 0.045, 0.032, 0.024, 0.018, 0.012, 0.008, 0.005])
    );
    waves.moonlead = audio.createPeriodicWave(
      new Float32Array(14),
      new Float32Array([0, 1.0, 0.42, 0.78, 0.28, 0.52, 0.19, 0.34, 0.14, 0.22, 0.09, 0.13, 0.05, 0.07])
    );
    waves.organ = audio.createPeriodicWave(
      new Float32Array(10),
      new Float32Array([0, 1, 0.8, 0.5, 0.45, 0, 0.26, 0, 0.22, 0.12])
    );
    waves.harpsi = audio.createPeriodicWave(
      new Float32Array(16),
      new Float32Array([0, 0.7, 0.95, 0.8, 0.7, 0.6, 0.5, 0.42, 0.36, 0.3, 0.25, 0.2, 0.16, 0.12, 0.09, 0.06])
    );
  }

  const voices = {
    // Original Eclipse Sonata lead: bowed-string & crystalline reed hybrid with warm shimmer
    moonlead(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + dur + 0.28;
      const lp = filter('lowpass', Math.min(7600, hz * 6.5), 1.8);
      lp.frequency.linearRampToValueAtTime(Math.min(6800, hz * 8.2), t + 0.06);
      lp.frequency.setTargetAtTime(Math.min(4200, hz * 4.4), t + 0.08, 0.22);
      const bp = filter('peaking', 1650, 1.3);
      bp.gain.value = 3.2;
      const g = envelope(t, dur, 0.092 * vel, 0.026, 0.78, 0.26, 0.14);
      const vib = vibrato(t, end, 5.2, dur > 0.26 ? 14 : 4, Math.min(0.28, dur * 0.6));
      for (const [d, mul] of [[-5, 1], [5, 1], [0, 2]]) {
        const o = osc(mul === 2 ? 'sine' : waves.moonlead, hz * mul, t, end, d);
        if (mul === 1) vib.connect(o.detune);
        const og = audio.createGain();
        og.gain.value = mul === 2 ? 0.22 : 1;
        o.connect(og).connect(lp);
      }
      lp.connect(bp).connect(g);
      route(g, { rev: 0.28, dly: 0.2, ...opt });
    },

    // Sparkling grand piano with hammer transient & natural key scaling
    piano(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + dur + 0.55;
      const bright = Math.min(10000, 2600 + hz * 3.4);
      const lp = filter('lowpass', bright);
      lp.frequency.setTargetAtTime(850 + hz * 1.4, t + 0.012, 0.34);
      const g = envelope(t, dur, 0.165 * vel, 0.003, 0.26, 0.45, 0.32);
      osc(waves.piano, hz, t, end, -3).connect(lp);
      osc(waves.piano, hz, t, end, 3).connect(lp);
      // Subtle hammer click for crisp Touhou 16th-note runs
      const click = noiseBurst(t, 0.014), bp = filter('bandpass', Math.min(6000, hz * 3), 1.5);
      const cg = audio.createGain();
      cg.gain.setValueAtTime(0.045 * vel, t);
      cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.013);
      click.connect(bp).connect(cg).connect(g);
      lp.connect(g);
      route(g, { rev: 0.2, ...opt });
    },

    // Expressive Japanese shinobue flute
    shinobue(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + dur + 0.18;
      const g = envelope(t, dur, 0.175 * vel, 0.032, 0.84, 0.25, 0.1);
      const vib = vibrato(t, end, 5.5, dur > 0.25 ? 20 : 6, Math.min(0.35, dur));
      const body = osc('triangle', hz * 0.992, t, end);
      body.frequency.exponentialRampToValueAtTime(hz, t + 0.025);
      const overtone = osc('sine', hz * 2, t, end);
      const otGain = audio.createGain(); otGain.gain.value = 0.26;
      vib.connect(body.detune); vib.connect(overtone.detune);
      body.connect(g); overtone.connect(otGain).connect(g);
      const breath = noiseBurst(t, 0.09), bp = filter('bandpass', Math.min(8000, hz * 2.4), 2.5);
      const bg = audio.createGain();
      bg.gain.setValueAtTime(0.11 * vel, t);
      bg.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
      breath.connect(bp).connect(bg).connect(g);
      route(g, { rev: 0.24, dly: 0.16, ...opt });
    },

    // Plucked Japanese koto with slight pitch bend
    koto(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + Math.max(dur, 0.52) + 0.22;
      const lp = filter('lowpass', Math.min(9500, hz * 11), 2.6);
      lp.frequency.setTargetAtTime(hz * 1.5, t, 0.11);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18 * vel, t + 0.002);
      g.gain.setTargetAtTime(0.0001, t + 0.002, 0.26);
      const o1 = osc('sawtooth', hz * 1.008, t, end);
      o1.frequency.exponentialRampToValueAtTime(hz, t + 0.032);
      const o2 = osc('triangle', hz * 2, t, end, -4);
      o1.connect(lp); o2.connect(lp);
      lp.connect(g);
      route(g, { rev: 0.18, dly: 0.12, ...opt });
    },

    // Baroque harpsichord for gothic & fugue tracks
    harpsi(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + Math.max(dur, 0.38) + 0.15;
      const hp = filter('highpass', 260);
      const lp = filter('lowpass', Math.min(9500, hz * 10));
      lp.frequency.setTargetAtTime(hz * 2.1, t, 0.14);
      const g = envelope(t, dur, 0.11 * vel, 0.002, 0.35, 0.16, 0.07);
      osc(waves.harpsi, hz, t, end).connect(hp);
      osc(waves.harpsi, hz * 2, t, end, 4).connect(hp);
      hp.connect(lp).connect(g);
      route(g, { rev: 0.2, ...opt });
    },

    // Crystalline FM bell
    bell(t, n, dur, vel, opt = {}, ratio = 3.5) {
      const hz = midiHz(n), end = t + Math.max(dur, 0.85) + 0.5;
      if (hz * ratio > 7500) ratio = Math.max(1, Math.floor(7500 / hz)) + 0.004;
      const carrier = osc('sine', hz, t, end);
      const mod = osc('sine', hz * ratio, t, end);
      const index = audio.createGain();
      index.gain.setValueAtTime(hz * 2.2, t);
      index.gain.setTargetAtTime(hz * 0.12, t, 0.2);
      mod.connect(index).connect(carrier.frequency);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.115 * vel, t + 0.003);
      g.gain.setTargetAtTime(0.0001, t + 0.003, 0.38);
      carrier.connect(g);
      route(g, { rev: 0.26, ...opt });
    },

    glass(t, n, dur, vel, opt = {}) {
      voices.bell(t, n, dur, vel, opt, 2.004);
    },

    organ(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + dur + 0.18;
      const g = envelope(t, dur, 0.08 * vel, 0.01, 0.9, 0.25, 0.09);
      const vib = vibrato(t, end, 6.2, 6, 0.04);
      const lp = filter('lowpass', 5600);
      for (const d of [-3, 3]) {
        const o = osc(waves.organ, hz, t, end, d);
        vib.connect(o.detune);
        o.connect(lp);
      }
      lp.connect(g);
      route(g, { rev: 0.25, ...opt });
    },

    strings(t, n, dur, vel, opt = {}) {
      const hz = midiHz(n), end = t + dur + 0.7;
      const hp = filter('highpass', 180);
      const lp = filter('lowpass', Math.min(4400, 950 + hz * 2.2));
      const g = envelope(t, dur, 0.028 * vel, 0.22, 1, 0.45, 0.55);
      for (const [d, pan] of [[-12, -0.6], [0, 0], [12, 0.6]]) {
        const p = audio.createStereoPanner();
        p.pan.value = pan;
        osc('sawtooth', hz, t, end, d).connect(p).connect(hp);
      }
      hp.connect(lp).connect(g);
      route(g, { rev: 0.3, ...opt });
    },

    bass(t, n, dur, vel) {
      const hz = midiHz(n), end = t + dur + 0.09;
      const lp = filter('lowpass', 1800, 2.2);
      lp.frequency.setTargetAtTime(340, t, 0.065);
      const g = envelope(t, dur * 0.9, 0.21 * vel, 0.003, 0.64, 0.13, 0.045);
      osc('sawtooth', hz, t, end).connect(lp);
      const sub = osc('sine', hz, t, end), sg = audio.createGain();
      sg.gain.value = 0.85;
      sub.connect(sg).connect(g);
      lp.connect(g);
      route(g, { rev: 0 });
    }
  };

  const drum = {
    kick(t, v = 1) {
      const o = osc('sine', 175, t, t + 0.36);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.095);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.76 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.33);
      o.connect(g);
      route(g, { rev: 0 });
      const click = noiseBurst(t, 0.011), hp = filter('highpass', 2800), cg = audio.createGain();
      cg.gain.value = 0.13 * v;
      click.connect(hp).connect(cg);
      route(cg, { rev: 0 });
    },
    snare(t, v = 1) {
      const n = noiseBurst(t, 0.2), bp = filter('bandpass', 2300, 0.75), g = audio.createGain();
      g.gain.setValueAtTime(0.32 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      n.connect(bp).connect(g);
      route(g, { rev: 0.18, pan: 0.05 });
      const body = osc('triangle', 210, t, t + 0.11), bg = audio.createGain();
      body.frequency.exponentialRampToValueAtTime(145, t + 0.09);
      bg.gain.setValueAtTime(0.28 * v, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      body.connect(bg);
      route(bg, { rev: 0.1 });
    },
    hat(t, v = 1, open = false) {
      const len = open ? 0.22 : 0.042;
      const n = noiseBurst(t, len + 0.02), hp = filter('highpass', 8200), g = audio.createGain();
      g.gain.setValueAtTime(0.07 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      n.connect(hp).connect(g);
      route(g, { rev: 0.05, pan: 0.32 });
    },
    crash(t, v = 1) {
      const n = noiseBurst(t, 1.8), hp = filter('highpass', 5000), g = audio.createGain();
      g.gain.setValueAtTime(0.125 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
      n.connect(hp).connect(g);
      route(g, { rev: 0.32, pan: -0.28 });
    },
    tom(t, note, v = 1) {
      const o = osc('sine', midiHz(note), t, t + 0.28), g = audio.createGain();
      o.frequency.exponentialRampToValueAtTime(midiHz(note) * 0.6, t + 0.22);
      g.gain.setValueAtTime(0.38 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g);
      route(g, { rev: 0.15 });
    },
    taiko(t, v = 1) {
      const o = osc('sine', 120, t, t + 0.45);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.16);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.42 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g);
      route(g, { rev: 0.28, pan: -0.15 });
    },
    suzu(t, v = 1) {
      const n = noiseBurst(t, 0.14), bp = filter('bandpass', 6400, 4.5), g = audio.createGain();
      g.gain.setValueAtTime(0.08 * v, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      n.connect(bp).connect(g);
      route(g, { rev: 0.25, pan: -0.35 });
    }
  };

  function voiceChord(chord) {
    const center = padVoicing.reduce((a, b) => a + b) / padVoicing.length;
    const notes = chord.tones.slice(0, 4).map(pc => {
      let n = 48 + pc;
      while (n < center - 6) n += 12;
      return n;
    }).sort((a, b) => a - b);
    padVoicing = notes;
    return notes;
  }

  function stepToBar(track, s) {
    const totalBars = track.bars.length;
    const intro = track.introBars || 0;
    const loopLen = Math.max(1, totalBars - intro);
    const rawBar = Math.floor(s / 16);
    if (rawBar < intro) return { bar: rawBar, loop: 0 };
    const after = rawBar - intro;
    return { bar: intro + (after % loopLen), loop: Math.floor(after / loopLen) };
  }

  function playStep(track, s, t, six) {
    const { bar, loop } = stepToBar(track, s);
    const pos = s % 16;
    const sec = track.sections ? track.sections[bar] || 'A' : 'A';
    const isIntro = sec === 'I';
    const isBreak = sec === 'X';
    const isChorus = sec === 'C' || sec === 'D';
    const isClimax = sec === 'D';

    const chords = track.bars[bar];
    const half = chords.length > 1 && pos >= 8;
    const chord = chords[half ? 1 : 0];

    // 1. Lead melody
    const note = track.lead[bar * 16 + pos];
    if (note) {
      const dur = note.len * six * (note.gate || 0.94);
      const dly = isChorus ? 0.26 : 0.18;
      const leadVel = note.vel * (isBreak ? 0.85 : isClimax ? 1.12 : 1);
      const leadVoice = isBreak ? 'piano' : track.leadVoice;
      voices[leadVoice](t, note.midi, dur, leadVel, { pan: 0, rev: 0.22, dly });

      // Double voice in chorus / climax / second loop
      if ((isChorus || loop >= 1) && track.double && !isIntro && !isBreak) {
        voices[track.double[0]](t, note.midi + track.double[1], dur, 0.48 * leadVel, { pan: 0.26, rev: 0.26 });
      }
      // Octave lift on climax bars or loop >= 2 chorus
      if ((isClimax || (loop >= 1 && isChorus)) && note.midi + 12 <= 96 && !isBreak) {
        voices[track.leadVoice](t, note.midi + 12, dur, 0.42 * leadVel, { pan: -0.14, rev: 0.24, dly });
      }
    }

    // 2. Counter-melody / obligato
    if (track.counter) {
      const cnote = track.counter[bar * 16 + pos];
      if (cnote) {
        const cVel = cnote.vel * (isBreak ? 0.62 : isChorus ? 0.72 : 0.56);
        voices[track.counterVoice](t, cnote.midi, cnote.len * six * 0.9, cVel, { pan: -0.34, rev: 0.22, dly: 0.1 });
      }
    }

    // 3. Pad chords
    if (pos === 0 || (pos === 8 && chords.length > 1)) {
      const span = chords.length > 1 ? 8 : 16;
      const padVel = isIntro ? 0.6 : isBreak ? 0.75 : isChorus ? 1.05 : 0.85;
      for (const n of voiceChord(chord)) {
        voices[track.padVoice](t, n, span * six * 0.97, padVel);
      }
    }

    // 4. Driving bassline
    if (!isBreak) {
      const figure = BASSLINES[track.bass]?.[pos];
      if (figure && (!isIntro || pos % 8 === 0)) {
        const root = 36 + chord.bass;
        const offset = { R: 0, O: 12, F: (chord.fifth - chord.bass + 12) % 12 }[figure[0]];
        voices.bass(t, root + offset, Number(figure.slice(1)) * six, isChorus ? 1.05 : 0.92);
      }
    }

    // 5. Dynamic 16th-note arpeggio / backing
    if (track.arpVoice && (!isIntro || pos % 2 === 0)) {
      const order = ARP_ORDERS[track.arpPattern] || ARP_ORDERS.touhou16;
      const tones = padVoicing.concat(padVoicing.map(n => n + 12));
      const idx = order[pos];
      const octBoost = isClimax ? 12 : (isBreak ? 12 : 0);
      const arpVel = isBreak ? 0.42 : isChorus ? 0.34 : 0.26;
      if (isChorus || isBreak || pos % 2 === 0) {
        voices[track.arpVoice](t, tones[idx % tones.length] + 12 + octBoost, six * 1.35, arpVel, { pan: 0.36, rev: 0.24, dly: 0.08 });
      }
    }

    // 6. Drums, fills & Japanese percussion
    const groove = GROOVES[track.drums];
    if (!groove || isBreak) {
      if (isBreak && pos === 12 && track.sections?.[bar + 1] === 'C') {
        drum.snare(t, 0.55);
      }
      if (isBreak && pos >= 12 && track.sections?.[bar + 1] === 'C') {
        drum.snare(t, 0.45 + (pos - 12) * 0.18);
      }
      return;
    }

    const nextSec = track.sections ? track.sections[bar + 1] : null;
    const prevSec = track.sections ? track.sections[bar - 1] : null;
    if (pos === 0 && (bar % 8 === 0 || (prevSec && prevSec !== sec))) {
      drum.crash(t, isChorus ? 1.0 : 0.72);
    }

    // Section transition drum fill
    const isFillBar = (nextSec && nextSec !== sec && nextSec !== 'X') || bar % 8 === 7;
    if (isFillBar && pos >= 12) {
      drum.snare(t, 0.48 + (pos - 12) * 0.16);
      if (pos === 12) drum.tom(t, 54, 0.82);
      if (pos === 14) drum.tom(t, 49, 0.86);
      if (pos === 15) drum.tom(t, 45, 0.9);
      return;
    }

    if (isIntro && bar < 2) {
      if (groove.h[pos] !== '.') drum.hat(t, 0.45, false);
      return;
    }

    if (groove.k[pos] === 'x') drum.kick(t, isChorus ? 1.05 : 0.92);
    if (groove.s[pos] === 'x') drum.snare(t, isChorus ? 1.05 : 0.9);
    if (groove.g?.[pos] === 'o') drum.snare(t, 0.24);
    if (groove.h[pos] !== '.') drum.hat(t, pos % 4 ? 0.62 : 0.95, groove.h[pos] === 'o' || (isClimax && pos % 4 === 2));
    if (isClimax && pos % 2 === 1) drum.hat(t, 0.28, false);

    if (track.taiko && (pos === 0 || (isChorus && pos === 10))) drum.taiko(t, isChorus ? 0.85 : 0.55);
    if (track.suzu && (pos === 0 || pos === 8)) drum.suzu(t, isChorus ? 0.75 : 0.45);
  }

  function setTempo(track) {
    const echo = (60 / track.bpm) * 0.75;
    for (const d of dlyTaps) d.delayTime.setTargetAtTime(echo, audio.currentTime, 0.05);
  }

  let trackProvider = () => OVERTURE;
  let trackStartAudioTime = 0;
  let fallbackEpochMs = performance.now();

  function sequenceMusic() {
    if (!audio || audio.state !== 'running') return;
    const track = trackProvider();
    if (!track) return;
    if (currentTrack !== track) {
      currentTrack = track;
      step = 0;
      nextStep = audio.currentTime + 0.08;
      trackStartAudioTime = nextStep;
      setTempo(track);
      if (onTrackChange) onTrackChange(track);
    }
    const six = 15 / track.bpm;
    nextStep = Math.max(nextStep, audio.currentTime + 0.01);
    while (nextStep < audio.currentTime + 0.16) {
      playStep(track, step++, nextStep, six);
      nextStep += six;
    }
  }

  function getBeatInfo(fallbackTrack) {
    const track = currentTrack || fallbackTrack || OVERTURE;
    const bpm = track?.bpm || 140;
    const beatDur = 60 / bpm;
    let elapsed;
    if (enabled && audio && audio.state === 'running' && currentTrack) {
      elapsed = Math.max(0, audio.currentTime - trackStartAudioTime);
    } else {
      elapsed = Math.max(0, (performance.now() - fallbackEpochMs) / 1000);
    }
    const beatFloat = elapsed / beatDur;
    const beatIndex = Math.floor(beatFloat);
    const beatPhase = beatFloat - beatIndex; // 0..1
    const beatDist = Math.min(beatPhase, 1 - beatPhase); // 0..0.5
    const onBeat = beatDist <= 0.22;
    const beatPulse = Math.exp(-beatPhase * 5.8);
    return { bpm, beatDur, beatIndex, beatPhase, beatDist, onBeat, beatPulse };
  }

  function sync(mode, getTrack) {
    if (getTrack) trackProvider = getTrack;
    clearInterval(timer);
    if (!enabled || !['title', 'playing', 'dialogue'].includes(mode)) {
      if (audio) audio.suspend().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audio) buildAudio(new Ctx());
    master.gain.setTargetAtTime(mode === 'dialogue' ? 0.3 : 0.54, audio.currentTime, 0.09);
    audio.resume().catch(() => {});
    timer = setInterval(sequenceMusic, 25);
  }

  function resetTrack() {
    currentTrack = null;
    step = 0;
    fallbackEpochMs = performance.now();
  }

  function soundCue(kind, arg = 'rabbit') {
    if (!enabled || !audio || audio.state !== 'running') return;
    const t = audio.currentTime + 0.005;
    const gap = { shot: 0.07, graze: 0.04, absorb: 0.032, coin: 0.045, tick: 0.5, kill: 0.05, phaseFlip: 0.07 }[kind];
    if (gap && t - (lastCue[kind] ?? -1) < gap) return;
    lastCue[kind] = t;
    const fx = { rev: 0.14 };

    switch (kind) {
      case 'shot': {
        const n = noiseBurst(t, 0.036), hp = filter('highpass', arg === 'ember' ? 2200 : 4000);
        const g = audio.createGain();
        g.gain.setValueAtTime(0.042, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
        n.connect(hp).connect(g);
        route(g, { rev: 0 });
        break;
      }
      case 'kill': {
        const o = osc('triangle', 320, t, t + 0.09);
        o.frequency.exponentialRampToValueAtTime(90, t + 0.085);
        const g = audio.createGain();
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
        o.connect(g);
        route(g, { rev: 0.08 });
        break;
      }
      case 'graze': {
        const n = noiseBurst(t, 0.055), bp = filter('bandpass', 7200, 3.2), g = audio.createGain();
        g.gain.setValueAtTime(0.095, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
        n.connect(bp).connect(g);
        route(g, { rev: 0 });
        break;
      }
      case 'phaseFlip': {
        // Lunar polarity inversion harmonic chime
        const notes = arg === 'full' ? [74, 81, 86] : [69, 74, 62];
        notes.forEach((m, i) => voices.glass(t + i * 0.018, m, 0.14, 0.52, { rev: 0.22 }));
        break;
      }
      case 'absorb': {
        // Sparkling absorption note, gently rising with chord chain
        const stepOff = typeof arg === 'number' ? Math.min(12, Math.floor(arg / 4)) : 0;
        const scale = [74, 76, 77, 79, 81, 83, 84, 86, 88, 89, 91, 93, 98];
        voices.glass(t, scale[stepOff] || 86, 0.085, 0.42, { rev: 0.16 });
        break;
      }
      case 'resonance': {
        // Chord milestone harmonic shimmer
        [74, 81, 86, 93].forEach((m, i) => voices.bell(t + i * 0.028, m, 0.22, 0.52, { rev: 0.26 }));
        break;
      }
      case 'spell': {
        const n = noiseBurst(t, 0.85), bp = filter('bandpass', 280, 1.8), g = audio.createGain();
        bp.frequency.exponentialRampToValueAtTime(5600, t + 0.58);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.42);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.82);
        n.connect(bp).connect(g);
        route(g, { rev: 0.34 });
        // D-A-F-E eclipse motif chime
        [74, 81, 77, 76].forEach((m, i) => voices.bell(t + 0.36 + i * 0.075, m, 0.34, 0.95, fx));
        break;
      }
      case 'captureGold':
        [74, 81, 77, 76, 86, 93].forEach((m, i) => voices.bell(t + i * 0.068, m, 0.45, 1.05, { rev: 0.32 }));
        voices.strings(t, 62, 1.0, 2.2);
        voices.strings(t, 69, 1.0, 2.2);
        break;
      case 'captureSilver':
        [74, 77, 81, 86].forEach((m, i) => voices.glass(t + i * 0.075, m, 0.38, 0.9, { rev: 0.28 }));
        break;
      case 'eclipse':
      case 'bomb': {
        const o = osc('sine', 95, t, t + 1.25), g = audio.createGain();
        o.frequency.exponentialRampToValueAtTime(26, t + 1.05);
        g.gain.setValueAtTime(0.72, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
        o.connect(g);
        route(g, { rev: 0.25 });
        const n = noiseBurst(t, 1.3), lp = filter('lowpass', 6400), ng = audio.createGain();
        lp.frequency.exponentialRampToValueAtTime(180, t + 1.22);
        ng.gain.setValueAtTime(0.32, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 1.26);
        n.connect(lp).connect(ng);
        route(ng, { rev: 0.32 });
        [62, 69, 74, 81, 86].forEach((m, i) => voices.bell(t + 0.04 + i * 0.055, m, 0.52, 0.78, { rev: 0.36 }));
        break;
      }
      case 'bossKill': {
        const o = osc('sine', 120, t, t + 1.4), g = audio.createGain();
        o.frequency.exponentialRampToValueAtTime(24, t + 1.2);
        g.gain.setValueAtTime(0.75, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
        o.connect(g);
        route(g, { rev: 0.35 });
        const n = noiseBurst(t, 1.4), lp = filter('lowpass', 5200), ng = audio.createGain();
        lp.frequency.exponentialRampToValueAtTime(140, t + 1.3);
        ng.gain.setValueAtTime(0.36, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
        n.connect(lp).connect(ng);
        route(ng, { rev: 0.38 });
        break;
      }
      case 'hit': {
        const o = osc('square', 1400, t, t + 0.48), g = audio.createGain(), lp = filter('lowpass', 3000);
        o.frequency.exponentialRampToValueAtTime(68, t + 0.44);
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
        o.connect(lp).connect(g);
        route(g, { rev: 0.22 });
        const n = noiseBurst(t, 0.48), ng = audio.createGain();
        ng.gain.setValueAtTime(0.22, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        n.connect(ng);
        route(ng, { rev: 0.26 });
        break;
      }
      case 'power':
        [79, 83, 86, 91].forEach((m, i) => voices.bell(t + i * 0.038, m, 0.16, 0.62, fx));
        break;
      case 'coin':
        voices.glass(t, 98, 0.08, 0.34, { rev: 0.06 });
        break;
      case 'cancel':
        [86, 91, 93, 98].forEach((m, i) => voices.glass(t + i * 0.048, m, 0.22, 0.46, { rev: 0.3 }));
        break;
      case 'tick':
        voices.bell(t, 84, 0.1, 0.72, { rev: 0.05 }, 1.5);
        break;
      case 'extend':
        [74, 78, 81, 86, 90, 98].forEach((m, i) => voices.bell(t + i * 0.065, m, 0.34, 0.92, { rev: 0.32 }));
        break;
    }
  }

  return {
    sync,
    soundCue,
    resetTrack,
    getBeatInfo,
    isReady: () => !!audio,
    isEnabled: () => enabled,
    setEnabled(val) { enabled = !!val; },
    getCurrentTrack: () => currentTrack
  };
}
