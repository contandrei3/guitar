// Per-string lesson content. Sharps deferred — taught after naturals are solid.

export const BASICS = {
  title: 'Basics: notes, tones & the fretboard',
  sections: [
    {
      heading: 'The 12 notes',
      body: `Western music uses 12 notes that repeat forever:
A — A# — B — C — C# — D — D# — E — F — F# — G — G# — (back to A).
Seven of them are "natural" (A B C D E F G). The five black-key notes
get a "#" (sharp) suffix. After G# we wrap around to A again.`
    },
    {
      heading: 'Tones and semitones',
      body: `One semitone = the smallest step in this system.
On guitar, 1 fret = 1 semitone, and 2 frets = 1 tone (whole step).
Most natural notes are 1 tone apart, but there are two important gaps where
they sit only a semitone apart — B→C and E→F. There is NO B#, no Cb,
no E#, no Fb. Burn this in: B–C and E–F are stuck together.`
    },
    {
      heading: 'Why fret 12 matters',
      body: `An octave = 12 semitones = 12 frets. So whatever note the open string is,
fret 12 on that same string is the SAME note, one octave higher.
This makes fret 12 your most important anchor — and the reason this app
only covers frets 0 through 12. Once you know 0–12, the rest is a repeat.`
    },
    {
      heading: 'Landmark frets',
      body: `Don't try to memorize all 13 frets in order. Memorize the landmarks first:
fret 0 (open), 3, 5, 7, 9, and 12. The standard dot inlays on a guitar are
placed at exactly these frets for a reason. Learn these six anchors per
string, then the in-between notes fall out by counting one fret up/down.`
    },
    {
      heading: 'Octave shapes',
      body: `Across strings there's a shortcut that works almost everywhere:
the same note appears 2 strings up and 2 frets higher. Example: A on the
low E string at fret 5 → A on the D string at fret 7. The only exception
is when you cross the G→B string boundary, where you add 3 frets instead
of 2 (because B is tuned a major 3rd above G, not a 4th like all others).`
    },
    {
      heading: 'How to practice this site',
      body: `1. Read the basics. 2. Pick ONE string (start with low E or A). 3. Drill
that string in "Find all notes" mode until comfortable. 4. Run "Identify
the fret" filtered to that string. 5. Add the next string. Repeat.
Say every note OUT LOUD as you play it. Five focused minutes daily beats
an hour once a week.`
    },
  ],
};

// Mnemonics: only natural notes; sharps are inferred (one fret above the natural).
export const LESSONS = {
  E2: {
    title: 'Low E string (6th, thickest)',
    openNote: 'E',
    landmarks: [
      { fret: 0,  note: 'E',  hint: 'Open string' },
      { fret: 1,  note: 'F',  hint: 'Semitone above E — no E#!' },
      { fret: 3,  note: 'G',  hint: 'First dot inlay' },
      { fret: 5,  note: 'A',  hint: 'Same pitch as the open A string' },
      { fret: 7,  note: 'B',  hint: 'Same pitch as the open B string' },
      { fret: 8,  note: 'C',  hint: 'B→C is only a semitone' },
      { fret: 10, note: 'D',  hint: 'Same pitch as the open D string' },
      { fret: 12, note: 'E',  hint: 'Octave up — double dot' },
    ],
    mnemonic: 'E—F—G—A—B—C—D—E lands on 0, 1, 3, 5, 7, 8, 10, 12.',
    tips: [
      'The 5th-fret rule: pressing fret 5 of any string (except G) gives you the next open-string pitch. Low E fret 5 = A.',
      'Notice the two "tight" pairs: 0→1 (E→F) and 7→8 (B→C). Everywhere else, consecutive naturals are 2 frets apart.',
      'After you know naturals, sharps are one fret above each one (skip E→F and B→C — no sharp between them).',
    ],
  },
  A: {
    title: 'A string (5th)',
    openNote: 'A',
    landmarks: [
      { fret: 0,  note: 'A',  hint: 'Open string' },
      { fret: 2,  note: 'B',  hint: 'Whole step up' },
      { fret: 3,  note: 'C',  hint: 'B→C semitone' },
      { fret: 5,  note: 'D',  hint: 'Same as open D string' },
      { fret: 7,  note: 'E',  hint: 'Same as open low E (octave higher)' },
      { fret: 8,  note: 'F',  hint: 'E→F semitone' },
      { fret: 10, note: 'G',  hint: '' },
      { fret: 12, note: 'A',  hint: 'Octave up' },
    ],
    mnemonic: 'A—B—C—D—E—F—G—A lands on 0, 2, 3, 5, 7, 8, 10, 12.',
    tips: [
      'A string is where most barre chords are rooted — knowing this string unlocks C, D, E, F, G barre shapes immediately.',
      'Octave-mate: same note on G string +2 frets (e.g., C on A-3 = C on G-5).',
      'Tight pairs here: 2→3 (B→C) and 7→8 (E→F).',
    ],
  },
  D: {
    title: 'D string (4th)',
    openNote: 'D',
    landmarks: [
      { fret: 0,  note: 'D',  hint: 'Open string' },
      { fret: 2,  note: 'E',  hint: '' },
      { fret: 3,  note: 'F',  hint: 'E→F semitone' },
      { fret: 5,  note: 'G',  hint: 'Same as open G string' },
      { fret: 7,  note: 'A',  hint: 'Same as open A (octave higher)' },
      { fret: 9,  note: 'B',  hint: '' },
      { fret: 10, note: 'C',  hint: 'B→C semitone' },
      { fret: 12, note: 'D',  hint: 'Octave up' },
    ],
    mnemonic: 'D—E—F—G—A—B—C—D lands on 0, 2, 3, 5, 7, 9, 10, 12.',
    tips: [
      'D string is symmetric-feeling: the tight pairs sit at 2→3 (E→F) and 9→10 (B→C).',
      'Octave shortcut: a note on the low E string at fret F appears on the D string at fret F+2 (e.g., G on E-3 = G on D-5). Lean on that when stuck.',
      'Going further up: a note on the D string at fret F also appears on the B string at fret F+3 (e.g., E on D-2 = E on B-5). The +3 (instead of +2) is the G→B boundary rule.',
    ],
  },
  G: {
    title: 'G string (3rd)',
    openNote: 'G',
    landmarks: [
      { fret: 0,  note: 'G',  hint: 'Open string' },
      { fret: 2,  note: 'A',  hint: '' },
      { fret: 4,  note: 'B',  hint: '' },
      { fret: 5,  note: 'C',  hint: 'B→C semitone' },
      { fret: 7,  note: 'D',  hint: '' },
      { fret: 9,  note: 'E',  hint: '' },
      { fret: 10, note: 'F',  hint: 'E→F semitone' },
      { fret: 12, note: 'G',  hint: 'Octave up' },
    ],
    mnemonic: 'G—A—B—C—D—E—F—G lands on 0, 2, 4, 5, 7, 9, 10, 12.',
    tips: [
      'G string is where the +3 frets rule starts: octave-mate on the B string is +3 frets (not +2).',
      'Tight pairs: 4→5 (B→C) and 9→10 (E→F).',
    ],
  },
  B: {
    title: 'B string (2nd)',
    openNote: 'B',
    landmarks: [
      { fret: 0,  note: 'B',  hint: 'Open string' },
      { fret: 1,  note: 'C',  hint: 'B→C — immediate semitone!' },
      { fret: 3,  note: 'D',  hint: '' },
      { fret: 5,  note: 'E',  hint: '' },
      { fret: 6,  note: 'F',  hint: 'E→F semitone' },
      { fret: 8,  note: 'G',  hint: '' },
      { fret: 10, note: 'A',  hint: '' },
      { fret: 12, note: 'B',  hint: 'Octave up' },
    ],
    mnemonic: 'B—C—D—E—F—G—A—B lands on 0, 1, 3, 5, 6, 8, 10, 12.',
    tips: [
      'B string is the trickiest because BOTH tight pairs come early: 0→1 (B→C) and 5→6 (E→F).',
      'Cross-string shortcut: a note on the G string at fret F is the SAME pitch as the B string at fret F−4 (e.g., D on G-7 = D on B-3). The G→B gap is 4 semitones instead of the usual 5.',
      'The same fret on the high E string is always a perfect 4th higher than on the B string — so notes on the high E string follow exactly the same fret-to-note mapping as the low E string.',
    ],
  },
  E4: {
    title: 'High E string (1st, thinnest)',
    openNote: 'E',
    landmarks: [
      { fret: 0,  note: 'E',  hint: 'Open string — same NOTE as low E, two octaves up' },
      { fret: 1,  note: 'F',  hint: 'E→F semitone' },
      { fret: 3,  note: 'G',  hint: '' },
      { fret: 5,  note: 'A',  hint: '' },
      { fret: 7,  note: 'B',  hint: '' },
      { fret: 8,  note: 'C',  hint: 'B→C semitone' },
      { fret: 10, note: 'D',  hint: '' },
      { fret: 12, note: 'E',  hint: 'Octave up' },
    ],
    mnemonic: 'Identical layout to the low E string — 0, 1, 3, 5, 7, 8, 10, 12.',
    tips: [
      'High E and Low E have the EXACT same fret-to-note mapping. Learn one, you know both.',
      'Useful for soloing: the dot positions on high E correspond to A, B, C, D, E at frets 5, 7, 8, 10, 12.',
    ],
  },
};
