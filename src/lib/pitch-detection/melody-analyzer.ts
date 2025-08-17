import { PitchDetector } from "./pitch-detector"

/**
 * Interface for a detected note with timing information
 */
export interface DetectedNote {
  note: string
  frequency: number
  startTime: number
  duration?: number
  velocity?: number // For MIDI export (0-127)
  cents?: number    // Cents deviation from perfect pitch
}

/**
 * Interface for melody analysis results
 */
export interface MelodyAnalysis {
  key: string           // Detected key (e.g., "C", "Am")
  scale: string         // Detected scale type ("major" or "minor")
  notes: DetectedNote[] // All detected notes in order
  confidence: number
}

/**
 * MelodyAnalyzer class for capturing and analyzing a melody
 */
export class MelodyAnalyzer {
  private pitchDetector: PitchDetector
  private isRecording = false
  private recordingStartTime = 0
  private detectedNotes: DetectedNote[] = []
  private currentNote: DetectedNote | null = null
  private minNoteDuration = 100 // Minimum note duration in ms
  private onAnalysisCallback: ((analysis: MelodyAnalysis) => void) | null = null
  private onNoteDetectedCallback: ((note: DetectedNote) => void) | null = null

  constructor() {
    this.pitchDetector = new PitchDetector()
  }

  /**
   * Initialize the melody analyzer
   */
  public async initialize(): Promise<void> {
    return this.pitchDetector.initialize()
  }

  /**
   * Start recording a melody
   */
  public startRecording(
    onNoteDetected?: (note: DetectedNote) => void,
    onAnalysis?: (analysis: MelodyAnalysis) => void,
  ): void {
    if (this.isRecording) {
      console.warn("Already recording")
      return
    }

    this.isRecording = true
    this.recordingStartTime = Date.now()
    this.detectedNotes = []
    this.currentNote = null
    this.onNoteDetectedCallback = onNoteDetected || null
    this.onAnalysisCallback = onAnalysis || null

    // Start the pitch detector
    this.pitchDetector.start(this.handlePitchDetected.bind(this), this.handleNoteChange.bind(this))
  }

  /**
   * Stop recording and analyze the melody
   */
  public stopRecording(): MelodyAnalysis {
    if (!this.isRecording) {
      console.warn("Not recording")
      return this.getEmptyAnalysis()
    }

    this.isRecording = false
    this.pitchDetector.stop()

    // Finalize the current note if there is one
    this.finalizeCurrentNote()

    // Analyze the melody
    const analysis = this.analyzeMelody()

    // Call the analysis callback
    if (this.onAnalysisCallback) {
      this.onAnalysisCallback(analysis)
    }

    return analysis
  }

  /**
   * Clean up resources
   */
  public destroy(): void {
    this.pitchDetector.destroy()
  }

  /**
   * Handle pitch detection events
   */
  private handlePitchDetected(frequency: number, note: string, cents: number): void {
    if (!this.isRecording) return;

    // Store the detected note with its frequency and pitch accuracy
    const currentTime = Date.now() - this.recordingStartTime;
    
    this.currentNote = {
      note,
      frequency,
      cents,
      startTime: currentTime,
      duration: 0,
      velocity: 64 // Default MIDI velocity
    };
    // We don't need to do anything here as we're using the note change event
  }

  /**
   * Handle note change events
   */
  private handleNoteChange(note: string): void {
    if (!this.isRecording) return

    const now = Date.now()
    const timeSinceStart = now - this.recordingStartTime

    // Finalize the current note if there is one
    this.finalizeCurrentNote()

    // Create a new current note
    this.currentNote = {
      note,
      frequency: this.noteToFrequency(note),
      startTime: timeSinceStart,
      velocity: 64, // Default MIDI velocity
    }

    // Notify about the new note
    if (this.onNoteDetectedCallback && this.currentNote) {
      this.onNoteDetectedCallback(this.currentNote)
    }
  }

  /**
   * Finalize the current note and add it to the detected notes array
   */
  private finalizeCurrentNote(): void {
    if (!this.currentNote) return

    const now = Date.now()
    const timeSinceStart = now - this.recordingStartTime
    const duration = timeSinceStart - this.currentNote.startTime

    // Only add notes that are longer than the minimum duration
    if (duration >= this.minNoteDuration) {
      this.currentNote.duration = duration
      this.detectedNotes.push(this.currentNote)
    }

    this.currentNote = null
  }

  /**
   * Analyze the recorded melody to determine key, scale, etc.
   */
  private analyzeMelody(): MelodyAnalysis {
    if (this.detectedNotes.length === 0) {
      return this.getEmptyAnalysis()
    }

    // Count occurrences of each note (ignoring octave)
    const noteCounts: Record<string, number> = {}
    for (const note of this.detectedNotes) {
      // Extract just the note name without octave (e.g., "C" from "C4")
      const noteName = note.note.replace(/\d+$/, "")
      noteCounts[noteName] = (noteCounts[noteName] || 0) + 1
    }

    // Find the most common notes
    const sortedNotes = Object.entries(noteCounts)
      .sort((a, b) => b[1] - a[1])
      .map((entry) => entry[0])

    // Simple key detection based on most common notes
    // This is a simplified approach - a real implementation would use more sophisticated music theory
    const possibleKeys = this.determinePossibleKeys(sortedNotes)

    return {
      key: possibleKeys.length > 0 ? possibleKeys[0] : "Unknown",
      scale: this.determineScale(sortedNotes),
      notes: this.detectedNotes,
      confidence: 0.7, // Placeholder - real implementation would calculate actual confidence
    }
  }

  /**
   * Determine possible keys based on detected notes
   * This is a simplified implementation - a real one would use more sophisticated music theory
   */
  private determinePossibleKeys(sortedNotes: string[]): string[] {
    if (sortedNotes.length === 0) return ["Unknown"]

    // Major key signatures and their notes
    const majorKeys: Record<string, string[]> = {
      C: ["C", "D", "E", "F", "G", "A", "B"],
      G: ["G", "A", "B", "C", "D", "E", "F#"],
      D: ["D", "E", "F#", "G", "A", "B", "C#"],
      A: ["A", "B", "C#", "D", "E", "F#", "G#"],
      E: ["E", "F#", "G#", "A", "B", "C#", "D#"],
      B: ["B", "C#", "D#", "E", "F#", "G#", "A#"],
      "F#": ["F#", "G#", "A#", "B", "C#", "D#", "E#"],
      "C#": ["C#", "D#", "E#", "F#", "G#", "A#", "B#"],
      F: ["F", "G", "A", "Bb", "C", "D", "E"],
      Bb: ["Bb", "C", "D", "Eb", "F", "G", "A"],
      Eb: ["Eb", "F", "G", "Ab", "Bb", "C", "D"],
      Ab: ["Ab", "Bb", "C", "Db", "Eb", "F", "G"],
      Db: ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"],
      Gb: ["Gb", "Ab", "Bb", "Cb", "Db", "Eb", "F"],
      Cb: ["Cb", "Db", "Eb", "Fb", "Gb", "Ab", "Bb"],
    }

    // Minor key signatures (relative minors of the major keys)
    const minorKeys: Record<string, string[]> = {
      Am: ["A", "B", "C", "D", "E", "F", "G"],
      Em: ["E", "F#", "G", "A", "B", "C", "D"],
      Bm: ["B", "C#", "D", "E", "F#", "G", "A"],
      "F#m": ["F#", "G#", "A", "B", "C#", "D", "E"],
      "C#m": ["C#", "D#", "E", "F#", "G#", "A", "B"],
      "G#m": ["G#", "A#", "B", "C#", "D#", "E", "F#"],
      "D#m": ["D#", "E#", "F#", "G#", "A#", "B", "C#"],
      "A#m": ["A#", "B#", "C#", "D#", "E#", "F#", "G#"],
      Dm: ["D", "E", "F", "G", "A", "Bb", "C"],
      Gm: ["G", "A", "Bb", "C", "D", "Eb", "F"],
      Cm: ["C", "D", "Eb", "F", "G", "Ab", "Bb"],
      Fm: ["F", "G", "Ab", "Bb", "C", "Db", "Eb"],
      Bbm: ["Bb", "C", "Db", "Eb", "F", "Gb", "Ab"],
      Ebm: ["Eb", "F", "Gb", "Ab", "Bb", "Cb", "Db"],
      Abm: ["Ab", "Bb", "Cb", "Db", "Eb", "Fb", "Gb"],
    }

    // Combine all keys
    const allKeys = { ...majorKeys, ...minorKeys }

    // Score each key based on how many of the detected notes it contains
    const keyScores: Record<string, number> = {}

    for (const [key, keyNotes] of Object.entries(allKeys)) {
      let score = 0

      // Give more weight to the most common notes
      for (let i = 0; i < sortedNotes.length; i++) {
        const note = sortedNotes[i]
        const weight = sortedNotes.length - i // More common notes get higher weight

        if (keyNotes.includes(note)) {
          score += weight
        }
      }

      keyScores[key] = score
    }

    // Sort keys by score
    const rankedKeys = Object.entries(keyScores)
      .sort((a, b) => b[1] - a[1])
      .map((entry) => entry[0])

    return rankedKeys
  }

  /**
   * Determine the scale based on detected notes
   * This is a simplified implementation
   */
  private determineScale(sortedNotes: string[]): string {
    // Count occurrences of each note
    const noteCount = new Map<string, number>();
    sortedNotes.forEach(note => {
      const baseNote = note.replace(/\d+$/, ''); // Remove octave number
      noteCount.set(baseNote, (noteCount.get(baseNote) || 0) + 1);
    });

    // Major scale intervals (in semitones)
    const majorScale = [0, 2, 4, 5, 7, 9, 11];
    // Natural minor scale intervals
    const minorScale = [0, 2, 3, 5, 7, 8, 10];

    let majorMatches = 0;
    let minorMatches = 0;

    // Compare note distribution against major and minor scales
    noteCount.forEach((count, note) => {
      const noteIndex = this.getNoteIndex(note);
      if (majorScale.includes(noteIndex)) majorMatches += count;
      if (minorScale.includes(noteIndex)) minorMatches += count;
    });

    return majorMatches > minorMatches ? "major" : "minor";
  }

  private getNoteIndex(note: string): number {
    const noteMap: { [key: string]: number } = {
      'C': 0, 'C#': 1, 'Db': 1,
      'D': 2, 'D#': 3, 'Eb': 3,
      'E': 4,
      'F': 5, 'F#': 6, 'Gb': 6,
      'G': 7, 'G#': 8, 'Ab': 8,
      'A': 9, 'A#': 10, 'Bb': 10,
      'B': 11
    };
    return noteMap[note] || 0;
  }

  /**
   * Convert a note name to its frequency
   */
  private noteToFrequency(note: string): number {
    // Extract note name and octave
    const match = note.match(/^([A-G][#b]?)(\d+)$/)
    if (!match) return 0

    const noteName = match[1]
    const octave = Number.parseInt(match[2])

    // Note names to semitones above C0
    const noteToSemitone: Record<string, number> = {
      C: 0,
      "C#": 1,
      Db: 1,
      D: 2,
      "D#": 3,
      Eb: 3,
      E: 4,
      F: 5,
      "F#": 6,
      Gb: 6,
      G: 7,
      "G#": 8,
      Ab: 8,
      A: 9,
      "A#": 10,
      Bb: 10,
      B: 11,
    }

    // Calculate semitones from A4 (440Hz)
    const A4 = 440
    const A4Octave = 4
    const A4Semitone = 9
    const semitoneFromA4 = (octave - A4Octave) * 12 + (noteToSemitone[noteName] - A4Semitone)

    // Calculate frequency using equal temperament formula
    return A4 * Math.pow(2, semitoneFromA4 / 12)
  }

  /**
   * Get an empty analysis result
   */
  private getEmptyAnalysis(): MelodyAnalysis {
    return {
      key: "Unknown",
      scale: "Unknown",
      notes: [],
      confidence: 0,
    }
  }
}
