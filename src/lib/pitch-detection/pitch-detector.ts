/**
 * PitchDetector class for real-time pitch detection using Web Audio API
 * Uses autocorrelation algorithm for monophonic pitch detection
 */
export class PitchDetector {
  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null
  private stream: MediaStream | null = null
  private bufferLength = 0
  private dataArray: Float32Array = new Float32Array(0)
  private isListening = false
  private onPitchDetectedCallback: ((frequency: number, note: string, cents: number) => void) | null = null
  private onNoteChangeCallback: ((note: string) => void) | null = null
  private rafId: number | null = null
  private smoothingFactor = 0.8 // Smoothing factor for pitch (0-1)
  private lastFrequency = 0
  private noteBufferSize = 3 // Number of consecutive same notes needed to trigger a change
  private noteBuffer: string[] = []
  private currentNote = ""
  private minConfidence = 0.8 // Minimum confidence level (0-1)
  private minVolume = 0.01 // Minimum volume to detect pitch (0-1)

  /**
   * Initialize the pitch detector
   */
  public async initialize(): Promise<void> {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()

      // Request microphone access
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })

      // Create audio source from microphone stream
      this.mediaStreamSource = this.audioContext.createMediaStreamSource(this.stream)

      // Create analyzer node
      this.analyser = this.audioContext.createAnalyser()
      this.analyser.fftSize = 2048
      this.bufferLength = this.analyser.fftSize
      this.dataArray = new Float32Array(this.bufferLength)

      // Connect source to analyzer
      this.mediaStreamSource.connect(this.analyser)

      console.log("Pitch detector initialized successfully")
      return Promise.resolve()
    } catch (error) {
      console.error("Error initializing pitch detector:", error)
      return Promise.reject(error)
    }
  }

  /**
   * Start listening for pitch
   */
  public start(
    onPitchDetected?: (frequency: number, note: string, cents: number) => void,
    onNoteChange?: (note: string) => void,
  ): void {
    if (!this.audioContext || !this.analyser) {
      console.error("Pitch detector not initialized")
      return
    }

    if (this.isListening) {
      console.warn("Pitch detector is already listening")
      return
    }

    this.onPitchDetectedCallback = onPitchDetected || null
    this.onNoteChangeCallback = onNoteChange || null
    this.isListening = true
    this.rafId = requestAnimationFrame(this.analyze.bind(this))
  }

  /**
   * Stop listening for pitch
   */
  public stop(): void {
    this.isListening = false
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  /**
   * Clean up resources
   */
  public destroy(): void {
    this.stop()

    if (this.mediaStreamSource) {
      this.mediaStreamSource.disconnect()
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop())
    }

    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.close()
    }

    this.analyser = null
    this.mediaStreamSource = null
    this.stream = null
    this.audioContext = null
  }

  /**
   * Set the smoothing factor for pitch detection
   * Higher values (closer to 1) result in more smoothing but slower response
   * Lower values (closer to 0) result in faster response but more jitter
   */
  public setSmoothingFactor(factor: number): void {
    if (factor >= 0 && factor <= 1) {
      this.smoothingFactor = factor
    }
  }

  /**
   * Set the minimum confidence level for pitch detection
   */
  public setMinConfidence(confidence: number): void {
    if (confidence >= 0 && confidence <= 1) {
      this.minConfidence = confidence
    }
  }

  /**
   * Set the minimum volume level for pitch detection
   */
  public setMinVolume(volume: number): void {
    if (volume >= 0 && volume <= 1) {
      this.minVolume = volume
    }
  }

  /**
   * Set the FFT / analyser size at runtime. Recommended powers of two (1024, 2048, 4096).
   */
  public setFFTSize(size: number): void {
    if (size <= 0 || (size & (size - 1)) !== 0) {
      // Require power of two
      console.warn("FFT size should be a power of two")
    }

    this.bufferLength = size
    this.dataArray = new Float32Array(this.bufferLength)
    if (this.analyser) {
      try {
        this.analyser.fftSize = size
        this.bufferLength = this.analyser.fftSize
        this.dataArray = new Float32Array(this.bufferLength)
      } catch (e) {
        // Some browsers disallow changing fftSize after creating the node
        console.warn('Unable to change analyser.fftSize at runtime', e)
      }
    }
  }

  /**
   * Main analysis loop
   */
  private analyze(): void {
    if (!this.isListening || !this.analyser) {
      return
    }

    // Schedule next frame
    this.rafId = requestAnimationFrame(this.analyze.bind(this))

    // Get time domain data
    // Use a local buffer to satisfy strict DOM typings, then store it
    const tmpBuffer = new Float32Array(this.bufferLength)
    this.analyser.getFloatTimeDomainData(tmpBuffer)
    this.dataArray = tmpBuffer

    // Calculate volume (RMS)
    const volume = this.calculateRMS(this.dataArray)

    // Only detect pitch if volume is above threshold
    if (volume < this.minVolume) {
      return
    }

    // Detect pitch using autocorrelation
    const { frequency, confidence } = this.detectPitchAutocorrelation(this.dataArray, this.audioContext!.sampleRate)

    // Apply smoothing to reduce jitter
    const smoothedFrequency =
      this.lastFrequency > 0
        ? this.smoothingFactor * this.lastFrequency + (1 - this.smoothingFactor) * frequency
        : frequency

    this.lastFrequency = smoothedFrequency > 0 ? smoothedFrequency : this.lastFrequency

    // Only process if we have a valid frequency and sufficient confidence
    if (smoothedFrequency > 0 && confidence >= this.minConfidence) {
      // Convert frequency to note
      const { note, cents } = this.frequencyToNote(smoothedFrequency)

      // Process note buffer to reduce fluctuations
      this.processNoteBuffer(note)

      // Call the callback with the detected pitch
      if (this.onPitchDetectedCallback) {
        this.onPitchDetectedCallback(smoothedFrequency, note, cents)
      }
    }
  }

  /**
   * Process note buffer to reduce fluctuations
   */
  private processNoteBuffer(note: string): void {
    // Add the new note to the buffer
    this.noteBuffer.push(note)

    // Keep buffer at the right size
    if (this.noteBuffer.length > this.noteBufferSize) {
      this.noteBuffer.shift()
    }

    // Check if all notes in the buffer are the same
    const allSameNote = this.noteBuffer.every((n) => n === this.noteBuffer[0])

    // If buffer is full and all notes are the same, and it's different from current note
    if (this.noteBuffer.length === this.noteBufferSize && allSameNote && this.noteBuffer[0] !== this.currentNote) {
      this.currentNote = this.noteBuffer[0]

      // Call the note change callback
      if (this.onNoteChangeCallback) {
        this.onNoteChangeCallback(this.currentNote)
      }
    }
  }

  /**
   * Calculate RMS (Root Mean Square) of the signal to determine volume
   */
  private calculateRMS(buffer: Float32Array): number {
    let sum = 0
    for (let i = 0; i < buffer.length; i++) {
      sum += buffer[i] * buffer[i]
    }
    return Math.sqrt(sum / buffer.length)
  }

  /**
   * Detect pitch using autocorrelation algorithm
   * Good for monophonic sources like singing or humming
   */
  private detectPitchAutocorrelation(
    buffer: Float32Array,
    sampleRate: number,
  ): { frequency: number; confidence: number } {
    const size = buffer.length
    const acf = new Float32Array(size)

    // Normalize buffer window and apply Hamming window to reduce spectral leakage
    const windowed = new Float32Array(size)
    for (let i = 0; i < size; i++) {
      // Hamming window
      const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (size - 1))
      windowed[i] = buffer[i] * w
    }

    // Compute autocorrelation only for positive lags
    for (let lag = 0; lag < size; lag++) {
      let sum = 0
      for (let i = 0; i < size - lag; i++) {
        sum += windowed[i] * windowed[i + lag]
      }
      acf[lag] = sum
    }

    // Find the first reasonable peak after lag 0
    let peakIndex = -1
    let peakValue = -Infinity
    const minLag = Math.floor(sampleRate / 1000) // ignore extremely high-freq >1000Hz
    const maxLag = Math.floor(sampleRate / 50) // ignore extremely low-freq <50Hz

    for (let lag = minLag; lag < Math.min(maxLag, size - 1); lag++) {
      if (acf[lag] > peakValue) {
        peakValue = acf[lag]
        peakIndex = lag
      }
    }

    if (peakIndex <= 0 || acf[0] === 0) {
      return { frequency: 0, confidence: 0 }
    }

    // Parabolic interpolation for sub-sample peak accuracy
    const alpha = acf[peakIndex - 1]
    const beta = acf[peakIndex]
    const gamma = acf[peakIndex + 1]
    const p = 0.5 * (alpha - gamma) / (alpha - 2 * beta + gamma)
    const trueLag = peakIndex + p

    const frequency = sampleRate / trueLag
    const confidence = beta / acf[0]

    return { frequency, confidence }
  }

  /**
   * Convert frequency to musical note and cents deviation
   */
  private frequencyToNote(frequency: number): { note: string; cents: number } {
    // A4 is 440Hz
    const A4 = 440
    const C0 = A4 * Math.pow(2, -4.75)

    if (frequency < 20) {
      // Below human hearing range
      return { note: "Too low", cents: 0 }
    }

    // Calculate the number of half steps away from C0
    const halfSteps = Math.round(12 * Math.log2(frequency / C0))

    // Calculate the exact frequency of the note
    const exactFrequency = C0 * Math.pow(2, halfSteps / 12)

    // Calculate cents deviation
    const cents = Math.round(1200 * Math.log2(frequency / exactFrequency))

    // Get note name
    const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    const noteIndex = ((halfSteps % 12) + 12) % 12
    const noteName = noteNames[noteIndex]

    // Get octave
    const octave = Math.floor(halfSteps / 12)

    return { note: `${noteName}${octave}`, cents }
  }
}
