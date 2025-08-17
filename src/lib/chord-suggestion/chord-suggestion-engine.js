export class ChordSuggestionEngine {
  constructor(options = {}) {
    this.options = {
      maxProgressions: 5,
      minChordDuration: 1000,
      preferredProgressions: [],
      extendedChords: false,
      jazziness: 0,
      ...options,
    };
  }

  // Build triad notes from a root index and quality
  _buildTriad(noteIndex, quality) {
    // quality: 'maj' | 'min' | 'dim'
    const NOTE_NAMES = [
      'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'
    ];
    const wrap = (n) => ((n % 12) + 12) % 12;
    const offsets = quality === 'maj' ? [0, 4, 7] : quality === 'min' ? [0, 3, 7] : [0, 3, 6];
    return offsets.map(o => NOTE_NAMES[wrap(noteIndex + o)]);
  }

  // Map scale degree (1-based) to chord quality for major/minor
  _degreeToQuality(degree, scale) {
    // degree 1..7
    if (scale === 'minor') {
      // natural minor triads
      const map = {1:'min',2:'dim',3:'maj',4:'min',5:'min',6:'maj',7:'maj'};
      return map[degree] || 'maj';
    }
    // major
    const map = {1:'maj',2:'min',3:'min',4:'maj',5:'maj',6:'min',7:'dim'};
    return map[degree] || 'maj';
  }

  // Convert roman-degree array (e.g. [1,4,5]) to chord objects in the detected key
  _buildProgressionFromDegrees(degrees, tonicIndex, scale, startMs, chordDurationMs, noteDistribution) {
    const progression = [];
    let offset = startMs || 0;
    for (let i = 0; i < degrees.length; i++) {
      const deg = degrees[i];
      const rootIndex = (tonicIndex + (scale === 'minor' ? this._minorScaleOffsets()[deg-1] : this._majorScaleOffsets()[deg-1])) % 12;
      const quality = this._degreeToQuality(deg, scale);
      const notes = this._buildTriad(rootIndex, quality);
      // score weight based on overlap with melody noteDistribution
      let weight = 0;
      if (noteDistribution) {
        for (const n of notes) {
          weight += (noteDistribution[n] || 0);
        }
        weight = weight / notes.length;
      }

      progression.push({
        symbol: notes[0] + (quality === 'maj' ? '' : quality === 'min' ? 'm' : 'dim'),
        root: notes[0],
        notes,
        duration: chordDurationMs,
        startTime: offset,
        weight,
      });
      offset += chordDurationMs;
    }
    return progression;
  }

  _majorScaleOffsets() {
    // mapping degrees 1..7 to semitone offsets from tonic (major)
    return [0, 2, 4, 5, 7, 9, 11];
  }

  _minorScaleOffsets() {
    // natural minor
    return [0, 2, 3, 5, 7, 8, 10];
  }

  // Main API
  suggestChordProgressions(melody, analysis) {
    // analysis: { key: 'C' or 'Cm', scale: 'major'|'minor', noteDistribution: { 'C':0.3, ... }, tempo }
    const max = this.options.maxProgressions || 5;

    let key = 'C';
    let scale = 'major';
    if (analysis && analysis.key) {
      // analysis.key may be like 'C' or 'Cm'
      const k = String(analysis.key);
      if (k.endsWith('m')) {
        key = k.slice(0, -1);
        scale = 'minor';
      } else {
        key = k;
        scale = analysis.scale || 'major';
      }
    }

    const NOTE_TO_INDEX = {
      'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11
    };
    const tonicIndex = NOTE_TO_INDEX[key] == null ? 0 : NOTE_TO_INDEX[key];

    // candidate progression templates (degrees)
    const templates = [
      { name: 'I - V - vi - IV', degrees: [1,5,6,4] },
      { name: 'I - IV - V - I', degrees: [1,4,5,1] },
      { name: 'ii - V - I', degrees: [2,5,1] },
      { name: 'I - vi - IV - V', degrees: [1,6,4,5] },
      { name: 'I - V - IV - I', degrees: [1,5,4,1] },
      { name: 'vi - IV - I - V', degrees: [6,4,1,5] }
    ];

    // If melody is very short produce smaller durations
    const totalMs = (melody && melody.reduce ? melody.reduce((s,n)=>s+(n.duration||0),0) : 0) || (analysis && analysis.tempo ? Math.round(60000/analysis.tempo)*8 : 4000);
    const chordDuration = Math.max(this.options.minChordDuration || 1000, Math.round(totalMs / 4));

    const candidates = [];
    for (const t of templates) {
      const chords = this._buildProgressionFromDegrees(t.degrees, tonicIndex, scale, 0, chordDuration, analysis && analysis.noteDistribution);
      // score progression as average of chord weights
      const score = chords.reduce((s,ch)=>s + (ch.weight||0), 0) / chords.length;
      candidates.push({ id: `prog-${t.name.replace(/\s+/g,'-')}`, name: t.name, key, scale, chords, score });
    }

    // sort by score desc
    candidates.sort((a,b) => b.score - a.score);

    // return up to max
    return candidates.slice(0, max).map((c, i) => ({ ...c, id: c.id + '-' + i }));
  }
}
