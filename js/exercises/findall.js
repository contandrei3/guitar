// Find-all-notes-on-a-string game loop.

import { NOTES, NATURAL_NOTES, STRINGS, MAX_FRET, fretsForNote, shuffle } from '../data/notes.js';
import { createFretboard } from '../components/fretboard.js';
import { getSettings, updateSettings, recordFindAll } from '../components/progress.js';
import { h, $, clear } from '../util/dom.js';

const FB_HOST_ID = 'findall-fb';

let state = {
  settings: null,
  currentString: null,
  currentNote: null,
  targetFrets: [],
  foundFrets: new Set(),
  wrongClicks: 0,
  hintsUsed: 0,
  startMs: 0,
  fb: null,
  active: false,
  sessionRounds: 0,
  sessionPerfect: 0,
};

export function mountFindAll(root) {
  state.settings = getSettings();
  applyURLOverrides(state.settings);

  root.innerHTML = `
    <section class="card">
      <h2 style="margin-top:0">Settings</h2>
      <div class="field">
        <label>Strings to draw from</label>
        <div class="checkbox-row" data-strings></div>
      </div>
      <div class="field" style="display:flex;gap:1rem;flex-wrap:wrap">
        <div>
          <label>Note pool</label>
          <select data-pool>
            <option value="naturals">Naturals only (A B C D E F G)</option>
            <option value="all">All 12 notes (with sharps)</option>
          </select>
        </div>
      </div>
    </section>

    <section class="exercise-shell">
      <div class="card">
        <div class="prompt" data-prompt>Click <strong>New round</strong> to begin.</div>
        <div class="fb-wrap" id="${FB_HOST_ID}"></div>
        <div class="feedback" data-feedback>&nbsp;</div>
        <div class="stat-row">
          <div><span class="stat" data-found>0</span> <span class="stat-label">found</span></div>
          <div><span class="stat" data-needed>0</span> <span class="stat-label">to find</span></div>
          <div><span class="stat" data-wrong>0</span> <span class="stat-label">wrong</span></div>
        </div>
        <div class="btn-row" style="justify-content:center">
          <button class="btn" data-next>New round</button>
          <button class="btn secondary" data-hint disabled>Hint</button>
          <button class="btn secondary" data-give-up disabled>Show answer</button>
        </div>
      </div>
    </section>
  `;

  renderSettingsControls(root);
  bindSettingsControls(root);

  root.querySelector('[data-next]').addEventListener('click', () => nextRound(root));
  root.querySelector('[data-hint]').addEventListener('click', () => useHint(root));
  root.querySelector('[data-give-up]').addEventListener('click', () => revealAll(root));
}

function applyURLOverrides(settings) {
  const params = new URLSearchParams(location.search);
  const s = params.get('strings');
  if (s) settings.includedStrings = s.split(',').filter(Boolean);
}

function renderSettingsControls(root) {
  const stringsBox = root.querySelector('[data-strings]');
  for (const s of STRINGS) {
    const checked = state.settings.includedStrings.includes(s.id);
    const lab = h('label', {},
      h('input', { type: 'checkbox', 'data-string-id': s.id, checked: checked || undefined }),
      ` ${s.name}`
    );
    stringsBox.appendChild(lab);
  }
  root.querySelector('[data-pool]').value = state.settings.naturalsOnly ? 'naturals' : 'all';
}

function bindSettingsControls(root) {
  root.querySelector('[data-strings]').addEventListener('change', () => {
    const ids = Array.from(root.querySelectorAll('[data-string-id]'))
      .filter(c => c.checked).map(c => c.dataset.stringId);
    if (!ids.length) {
      alert('Pick at least one string.');
      const first = root.querySelector(`[data-string-id="${state.settings.includedStrings[0]}"]`);
      if (first) first.checked = true;
      return;
    }
    state.settings = updateSettings({ includedStrings: ids });
  });
  root.querySelector('[data-pool]').addEventListener('change', e => {
    state.settings = updateSettings({ naturalsOnly: e.target.value === 'naturals' });
  });
}

function pickRound() {
  const { includedStrings, naturalsOnly } = state.settings;
  const pool = naturalsOnly ? NATURAL_NOTES : NOTES;
  // Try a few times in case a (string, note) yields zero frets (shouldn't happen 0–12 for chromatic).
  for (let attempt = 0; attempt < 20; attempt++) {
    const stringId = includedStrings[Math.floor(Math.random() * includedStrings.length)];
    const note = pool[Math.floor(Math.random() * pool.length)];
    const frets = fretsForNote(stringId, note, MAX_FRET);
    if (frets.length > 0) return { stringId, note, frets };
  }
  return null;
}

function nextRound(root) {
  const round = pickRound();
  if (!round) {
    root.querySelector('[data-prompt]').textContent = 'Could not pick a round. Adjust settings.';
    return;
  }
  state.currentString = round.stringId;
  state.currentNote = round.note;
  state.targetFrets = round.frets;
  state.foundFrets = new Set();
  state.wrongClicks = 0;
  state.hintsUsed = 0;
  state.startMs = performance.now();
  state.active = true;

  const stringName = STRINGS.find(s => s.id === round.stringId).name;
  root.querySelector('[data-prompt]').innerHTML =
    `Find every <strong>${round.note}</strong> on the <strong>${stringName}</strong> string (frets 0–12).`;

  const fbHost = $('#' + FB_HOST_ID, root);
  clear(fbHost);
  state.fb = createFretboard({
    strings: [round.stringId],
    fromFret: 0, toFret: MAX_FRET,
    onFretClick: (sid, fret) => handleClick(root, sid, fret),
    showOpenNotes: true,
    showFretNumbers: true,
  });
  fbHost.appendChild(state.fb.el);

  root.querySelector('[data-needed]').textContent = round.frets.length;
  root.querySelector('[data-found]').textContent = '0';
  root.querySelector('[data-wrong]').textContent = '0';
  root.querySelector('[data-feedback]').textContent = ' ';
  root.querySelector('[data-feedback]').className = 'feedback';
  root.querySelector('[data-hint]').disabled = false;
  root.querySelector('[data-give-up]').disabled = false;
  root.querySelector('[data-next]').textContent = 'Skip / new round';
}

function handleClick(root, stringId, fret) {
  if (!state.active) return;
  if (stringId !== state.currentString) return;
  if (state.foundFrets.has(fret)) return;

  if (state.targetFrets.includes(fret)) {
    state.foundFrets.add(fret);
    state.fb.addMarker(stringId, fret, 'correct', state.currentNote);
    root.querySelector('[data-found]').textContent = state.foundFrets.size;
    if (state.foundFrets.size === state.targetFrets.length) {
      finishRound(root, true);
    }
  } else {
    state.wrongClicks++;
    state.fb.addMarker(stringId, fret, 'wrong');
    root.querySelector('[data-wrong]').textContent = state.wrongClicks;
  }
}

function useHint(root) {
  if (!state.active) return;
  const remaining = state.targetFrets.filter(f => !state.foundFrets.has(f));
  if (!remaining.length) return;
  const f = remaining[Math.floor(Math.random() * remaining.length)];
  state.hintsUsed++;
  state.foundFrets.add(f);
  state.fb.addMarker(state.currentString, f, 'hint', state.currentNote);
  root.querySelector('[data-found]').textContent = state.foundFrets.size;
  if (state.foundFrets.size === state.targetFrets.length) finishRound(root, false);
}

function revealAll(root) {
  if (!state.active) return;
  for (const f of state.targetFrets) {
    if (!state.foundFrets.has(f)) {
      state.fb.addMarker(state.currentString, f, 'hint', state.currentNote);
    }
  }
  finishRound(root, false);
}

function finishRound(root, fullyCorrect) {
  state.active = false;
  const elapsed = performance.now() - state.startMs;
  const perfect = fullyCorrect && state.wrongClicks === 0 && state.hintsUsed === 0;
  state.sessionRounds++;
  if (perfect) state.sessionPerfect++;
  recordFindAll(state.currentString, state.currentNote, perfect, elapsed);

  const feedback = root.querySelector('[data-feedback]');
  if (perfect) {
    feedback.textContent = `Perfect! ${(elapsed/1000).toFixed(1)}s, no misses.`;
    feedback.className = 'feedback good';
  } else if (fullyCorrect) {
    feedback.textContent = `Done — but with ${state.wrongClicks} wrong click${state.wrongClicks===1?'':'s'}${state.hintsUsed?` and ${state.hintsUsed} hint${state.hintsUsed===1?'':'s'}`:''}.`;
    feedback.className = 'feedback';
  } else {
    feedback.textContent = `Revealed. Try this one again later.`;
    feedback.className = 'feedback bad';
  }
  root.querySelector('[data-hint]').disabled = true;
  root.querySelector('[data-give-up]').disabled = true;
  root.querySelector('[data-next]').textContent = 'New round';
}
