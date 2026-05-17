// localStorage-backed progress. Single key, single read/write.

import { STRINGS, MAX_FRET } from '../data/notes.js';

const KEY = 'guitar.progress.v1';

const DEFAULT = {
  identify: { byCell: {}, totalAnswered: 0, totalCorrect: 0 },
  findAll:  { byTarget: {}, totalAnswered: 0, totalCorrect: 0 },
  streak:   { lastDayISO: null, currentDays: 0, bestDays: 0 },
  settings: {
    includedStrings: STRINGS.map(s => s.id),
    fromFret: 0,
    toFret: MAX_FRET,
    naturalsOnly: true,
    answerMode: 'choice',  // 'choice' | 'type'
    timedSeconds: 0,        // 0 = off
  },
};

let cache = null;

function load() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? deepMerge(structuredClone(DEFAULT), JSON.parse(raw)) : structuredClone(DEFAULT);
  } catch {
    cache = structuredClone(DEFAULT);
  }
  return cache;
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(cache));
}

function deepMerge(base, over) {
  if (Array.isArray(over)) return over;
  if (typeof over !== 'object' || over === null) return over;
  const out = { ...base };
  for (const k of Object.keys(over)) {
    out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
  }
  return out;
}

export function getProgress() {
  return load();
}

export function getSettings() {
  // Return a clone so callers can apply transient overrides (e.g. URL params)
  // without persisting them.
  return structuredClone(load().settings);
}

export function updateSettings(patch) {
  const p = load();
  p.settings = { ...p.settings, ...patch };
  save();
  return p.settings;
}

export function recordIdentify(stringId, fret, correct, elapsedMs) {
  const p = load();
  const key = `${stringId}-${fret}`;
  const cell = p.identify.byCell[key] || { hits: 0, misses: 0, totalMs: 0 };
  if (correct) cell.hits++; else cell.misses++;
  cell.totalMs += elapsedMs;
  p.identify.byCell[key] = cell;
  p.identify.totalAnswered++;
  if (correct) p.identify.totalCorrect++;
  tickStreak(p);
  save();
}

export function recordFindAll(stringId, note, fullyCorrect, elapsedMs) {
  const p = load();
  const key = `${stringId}-${note}`;
  const t = p.findAll.byTarget[key] || { hits: 0, misses: 0, totalMs: 0 };
  if (fullyCorrect) t.hits++; else t.misses++;
  t.totalMs += elapsedMs;
  p.findAll.byTarget[key] = t;
  p.findAll.totalAnswered++;
  if (fullyCorrect) p.findAll.totalCorrect++;
  tickStreak(p);
  save();
}

function tickStreak(p) {
  const today = new Date().toISOString().slice(0, 10);
  const last = p.streak.lastDayISO;
  if (last === today) return;
  if (last && daysBetween(last, today) === 1) {
    p.streak.currentDays++;
  } else {
    p.streak.currentDays = 1;
  }
  p.streak.lastDayISO = today;
  if (p.streak.currentDays > p.streak.bestDays) p.streak.bestDays = p.streak.currentDays;
}

function daysBetween(a, b) {
  const da = new Date(a + 'T00:00:00Z');
  const db = new Date(b + 'T00:00:00Z');
  return Math.round((db - da) / 86400000);
}

// Adaptive weight for a (string, fret) cell. New cells get the highest weight
// (so unseen frets surface fast); known weak spots stay weighted up.
export function weightFor(stringId, fret) {
  const p = load();
  const cell = p.identify.byCell[`${stringId}-${fret}`];
  if (!cell) return 4; // unseen — strong bias toward learning new cells
  const total = cell.hits + cell.misses;
  if (total < 3) return 3; // not enough data yet
  const accuracy = cell.hits / total;
  const avgMs = cell.totalMs / total;
  const slowness = Math.min(2, Math.max(0, (avgMs - 1500) / 2000));
  return 1 + (1 - accuracy) * 3 + slowness;
}

// Per-string mastery 0..100, based on identify data.
export function masteryForString(stringId) {
  const p = load();
  let totalHits = 0, totalAnswered = 0;
  for (let f = 0; f <= MAX_FRET; f++) {
    const cell = p.identify.byCell[`${stringId}-${f}`];
    if (!cell) continue;
    totalHits += cell.hits;
    totalAnswered += cell.hits + cell.misses;
  }
  if (totalAnswered < 5) return 0;
  return Math.round((totalHits / totalAnswered) * 100);
}

// Worst N cells, for session-summary "focus on these".
export function worstCells(limit = 5) {
  const p = load();
  const entries = Object.entries(p.identify.byCell)
    .map(([key, c]) => {
      const total = c.hits + c.misses;
      const acc = total > 0 ? c.hits / total : 0;
      return { key, acc, total };
    })
    .filter(e => e.total >= 2)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, limit);
  return entries;
}

export function resetProgress() {
  cache = structuredClone(DEFAULT);
  save();
}
