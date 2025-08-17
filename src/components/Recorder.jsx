import React, { useState } from "react";
import { useAudioRecorder } from "../hooks/index.js";
import { ChordSuggestionEngine } from "../lib/chord-suggestion/chord-suggestion-engine.js";
import { analyzeMelody } from "../lib/pitch-detection/melody-analyzer.js";
import { detectPitch } from "../lib/pitch-detection/pitch-detector.js";
// Fix casing mismatch: import from the actual 'components' folder (lowercase)
import PianoKeyboard from "../components/PianoKeyboard.jsx";

const Recorder = () => {
  console.log("Recorder component rendering");
  const { isRecording, audioURL, audioBlob, toggleRecording, clearRecording } =
    useAudioRecorder();
  const [chordProgressions, setChordProgressions] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [analysisError, setAnalysisError] = useState(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);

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

      // Step 4: Create chord suggestions
      setAnalysisProgress(85);
      const chordEngine = new ChordSuggestionEngine({
        maxProgressions: 3,
        minChordDuration: 1000,
        extendedChords: true,
        jazziness: 0.5,
      });

      const suggestions = chordEngine.suggestChordProgressions(
        detectedNotes,
        melodyAnalysis
      );

      if (suggestions.length === 0) {
        throw new Error("No suitable chord progressions found");
      }

      setAnalysisProgress(100);
      setChordProgressions(suggestions);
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
              <button className="button4" onClick={clearRecording}>
                <span className="button_text">Clear Recording</span>
              </button>
            </div>
            {isAnalyzing && (
              <div style={{ marginTop: "10px" }}>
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

        {chordProgressions.length > 0 && (
          <div className="chord-suggestions" style={{ marginTop: "20px" }}>
            <h3>Suggested Chord Progressions:</h3>
            {chordProgressions.map((progression) => (
              <div key={progression.id} style={{ marginTop: "10px" }}>
                <h4>
                  {progression.name} in {progression.key}
                </h4>
                <div style={{ display: "flex", gap: "10px" }}>
                  {progression.chords.map((chord, index) => (
                    <div
                      key={index}
                      style={{
                        padding: "8px",
                        background: "#f0f0f0",
                        borderRadius: "4px",
                        minWidth: "60px",
                        textAlign: "center",
                      }}
                    >
                      {chord.symbol}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Piano is shown inside the suggestions block above after analysis completes */}
          </div>
        )}
      </div>
    </div>
  );
};

export default Recorder;
