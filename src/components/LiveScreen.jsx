import { useState, useEffect, useRef } from 'react'
import useFaceDetection from '../hooks/useFaceDetection'
import useAudioDetection from '../hooks/useAudioDetection'
import useEmotionFusion from '../hooks/useEmotionFusion'

// maps emotion names to display colors
const EMOTION_COLORS = {
  happy:     '#f0a830',
  fearful:   '#7f77dd',
  sad:       '#4a9edd',
  surprised: '#d45a8a',
  angry:     '#e24b4a',
  disgusted: '#4db87a',
  neutral:   '#888899',
}

// maps face-api emotion keys to friendly display names
const EMOTION_NAMES = {
  happy:     'Joy',
  fearful:   'Fear',
  sad:       'Sadness',
  surprised: 'Surprise',
  angry:     'Anger',
  disgusted: 'Disgust',
  neutral:   'Neutral',
}

function LiveScreen({ movieTitle, cameraStream, onFinish }) {

  // isActive controls whether all three hooks are running
  // we set it to false when the user pauses or finishes
  const [isActive, setIsActive] = useState(true)

  // isPaused is separate from isActive so we can show
  // a paused state in the UI without stopping the hooks entirely
  const [isPaused, setIsPaused] = useState(false)

  // elapsed time in seconds since tracking started
  const [elapsed, setElapsed] = useState(0)

  // the full log of emotion readings we've collected
  // each entry: { time_s, emotion, confidence, source }
  const [emotionLog, setEmotionLog] = useState([])

  // ref to the video element we'll attach the camera stream to
  const videoRef = useRef(null)

  // ── attach the camera stream to the video element ──
  // we do this in a useEffect because videoRef.current doesn't
  // exist until after the component first renders
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream
    }
  }, [cameraStream])

  // ── plug in all three hooks ──
  const faceData = useFaceDetection(videoRef, isActive)
  const audioData = useAudioDetection(isActive)
  const { fusedEmotion, source } = useEmotionFusion(faceData, audioData, isActive)

  // Keep latest mutable state in a ref to avoid effect dependency re-runs and synchronous setStates warnings
  const latestTrackingRef = useRef({ elapsed, confidence: 0, source: null, isPaused: false })
  useEffect(() => {
    latestTrackingRef.current = { elapsed, confidence: faceData.confidence, source, isPaused }
  })

  // ── timer ──
  // runs every second, but only when not paused
  useEffect(() => {
    if (isPaused) return
    const interval = setInterval(() => {
      setElapsed(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [isPaused])

  // ── log the fused emotion every time it changes ──
  // whenever fusedEmotion updates (every ~2 seconds),
  // we push a new entry into the emotion log
  useEffect(() => {
    if (!fusedEmotion) return
    const { elapsed: t, confidence: c, source: s, isPaused: p } = latestTrackingRef.current
    if (p) return

    setEmotionLog(prev => [
      ...prev,
      {
        time_s:     t,
        emotion:    fusedEmotion,
        confidence: c,
        source:     s,
      }
    ])
  }, [fusedEmotion])
  // we only watch fusedEmotion here intentionally —
  // we want to log once per new detection, not on every re-render

  // ── format elapsed seconds into MM:SS ──
  function formatTime(s) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  function handlePause() {
    setIsPaused(prev => !prev)
    setIsActive(prev => !prev)
  }

  function handleFinish() {
    // stop all hooks
    setIsActive(false)
    // hand the full emotion log up to App.jsx
    onFinish(emotionLog)
  }

  const currentColor = EMOTION_COLORS[fusedEmotion] || '#888899'

  return (
    <div style={styles.container}>

      {/* movie title + timer */}
      <div style={styles.top}>
        <p style={styles.movieLabel}>{movieTitle.toUpperCase()}</p>
        <p style={styles.timer}>{formatTime(elapsed)}</p>
      </div>

      {/* hidden video — camera runs in background, face-api reads from it */}
      {/* we hide it visually but it must be in the DOM for face-api to work */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={styles.hiddenVideo}
      />

      {/* current emotion display */}
      <div style={styles.emotionBlock}>
        <p style={{ ...styles.emotionLabel, color: currentColor }}>
          {EMOTION_NAMES[fusedEmotion] || '—'}
        </p>
        <p style={styles.sourceLabel}>
          {faceData.faceDetected
            ? `${Math.round(faceData.confidence * 100)}% confidence · via ${source}`
            : audioData.micReady
            ? 'face not visible · reading audio'
            : 'waiting for signal…'
          }
        </p>
      </div>

      {/* live volume bar — gives visual feedback that mic is working */}
      <div style={styles.volumeTrack}>
        <div style={{
          ...styles.volumeFill,
          width: `${audioData.volume * 100}%`,
          background: currentColor,
        }} />
      </div>
      <p style={styles.volumeLabel}>mic level</p>

      {/* log count — reassures user that data is being collected */}
      <p style={styles.logCount}>
        {emotionLog.length} readings logged
      </p>

      {/* controls */}
      <div style={styles.controls}>
        <button style={styles.secondaryBtn} onClick={handlePause}>
          {isPaused ? 'Resume' : 'Pause'}
        </button>
        <button style={styles.primaryBtn} onClick={handleFinish}>
          Finish — see results
        </button>
      </div>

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
    gap: '1.5rem',
  },
  top: {
    textAlign: 'center',
  },
  movieLabel: {
    fontSize: '11px',
    letterSpacing: '0.15em',
    color: '#7a7a8a',
    marginBottom: '6px',
  },
  timer: {
    fontFamily: 'monospace',
    fontSize: '3.5rem',
    fontWeight: '700',
    letterSpacing: '0.04em',
    color: '#f0f0f5',
  },
  hiddenVideo: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    opacity: 0,
    pointerEvents: 'none',
  },
  emotionBlock: {
    textAlign: 'center',
  },
  emotionLabel: {
    fontSize: '3rem',
    fontWeight: '300',
    letterSpacing: '-0.01em',
    transition: 'color 0.6s ease',
    marginBottom: '8px',
  },
  sourceLabel: {
    fontSize: '12px',
    color: '#7a7a8a',
    fontFamily: 'monospace',
  },
  volumeTrack: {
    width: '100%',
    maxWidth: '300px',
    height: '4px',
    background: '#18181f',
    borderRadius: '2px',
    overflow: 'hidden',
  },
  volumeFill: {
    height: '100%',
    borderRadius: '2px',
    transition: 'width 0.1s ease',
  },
  volumeLabel: {
    fontSize: '10px',
    color: '#3a3a4a',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    marginTop: '-1rem',
  },
  logCount: {
    fontFamily: 'monospace',
    fontSize: '12px',
    color: '#3a3a4a',
  },
  controls: {
    display: 'flex',
    gap: '12px',
    marginTop: '1rem',
  },
  primaryBtn: {
    background: '#7f77dd',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    fontWeight: '500',
    padding: '12px 24px',
    cursor: 'pointer',
  },
  secondaryBtn: {
    background: 'transparent',
    color: '#7a7a8a',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '8px',
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    padding: '12px 20px',
    cursor: 'pointer',
  },
}

export default LiveScreen