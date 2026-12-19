/**
 * Composer for the background music. Pure data + logic (no WebAudio) so it
 * can be unit-tested; `music.ts` turns the events into sound.
 *
 * The tune is a gentle C-major shuffle in three 8-bar sections. To keep it
 * from looping obviously, the order of sections, the instruments playing and
 * small melodic ornaments are re-rolled every time a section starts.
 */

export type Voice = 'lead' | 'bell' | 'bass' | 'chord' | 'block' | 'shaker';

export interface NoteEvent {
  voice: Voice;
  /** MIDI note (0 for the unpitched shaker). */
  midi: number;
  /** Start in beats from the start of the bar, 0 ≤ at < BEATS_PER_BAR. */
  at: number;
  /** Loudness 0..1; the synth scales it per voice. */
  vel: number;
}

export interface Bar {
  section: string;
  events: NoteEvent[];
}

export interface Song {
  nextBar(): Bar;
}

export const BEATS_PER_BAR = 4;
export const BARS_PER_SECTION = 8;

const SLOTS = 8; // eighth notes per bar
// Off-beat eighths land late (0.5 would be straight) for a skipping, playful feel.
const SWING = 0.62;
const STRUM = 0.03; // beats between the notes of a strummed chord

interface Chord {
  bass: number;
  /** Second bass note (the fifth) for the "oom … oom" on beats 1 and 3. */
  alt: number;
  tones: number[];
}

const C: Chord = { bass: 48, alt: 43, tones: [60, 64, 67] };
const F: Chord = { bass: 53, alt: 48, tones: [60, 65, 69] };
const G: Chord = { bass: 43, alt: 50, tones: [59, 62, 67] };
const Am: Chord = { bass: 45, alt: 52, tones: [60, 64, 69] };
const Dm: Chord = { bass: 50, alt: 45, tones: [62, 65, 69] };

interface Section {
  name: string;
  /** One or two chords per bar (two = half a bar each). */
  chords: Chord[][];
  /** Eighth-note grid, one bar per line. 0 = rest. */
  melody: number[];
}

const SECTIONS: Section[] = [
  {
    // main theme: bouncy and easy to hum
    name: 'A',
    chords: [[C], [C], [F], [G], [C], [Am], [F, G], [C]],
    melody: [
      76, 0, 76, 79, 0, 76, 72, 0,  // E E G E C
      74, 0, 76, 0, 79, 0, 0, 0,    // D E G
      81, 0, 81, 84, 0, 81, 77, 0,  // A A C' A F
      79, 0, 77, 0, 74, 0, 0, 0,    // G F D
      76, 0, 76, 79, 0, 76, 72, 0,  // E E G E C
      76, 0, 72, 0, 69, 0, 72, 0,   // E C A C
      77, 0, 81, 0, 79, 77, 74, 0,  // F A G F D
      72, 0, 76, 0, 72, 0, 0, 0,    // C E C
    ],
  },
  {
    // second tune: longer, lilting phrases
    name: 'B',
    chords: [[F], [C], [G], [C], [F], [C], [Dm, G], [C]],
    melody: [
      81, 0, 0, 77, 81, 0, 84, 0,   // A F A C'
      79, 0, 0, 76, 79, 0, 0, 0,    // G E G
      74, 0, 0, 71, 74, 0, 79, 0,   // D B D G
      76, 0, 0, 0, 72, 74, 76, 0,   // E C D E
      77, 0, 81, 0, 84, 0, 81, 0,   // F A C' A
      79, 0, 76, 0, 72, 0, 76, 0,   // G E C E
      74, 77, 81, 0, 79, 0, 74, 0,  // D F A G D
      72, 0, 0, 67, 72, 0, 0, 0,    // C G C
    ],
  },
  {
    // calm bridge: sparse, starts on A minor, ends on G to lead back home
    name: 'C',
    chords: [[Am], [F], [C], [G], [Am], [F], [G], [G]],
    melody: [
      69, 0, 72, 0, 76, 0, 0, 0,    // A C E
      77, 0, 76, 0, 72, 0, 0, 0,    // F E C
      67, 0, 72, 0, 76, 0, 0, 0,    // G C E
      74, 0, 0, 0, 71, 0, 74, 0,    // D B D
      69, 0, 72, 0, 76, 0, 81, 0,   // A C E A
      84, 0, 81, 0, 77, 0, 0, 0,    // C' A F
      79, 0, 0, 77, 79, 0, 83, 0,   // G F G B
      86, 0, 0, 0, 79, 0, 0, 0,     // D' G
    ],
  },
];

/** Which instruments play during one pass through a section. */
interface Arrangement {
  /** Marimba lead, or a music-box bell an octave up. */
  lead: 'lead' | 'bell';
  shaker: boolean;
  block: boolean;
  /** Let the other melodic voice answer in the gaps of the tune. */
  fills: boolean;
  /** Chance of adding a passing note between two melody notes. */
  ornament: number;
}

// The first pass is the bare tune so it is recognisable when it comes back varied.
const PLAIN: Arrangement = { lead: 'lead', shaker: true, block: false, fills: false, ornament: 0 };

const inCMajor = (midi: number) => [0, 2, 4, 5, 7, 9, 11].includes(midi % 12);

/** Position of an eighth-note slot in beats, with swing applied. */
const slotAt = (slot: number) => (slot >> 1) + (slot % 2 ? SWING : 0);

/** Scale note closest to halfway between two melody notes, or 0 if they are neighbours. */
function passingNote(a: number, b: number): number {
  const mid = (a + b) / 2;
  let best = 0;
  for (let m = Math.min(a, b) + 1; m < Math.max(a, b); m++) {
    if (inCMajor(m) && (best === 0 || Math.abs(m - mid) < Math.abs(best - mid))) best = m;
  }
  return best;
}

function rollArrangement(prev: Arrangement, rng: () => number): Arrangement {
  return {
    // the bell lead is a special colour: never two passes in a row
    lead: prev.lead === 'lead' && rng() < 0.3 ? 'bell' : 'lead',
    shaker: rng() < 0.7,
    block: rng() < 0.5,
    fills: rng() < 0.6,
    ornament: rng() < 0.6 ? 0.4 : 0,
  };
}

function composeBar(sec: Section, bar: number, arr: Arrangement, rng: () => number): NoteEvent[] {
  const events: NoteEvent[] = [];
  const chords = sec.chords[bar];
  const first = chords[0];
  const second = chords[chords.length - 1];

  // "oom-pah": bass on beats 1 and 3, strummed chord on beats 2 and 4
  events.push({ voice: 'bass', midi: first.bass, at: 0, vel: 1 });
  events.push({ voice: 'bass', midi: chords.length > 1 ? second.bass : first.alt, at: 2, vel: 0.8 });
  const next = sec.chords[bar + 1];
  if (next && next[0] !== second && rng() < 0.3) {
    // pickup: step up into the next bar's bass note
    let m = next[0].bass - 1;
    while (!inCMajor(m)) m--;
    events.push({ voice: 'bass', midi: m, at: slotAt(7), vel: 0.6 });
  }
  for (const beat of [1, 3]) {
    const chord = beat === 1 ? first : second;
    chord.tones.forEach((midi, i) => events.push({ voice: 'chord', midi, at: beat + i * STRUM, vel: 0.8 }));
  }

  const melody = sec.melody.slice(bar * SLOTS, (bar + 1) * SLOTS);
  for (const slot of [1, 3, 5]) {
    if (melody[slot] || !melody[slot - 1] || !melody[slot + 1]) continue;
    if (rng() < arr.ornament) melody[slot] = passingNote(melody[slot - 1], melody[slot + 1]);
  }
  const up = arr.lead === 'bell' ? 12 : 0;
  melody.forEach((midi, slot) => {
    if (midi) events.push({ voice: arr.lead, midi: midi + up, at: slotAt(slot), vel: slot % 2 ? 0.75 : 1 });
  });

  // answer phrase: when the tune rests at the end of the bar, the other voice
  // runs up or down the chord
  if (arr.fills && !melody[5] && !melody[6] && !melody[7] && rng() < 0.6) {
    const voice: Voice = arr.lead === 'lead' ? 'bell' : 'lead';
    const octave = voice === 'bell' ? 24 : 12;
    const tones = rng() < 0.5 ? second.tones : [...second.tones].reverse();
    tones.forEach((midi, i) => events.push({ voice, midi: midi + octave, at: slotAt(5 + i), vel: 0.6 }));
  }

  if (arr.shaker) {
    for (let slot = 0; slot < SLOTS; slot++) {
      events.push({ voice: 'shaker', midi: 0, at: slotAt(slot), vel: slot % 2 ? 0.8 : 0.4 });
    }
  }
  if (arr.block) {
    // tick … tock, like a game timer
    events.push({ voice: 'block', midi: 88, at: 1, vel: 0.8 });
    events.push({ voice: 'block', midi: 84, at: 3, vel: 0.6 });
  }
  return events;
}

/** Endless song: call `nextBar()` for each new bar. `rng` returns 0 ≤ x < 1. */
export function createSong(rng: () => number = Math.random): Song {
  const home = SECTIONS[0];
  let section = home;
  let arr = PLAIN;
  let bar = 0;
  let away = 0; // sections played since the main theme

  function nextSection(): Section {
    // the main theme is "home": leave it for one or two sections, then return
    if (section !== home && (away >= 2 || rng() < 0.6)) return home;
    const others = SECTIONS.filter((s) => s !== home && s !== section);
    return others[Math.floor(rng() * others.length)];
  }

  return {
    nextBar(): Bar {
      if (bar === BARS_PER_SECTION) {
        section = nextSection();
        away = section === home ? 0 : away + 1;
        arr = rollArrangement(arr, rng);
        bar = 0;
      }
      return { section: section.name, events: composeBar(section, bar++, arr, rng) };
    },
  };
}
