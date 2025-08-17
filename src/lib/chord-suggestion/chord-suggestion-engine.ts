import type { DetectedNote, MelodyAnalysis } from "../pitch-detection/melody-analyzer"
import * as MusicTheory from "./music-theory"

/**
 * Interface for a chord suggestion
 */
export interface ChordSuggestion {
  symbol: string // Chord symbol (e.g., "Cmaj7", "Dm", "G7")
  root: string // Root note of the chord
  chordType: (typeof MusicTheory.CHORD_TYPES)[keyof typeof MusicTheory.CHORD_TYPES] // Type of chord
  notes: string[] // Notes in the chord
  duration: number // Duration in milliseconds
  startTime: number // Start time in milliseconds
  weight: number // Weight/score for this chord (higher is better)
}

/**
 * Interface for a chord progression suggestion
 */
export interface ChordProgressionSuggestion {
  id: string // Unique identifier
  name: string // Name of the progression (e.g., "I-IV-V")
  key: string // Key of the progression
  scale: string // Scale type (e.g., "major", "minor")
  chords: ChordSuggestion[] // Chords in the progression
  score: number // Overall score for this progression (higher is better)
}

/**
 * Interface for chord suggestion options
 */
export interface ChordSuggestionOptions {
  maxProgressions?: number // Maximum number of progressions to suggest
  minChordDuration?: number // Minimum duration for a chord in milliseconds
  preferredProgressions?: string[][] // Preferred chord progressions as Roman numerals
  extendedChords?: boolean // Whether to use extended chords (7ths, 9ths, etc.)
  jazziness?: number // 0-1 scale of how "jazzy" the chords should be
}

/**
 * ChordSuggestionEngine class for suggesting chord progressions based on a melody
 */
export class ChordSuggestionEngine {
  private options: Required<ChordSuggestionOptions>

  constructor(options: ChordSuggestionOptions = {}) {
    // Set default options
    this.options = {
      maxProgressions: 8,         // Increased from 5 to 8
      minChordDuration: 800,      // Decreased from 1000ms to 800ms
      preferredProgressions: [],
      extendedChords: true,       // Changed default to true
      jazziness: 0.3,            // Added some default jazziness
      ...options,
    }
  }

  /**
   * Suggest chord progressions for a melody
   */
  public suggestChordProgressions(melody: DetectedNote[], analysis: MelodyAnalysis): ChordProgressionSuggestion[] {
    if (melody.length === 0 || analysis.key === "Unknown") {
      return []
    }

    // Determine if we're in a major or minor key
    const isMinor = analysis.key.includes("m")
    const keyRoot = isMinor ? analysis.key.replace("m", "") : analysis.key
    const scaleType = isMinor ? MusicTheory.SCALE_TYPES.NATURAL_MINOR : MusicTheory.SCALE_TYPES.MAJOR

    // Build the scale for the detected key
    const scale = MusicTheory.buildScale(keyRoot, scaleType)

    // Segment the melody into logical phrases for chord changes
    const segments = this.segmentMelody(melody)

    // Generate multiple chord progression options
    const progressions = this.generateProgressions(segments, keyRoot, scaleType, scale)

    // Sort progressions by score (descending)
    progressions.sort((a, b) => b.score - a.score)

    // Return the top N progressions
    return progressions.slice(0, this.options.maxProgressions)
  }

  /**
   * Segment the melody into logical phrases for chord changes
   */
  private segmentMelody(melody: DetectedNote[]): DetectedNote[][] {
    if (melody.length === 0) return []

    const segments: DetectedNote[][] = []
    let currentSegment: DetectedNote[] = [melody[0]]
    let currentSegmentDuration = melody[0].duration || 0

    // Group notes into segments based on duration and musical phrases
    for (let i = 1; i < melody.length; i++) {
      const note = melody[i]
      currentSegment.push(note)
      currentSegmentDuration += note.duration || 0

      // Create a new segment if:
      // 1. Current segment is long enough for a chord change
      // 2. We detect a phrase boundary (e.g., long note, rest, or significant pitch change)
      const isLongEnough = currentSegmentDuration >= this.options.minChordDuration
      const isPhraseBoundary = this.isPhraseBoundary(melody, i)

      if (isLongEnough && isPhraseBoundary) {
        segments.push([...currentSegment])
        currentSegment = []
        currentSegmentDuration = 0
      }
    }

    // Add the last segment if it's not empty
    if (currentSegment.length > 0) {
      segments.push(currentSegment)
    }

    // If we have too few segments, try to split them further
    if (segments.length < 2 && melody.length > 4) {
      return this.forceSegmentMelody(melody)
    }

    return segments
  }

  /**
   * Force segment a melody into roughly equal parts
   */
  private forceSegmentMelody(melody: DetectedNote[]): DetectedNote[][] {
    const segments: DetectedNote[][] = []
    const totalNotes = melody.length

    // Determine how many segments to create (aim for 4-8 notes per segment)
    const targetSegments = Math.max(2, Math.ceil(totalNotes / 6))
    const notesPerSegment = Math.ceil(totalNotes / targetSegments)

    for (let i = 0; i < totalNotes; i += notesPerSegment) {
      const end = Math.min(i + notesPerSegment, totalNotes)
      segments.push(melody.slice(i, end))
    }

    return segments
  }

  /**
   * Determine if a position in the melody is a phrase boundary
   */
  private isPhraseBoundary(melody: DetectedNote[], position: number): boolean {
    if (position <= 0 || position >= melody.length) return false

    const currentNote = melody[position]
    const prevNote = melody[position - 1]

    // Check for a long note (potential phrase end)
    const isLongNote = (prevNote.duration || 0) > 500 // 500ms threshold

    // Check for a significant pitch change
    const currentNoteIndex = MusicTheory.getNoteIndex(currentNote.note)
    const prevNoteIndex = MusicTheory.getNoteIndex(prevNote.note)
    const pitchChange = Math.abs(currentNoteIndex - prevNoteIndex)
    const isSignificantPitchChange = pitchChange > 4 // More than a major third

    // Check for a rest (gap between notes)
    const timeGap = currentNote.startTime - (prevNote.startTime + (prevNote.duration || 0))
    const isRest = timeGap > 300 // 300ms threshold

    return isLongNote || isSignificantPitchChange || isRest
  }

  /**
   * Generate multiple chord progression options for the melody segments
   */
  private generateProgressions(
    segments: DetectedNote[][],
    key: string,
    scaleType: (typeof MusicTheory.SCALE_TYPES)[keyof typeof MusicTheory.SCALE_TYPES],
    scale: string[],
  ): ChordProgressionSuggestion[] {
    const progressions: ChordProgressionSuggestion[] = []

    // If we have no segments, return empty array
    if (segments.length === 0) return progressions

    // Define more varied progression patterns
    const standardProgressions = {
      MAJOR: [
        { name: "Basic I-IV-V", numerals: ["I", "IV", "V"] },
        { name: "Pop I-V-vi-IV", numerals: ["I", "V", "vi", "IV"] },
        { name: "Classic I-vi-IV-V", numerals: ["I", "vi", "IV", "V"] },
        { name: "Extended I-V-vi-iii-IV", numerals: ["I", "V", "vi", "iii", "IV"] },
        { name: "Jazz ii-V-I", numerals: ["ii", "V", "I"] },
        { name: "Full Circle", numerals: ["I", "IV", "vii°", "iii", "vi", "ii", "V"] },
        { name: "Emotional vi-IV-I-V", numerals: ["vi", "IV", "I", "V"] }
      ],
      MINOR: [
        { name: "Natural Minor i-iv-v", numerals: ["i", "iv", "v"] },
        { name: "Harmonic i-iv-V", numerals: ["i", "iv", "V"] },
        { name: "Epic i-VI-III-VII", numerals: ["i", "VI", "III", "VII"] },
        { name: "Dark i-VI-VII-i", numerals: ["i", "VI", "VII", "i"] },
        { name: "Jazz Minor ii°-V-i", numerals: ["ii°", "V", "i"] },
        { name: "Dramatic i-iv-VI-V", numerals: ["i", "iv", "VI", "V"] },
        { name: "Extended i-VII-VI-v-iv", numerals: ["i", "VII", "VI", "v", "iv"] }
      ]
    }

    // Get common progressions based on the scale type
    const commonProgressions =
      scaleType === MusicTheory.SCALE_TYPES.MAJOR
        ? standardProgressions.MAJOR
        : standardProgressions.MINOR

    // Add user-preferred progressions if specified
    const allProgressions = [...commonProgressions]
    if (this.options.preferredProgressions.length > 0) {
      this.options.preferredProgressions.forEach((progression, index) => {
        allProgressions.push({
          name: `Custom ${index + 1}`,
          numerals: progression,
        })
      })
    }

    // Generate a progression for each common pattern
    for (const progression of allProgressions) {
      // Skip if progression has more chords than segments
      if (progression.numerals.length > segments.length) continue

      // Convert Roman numerals to actual chords
      const chordProgression = MusicTheory.progressionToChords(progression.numerals, key, scaleType)

      // Adapt the progression to fit our segments
      const adaptedChords = this.adaptProgressionToSegments(chordProgression, segments, scale)

      // Score the progression based on how well it fits the melody
      const score = this.scoreProgression(adaptedChords, segments, scale)

      // Create the chord progression suggestion
      progressions.push({
        id: `${key}-${progression.name}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: progression.name,
        key,
        scale: scaleType.name,
        chords: adaptedChords,
        score,
      })
    }

    // If we have the jazziness option enabled, add some jazz-influenced progressions
    if (this.options.jazziness > 0) {
      const jazzProgressions = this.generateJazzProgressions(segments, key, scaleType, scale)
      progressions.push(...jazzProgressions)
    }

    return progressions
  }

  /**
   * Adapt a chord progression to fit the melody segments
   */
  private adaptProgressionToSegments(
    chordProgression: ReturnType<typeof MusicTheory.progressionToChords>,
    segments: DetectedNote[][],
    scale: string[],
  ): ChordSuggestion[] {
    const result: ChordSuggestion[] = []

    // If we have more segments than chords, repeat the progression
    const repeatedProgression: typeof chordProgression = []
    while (repeatedProgression.length < segments.length) {
      repeatedProgression.push(...chordProgression)
    }

    // Trim to match segment count
    const trimmedProgression = repeatedProgression.slice(0, segments.length)

    // Create a chord suggestion for each segment
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i]
      const chord = trimmedProgression[i]

      // Calculate segment duration and start time
      const startTime = segment[0].startTime
      const endTime = segment[segment.length - 1].startTime + (segment[segment.length - 1].duration || 0)
      const duration = endTime - startTime

      // Build the chord notes
      const chordNotes = MusicTheory.buildChord(chord.root, chord.chordType)

      // Calculate a weight based on how well the chord fits the segment
      const weight = this.calculateChordWeight(chord, segment, scale)

      // Create the chord suggestion
      result.push({
        symbol: chord.symbol,
        root: chord.root,
        chordType: chord.chordType,
        notes: chordNotes,
        duration,
        startTime,
        weight,
      })
    }

    return result
  }

  /**
   * Calculate a weight for how well a chord fits a segment of notes
   */
  private calculateChordWeight(
    chord: ReturnType<typeof MusicTheory.progressionToChords>[number],
    segment: DetectedNote[],
    scale: string[],
  ): number {
    let weight = 0
    const chordNotes = MusicTheory.buildChord(chord.root, chord.chordType)

    // Analyze each note in the segment
    for (const note of segment) {
      const normalizedNote = MusicTheory.normalizeNoteName(note.note)

      // Higher weight if the note is in the chord
      if (MusicTheory.isNoteInChord(normalizedNote, chordNotes)) {
        weight += 2
      }
      // Medium weight if the note is in the scale
      else if (MusicTheory.isNoteInScale(normalizedNote, scale)) {
        weight += 1
      }
      // Lower weight for non-scale tones
      else {
        weight += 0.2
      }

      // Extra weight for notes on strong beats or with longer durations
      if ((note.duration || 0) > 300) {
        weight += 0.5
      }
    }

    // Normalize by number of notes
    return weight / segment.length
  }

  /**
   * Score a complete chord progression based on how well it fits the melody
   */
  private scoreProgression(chords: ChordSuggestion[], _segments: DetectedNote[][], scale: string[]): number {
    // Start with the sum of individual chord weights
    let score = chords.reduce((sum, chord) => sum + chord.weight, 0)

    // Analyze chord-to-chord transitions
    for (let i = 1; i < chords.length; i++) {
      const prevChord = chords[i - 1]
      const currentChord = chords[i]

      // Reward common chord progressions
      const interval = MusicTheory.getInterval(prevChord.root, currentChord.root)
      
      // Perfect fifth (V-I or similar)
      if (interval === 7) score += 0.5
      
      // Perfect fourth (IV-I or similar)
      else if (interval === 5) score += 0.3
      
      // Major/minor third relationships
      else if (interval === 4 || interval === 3) score += 0.2
      
      // Major/minor sixth relationships
      else if (interval === 8 || interval === 9) score += 0.2
      
      // Stepwise motion
      else if (interval === 1 || interval === 2) score += 0.1
      
      // Penalize unusual transitions slightly
      else if (interval === 6) score -= 0.2 // Tritone
      
      // Bonus for common cadential patterns
      if (i === chords.length - 1) {
        // V-I or v-i cadence
        if (interval === 7) score += 1.0
        // IV-I or iv-i cadence
        else if (interval === 5) score += 0.8
      }
    }

    // Reward if first and last chords make sense (e.g., I-IV-V-I)
    if (chords.length > 1) {
      const lastChord = chords[chords.length - 1]

      // Reward if progression ends on I or vi
      if (MusicTheory.getScaleDegree(lastChord.root, scale) === 1) {
        score += 0.5
      } else if (MusicTheory.getScaleDegree(lastChord.root, scale) === 6) {
        score += 0.3
      }
    }

    // Normalize by number of chords
    return score / chords.length
  }

  /**
   * Generate jazz-influenced chord progressions
   */
  private generateJazzProgressions(
    segments: DetectedNote[][],
    key: string,
    scaleType: (typeof MusicTheory.SCALE_TYPES)[keyof typeof MusicTheory.SCALE_TYPES],
    scale: string[],
  ): ChordProgressionSuggestion[] {
    const jazzProgressions: ChordProgressionSuggestion[] = []

    // Define some jazz-influenced progressions
    const jazzPatterns = [
      {
        name: "Classic ii-V-I",
        numerals: ["ii", "V", "I"],
        chordTypes: [
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
          MusicTheory.CHORD_TYPES.MAJOR_SEVENTH,
        ],
      },
      {
        name: "Extended ii-V-I",
        numerals: ["ii", "V", "I", "vi"],
        chordTypes: [
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
          MusicTheory.CHORD_TYPES.MAJOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
        ],
      },
      {
        name: "Modal Jazz",
        numerals: ["iii", "vi", "ii", "V"],
        chordTypes: [
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
        ],
      },
      {
        name: "Autumn Leaves",
        numerals: ["ii", "V", "I", "IV", "vii"],
        chordTypes: [
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
          MusicTheory.CHORD_TYPES.MAJOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MAJOR_SEVENTH,
          MusicTheory.CHORD_TYPES.HALF_DIMINISHED,
        ],
      },
      {
        name: "Bossa Nova",
        numerals: ["I", "vi", "ii", "V", "iii", "VI"],
        chordTypes: [
          MusicTheory.CHORD_TYPES.MAJOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
          MusicTheory.CHORD_TYPES.MINOR_SEVENTH,
          MusicTheory.CHORD_TYPES.DOMINANT_SEVENTH,
        ],
      },
    ]

    // Process each jazz pattern
    for (const pattern of jazzPatterns) {
      // Skip if pattern has more chords than segments
      if (pattern.numerals.length > segments.length) continue

      // Convert Roman numerals to chord roots
      const chords: ChordSuggestion[] = []

      for (let i = 0; i < pattern.numerals.length; i++) {
        const numeral = pattern.numerals[i]
        const scaleDegree = MusicTheory.romanNumeralToScaleDegree(numeral)
        const { root } = MusicTheory.getDiatonicChord(scaleDegree, key, scaleType)
        const chordType = pattern.chordTypes[i]

        // Calculate segment info
        const segment = segments[i]
        const startTime = segment[0].startTime
        const endTime = segment[segment.length - 1].startTime + (segment[segment.length - 1].duration || 0)
        const duration = endTime - startTime

        // Build chord notes
        const chordNotes = MusicTheory.buildChord(root, chordType)

        // Calculate weight
        const weight = this.calculateChordWeight({ root, chordType, symbol: "" }, segment, scale)

        chords.push({
          symbol: MusicTheory.getChordSymbol(root, chordType),
          root,
          chordType,
          notes: chordNotes,
          duration,
          startTime,
          weight,
        })
      }

      // Score the progression
      const score = this.scoreProgression(chords, segments, scale) * (1 + this.options.jazziness * 0.3)

      // Create the chord progression suggestion
      jazzProgressions.push({
        id: `${key}-${pattern.name}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: pattern.name,
        key,
        scale: scaleType.name,
        chords,
        score,
      })
    }

    return jazzProgressions
  }
}
