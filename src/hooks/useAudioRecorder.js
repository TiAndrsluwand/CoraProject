import { useEffect, useRef, useState } from "react";

export const useAudioRecorder = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showMinDurationError, setShowMinDurationError] = useState(false);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const actualRecordingTimeRef = useRef(0); // Track actual recording time

  useEffect(() => {
    let stream;
    let recorder;

    if (isRecording) {
      // Start timer when recording begins
      timerRef.current = setInterval(() => {
        actualRecordingTimeRef.current += 1; // Update actual time reference
        setRecordingTime((prev) => {
          const newTime = prev + 1;
          if (newTime >= 10) {
            // Stop recording after 10 seconds
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
              mediaRecorderRef.current.stop();
            }
            return 10; // Keep it at 10
          }
          return newTime;
        });
      }, 1000);

      (async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          chunksRef.current = [];
          actualRecordingTimeRef.current = 0; // Reset actual recording time

          recorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              chunksRef.current.push(event.data);
            }
          };
          
          recorder.onstop = () => {
            // Use the actual recording time from ref instead of state
            const actualDuration = actualRecordingTimeRef.current;
            
            // Check if recording duration is sufficient (use actual duration)
            if (actualDuration < 3) {
              // Recording too short, don't save it
              setShowMinDurationError(true);
              setAudioURL(null);
              setAudioBlob(null);
              // Hide error after 5 seconds
              setTimeout(() => setShowMinDurationError(false), 5000);
            } else {
              // Recording duration is sufficient (3+ seconds, including 10-second recordings)
              const blob = new Blob(chunksRef.current, { type: "audio/webm" });
              setAudioBlob(blob);
              const audioPath = window.URL.createObjectURL(blob);
              setAudioURL(audioPath);
              setShowMinDurationError(false);
            }
            
            // Clean up stream
            if (stream) {
              stream.getTracks().forEach((track) => track.stop());
            }
            
            // Reset timer and stop recording state
            setRecordingTime(0);
            setIsRecording(false);
            actualRecordingTimeRef.current = 0;
          };
          
          recorder.start();
          setMediaRecorder(recorder);
        } catch (error) {
          console.error("Error accessing microphone:", error);
          setIsRecording(false);
          actualRecordingTimeRef.current = 0;
        }
      })();
    } else if (mediaRecorder) {
      mediaRecorder.stop();
      // Clear timer when recording stops
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      }
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      // Clean up timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRecording]);

  const startRecording = () => {
    setRecordingTime(0);
    setShowMinDurationError(false);
    actualRecordingTimeRef.current = 0;
    setIsRecording(true);
  };
  
  const stopRecording = () => {
    setIsRecording(false);
  };
  
  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };
  
  const clearRecording = () => {
    if (audioURL) {
      window.URL.revokeObjectURL(audioURL);
    }
    setAudioURL(null);
    setAudioBlob(null);
    setRecordingTime(0);
    setShowMinDurationError(false);
    actualRecordingTimeRef.current = 0;
  };

  return {
    isRecording,
    audioURL,
    audioBlob,
    recordingTime,
    showMinDurationError,
    startRecording,
    stopRecording,
    toggleRecording,
    clearRecording,
  };
};