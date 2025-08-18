import React from "react";

// Chromatic notes (one octave)
const NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Build keys (two octaves) e.g. C3..B4
const makeKeys = (octaves = 2, startOctave = 3) => {
  const arr = [];
  for (let o = 0; o < octaves; o++) {
    const octave = startOctave + o;
    for (let i = 0; i < NOTES.length; i++)
      arr.push({
        note: NOTES[i],
        full: NOTES[i] + octave,
        isBlack: NOTES[i].includes("#"),
      });
  }
  return arr;
};

const ALL_KEYS = makeKeys(2, 3); // C3..B4

const WHITE_KEY_WIDTH = 48;
const BLACK_KEY_WIDTH = 32;

/**
 * Normalizes note tokens to base note names for consistent comparison
 * This function handles both notes with and without octaves, and standardizes
 * flat/sharp notation to match the piano keyboard's note system
 */
function normalizeNoteToken(n) {
  if (!n) return null;
  
  let s = String(n).trim();
  
  // Remove octave numbers first
  s = s.replace(/\d+$/, "");
  
  // Standardize flat/sharp notation to match our NOTES array
  s = s.replace(/[♯#]/g, "#").replace(/[♭b]/g, "b");
  
  // Convert common flat notations to sharp notations to match our NOTES array
  s = s
    .replace(/Db/g, "C#")
    .replace(/Eb/g, "D#")
    .replace(/Gb/g, "F#")
    .replace(/Ab/g, "G#")
    .replace(/Bb/g, "A#");
  
  // Extract the note name and optional sharp
  const m = s.match(/^([A-G])(#)?/i);
  if (!m) return null;
  
  return m[1].toUpperCase() + (m[2] || "");
}

export default function PianoKeyboard({
  highlightedNotes = [],
  detectedKey = null,
}) {
  // Normalize highlighted notes (chord notes) to base note names for consistent comparison
  const normalizedChordNotes = new Set(
    (highlightedNotes || [])
      .map(normalizeNoteToken)
      .filter(Boolean)
  );

  // Prepare white keys and precompute left positions for black keys
  const whiteKeys = [];
  const blackKeys = [];
  let whiteCount = 0;
  for (let i = 0; i < ALL_KEYS.length; i++) {
    const k = ALL_KEYS[i];
    if (k.isBlack) {
      // position over previous white key
      const left = whiteCount * WHITE_KEY_WIDTH - BLACK_KEY_WIDTH / 2;
      blackKeys.push({ ...k, left });
    } else {
      const left = whiteCount * WHITE_KEY_WIDTH;
      whiteKeys.push({ ...k, left });
      whiteCount++;
    }
  }

  return (
    <div
      style={{
        padding: 8,
        background: "#fff",
        borderRadius: 8,
        border: "1px solid #eee",
      }}
    >
      <div style={{ position: "relative", height: 160 }}>
        <div style={{ display: "flex" }}>
          {whiteKeys.map((w) => {
            const base = w.note;
            const isChordNote = normalizedChordNotes.has(base);
            
            // Simple highlighting: chord notes in orange, others in white
            const background = isChordNote 
              ? "linear-gradient(180deg,#fff4e6,#ffd6a5)" // Orange for chord
              : "#fff";
            const border = isChordNote 
              ? "2px solid #ff8c00" 
              : "1px solid #ccc";
            
            return (
              <div
                key={w.full}
                title={w.full}
                style={{
                  width: WHITE_KEY_WIDTH,
                  height: 160,
                  background,
                  border,
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ fontSize: 11 }}>{base}</div>
              </div>
            );
          })}
        </div>

        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            right: 0,
            height: 100,
          }}
        >
          {blackKeys.map((b) => {
            const base = b.note;
            const isChordNote = normalizedChordNotes.has(base);
            
            // Simple highlighting: chord notes in orange, others in black
            const background = isChordNote 
              ? "linear-gradient(180deg,#ff8c00,#c73800)" // Orange for chord
              : "linear-gradient(180deg,#222,#000)";
            const border = isChordNote 
              ? "2px solid #ff8c00" 
              : "1px solid #333";
            
            return (
              <div
                key={b.full}
                title={b.full}
                style={{
                  position: "absolute",
                  left: b.left,
                  width: BLACK_KEY_WIDTH,
                  height: 100,
                  background,
                  color: "#fff",
                  borderRadius: 4,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: 6,
                  zIndex: 10,
                }}
              >
                <div style={{ fontSize: 11 }}>{base}</div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div style={{ marginTop: 8, color: "#444", fontSize: 12 }}>
        Chord notes: {Array.from(normalizedChordNotes).join(", ") || "(none)"}
      </div>
    </div>
  );
}
