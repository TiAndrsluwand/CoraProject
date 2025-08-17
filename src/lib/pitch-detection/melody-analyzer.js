// Note weights for key detection
const NOTE_WEIGHTS = {
  STRONG_BEAT: 2,    // Notes on strong beats
  LONG_NOTE: 1.5,    // Long duration notes
  PHRASE_END: 1.8,   // Notes at phrase endings
  DEFAULT: 1.0       // All other notes
};

// Major scale pattern (in semitones from root)
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10];

// Map of note names to their numeric values
const NOTE_TO_NUMBER = {
  'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
  'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
  'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
};

const NUMBER_TO_NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Helper function to get note without octave
const getNoteWithoutOctave = (note) => {
  return note.replace(/[0-9]/g, '');
};

// Helper function to get note value (0-11)
const getNoteValue = (note) => {
  const v = NOTE_TO_NUMBER[getNoteWithoutOctave(note)];
  return typeof v === 'number' ? v : null;
};

// Helper function to calculate interval between notes
const getInterval = (note1, note2) => {
  const value1 = getNoteValue(note1);
  const value2 = getNoteValue(note2);
  if (value1 === null || value2 === null) return null;
  return (value2 - value1 + 12) % 12;
};

// Helper function to detect if a sequence matches a scale pattern
const matchesScale = (intervals, scalePattern) => {
  if (!intervals || intervals.length === 0) return 0;
  let matches = 0;
  intervals.forEach(interval => {
    if (interval !== null && scalePattern.includes(interval)) matches++;
  });
  return matches / intervals.length;
};

export const analyzeMelody = (notes) => {
  if (!notes || notes.length === 0) {
    return {
      key: "Unknown",
      scale: "Unknown",
      tempo: 0,
      noteDistribution: {},
    };
  }

  // Count note occurrences with weights
  const noteWeights = {};
  const intervals = [];
  let previousNote = null;
  let totalDuration = 0;

  notes.forEach((note, index) => {
    const noteName = getNoteWithoutOctave(note.note);
    const duration = note.duration || 0;
    totalDuration += duration;

    // Calculate note weight based on various factors
    let weight = NOTE_WEIGHTS.DEFAULT;

    // Long notes get higher weight
    if (duration > 500) { // More than 500ms
      weight *= NOTE_WEIGHTS.LONG_NOTE;
    }

    // Notes at phrase boundaries get higher weight
    if (index === 0 || index === notes.length - 1 || duration > 1000) {
      weight *= NOTE_WEIGHTS.PHRASE_END;
    }

    // Update note weights
    noteWeights[noteName] = (noteWeights[noteName] || 0) + weight;

    // Calculate intervals between consecutive notes
    if (previousNote) {
      intervals.push(getInterval(previousNote.note, note.note));
    }
    previousNote = note;
  });

  // Find the most likely key
  let maxWeight = 0;
  let likelyKey = "Unknown";
  let likelyScale = "major";

  // Test each possible tonic using canonical note names to avoid duplicates
  for (const tonic of NUMBER_TO_NOTE) {
    let majorWeight = 0;
    let minorWeight = 0;

    Object.entries(noteWeights).forEach(([testNote, weight]) => {
      const interval = getInterval(tonic, testNote);
      if (interval !== null && MAJOR_SCALE.includes(interval)) {
        majorWeight += weight;
      }
      if (interval !== null && MINOR_SCALE.includes(interval)) {
        minorWeight += weight;
      }
    });

    const majorScaleMatch = matchesScale(intervals, MAJOR_SCALE);
    const minorScaleMatch = matchesScale(intervals, MINOR_SCALE);

    majorWeight *= (1 + majorScaleMatch);
    minorWeight *= (1 + minorScaleMatch);

    if (majorWeight > maxWeight) {
      maxWeight = majorWeight;
      likelyKey = tonic;
      likelyScale = "major";
    }
    if (minorWeight > maxWeight) {
      maxWeight = minorWeight;
      likelyKey = tonic;
      likelyScale = "minor";
    }
  }

  // Calculate average tempo (beats per minute)
  const averageNoteDuration = totalDuration / notes.length;
  const tempo = Math.round(60000 / averageNoteDuration); // Convert to BPM

  // Normalize the note distribution
  const noteDistribution = {};
  const totalWeight = Object.values(noteWeights).reduce((sum, weight) => sum + weight, 0);
  if (totalWeight > 0) {
    Object.entries(noteWeights).forEach(([note, weight]) => {
      noteDistribution[note] = weight / totalWeight;
    });
  }

  const confidence = totalWeight > 0 ? (maxWeight / totalWeight) : 0;

  return {
    key: likelyKey === 'Unknown' ? 'Unknown' : likelyKey + (likelyScale === "minor" ? "m" : ""),
    scale: likelyScale,
    tempo: tempo,
    noteDistribution: noteDistribution,
    confidence
  };
};
