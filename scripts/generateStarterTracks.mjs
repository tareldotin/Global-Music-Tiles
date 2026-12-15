import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SAMPLE_RATE = 22050;
const LEAD_IN_MS = 1500;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Deterministic PRNG so generated tracks and charts are 100% reproducible. */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function writeWavMono16(filePath, samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const dataByteLength = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataByteLength);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataByteLength, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate
  buffer.writeUInt16LE(2, 32); // BlockAlign
  buffer.writeUInt16LE(16, 34); // BitsPerSample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataByteLength, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = clamp(samples[i], -0.98, 0.98);
    buffer.writeInt16LE(Math.round(s * 32767), offset);
    offset += 2;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function addKick(buf, startSec, gain = 0.72, pitchBoost = 1.0) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const freq = (46 + 115 * Math.exp(-t * 28)) * pitchBoost;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-t * 14) * (1 - Math.exp(-t * 320));
    buf[startIdx + i] += Math.tanh(Math.sin(phase) * 1.45) * env * gain;
  }
}

function addTablaOrLogDrum(buf, startSec, midi, gain = 0.52) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.26;
  const len = Math.floor(dur * SAMPLE_RATE);
  const baseFreq = midiToFreq(midi);
  let phase = 0;
  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const freq = baseFreq * (1 + 0.35 * Math.exp(-t * 32));
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.exp(-t * 11) * (1 - Math.exp(-t * 450));
    const overtone = Math.sin(phase * 2.02) * 0.22;
    buf[startIdx + i] += (Math.sin(phase) + overtone) * env * gain;
  }
}

function addSnare(buf, startSec, rng, gain = 0.42) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.16;
  const len = Math.floor(dur * SAMPLE_RATE);
  let phase = 0;
  let prevNoise = 0;
  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 185 - 70 * Math.min(1, t * 12);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * Math.exp(-t * 24) * 0.45;
    const rawNoise = rng() * 2 - 1;
    const hpNoise = rawNoise - prevNoise * 0.65;
    prevNoise = rawNoise;
    const snap = hpNoise * Math.exp(-t * 20) * 0.75;
    buf[startIdx + i] += (body + snap) * gain;
  }
}

function addHat(buf, startSec, rng, open = false, gain = 0.18) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const dur = open ? 0.14 : 0.045;
  const len = Math.floor(dur * SAMPLE_RATE);
  let prev = 0;
  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng() * 2 - 1;
    const hp = n - prev * 0.85;
    prev = n;
    const env = Math.exp(-t * (open ? 22 : 78));
    buf[startIdx + i] += hp * env * gain;
  }
}

function addVoice(buf, startSec, durSec, midi, timbre, gain = 0.26) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const totalDur = durSec + 0.08;
  const len = Math.floor(totalDur * SAMPLE_RATE);
  const freq = midiToFreq(midi);
  const attack = timbre === 'pad' ? 0.06 : 0.008;
  const release = 0.07;

  for (let i = 0; i < len && startIdx + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (t < attack) {
      env = t / attack;
    } else if (t > durSec) {
      env = Math.max(0, 1 - (t - durSec) / release);
    }

    if (timbre === 'pluck' || timbre === 'sitar' || timbre === 'epiano') {
      env *= Math.exp(-t * (timbre === 'epiano' ? 3.2 : 5.4));
    }

    const vib = timbre === 'lead' ? Math.sin(2 * Math.PI * 5.4 * t) * 0.003 : 0;
    const w = 2 * Math.PI * freq * (1 + vib) * t;

    let wave = 0;
    if (timbre === 'bass') {
      wave =
        Math.sin(w) * 0.72 +
        Math.sin(w * 2) * 0.34 +
        Math.sin(w * 3) * 0.12;
    } else if (timbre === 'pad') {
      wave =
        Math.sin(w) * 0.65 +
        Math.sin(w * 1.003) * 0.35 +
        Math.sin(w * 2) * 0.14;
    } else if (timbre === 'sitar') {
      wave =
        Math.sin(w) * 0.45 +
        Math.sin(w * 2) * 0.32 +
        Math.sin(w * 3) * 0.22 +
        Math.sin(w * 4.01) * 0.14;
    } else if (timbre === 'epiano') {
      const bell = Math.exp(-t * 14) * Math.sin(w * 4) * 0.25;
      wave = Math.sin(w) * 0.78 + Math.sin(w * 2) * 0.18 + bell;
    } else {
      // 'lead' or 'pluck'
      wave =
        Math.sin(w) * 0.56 +
        Math.sin(w * 2) * 0.26 +
        Math.sin(w * 3) * 0.14 +
        Math.sin(w * 0.5) * 0.1;
    }

    buf[startIdx + i] += wave * env * gain;
  }
}

function addEcho(buf, delaySec, feedback = 0.24) {
  const delaySamples = Math.floor(delaySec * SAMPLE_RATE);
  for (let i = delaySamples; i < buf.length; i++) {
    buf[i] += buf[i - delaySamples] * feedback;
  }
}

function normalizeAndSoftLimit(buf) {
  let peak = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0 ? 0.88 / peak : 1;
  for (let i = 0; i < buf.length; i++) {
    buf[i] = Math.tanh(buf[i] * scale * 1.12) * 0.92;
  }
}

const SONGS = [
  {
    id: 'tokyo-neon-skyline',
    title: 'Tokyo Neon Skyline',
    artist: 'Aether Studio JP',
    country: 'Japan',
    countryCode: 'JP',
    region: 'east-asia',
    language: 'Japanese',
    genre: 'Cyber Synthwave',
    bpm: 128,
    bars: 18,
    seed: 101,
    coverGradient: ['#00F0FF', '#2563EB'],
    accentColor: '#00F0FF',
    leadTimbre: 'lead',
    bassTimbre: 'bass',
    groove: 'four-on-floor',
    scale: [62, 64, 67, 69, 71, 74, 76, 79], // D major pentatonic (Yo scale feel)
    chords: [
      [50, 57, 62],
      [47, 54, 59],
      [43, 50, 55],
      [45, 52, 57],
    ],
    melodySteps: [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 5, 6, 5, 4, 2, 3],
    tags: ['synthwave', 'tokyo', 'pentatonic', 'arcade'],
  },
  {
    id: 'mumbai-midnight-pulse',
    title: 'Mumbai Midnight Pulse',
    artist: 'Raga Circuit',
    country: 'India',
    countryCode: 'IN',
    region: 'south-asia',
    language: 'Hindi',
    genre: 'Raga Electronic Fusion',
    bpm: 118,
    bars: 16,
    seed: 202,
    coverGradient: ['#FF9900', '#FF2EF5'],
    accentColor: '#FFB800',
    leadTimbre: 'sitar',
    bassTimbre: 'bass',
    groove: 'tabla-sync',
    scale: [60, 61, 64, 65, 67, 68, 71, 72], // Bhairav-inspired raga intervals
    chords: [
      [48, 55, 60],
      [48, 56, 61],
      [43, 50, 55],
      [48, 55, 60],
    ],
    melodySteps: [0, 1, 2, 4, 5, 4, 2, 1, 0, 2, 4, 6, 7, 5, 4, 2],
    tags: ['raga', 'fusion', 'tabla', 'bollywood-beat'],
  },
  {
    id: 'rio-cyber-carnival',
    title: 'Rio Cyber Carnival',
    artist: 'Solstice Samba Lab',
    country: 'Brazil',
    countryCode: 'BR',
    region: 'latin-america',
    language: 'Portuguese',
    genre: 'Electro Bossa',
    bpm: 124,
    bars: 18,
    seed: 303,
    coverGradient: ['#10B981', '#00F0FF'],
    accentColor: '#10F5A0',
    leadTimbre: 'pluck',
    bassTimbre: 'bass',
    groove: 'latin-clave',
    scale: [67, 69, 71, 72, 74, 76, 78, 79], // G major bright
    chords: [
      [43, 50, 55, 59],
      [45, 52, 57, 60],
      [47, 54, 59, 62],
      [45, 52, 57, 60],
    ],
    melodySteps: [2, 4, 5, 4, 3, 2, 0, 2, 4, 6, 7, 5, 4, 3, 2, 1],
    tags: ['samba', 'bossa', 'carnival', 'latin'],
  },
  {
    id: 'seoul-starlight-drop',
    title: 'Seoul Starlight Drop',
    artist: 'K-Nova Collective',
    country: 'South Korea',
    countryCode: 'KR',
    region: 'east-asia',
    language: 'Korean',
    genre: 'K-Future Bass',
    bpm: 134,
    bars: 20,
    seed: 404,
    coverGradient: ['#FF2EF5', '#8B5CF6'],
    accentColor: '#FF2EF5',
    leadTimbre: 'lead',
    bassTimbre: 'bass',
    groove: 'future-pop',
    scale: [66, 68, 69, 71, 73, 74, 76, 78], // F# minor pop
    chords: [
      [42, 49, 54, 57],
      [38, 45, 50, 54],
      [45, 52, 57, 61],
      [40, 47, 52, 56],
    ],
    melodySteps: [0, 2, 4, 7, 6, 4, 2, 3, 4, 5, 7, 5, 4, 2, 1, 0],
    tags: ['kpop-beat', 'future-bass', 'energetic', 'seoul'],
  },
  {
    id: 'lagos-solar-rhythm',
    title: 'Lagos Solar Rhythm',
    artist: 'AfroPulse Digital',
    country: 'Nigeria',
    countryCode: 'NG',
    region: 'africa',
    language: 'Yoruba',
    genre: 'Afro-Electronic',
    bpm: 114,
    bars: 16,
    seed: 505,
    coverGradient: ['#F59E0B', '#EF4444'],
    accentColor: '#FF8A00',
    leadTimbre: 'epiano',
    bassTimbre: 'bass',
    groove: 'afro-log',
    scale: [69, 71, 72, 74, 76, 78, 79, 81], // A Dorian bounce
    chords: [
      [45, 52, 57, 60],
      [43, 50, 55, 59],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ],
    melodySteps: [0, 2, 3, 4, 3, 2, 0, 4, 5, 6, 4, 3, 2, 3, 4, 2],
    tags: ['afrobeats', 'groove', 'percussion', 'solar'],
  },
  {
    id: 'berlin-quantum-pulse',
    title: 'Berlin Quantum Pulse',
    artist: 'Klangwerk 303',
    country: 'Germany',
    countryCode: 'DE',
    region: 'europe',
    language: 'German',
    genre: 'Melodic Electro',
    bpm: 132,
    bars: 20,
    seed: 606,
    coverGradient: ['#06B6D4', '#6366F1'],
    accentColor: '#38BDF8',
    leadTimbre: 'pluck',
    bassTimbre: 'bass',
    groove: 'four-on-floor',
    scale: [60, 62, 63, 65, 67, 68, 70, 72], // C minor
    chords: [
      [36, 43, 48, 51],
      [44, 51, 56, 60],
      [41, 48, 53, 56],
      [43, 50, 55, 58],
    ],
    melodySteps: [0, 4, 2, 4, 7, 4, 5, 4, 0, 2, 3, 5, 6, 5, 3, 2],
    tags: ['techno', 'electro', 'arpeggio', 'berlin'],
  },
  {
    id: 'new-york-velvet-keys',
    title: 'New York Velvet Keys',
    artist: 'Hudson Neon Trio',
    country: 'United States',
    countryCode: 'US',
    region: 'north-america',
    language: 'English',
    genre: 'Neo-Soul Synth Keys',
    bpm: 106,
    bars: 16,
    seed: 707,
    coverGradient: ['#8B5CF6', '#EC4899'],
    accentColor: '#C084FC',
    leadTimbre: 'epiano',
    bassTimbre: 'bass',
    groove: 'neo-soul',
    scale: [65, 67, 68, 70, 72, 74, 75, 77], // F minor / Dorian jazz
    chords: [
      [41, 48, 53, 56],
      [46, 53, 58, 62],
      [39, 46, 51, 55],
      [44, 51, 56, 60],
    ],
    melodySteps: [0, 2, 4, 6, 5, 4, 2, 1, 2, 4, 7, 6, 4, 3, 2, 0],
    tags: ['jazz', 'piano', 'chill', 'groove'],
  },
  {
    id: 'vienna-moonrise-remix',
    title: 'Vienna Moonrise Remix',
    artist: 'Symphonic Grid',
    country: 'Austria',
    countryCode: 'AT',
    region: 'europe',
    language: 'Instrumental',
    genre: 'Classical Piano-Synth',
    bpm: 138,
    bars: 20,
    seed: 808,
    coverGradient: ['#FFB800', '#00F0FF'],
    accentColor: '#FACC15',
    leadTimbre: 'epiano',
    bassTimbre: 'bass',
    groove: 'four-on-floor',
    scale: [57, 59, 60, 62, 64, 65, 68, 69], // A harmonic minor
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [40, 47, 52, 56],
      [45, 52, 57, 60],
    ],
    melodySteps: [0, 2, 4, 7, 6, 4, 2, 4, 5, 4, 2, 1, 0, 4, 6, 7],
    tags: ['classical', 'piano', 'remix', 'fast'],
  },
];

function synthesizeSong(song) {
  const rng = createRng(song.seed);
  const beatSec = 60 / song.bpm;
  const sixteenthSec = beatSec / 4;
  const leadInSec = LEAD_IN_MS / 1000;
  const musicDurSec = song.bars * 4 * beatSec;
  const totalDurSec = leadInSec + musicDurSec + 1.2;
  const totalSamples = Math.ceil(totalDurSec * SAMPLE_RATE);
  const buf = new Float32Array(totalSamples);

  // Subtle lead-in pulse so player hears tempo before first tile hits
  for (let b = 0; b < 3; b++) {
    const t = leadInSec - (3 - b) * beatSec;
    if (t >= 0.05) {
      addHat(buf, t, rng, false, 0.08);
    }
  }

  // Musical event timeline captured directly for synced beatmap generation
  const musicalHits = [];

  for (let bar = 0; bar < song.bars; bar++) {
    const chord = song.chords[bar % song.chords.length];
    const barStartSec = leadInSec + bar * 4 * beatSec;
    const isChorus = bar >= 4 && (bar < 12 || bar >= 14);

    // Sustained chord pad per bar (first beat)
    for (const midi of chord) {
      addVoice(buf, barStartSec, beatSec * 3.8, midi + 12, 'pad', isChorus ? 0.095 : 0.065);
    }

    for (let step = 0; step < 16; step++) {
      const stepSec = barStartSec + step * sixteenthSec;
      const stepMs = Math.round(stepSec * 1000);
      const isQuarter = step % 4 === 0;
      const isEighth = step % 2 === 0;

      // Drums by regional groove
      if (song.groove === 'four-on-floor' || song.groove === 'future-pop') {
        if (isQuarter) addKick(buf, stepSec, 0.68);
        if (step === 4 || step === 12) addSnare(buf, stepSec, rng, 0.38);
        if (step % 2 === 1) addHat(buf, stepSec, rng, step === 14, 0.16);
      } else if (song.groove === 'tabla-sync') {
        if (step === 0 || step === 6 || step === 10) addKick(buf, stepSec, 0.62, 1.15);
        if (step === 3 || step === 8 || step === 14) addTablaOrLogDrum(buf, stepSec, 52 + (step % 3) * 2, 0.42);
        if (step === 4 || step === 12) addSnare(buf, stepSec, rng, 0.28);
        if (isEighth) addHat(buf, stepSec, rng, false, 0.12);
      } else if (song.groove === 'latin-clave') {
        if (step === 0 || step === 6 || step === 8 || step === 14) addKick(buf, stepSec, 0.62);
        if (step === 3 || step === 6 || step === 10 || step === 12) {
          addTablaOrLogDrum(buf, stepSec, 62, 0.32);
        }
        if (step === 4 || step === 12) addSnare(buf, stepSec, rng, 0.28);
        if (step % 2 === 1) addHat(buf, stepSec, rng, step === 7, 0.15);
      } else if (song.groove === 'afro-log') {
        if (step === 0 || step === 10) addKick(buf, stepSec, 0.66);
        if (step === 3 || step === 6 || step === 12 || step === 14) {
          addTablaOrLogDrum(buf, stepSec, 48 + (step % 5), 0.46);
        }
        if (step === 4 || step === 12) addSnare(buf, stepSec, rng, 0.3);
        if (isEighth) addHat(buf, stepSec, rng, step === 10, 0.13);
      } else {
        // neo-soul
        if (step === 0 || step === 7 || step === 10) addKick(buf, stepSec, 0.64);
        if (step === 4 || step === 12) addSnare(buf, stepSec, rng, 0.35);
        if (isEighth) addHat(buf, stepSec, rng, step === 14, 0.12);
      }

      // Driving bassline
      if (step === 0 || step === 6 || step === 8 || (isChorus && step === 14)) {
        const bassMidi = chord[0] - (step === 8 && bar % 2 === 1 ? 2 : 0);
        addVoice(buf, stepSec, sixteenthSec * 1.8, bassMidi, song.bassTimbre, 0.32);
      }

      // Melody lead / arpeggio
      const melStepIndex = song.melodySteps[(bar * 4 + Math.floor(step / 2)) % song.melodySteps.length];
      const octaveLift = isChorus && bar % 4 >= 2 ? 12 : 0;
      const melMidi = song.scale[melStepIndex % song.scale.length] + octaveLift;

      let playedMelody = false;
      let sustainSixteenths = 1;

      if (step === 0 || step === 4 || step === 8 || step === 12) {
        sustainSixteenths = step === 12 && bar % 2 === 1 ? 3.5 : 1.75;
        addVoice(buf, stepSec, sixteenthSec * sustainSixteenths, melMidi, song.leadTimbre, 0.28);
        playedMelody = true;
      } else if ((step === 2 || step === 6 || step === 10 || step === 14) && (isChorus || bar % 2 === 1)) {
        sustainSixteenths = 1.4;
        addVoice(buf, stepSec, sixteenthSec * sustainSixteenths, melMidi, song.leadTimbre, 0.24);
        playedMelody = true;
      } else if (isChorus && step % 2 === 1 && bar % 2 === 1) {
        // Fast flourish on chorus bars
        const arpMidi = song.scale[(melStepIndex + 2) % song.scale.length] + octaveLift;
        addVoice(buf, stepSec, sixteenthSec * 0.9, arpMidi, song.leadTimbre, 0.18);
        playedMelody = true;
      }

      if (playedMelody || isQuarter || (isChorus && step % 2 === 1)) {
        musicalHits.push({
          timeMs: stepMs,
          bar,
          step,
          isQuarter,
          isEighth,
          playedMelody,
          isSixteenthAccent: isChorus && step % 2 === 1 && !playedMelody,
          isChordAccent: isChorus && (step === 0 || step === 8) && bar % 2 === 0,
          sustainMs: Math.round(sixteenthSec * sustainSixteenths * 1000),
          melodyRank: (melStepIndex + (step % 4)) % 4,
          isChorus,
        });
      }
    }
  }

  addEcho(buf, beatSec * 0.75, 0.22);
  normalizeAndSoftLimit(buf);

  const durationSec = Math.round(totalDurSec * 10) / 10;
  return { samples: buf, durationSec, musicalHits, beatMs: Math.round(beatSec * 1000) };
}

function buildBeatmap(song, difficulty, musicalHits, beatMs) {
  const rng = createRng(song.seed + difficulty.length * 97);
  const notes = [];
  const laneOccupiedUntil = [0, 0, 0, 0];
  let prevLane = 0;

  const minGapMs =
    difficulty === 'easy' ? 280 : difficulty === 'normal' ? 190 : difficulty === 'hard' ? 140 : 105;

  const chooseLane = (preferredRank) => {
    const candidates = [0, 1, 2, 3].sort((a, b) => {
      const distA = Math.abs(a - preferredRank);
      const distB = Math.abs(b - preferredRank);
      return distA - distB;
    });
    for (const lane of candidates) {
      if (lane !== prevLane || rng() < 0.2) {
        return lane;
      }
    }
    return (prevLane + 1) % 4;
  };

  let idx = 0;
  for (const hit of musicalHits) {
    let include = false;
    if (difficulty === 'easy') {
      include = hit.isQuarter && (hit.step === 0 || hit.step === 8 || hit.isChorus);
    } else if (difficulty === 'normal') {
      include = hit.isQuarter || (hit.playedMelody && hit.isEighth && hit.bar % 2 === 1);
    } else if (difficulty === 'hard') {
      include = (hit.isQuarter || hit.playedMelody) && !hit.isSixteenthAccent;
    } else {
      // expert
      include = hit.playedMelody || hit.isQuarter || hit.isSixteenthAccent;
    }

    if (!include) continue;

    let lane = chooseLane(hit.melodyRank);
    if (hit.timeMs < laneOccupiedUntil[lane] + minGapMs) {
      const alt = [0, 1, 2, 3].find((l) => hit.timeMs >= laneOccupiedUntil[l] + minGapMs);
      if (alt === undefined) continue;
      lane = alt;
    }

    const canHold =
      hit.sustainMs >= beatMs * 0.72 &&
      ((difficulty === 'easy' && hit.step === 12) ||
        (difficulty !== 'easy' && hit.step === 12 && hit.bar % 2 === 1));

    const holdDurMs = canHold ? Math.min(Math.round(beatMs * 1.4), hit.sustainMs) : 0;

    const noteId = `${song.id}-${difficulty}-${idx++}`;
    const note =
      holdDurMs >= 260
        ? {
            id: noteId,
            timeMs: hit.timeMs,
            lane,
            type: 'hold',
            durationMs: holdDurMs,
          }
        : {
            id: noteId,
            timeMs: hit.timeMs,
            lane,
            type: 'tap',
          };

    notes.push(note);
    laneOccupiedUntil[lane] = hit.timeMs + holdDurMs;
    prevLane = lane;

    // Optional double/chord tile on Hard & Expert chorus accents
    if (
      ((difficulty === 'hard' && hit.isChordAccent) ||
        (difficulty === 'expert' && hit.isChorus && (hit.step === 0 || hit.step === 8))) &&
      !canHold
    ) {
      const chordLane = (lane + 2) % 4;
      if (hit.timeMs >= laneOccupiedUntil[chordLane] + minGapMs) {
        const groupId = `cg-${hit.bar}-${hit.step}`;
        note.chordGroup = groupId;
        notes.push({
          id: `${song.id}-${difficulty}-${idx++}`,
          timeMs: hit.timeMs,
          lane: chordLane,
          type: 'tap',
          chordGroup: groupId,
        });
        laneOccupiedUntil[chordLane] = hit.timeMs;
      }
    }
  }

  notes.sort((a, b) => a.timeMs - b.timeMs || a.lane - b.lane);

  const scrollRate =
    difficulty === 'easy'
      ? 0.52
      : difficulty === 'normal'
        ? 0.66
        : difficulty === 'hard'
          ? 0.82
          : 0.98;

  return {
    version: 1,
    songId: song.id,
    difficulty,
    bpm: song.bpm,
    scrollRate,
    notes,
  };
}

function main() {
  const catalog = [];

  for (const song of SONGS) {
    const { samples, durationSec, musicalHits, beatMs } = synthesizeSong(song);
    const audioRel = `/assets/audio/${song.id}.wav`;
    const audioOut = path.join(ROOT, 'public', 'assets', 'audio', `${song.id}.wav`);
    writeWavMono16(audioOut, samples);

    const difficulties = {};
    const diffConfigs = [
      ['easy', 2],
      ['normal', 4],
      ['hard', 7],
      ['expert', 9],
    ];

    for (const [diffKey, baseLevel] of diffConfigs) {
      const chart = buildBeatmap(song, diffKey, musicalHits, beatMs);
      const chartRel = `/assets/charts/${song.id}/${diffKey}.json`;
      const chartOut = path.join(ROOT, 'public', 'assets', 'charts', song.id, `${diffKey}.json`);
      fs.mkdirSync(path.dirname(chartOut), { recursive: true });
      fs.writeFileSync(chartOut, JSON.stringify(chart, null, 2));

      difficulties[diffKey] = {
        level: Math.min(10, baseLevel + (song.bpm >= 132 ? 1 : 0)),
        noteCount: chart.notes.length,
        scrollSpeed: chart.scrollRate,
        chartUrl: chartRel,
      };
    }

    catalog.push({
      id: song.id,
      title: song.title,
      artist: song.artist,
      country: song.country,
      countryCode: song.countryCode,
      region: song.region,
      language: song.language,
      genre: song.genre,
      bpm: song.bpm,
      durationSec,
      coverGradient: song.coverGradient,
      accentColor: song.accentColor,
      audioUrl: audioRel,
      previewStartSec: 4,
      licenseType: 'Original',
      attributionText: `Original synthesized arrangement (${song.genre}) created for Global Music Tiles starter pack. 100% cleared for offline & web play.`,
      tags: song.tags,
      difficulties,
    });

    console.log(
      `Generated ${song.id}: ${durationSec}s, BPM ${song.bpm}, notes(E/N/H/X)=${difficulties.easy.noteCount}/${difficulties.normal.noteCount}/${difficulties.hard.noteCount}/${difficulties.expert.noteCount}`,
    );
  }

  const catalogOut = path.join(ROOT, 'src', 'data', 'generatedCatalog.json');
  fs.mkdirSync(path.dirname(catalogOut), { recursive: true });
  fs.writeFileSync(catalogOut, JSON.stringify(catalog, null, 2));
  console.log(`Wrote ${catalog.length} starter songs to src/data/generatedCatalog.json`);
}

main();
