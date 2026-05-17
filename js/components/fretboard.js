// Interactive SVG fretboard. Horizontal: nut on the left, fret 12 on the right.
// High E is the TOP row, Low E is the BOTTOM row (matches a guitar viewed in playing position).

import { STRINGS, MAX_FRET, noteAt } from '../data/notes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const INLAY_SINGLE = new Set([3, 5, 7, 9]);
const INLAY_DOUBLE = new Set([12]);

/**
 * @param {object} opts
 * @param {string[]} [opts.strings]   - which string IDs to render (default: all)
 * @param {number}   [opts.fromFret]  - default 0
 * @param {number}   [opts.toFret]    - default 12 (clamped)
 * @param {Array}    [opts.markers]   - [{string, fret, label?, state?}]  state: 'hint'|'correct'|'wrong'|'lit'|'target'
 * @param {Function} [opts.onFretClick] - (stringId, fret) => void
 * @param {boolean}  [opts.showOpenNotes] - print open-note labels at left
 * @param {boolean}  [opts.showFretNumbers] - print fret numbers along the bottom
 * @param {boolean}  [opts.compact] - smaller rendering
 */
export function createFretboard(opts = {}) {
  const fromFret = Math.max(0, opts.fromFret ?? 0);
  const toFret = Math.min(MAX_FRET, opts.toFret ?? MAX_FRET);
  const stringIds = opts.strings ?? STRINGS.map(s => s.id);
  const strings = STRINGS.filter(s => stringIds.includes(s.id));
  const markers = opts.markers ?? [];
  const compact = !!opts.compact;
  const showOpenNotes = opts.showOpenNotes !== false;
  const showFretNumbers = opts.showFretNumbers !== false;

  const fretCount = toFret - fromFret + 1; // number of cells, including the open (fromFret) cell
  const cellW = compact ? 44 : 60;
  const cellH = compact ? 28 : 38;
  const padL = compact ? 56 : 70;  // room for open-note labels
  const padR = 16;
  const padT = compact ? 16 : 22;
  const padB = compact ? 24 : 30;  // room for fret numbers

  const width = padL + fretCount * cellW + padR;
  const height = padT + strings.length * cellH + padB;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('class', 'fretboard');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Guitar fretboard');

  // Background board.
  const bg = el('rect', {
    x: padL, y: padT, width: fretCount * cellW, height: strings.length * cellH,
    class: 'fb-board',
  });
  svg.appendChild(bg);

  // Nut (thick bar) if fromFret === 0.
  if (fromFret === 0) {
    svg.appendChild(el('rect', {
      x: padL + cellW - 2, y: padT,
      width: 4, height: strings.length * cellH,
      class: 'fb-nut',
    }));
  }

  // Inlay dots (centered vertically in the board, in the cell of that fret).
  for (let f = Math.max(fromFret, 1); f <= toFret; f++) {
    const cx = padL + (f - fromFret + 0.5) * cellW;
    const cyMid = padT + (strings.length * cellH) / 2;
    if (INLAY_SINGLE.has(f)) {
      svg.appendChild(el('circle', { cx, cy: cyMid, r: 5, class: 'fb-inlay' }));
    } else if (INLAY_DOUBLE.has(f)) {
      const off = cellH * 0.9;
      svg.appendChild(el('circle', { cx, cy: cyMid - off, r: 5, class: 'fb-inlay' }));
      svg.appendChild(el('circle', { cx, cy: cyMid + off, r: 5, class: 'fb-inlay' }));
    }
  }

  // Fret lines (right edge of each cell).
  for (let f = fromFret; f <= toFret; f++) {
    const x = padL + (f - fromFret + 1) * cellW;
    if (f === 0 && fromFret === 0) continue; // covered by nut
    svg.appendChild(el('line', {
      x1: x, y1: padT, x2: x, y2: padT + strings.length * cellH,
      class: 'fb-fret',
    }));
  }

  // String lines (horizontal).
  strings.forEach((s, i) => {
    const y = padT + (i + 0.5) * cellH;
    svg.appendChild(el('line', {
      x1: padL, y1: y,
      x2: padL + fretCount * cellW, y2: y,
      class: `fb-string fb-string-${s.id}`,
      'stroke-width': stringWeight(s.index),
    }));

    if (showOpenNotes) {
      const label = el('text', {
        x: padL - 10, y: y + 4,
        class: 'fb-open-label',
        'text-anchor': 'end',
      });
      label.textContent = s.openNote;
      svg.appendChild(label);

      const sub = el('text', {
        x: padL - 10, y: y + 16,
        class: 'fb-open-sub',
        'text-anchor': 'end',
      });
      sub.textContent = s.name;
      svg.appendChild(sub);
    }
  });

  // Fret numbers along the bottom.
  if (showFretNumbers) {
    for (let f = fromFret; f <= toFret; f++) {
      const cx = padL + (f - fromFret + 0.5) * cellW;
      const t = el('text', {
        x: cx, y: padT + strings.length * cellH + 18,
        class: 'fb-fret-num',
        'text-anchor': 'middle',
      });
      t.textContent = String(f);
      svg.appendChild(t);
    }
  }

  // Clickable / hit cells. Always rendered so we can attach handlers + markers.
  const cellsByKey = new Map();
  strings.forEach((s, i) => {
    for (let f = fromFret; f <= toFret; f++) {
      const cx = padL + (f - fromFret + 0.5) * cellW;
      const cy = padT + (i + 0.5) * cellH;
      const g = el('g', {
        class: 'fb-cell',
        'data-string': s.id,
        'data-fret': String(f),
        tabindex: opts.onFretClick ? '0' : '-1',
      });
      // Invisible hit target so the whole cell is clickable.
      g.appendChild(el('rect', {
        x: cx - cellW / 2, y: cy - cellH / 2,
        width: cellW, height: cellH,
        class: 'fb-hit',
      }));
      svg.appendChild(g);
      cellsByKey.set(`${s.id}-${f}`, { g, cx, cy });

      if (opts.onFretClick) {
        g.addEventListener('click', () => opts.onFretClick(s.id, f));
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            opts.onFretClick(s.id, f);
          }
        });
      }
    }
  });

  // Apply markers.
  for (const m of markers) {
    const key = `${m.string}-${m.fret}`;
    const cell = cellsByKey.get(key);
    if (!cell) continue;
    const dot = el('circle', {
      cx: cell.cx, cy: cell.cy,
      r: compact ? 11 : 14,
      class: `fb-marker fb-marker-${m.state || 'hint'}`,
    });
    cell.g.appendChild(dot);
    if (m.label) {
      const t = el('text', {
        x: cell.cx, y: cell.cy + 4,
        class: 'fb-marker-label',
        'text-anchor': 'middle',
      });
      t.textContent = m.label;
      cell.g.appendChild(t);
    }
  }

  // Imperative helpers for exercises.
  return {
    el: svg,
    addMarker(stringId, fret, state, label) {
      const cell = cellsByKey.get(`${stringId}-${fret}`);
      if (!cell) return;
      // Clear previous markers in this cell.
      cell.g.querySelectorAll('.fb-marker, .fb-marker-label').forEach(n => n.remove());
      cell.g.appendChild(el('circle', {
        cx: cell.cx, cy: cell.cy,
        r: compact ? 11 : 14,
        class: `fb-marker fb-marker-${state}`,
      }));
      if (label) {
        const t = el('text', {
          x: cell.cx, y: cell.cy + 4,
          class: 'fb-marker-label',
          'text-anchor': 'middle',
        });
        t.textContent = label;
        cell.g.appendChild(t);
      }
    },
    clearMarkers() {
      svg.querySelectorAll('.fb-marker, .fb-marker-label').forEach(n => n.remove());
    },
    noteAt,
  };
}

function el(name, attrs) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  return node;
}

// Thicker visual line for thicker (lower) strings.
function stringWeight(index) {
  // index 1 = thinnest (high E), index 6 = thickest (low E)
  return (0.8 + (index - 1) * 0.25).toFixed(2);
}
