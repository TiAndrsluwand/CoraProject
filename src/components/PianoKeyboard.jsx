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

function normalizeNoteToken(n) {
  if (!n) return null;
  let s = String(n).trim();
  s = s.replace(/[0-9]/g, "");
  s = s.replace(/[♯#]/g, "#").replace(/[♭b]/g, "b");
  s = s
    .replace(/Db/g, "C#")
    .replace(/Eb/g, "D#")
    .replace(/Gb/g, "F#")
    .replace(/Ab/g, "G#")
    .replace(/Bb/g, "A#");
  const m = s.match(/^([A-G])(#)?/i);
  if (!m) return null;
  return m[1].toUpperCase() + (m[2] || "");
}

export default function PianoKeyboard({
  highlightedNotes = [],
  detectedKey = null,
}) {
  const normalized = new Set(
    (highlightedNotes || []).map(normalizeNoteToken).filter(Boolean)
  );

  // compute scale notes from detectedKey
  const scaleSet = new Set();
  if (detectedKey) {
    const parts = String(detectedKey).split(/\s+/);
    const root = normalizeNoteToken(parts[0]);
    const mode = (parts[1] || "").toLowerCase();
    const rootIndex = NOTES.indexOf(root);
    if (root && rootIndex >= 0) {
      const intervals =
        mode.startsWith("m") || mode === "minor"
          ? [0, 2, 3, 5, 7, 8, 10]
          : [0, 2, 4, 5, 7, 9, 11];
      for (const iv of intervals) scaleSet.add(NOTES[(rootIndex + iv) % 12]);
    }
  }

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
            const isHighlighted = normalized.has(base) || scaleSet.has(base);
            return (
              <div
                key={w.full}
                title={w.full}
                style={{
                  width: WHITE_KEY_WIDTH,
                  height: 160,
                  background: isHighlighted
                    ? "linear-gradient(180deg,#fff4e6,#ffd6a5)"
                    : "#fff",
                  border: isHighlighted
                    ? "2px solid #ff8c00"
                    : "1px solid #ccc",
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
            const isHighlighted = normalized.has(base) || scaleSet.has(base);
            return (
              <div
                key={b.full}
                title={b.full}
                style={{
                  position: "absolute",
                  left: b.left,
                  width: BLACK_KEY_WIDTH,
                  height: 100,
                  background: isHighlighted
                    ? "linear-gradient(180deg,#ff8c00,#c73800)"
                    : "linear-gradient(180deg,#222,#000)",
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
      <div style={{ marginTop: 8, color: "#444" }}>
        Highlighted: {Array.from(normalized).join(", ") || "(none)"}
      </div>
    </div>
  );
}
