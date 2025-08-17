export const detectPitch = async (audioBuffer) => {
  // Parameters
  const sampleRate = audioBuffer.sampleRate || 44100
  const channelData = audioBuffer.numberOfChannels > 0 ? audioBuffer.getChannelData(0) : new Float32Array(0)
  const frameSize = 2048
  const hopSize = 512
  const minVolume = 0.005 // RMS threshold
  const minFreq = 50
  const maxFreq = 2000
  const results = []

  // Helpers
  const hamming = (N, n) => 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (N - 1))

  const calcRMS = (buf, offset) => {
    let sum = 0
    for (let i = 0; i < frameSize; i++) {
      const v = buf[offset + i] || 0
      sum += v * v
    }
    return Math.sqrt(sum / frameSize)
  }

  const autocorrelate = (buf, offset) => {
    const size = frameSize
    const acf = new Float32Array(size)
    // Windowed buffer
    const wbuf = new Float32Array(size)
    for (let i = 0; i < size; i++) {
      wbuf[i] = (buf[offset + i] || 0) * hamming(size, i)
    }

    for (let lag = 0; lag < size; lag++) {
      let sum = 0
      for (let i = 0; i < size - lag; i++) {
        sum += wbuf[i] * wbuf[i + lag]
      }
      acf[lag] = sum
    }
    return acf
  }

  const parabolic = (y, x) => {
    // Quadratic interpolation around x (index) in array y
    const xm1 = x - 1 < 0 ? x : x - 1
    const xp1 = x + 1 >= y.length ? x : x + 1
    const alpha = y[xm1]
    const beta = y[x]
    const gamma = y[xp1]

    const denom = alpha - 2 * beta + gamma
    if (denom === 0) return x
    return x + 0.5 * (alpha - gamma) / denom
  }

  const frequencyToNote = (frequency) => {
    const A4 = 440
    const C0 = A4 * Math.pow(2, -4.75)
    if (frequency <= 0) return { note: "", cents: 0 }
    const halfSteps = Math.round(12 * Math.log2(frequency / C0))
    const exactFreq = C0 * Math.pow(2, halfSteps / 12)
    const cents = Math.round(1200 * Math.log2(frequency / exactFreq))
    const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    const noteIndex = ((halfSteps % 12) + 12) % 12
    const octave = Math.floor(halfSteps / 12)
    return { note: `${noteNames[noteIndex]}${octave}`, cents, frequency }
  }

  // Iterate frames
  let currentNote = null
  const bufferLength = channelData.length
  for (let offset = 0; offset + frameSize <= bufferLength; offset += hopSize) {
    const rms = calcRMS(channelData, offset)
    const startTimeSec = offset / sampleRate

    if (rms < minVolume) {
      // treat as silence
      if (currentNote) {
        // finalize current note
        currentNote.duration = Math.round((startTimeSec * 1000) - currentNote.startTime)
        results.push(currentNote)
        currentNote = null
      }
      continue
    }

    const acf = autocorrelate(channelData, offset)
    // find peak in reasonable lag range
    const minLag = Math.floor(sampleRate / maxFreq)
    const maxLag = Math.floor(sampleRate / minFreq)
    let peak = -1
    let peakVal = -Infinity
    for (let lag = minLag; lag <= Math.min(maxLag, acf.length - 2); lag++) {
      if (acf[lag] > peakVal) {
        peakVal = acf[lag]
        peak = lag
      }
    }

    if (peak <= 0 || acf[0] === 0) {
      // no reliable pitch
      if (currentNote) {
        currentNote.duration = Math.round((startTimeSec * 1000) - currentNote.startTime)
        results.push(currentNote)
        currentNote = null
      }
      continue
    }

    // parabolic interpolate
    const trueLag = parabolic(acf, peak)
    const freq = sampleRate / trueLag
    const confidence = acf[peak] / acf[0]

    if (!(freq > 0 && confidence > 0.1)) {
      if (currentNote) {
        currentNote.duration = Math.round((startTimeSec * 1000) - currentNote.startTime)
        results.push(currentNote)
        currentNote = null
      }
      continue
    }

    const { note, cents, frequency } = frequencyToNote(freq)

    // merge frames into notes: consider same base note (ignore octave) as continuation
    const baseNote = note.replace(/\d+$/, '')
    if (currentNote && currentNote.note.replace(/\d+$/, '') === baseNote) {
      // extend duration later
    } else {
      // finalize previous
      if (currentNote) {
        currentNote.duration = Math.round((startTimeSec * 1000) - currentNote.startTime)
        results.push(currentNote)
      }
      // start new note
      currentNote = {
        note,
        frequency: frequency,
        startTime: Math.round(startTimeSec * 1000),
        duration: 0,
        cents,
      }
    }
  }

  // finalize last note
  if (currentNote) {
    const endSec = Math.min(bufferLength / sampleRate, (currentNote.startTime / 1000) + 10)
    currentNote.duration = Math.round((endSec * 1000) - currentNote.startTime)
    results.push(currentNote)
  }

  // Merge very short notes and smooth similar adjacent notes
  const merged = []
  for (const n of results) {
    // drop or merge very short spurious notes
    if (n.duration < 80) {
      if (merged.length > 0) {
        // add short note duration to previous note
        merged[merged.length - 1].duration += n.duration
      }
      continue
    }

    // Merge with previous if same base note
    const base = n.note.replace(/\d+$/, '')
    if (merged.length > 0) {
      const prev = merged[merged.length - 1]
      const prevBase = prev.note.replace(/\d+$/, '')
      if (prevBase === base) {
        // extend previous note duration
        prev.duration += n.duration
        continue
      }
    }

    merged.push(n)
  }

  // Final pass: ensure durations are at least minimal and return
  const cleaned = merged.map((m) => ({
    ...m,
    duration: Math.max(100, Math.round(m.duration)),
  }))

  return cleaned
}
