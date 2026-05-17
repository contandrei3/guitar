// Core music + fretboard data. Range is 0..12 inclusive everywhere.

export const NOTES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
export const NATURAL_NOTES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export const MAX_FRET = 12;

// Standard tuning. `index` 1 = high E (top of diagram visually), 6 = low E (bottom).
export const STRINGS = [
  { id: 'E4', name: 'High E', short: 'e', openNote: 'E', index: 1 },
  { id: 'B',  name: 'B',      short: 'B', openNote: 'B', index: 2 },
  { id: 'G',  name: 'G',      short: 'G', openNote: 'G', index: 3 },
  { id: 'D',  name: 'D',      short: 'D', openNote: 'D', index: 4 },
  { id: 'A',  name: 'A',      short: 'A', openNote: 'A', index: 5 },
  { id: 'E2', name: 'Low E',  short: 'E', openNote: 'E', index: 6 },
];

export const STRING_IDS = STRINGS.map(s => s.id);

export function getString(id) {
  const s = STRINGS.find(s => s.id === id);
  if (!s) throw new Error(`Unknown string: ${id}`);
  return s;
}

export function noteAt(stringId, fret) {
  if (fret < 0 || fret > MAX_FRET) throw new Error(`Fret out of range: ${fret}`);
  const open = getString(stringId).openNote;
  const openIdx = NOTES.indexOf(open);
  return NOTES[(openIdx + fret) % 12];
}

export function fretsForNote(stringId, note, maxFret = MAX_FRET) {
  const result = [];
  for (let f = 0; f <= maxFret; f++) {
    if (noteAt(stringId, f) === note) result.push(f);
  }
  return result;
}

// All natural-note positions on a string, used for lesson diagrams.
export function naturalNoteMap(stringId, maxFret = MAX_FRET) {
  const map = [];
  for (let f = 0; f <= maxFret; f++) {
    const n = noteAt(stringId, f);
    if (NATURAL_NOTES.includes(n)) map.push({ fret: f, note: n });
  }
  return map;
}

// Shuffle helper (Fisher-Yates).
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick `count` unique multiple-choice distractors that exclude `correct`.
export function distractors(correct, count, pool = NOTES) {
  const opts = shuffle(pool.filter(n => n !== correct)).slice(0, count);
  return shuffle([correct, ...opts]);
}

// Weighted random pick: items = [{value, weight}].
export function weightedPick(items) {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it.value;
  }
  return items[items.length - 1].value;
}
