# Cora - Audio Melody Recorder

Cora is a web application that allows users to record melodies by singing, humming, or whistling. Built with React, TypeScript, and Vite, it provides a simple and intuitive interface for audio recording and playback.

## Features

- **Audio Recording**: Record audio using your device's microphone
- **Real-time Feedback**: Visual indicators show recording status
- **Audio Playback**: Listen to your recorded melodies with built-in audio controls
- **Simple Interface**: Clean, user-friendly design with clear recording controls
- **Cross-platform**: Works on any modern web browser with microphone support

## How It Works

1. Click the "RECORD" button to start recording your melody
2. Sing, hum, or whistle into your microphone
3. Click "STOP" when you're finished recording
4. Use the audio player to listen to your recording
5. Clear the recording if you want to start over

## Technology Stack

- **Frontend**: React 19 with TypeScript
- **Build Tool**: Vite for fast development and building
- **Styling**: Custom CSS with modern design principles
- **Audio Handling**: Web Audio API for recording and playback

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- A modern web browser with microphone access

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd cora-project
   ```

2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```

3. Start the development server:
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

5. Allow microphone access when prompted

### Building for Production

```bash
npm run build
# or
yarn build
```

## Browser Compatibility

Cora works best on modern browsers that support:
- Web Audio API
- MediaRecorder API
- ES6+ features

## Contributing

This is a personal project, but suggestions and improvements are welcome!

## License

ISC License

---