// Identify-the-fret game loop.

import { NOTES, NATURAL_NOTES, MAX_FRET, STRINGS, noteAt, distractors, shuffle } from '../data/notes.js';
import { createFretboard } from '../components/fretboard.js';
import { getSettings, updateSettings, recordIdentify, weightFor } from '../components/progress.js';
import { h, $, clear } from '../util/dom.js';

const FB_HOST_ID = 'identify-fb';

let state = {
  settings: null,
  currentString: null,
  currentFret: null,
  questionStartMs: 0,
  answered: false,
  timerId: null,
  fb: null,
  // Session counters (reset each session).
  sessionTotal: 0,
  sessionCorrect: 0,
  // Deck-based selection state.
  deck: [],
  deckSettingsKey: null,
  lastPick: null,
};

export function mountIdentify(root) {
  state.settings = getSettings();
  applyURLOverrides(state.settings);

  root.innerHTML = `
    <section class="card" data-settings>
      <h2 style="margin-top:0">Settings</h2>
      <div class="field">
        <label>Strings included</label>
        <div class="checkbox-row" data-strings></div>
      </div>
      <div class="field" style="display:flex;gap:1rem;flex-wrap:wrap">
        <div>
          <label>From fret</label>
          <input type="number" min="0" max="12" data-from-fret />
        </div>
        <div>
          <label>To fret</label>
          <input type="number" min="0" max="12" data-to-fret />
        </div>
        <div>
          <label>Note pool</label>
          <select data-pool>
            <option value="naturals">Naturals only (A B C D E F G)</option>
            <option value="all">All 12 notes (with sharps)</option>
          </select>
        </div>
        <div>
          <label>Answer mode</label>
          <select data-mode>
            <option value="choice">Multiple choice (4)</option>
            <option value="type">Type the note</option>
          </select>
        </div>
        <div>
          <label>Timer per question</label>
          <select data-timed>
            <option value="0">Off</option>
            <option value="3">3 seconds</option>
            <option value="5">5 seconds</option>
            <option value="10">10 seconds</option>
          </select>
        </div>
      </div>
    </section>

    <section class="exercise-shell">
      <div class="card">
        <div class="rotate-hint">⟳ Rotate your phone for a better view</div>
        <div class="timer-bar"><span data-timer-fill style="width:100%"></span></div>
        <div class="prompt" data-prompt>Tap <strong>Start</strong> to begin.</div>
        <div class="fb-wrap" id="${FB_HOST_ID}"></div>
        <div data-answer-area></div>
        <div class="feedback" data-feedback>&nbsp;</div>
        <div class="stat-row">
          <div><span class="stat" data-session-correct>0</span> <span class="stat-label">correct</span></div>
          <div><span class="stat" data-session-total>0</span> <span class="stat-label">answered</span></div>
          <div><span class="stat" data-session-acc>—</span> <span class="stat-label">accuracy</span></div>
        </div>
        <div class="btn-row" style="justify-content:center">
          <button class="btn" data-start>Start</button>
          <button class="btn secondary" data-skip disabled>Skip</button>
        </div>
      </div>
    </section>
  `;

  renderSettingsControls(root);
  bindSettingsControls(root);

  root.querySelector('[data-start]').addEventListener('click', () => nextQuestion(root));
  root.querySelector('[data-skip]').addEventListener('click', () => {
    if (!state.answered) finishQuestion(root, false, /*skipped*/ true);
    nextQuestion(root);
  });

  document.addEventListener('keydown', (e) => handleKey(e, root));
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
  root.querySelector('[data-from-fret]').value = state.settings.fromFret;
  root.querySelector('[data-to-fret]').value = state.settings.toFret;
  root.querySelector('[data-pool]').value = state.settings.naturalsOnly ? 'naturals' : 'all';
  root.querySelector('[data-mode]').value = state.settings.answerMode;
  root.querySelector('[data-timed]').value = String(state.settings.timedSeconds || 0);
}

function bindSettingsControls(root) {
  root.querySelector('[data-strings]').addEventListener('change', () => {
    const ids = Array.from(root.querySelectorAll('[data-string-id]'))
      .filter(c => c.checked)
      .map(c => c.dataset.stringId);
    if (ids.length === 0) {
      alert('Pick at least one string.');
      // Re-check the previous selection visually.
      const first = root.querySelector(`[data-string-id="${state.settings.includedStrings[0]}"]`);
      if (first) first.checked = true;
      return;
    }
    state.settings = updateSettings({ includedStrings: ids });
  });
  root.querySelector('[data-from-fret]').addEventListener('change', e => {
    let v = clamp(parseInt(e.target.value, 10) || 0, 0, MAX_FRET);
    if (v > state.settings.toFret) v = state.settings.toFret;
    e.target.value = v;
    state.settings = updateSettings({ fromFret: v });
  });
  root.querySelector('[data-to-fret]').addEventListener('change', e => {
    let v = clamp(parseInt(e.target.value, 10) || MAX_FRET, 0, MAX_FRET);
    if (v < state.settings.fromFret) v = state.settings.fromFret;
    e.target.value = v;
    state.settings = updateSettings({ toFret: v });
  });
  root.querySelector('[data-pool]').addEventListener('change', e => {
    state.settings = updateSettings({ naturalsOnly: e.target.value === 'naturals' });
  });
  root.querySelector('[data-mode]').addEventListener('change', e => {
    state.settings = updateSettings({ answerMode: e.target.value });
  });
  root.querySelector('[data-timed]').addEventListener('change', e => {
    state.settings = updateSettings({ timedSeconds: parseInt(e.target.value, 10) || 0 });
  });
}

function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

// A stable string key representing the settings that affect the candidate pool.
function deckSettingsKey(s) {
  return JSON.stringify([s.includedStrings.slice().sort(), s.fromFret, s.toFret, s.naturalsOnly]);
}

// Build a weighted, shuffled deck from candidates. Higher-weight cells get more
// slots so they surface more often within each cycle. After shuffling, the slot
// that would immediately repeat `lastPick` is swapped away to prevent cross-cycle
// repeats.
function buildDeck(candidates, lastPick) {
  const deck = [];
  for (const { value, weight } of candidates) {
    const slots = Math.max(1, Math.round(weight));
    for (let i = 0; i < slots; i++) deck.push(value);
  }
  const out = shuffle(deck);
  if (lastPick && out.length > 1) {
    const lastKey = `${lastPick.stringId}-${lastPick.fret}`;
    if (`${out[0].stringId}-${out[0].fret}` === lastKey) {
      const swapIdx = 1 + Math.floor(Math.random() * (out.length - 1));
      [out[0], out[swapIdx]] = [out[swapIdx], out[0]];
    }
  }
  return out;
}

function pickQuestion() {
  const { includedStrings, fromFret, toFret, naturalsOnly } = state.settings;
  const candidates = [];
  for (const sid of includedStrings) {
    for (let f = fromFret; f <= toFret; f++) {
      const n = noteAt(sid, f);
      if (naturalsOnly && !NATURAL_NOTES.includes(n)) continue;
      candidates.push({ value: { stringId: sid, fret: f }, weight: weightFor(sid, f) });
    }
  }
  if (!candidates.length) return null;

  const key = deckSettingsKey(state.settings);
  // Rebuild the deck whenever settings change or the cycle is complete.
  if (key !== state.deckSettingsKey || state.deck.length === 0) {
    state.deck = buildDeck(candidates, state.lastPick);
    state.deckSettingsKey = key;
  }

  const pick = state.deck.shift();
  state.lastPick = pick;
  return pick;
}

function nextQuestion(root) {
  state.answered = false;
  clearTimer();
  const feedback = root.querySelector('[data-feedback]');
  feedback.textContent = ' ';
  feedback.className = 'feedback';

  const fbHost = $('#' + FB_HOST_ID, root);
  clear(fbHost);

  const q = pickQuestion();
  if (!q) {
    root.querySelector('[data-prompt]').innerHTML = 'No frets match your settings. Loosen the filter.';
    root.querySelector('[data-skip]').disabled = true;
    return;
  }

  state.currentString = q.stringId;
  state.currentFret = q.fret;
  state.questionStartMs = performance.now();

  const stringName = STRINGS.find(s => s.id === q.stringId).name;
  root.querySelector('[data-prompt]').innerHTML =
    `What note is this? <span class="muted">(${stringName} string)</span>`;

  // Render fretboard with only the selected strings + a 'lit' marker.
  // Compact keeps the SVG narrower so it scales better on mobile.
  state.fb = createFretboard({
    strings: state.settings.includedStrings,
    fromFret: state.settings.fromFret,
    toFret: state.settings.toFret,
    markers: [{ string: q.stringId, fret: q.fret, state: 'lit' }],
    showOpenNotes: true,
    showFretNumbers: true,
    compact: true,
  });
  fbHost.appendChild(state.fb.el);

  renderAnswerArea(root);
  root.querySelector('[data-skip]').disabled = false;
  root.querySelector('[data-start]').textContent = 'Next';

  startTimerIfNeeded(root);
}

function renderAnswerArea(root) {
  const area = root.querySelector('[data-answer-area]');
  clear(area);
  const correct = noteAt(state.currentString, state.currentFret);

  if (state.settings.answerMode === 'choice') {
    const pool = state.settings.naturalsOnly ? NATURAL_NOTES : NOTES;
    const opts = distractors(correct, Math.min(3, pool.length - 1), pool);
    const grid = h('div', { class: 'choices' });
    for (const opt of opts) {
      const btn = h('button', { class: 'choice', 'data-choice': opt }, opt);
      btn.addEventListener('click', () => {
        if (state.answered) return;
        const isCorrect = opt === correct;
        grid.querySelectorAll('.choice').forEach(b => {
          b.disabled = true;
          if (b.dataset.choice === correct) b.classList.add('correct');
          else if (b === btn && !isCorrect) b.classList.add('wrong');
        });
        finishQuestion(root, isCorrect, false);
      });
      grid.appendChild(btn);
    }
    area.appendChild(grid);
  } else {
    const wrap = h('div', { class: 'choices', style: 'grid-template-columns: 1fr; max-width:300px' });
    const input = h('input', {
      type: 'text', autocomplete: 'off', autocapitalize: 'characters',
      style: 'background:var(--bg-elev);border:1px solid var(--border);color:var(--fg);padding:.6rem;border-radius:8px;font:inherit;font-size:1.1rem;text-align:center;text-transform:uppercase',
      placeholder: 'e.g. A or A#',
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const val = normalizeInput(input.value);
        if (!val) return;
        const isCorrect = val === correct;
        input.disabled = true;
        input.style.background = isCorrect ? 'var(--good)' : 'var(--bad)';
        input.style.color = 'white';
        finishQuestion(root, isCorrect, false);
      }
    });
    wrap.appendChild(input);
    area.appendChild(wrap);
    setTimeout(() => input.focus(), 10);
  }
}

function normalizeInput(s) {
  if (!s) return null;
  let v = s.trim().toUpperCase().replace('♯', '#').replace('SHARP', '#');
  // Convert flats to sharps for the canonical form.
  const flatMap = { 'BB': 'A#', 'DB': 'C#', 'EB': 'D#', 'GB': 'F#', 'AB': 'G#' };
  if (flatMap[v]) v = flatMap[v];
  return NOTES.includes(v) ? v : null;
}

function finishQuestion(root, isCorrect, skipped) {
  state.answered = true;
  clearTimer();
  const elapsed = performance.now() - state.questionStartMs;
  const correct = noteAt(state.currentString, state.currentFret);

  if (state.fb) state.fb.addMarker(state.currentString, state.currentFret, isCorrect ? 'correct' : 'wrong', correct);

  state.sessionTotal++;
  if (isCorrect) state.sessionCorrect++;
  if (!skipped) recordIdentify(state.currentString, state.currentFret, isCorrect, elapsed);

  const feedback = root.querySelector('[data-feedback]');
  if (isCorrect) {
    feedback.textContent = `Correct! ${correct} (${(elapsed/1000).toFixed(1)}s)`;
    feedback.className = 'feedback good';
  } else {
    feedback.textContent = skipped ? `Skipped — it was ${correct}.` : `Nope — it was ${correct}.`;
    feedback.className = 'feedback bad';
  }

  root.querySelector('[data-session-correct]').textContent = state.sessionCorrect;
  root.querySelector('[data-session-total]').textContent = state.sessionTotal;
  const acc = state.sessionTotal ? Math.round((state.sessionCorrect / state.sessionTotal) * 100) + '%' : '—';
  root.querySelector('[data-session-acc]').textContent = acc;

  if (state.sessionTotal > 0 && state.sessionTotal % 20 === 0) {
    setTimeout(() => {
      feedback.innerHTML = `Session checkpoint: ${state.sessionCorrect}/${state.sessionTotal} (${acc}). Keep going!`;
    }, 600);
  }
}

function startTimerIfNeeded(root) {
  const seconds = state.settings.timedSeconds;
  const fill = root.querySelector('[data-timer-fill]');
  if (!seconds) { fill.style.width = '100%'; return; }
  const start = performance.now();
  const total = seconds * 1000;
  state.timerId = setInterval(() => {
    if (state.answered) { clearTimer(); return; }
    const remaining = Math.max(0, total - (performance.now() - start));
    fill.style.width = (remaining / total * 100) + '%';
    if (remaining <= 0) {
      clearTimer();
      finishQuestion(root, false, false);
    }
  }, 80);
}

function clearTimer() {
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  const fill = document.querySelector('[data-timer-fill]');
  if (fill) fill.style.width = '100%';
}

function handleKey(e, root) {
  if (e.key === 'Enter' && state.answered) {
    e.preventDefault();
    nextQuestion(root);
  }
}
