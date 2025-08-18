import React, { useState, useEffect } from "react";
import { useAudioRecorder } from "../../hooks/useAudioRecorder.js";
import { ChordSuggestionEngine } from "../../lib/chord-suggestion/chord-suggestion-engine.js";
import { analyzeMelody } from "../../lib/pitch-detection/melody-analyzer.js";
import { detectPitch } from "../../lib/pitch-detection/pitch-detector.js";
import PianoKeyboard from "../PianoKeyboard.jsx";

export const Recorder = () => {
  console.log("Recorder component rendering");
  const { isRecording, audioURL, audioBlob, toggleRecording, clearRecording } =
    useAudioRecorder();
  const [chordProgressions, setChordProgressions] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [detectedKey, setDetectedKey] = useState(null);
  const [selectedProgressionIndex, setSelectedProgressionIndex] =
    useState(null);
  const [selectedChordIndex, setSelectedChordIndex] = useState(null);
  const [selectedNotes, setSelectedNotes] = useState([]);

  // Debug: log when selected notes change so we can verify mapping
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("selectedNotes changed:", selectedNotes);
  }, [selectedNotes]);

  // Clear recording and related analysis state
  const handleClearRecording = () => {
    clearRecording();
    setChordProgressions([]);
    setDetectedKey(null);
    setAnalysisError(null);
    setAnalysisProgress(0);

  };

  const analyzeAudio = async () => {
    if (!audioBlob) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisProgress(0);

    try {
      // Step 1: Convert blob to audio data
      setAnalysisProgress(10);
      const audioData = await audioBlob.arrayBuffer();
      const audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();

      setAnalysisProgress(30);
      const audioBuffer = await audioContext.decodeAudioData(audioData);

      // Step 2: Detect pitch from audio
      setAnalysisProgress(50);
      const detectedNotes = await detectPitch(audioBuffer);

      if (detectedNotes.length === 0) {
        throw new Error("No musical notes were detected in the recording");
      }



      // Step 3: Analyze the melody
      setAnalysisProgress(70);
      const melodyAnalysis = analyzeMelody(detectedNotes);

      if (melodyAnalysis.key === "Unknown") {
        throw new Error("Could not determine the musical key of the recording");
      }

      // Save detected key for UI
      try {
        const keyLabel = `${melodyAnalysis.key}${
          melodyAnalysis.mode ? " " + melodyAnalysis.mode : ""
        }`;
        setDetectedKey(keyLabel);
      } catch (e) {
        setDetectedKey(melodyAnalysis.key || null);
      }

      // Step 4: Create chord suggestions (limit to 1 most accurate recommendation)
      setAnalysisProgress(85);
      const chordEngine = new ChordSuggestionEngine({
        maxProgressions: 1, // show only 1 most accurate recommendation
        minChordDuration: 800, // shorter duration for more responsive chord changes
        extendedChords: false, // use simpler chords for more accurate traditional progressions
        jazziness: 0.1, // minimal jazziness for more accurate traditional progressions
      });

      console.log("Detected notes:", detectedNotes);
      console.log("Melody analysis:", melodyAnalysis);

      const suggestions = chordEngine.suggestChordProgressions(
        detectedNotes,
        melodyAnalysis
      );
      // Ensure we only keep the top N suggestions (defensive if engine returns more)
      const limitedSuggestions = suggestions.slice(0, 3);
      console.log("Chord suggestions:", suggestions);

      if (limitedSuggestions.length === 0) {
        throw new Error("No suitable chord progressions found");
      }

      setAnalysisProgress(100);
      setChordProgressions(limitedSuggestions);
      // default-select the first progression and first chord
      if (
        limitedSuggestions.length > 0 &&
        limitedSuggestions[0].chords?.length > 0
      ) {
        setSelectedProgressionIndex(0);
        setSelectedChordIndex(0);
        setSelectedNotes(limitedSuggestions[0].chords[0].notes || []);
      }
    } catch (error) {
      console.error("Error analyzing audio:", error);
      setAnalysisError(error.message || "Error analyzing audio");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="btn-group">
      <button onClick={toggleRecording} className="button3">
        <span className="button_text">{isRecording ? "STOP" : "RECORD"}</span>
      </button>

      <p
        style={{
          color: isRecording ? "#c1121f" : "#333",
          fontWeight: "bold",
        }}
      >
        {isRecording ? "Recording…" : ""}
      </p>

      <div className="audio-container">
        {audioURL && (
          <>
            <audio controls src={audioURL}>
              <source type="audio/webm" />
            </audio>
            <div style={{ marginTop: "10px" }}>
              <button
                className="button4"
                onClick={analyzeAudio}
                disabled={isAnalyzing}
                style={{ marginRight: "10px" }}
              >
                <span className="button_text">
                  {isAnalyzing
                    ? `Analyzing (${analysisProgress}%)`
                    : "Analyze Chords"}
                </span>
              </button>
              <button className="button4" onClick={handleClearRecording}>
                <span className="button_text">Clear Recording</span>
              </button>
            </div>
            {isAnalyzing && (
              <div
                className="analyzing-wrapper"
                style={{ marginTop: "10px", position: "relative" }}
              >
                <div
                  className="analyzing-overlay"
                  role="status"
                  aria-live="polite"
                >
                  <div className="analyzing-content">
                    <div className="spinner" aria-hidden="true" />
                    <div className="equalizer" aria-hidden="true">
                      <span className="bar b1" />
                      <span className="bar b2" />
                      <span className="bar b3" />
                      <span className="bar b4" />
                      <span className="bar b5" />
                    </div>
                    <div className="progress-text">{`Analyzing ${analysisProgress}%`}</div>
                  </div>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "4px",
                    backgroundColor: "#eee",
                    borderRadius: "2px",
                  }}
                >
                  <div
                    style={{
                      width: `${analysisProgress}%`,
                      height: "100%",
                      backgroundColor: "#4CAF50",
                      borderRadius: "2px",
                      transition: "width 0.3s ease-in-out",
                    }}
                  />
                </div>
              </div>
            )}
            {analysisError && (
              <div
                style={{
                  marginTop: "10px",
                  color: "#c1121f",
                  padding: "10px",
                  backgroundColor: "#ffebee",
                  borderRadius: "4px",
                }}
              >
                {analysisError}
              </div>
            )}
          </>
        )}

        {detectedKey && (
          <div style={{ marginTop: 12, fontWeight: 700 }}>
            Detected key: {detectedKey}
          </div>
        )}

                {chordProgressions.length > 0 && (
          <div className="chord-suggestions" style={{ marginTop: "20px" }}>
            <h3>Recommended Chord Progression:</h3>
            {chordProgressions.map((progression, idx) => (
              <div key={progression.id} style={{ marginTop: "10px" }}>
                <h4>
                  {progression.name} in {progression.key}
                </h4>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {progression.chords.map((chord, cIndex) => {
                    const isActive =
                      selectedProgressionIndex === idx &&
                      selectedChordIndex === cIndex;
                    return (
                      <button
                        key={cIndex}
                        onClick={() => {
                          setSelectedProgressionIndex(idx);
                          setSelectedChordIndex(cIndex);
                          setSelectedNotes(chord.notes || []);
                        }}
                        style={{
                          padding: "8px",
                          background: isActive ? "#ffd59e" : "#f0f0f0",
                          borderRadius: "4px",
                          minWidth: "60px",
                          textAlign: "center",
                          border: isActive
                            ? "2px solid #f59e0b"
                            : "1px solid #ddd",
                          cursor: "pointer",
                        }}
                      >
                        {chord.symbol}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Show piano for the selected chord */}
            <div style={{ marginTop: 14 }}>
              <h4>Piano Keyboard</h4>
              <PianoKeyboard
                highlightedNotes={selectedNotes}
                detectedKey={detectedKey}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Recorder;
