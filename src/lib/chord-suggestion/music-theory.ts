/**
 * Music theory constants and utilities for chord suggestion
 */

// Note names (without accidentals)
export const NOTE_NAMES = ["C", "D", "E", "F", "G", "A", "B"]

// Note names with accidentals
export const CHROMATIC_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

// Alternative representation with flats
export const CHROMATIC_NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

// Intervals in semitones
export const INTERVALS = {
  UNISON: 0,
  MINOR_SECOND: 1,
  MAJOR_SECOND: 2,
  MINOR_THIRD: 3,
  MAJOR_THIRD: 4,
  PERFECT_FOURTH: 5,
  TRITONE: 6,
  PERFECT_FIFTH: 7,
  MINOR_SIXTH: 8,
  MAJOR_SIXTH: 9,
  MINOR_SEVENTH: 10,
  MAJOR_SEVENTH: 11,
  OCTAVE: 12,
}

// Chord types with their interval structures (in semitones from the root)
export const CHORD_TYPES = {
  MAJOR: {
    name: "major",
    symbol: "",
    intervals: [0, 4, 7],
  },
  MINOR: {
    name: "minor",
    symbol: "m",
    intervals: [0, 3, 7],
  },
  DIMINISHED: {
    name: "diminished",
    symbol: "dim",
    intervals: [0, 3, 6],
  },
  AUGMENTED: {
    name: "augmented",
    symbol: "aug",
    intervals: [0, 4, 8],
  },
  MAJOR_SEVENTH: {
    name: "major seventh",
    symbol: "maj7",
    intervals: [0, 4, 7, 11],
  },
  DOMINANT_SEVENTH: {
    name: "dominant seventh",
    symbol: "7",
    intervals: [0, 4, 7, 10],
  },
  MINOR_SEVENTH: {
    name: "minor seventh",
    symbol: "m7",
    intervals: [0, 3, 7, 10],
  },
  HALF_DIMINISHED: {
    name: "half-diminished",
    symbol: "m7b5",
    intervals: [0, 3, 6, 10],
  },
  DIMINISHED_SEVENTH: {
    name: "diminished seventh",
    symbol: "dim7",
    intervals: [0, 3, 6, 9],
  },
  SUSPENDED_FOURTH: {
    name: "suspended fourth",
    symbol: "sus4",
    intervals: [0, 5, 7],
  },
  SUSPENDED_SECOND: {
    name: "suspended second",
    symbol: "sus2",
    intervals: [0, 2, 7],
  },
  ADDED_NINTH: {
    name: "added ninth",
    symbol: "add9",
    intervals: [0, 4, 7, 14], // 14 is equivalent to 2 (9th) in the next octave
  },
}

// Scale types with their interval structures (in semitones from the root)
export const SCALE_TYPES = {
  MAJOR: {
    name: "major",
    intervals: [0, 2, 4, 5, 7, 9, 11],
  },
  NATURAL_MINOR: {
    name: "natural minor",
    intervals: [0, 2, 3, 5, 7, 8, 10],
  },
  HARMONIC_MINOR: {
    name: "harmonic minor",
    intervals: [0, 2, 3, 5, 7, 8, 11],
  },
  MELODIC_MINOR: {
    name: "melodic minor",
    intervals: [0, 2, 3, 5, 7, 9, 11],
  },
  DORIAN: {
    name: "dorian",
    intervals: [0, 2, 3, 5, 7, 9, 10],
  },
  PHRYGIAN: {
    name: "phrygian",
    intervals: [0, 1, 3, 5, 7, 8, 10],
  },
  LYDIAN: {
    name: "lydian",
    intervals: [0, 2, 4, 6, 7, 9, 11],
  },
  MIXOLYDIAN: {
    name: "mixolydian",
    intervals: [0, 2, 4, 5, 7, 9, 10],
  },
  LOCRIAN: {
    name: "locrian",
    intervals: [0, 1, 3, 5, 6, 8, 10],
  },
}

// Common chord progressions by scale degree (using Roman numerals)
export const COMMON_PROGRESSIONS = {
  MAJOR: [
    { name: "I-IV-V", numerals: ["I", "IV", "V"] },
    { name: "I-V-vi-IV", numerals: ["I", "V", "vi", "IV"] },
    { name: "I-vi-IV-V", numerals: ["I", "vi", "IV", "V"] },
    { name: "ii-V-I", numerals: ["ii", "V", "I"] },
    { name: "I-IV-I-V", numerals: ["I", "IV", "I", "V"] },
    { name: "vi-IV-I-V", numerals: ["vi", "IV", "I", "V"] },
    { name: "I-V-vi-iii-IV-I-IV-V", numerals: ["I", "V", "vi", "iii", "IV", "I", "IV", "V"] },
  ],
  MINOR: [
    { name: "i-iv-V", numerals: ["i", "iv", "V"] },
    { name: "i-VI-III-VII", numerals: ["i", "VI", "III", "VII"] },
    { name: "i-iv-v", numerals: ["i", "iv", "v"] },
    { name: "i-VII-VI-V", numerals: ["i", "VII", "VI", "V"] },
    { name: "i-VI-VII-i", numerals: ["i", "VI", "VII", "i"] },
    { name: "ii°-V-i", numerals: ["ii°", "V", "i"] },
  ],
}

// Chord functions by scale degree
export const CHORD_FUNCTIONS = {
  MAJOR: {
    I: { function: "tonic", chordType: CHORD_TYPES.MAJOR },
    ii: { function: "subdominant", chordType: CHORD_TYPES.MINOR },
    iii: { function: "tonic", chordType: CHORD_TYPES.MINOR },
    IV: { function: "subdominant", chordType: CHORD_TYPES.MAJOR },
    V: { function: "dominant", chordType: CHORD_TYPES.MAJOR },
    vi: { function: "tonic", chordType: CHORD_TYPES.MINOR },
    vii: { function: "dominant", chordType: CHORD_TYPES.DIMINISHED },
  },
  MINOR: {
    i: { function: "tonic", chordType: CHORD_TYPES.MINOR },
    ii: { function: "subdominant", chordType: CHORD_TYPES.DIMINISHED },
    III: { function: "tonic", chordType: CHORD_TYPES.MAJOR },
    iv: { function: "subdominant", chordType: CHORD_TYPES.MINOR },
    v: { function: "dominant", chordType: CHORD_TYPES.MINOR },
    V: { function: "dominant", chordType: CHORD_TYPES.MAJOR }, // Harmonic minor
    VI: { function: "tonic", chordType: CHORD_TYPES.MAJOR },
    VII: { function: "dominant", chordType: CHORD_TYPES.MAJOR },
    vii: { function: "dominant", chordType: CHORD_TYPES.DIMINISHED },
  },
}

/**
 * Normalizes a note name to a standard format
 */
export function normalizeNoteName(note: string): string {
  // Remove octave number if present
  const noteName = note.replace(/\d+$/, "")
  return noteName
}

/**
 * Gets the index of a note in the chromatic scale
 */
export function getNoteIndex(note: string): number {
  const normalizedNote = normalizeNoteName(note)
  const index = CHROMATIC_NOTES.indexOf(normalizedNote)
  if (index !== -1) return index

  // Try with flat notation
  return CHROMATIC_NOTES_FLAT.indexOf(normalizedNote)
}

/**
 * Transposes a note by a given number of semitones
 */
export function transposeNote(note: string, semitones: number): string {
  const normalizedNote = normalizeNoteName(note)
  const index = getNoteIndex(normalizedNote)
  if (index === -1) return note // Return original if not found

  // Calculate new index with wrapping
  const newIndex = (index + semitones + 12) % 12
  return CHROMATIC_NOTES[newIndex]
}

/**
 * Gets the interval between two notes in semitones
 */
export function getInterval(noteA: string, noteB: string): number {
  const indexA = getNoteIndex(normalizeNoteName(noteA))
  const indexB = getNoteIndex(normalizeNoteName(noteB))
  if (indexA === -1 || indexB === -1) return -1

  return (indexB - indexA + 12) % 12
}

/**
 * Builds a scale from a root note and scale type
 */
export function buildScale(root: string, scaleType = SCALE_TYPES.MAJOR): string[] {
  const rootIndex = getNoteIndex(root)
  if (rootIndex === -1) return []

  return scaleType.intervals.map((interval) => {
    const noteIndex = (rootIndex + interval) % 12
    return CHROMATIC_NOTES[noteIndex]
  })
}

/**
 * Builds a chord from a root note and chord type
 */
export function buildChord(root: string, chordType = CHORD_TYPES.MAJOR): string[] {
  const rootIndex = getNoteIndex(root)
  if (rootIndex === -1) return []

  return chordType.intervals.map((interval) => {
    const noteIndex = (rootIndex + interval) % 12
    return CHROMATIC_NOTES[noteIndex]
  })
}

/**
 * Gets the chord symbol (e.g., "Cmaj7", "Dm", "G7")
 */
export function getChordSymbol(root: string, chordType = CHORD_TYPES.MAJOR): string {
  return `${root}${chordType.symbol}`
}

/**
 * Determines if a note is in a chord
 */
export function isNoteInChord(note: string, chord: string[]): boolean {
  const normalizedNote = normalizeNoteName(note)
  return chord.some((chordNote) => normalizeNoteName(chordNote) === normalizedNote)
}

/**
 * Determines if a note is in a scale
 */
export function isNoteInScale(note: string, scale: string[]): boolean {
  const normalizedNote = normalizeNoteName(note)
  return scale.some((scaleNote) => normalizeNoteName(scaleNote) === normalizedNote)
}

/**
 * Gets the scale degree (1-7) of a note in a scale
 */
export function getScaleDegree(note: string, scale: string[]): number {
  const normalizedNote = normalizeNoteName(note)
  const index = scale.findIndex((scaleNote) => normalizeNoteName(scaleNote) === normalizedNote)
  return index === -1 ? -1 : index + 1
}

/**
 * Gets the diatonic chord for a scale degree
 */
export function getDiatonicChord(
  scaleDegree: number,
  key: string,
  scaleType = SCALE_TYPES.MAJOR,
): { root: string; chordType: (typeof CHORD_TYPES)[keyof typeof CHORD_TYPES] } {
  if (scaleDegree < 1 || scaleDegree > 7) return { root: "", chordType: CHORD_TYPES.MAJOR }

  const scale = buildScale(key, scaleType)
  const root = scale[scaleDegree - 1]

  // Determine chord type based on scale degree and scale type
  let chordType = CHORD_TYPES.MAJOR
  if (scaleType === SCALE_TYPES.MAJOR) {
    // Major scale chord types: I, ii, iii, IV, V, vi, vii°
    if (scaleDegree === 1 || scaleDegree === 4 || scaleDegree === 5) {
      chordType = CHORD_TYPES.MAJOR
    } else if (scaleDegree === 2 || scaleDegree === 3 || scaleDegree === 6) {
      chordType = CHORD_TYPES.MINOR
    } else if (scaleDegree === 7) {
      chordType = CHORD_TYPES.DIMINISHED
    }
  } else if (scaleType === SCALE_TYPES.NATURAL_MINOR) {
    // Natural minor scale chord types: i, ii°, III, iv, v, VI, VII
    if (scaleDegree === 1 || scaleDegree === 4 || scaleDegree === 5) {
      chordType = CHORD_TYPES.MINOR
    } else if (scaleDegree === 3 || scaleDegree === 6 || scaleDegree === 7) {
      chordType = CHORD_TYPES.MAJOR
    } else if (scaleDegree === 2) {
      chordType = CHORD_TYPES.DIMINISHED
    }
  }

  return { root, chordType }
}

/**
 * Converts a Roman numeral to a scale degree
 */
export function romanNumeralToScaleDegree(romanNumeral: string): number {
  const upperRoman = ["I", "II", "III", "IV", "V", "VI", "VII"]
  const lowerRoman = ["i", "ii", "iii", "iv", "v", "vi", "vii"]

  // Remove any additional symbols (like ° for diminished)
  const cleanRoman = romanNumeral.replace(/[^IVivx]/g, "")

  // Check if it's uppercase (major) or lowercase (minor)
  const isUpperCase = cleanRoman === cleanRoman.toUpperCase()
  const romanArray = isUpperCase ? upperRoman : lowerRoman

  // Find the matching Roman numeral
  for (let i = 0; i < romanArray.length; i++) {
    if (cleanRoman.toUpperCase() === romanArray[i].toUpperCase()) {
      return i + 1
    }
  }

  return -1
}

/**
 * Converts a progression of Roman numerals to chord symbols in a given key
 */
export function progressionToChords(
  progression: string[],
  key: string,
  scaleType = SCALE_TYPES.MAJOR,
): { symbol: string; root: string; chordType: (typeof CHORD_TYPES)[keyof typeof CHORD_TYPES] }[] {
  return progression.map((numeral) => {
    const scaleDegree = romanNumeralToScaleDegree(numeral)
    const { root, chordType } = getDiatonicChord(scaleDegree, key, scaleType)
    return {
      symbol: getChordSymbol(root, chordType),
      root,
      chordType,
    }
  })
}
