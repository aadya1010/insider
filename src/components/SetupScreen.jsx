import { useState, useRef } from 'react'

function SetupScreen({ onStart }) {
  const [movieTitle, setMovieTitle] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  async function enableCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      setCameraReady(true)
    } catch (err) {
      console.error('Camera access failed:', err)
      setCameraError('Camera access denied. Please allow camera in your browser settings.')
    }
  }

  function handleStart() {
    if (!movieTitle.trim()) return alert('Please enter a movie title.')
    if (!cameraReady) return alert('Please enable your camera first.')
    onStart(movieTitle.trim(), streamRef.current)
  }

  function handleDemo() {
    const title = movieTitle.trim() || 'Interstellar (Demo)'
    const mockLog = []
    
    // Create 60 entries (one every 2 seconds for 2 minutes)
    for (let s = 0; s < 120; s += 2) {
      let emo = 'neutral'
      const conf = 0.4 + Math.random() * 0.4

      if (s < 20) {
        emo = 'neutral'
      } else if (s < 40) {
        emo = 'happy'
      } else if (s < 60) {
        emo = 'surprised'
      } else if (s < 80) {
        emo = 'fearful'
      } else if (s < 100) {
        emo = 'sad'
      } else {
        emo = 'happy'
      }

      mockLog.push({
        time_s: s,
        emotion: emo,
        confidence: Number(conf.toFixed(2)),
        source: Math.random() > 0.3 ? 'face' : 'audio'
      })
    }
    onStart(title, null, mockLog)
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.logo}>insider</h1>
      <p style={styles.tagline}>your face tells the story your words don't</p>

      <div style={styles.card}>
        <label style={styles.label}>What are you watching?</label>
        <input
          style={styles.input}
          type="text"
          placeholder="e.g. Interstellar, Oppenheimer…"
          value={movieTitle}
          onChange={(e) => setMovieTitle(e.target.value)}
        />
      </div>

      <div style={styles.card}>
        <label style={styles.label}>Camera</label>
        <div style={styles.camBox}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{ ...styles.video, display: cameraReady ? 'block' : 'none' }}
          />
          {!cameraReady && (
            <div style={styles.camPlaceholder}>
              <p style={styles.mutedText}>Camera not active</p>
            </div>
          )}
        </div>
        {cameraError && <p style={styles.errorText}>{cameraError}</p>}
        {!cameraReady && (
          <button style={styles.secondaryBtn} onClick={enableCamera}>
            Enable camera
          </button>
        )}
        {cameraReady && <p style={styles.successText}>✓ Camera active</p>}
      </div>

      <button
        style={{
          ...styles.primaryBtn,
          opacity: cameraReady && movieTitle.trim() ? 1 : 0.4
        }}
        onClick={handleStart}
      >
        Start tracking
      </button>

      <button
        style={{
          ...styles.secondaryBtn,
          width: '100%',
          maxWidth: '440px',
          marginTop: '10px',
          padding: '14px',
          background: 'transparent',
          color: '#7f77dd',
          borderColor: '#7f77dd'
        }}
        onClick={handleDemo}
      >
        Simulate session (Demo Mode)
      </button>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#0a0a0f',
    color: '#f0f0f5',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    fontFamily: 'Inter, sans-serif',
  },
  logo: {
    fontSize: '2.8rem',
    fontWeight: '300',
    letterSpacing: '-0.02em',
    marginBottom: '0.5rem',
    color: '#7f77dd',
  },
  tagline: {
    color: '#7a7a8a',
    fontSize: '14px',
    marginBottom: '2.5rem',
  },
  card: {
    background: '#111118',
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '16px',
    padding: '1.5rem',
    width: '100%',
    maxWidth: '440px',
    marginBottom: '1rem',
  },
  label: {
    display: 'block',
    fontSize: '11px',
    fontWeight: '500',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: '#7a7a8a',
    marginBottom: '10px',
  },
  input: {
    width: '100%',
    background: '#18181f',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '8px',
    color: '#f0f0f5',
    fontFamily: 'Inter, sans-serif',
    fontSize: '15px',
    padding: '12px 14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  camBox: {
    width: '100%',
    aspectRatio: '16/9',
    background: '#18181f',
    borderRadius: '10px',
    overflow: 'hidden',
    marginBottom: '12px',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: 'scaleX(-1)',
  },
  camPlaceholder: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    background: '#7f77dd',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontFamily: 'Inter, sans-serif',
    fontSize: '15px',
    fontWeight: '500',
    padding: '14px 28px',
    cursor: 'pointer',
    width: '100%',
    maxWidth: '440px',
    marginTop: '0.5rem',
  },
  secondaryBtn: {
    background: 'transparent',
    color: '#7a7a8a',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '8px',
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    padding: '8px 16px',
    cursor: 'pointer',
  },
  mutedText: { color: '#7a7a8a', fontSize: '13px' },
  successText: { color: '#4db87a', fontSize: '13px', marginTop: '8px' },
  errorText: { color: '#e24b4a', fontSize: '13px', marginTop: '8px' },
}

export default SetupScreen