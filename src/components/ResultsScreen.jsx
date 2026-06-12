import { useEffect, useRef, useMemo } from 'react'
import { analyseLog } from '../utils/analyseLog'
import { generateInsight as buildInsight } from '../utils/generateInsight'
import BrainVisualization from './BrainVisualization'

const EMOTION_COLORS = {
  happy:     '#f0a830',
  fearful:   '#7f77dd',
  sad:       '#4a9edd',
  surprised: '#d45a8a',
  angry:     '#e24b4a',
  disgusted: '#4db87a',
  neutral:   '#888899',
}

const EMOTION_NAMES = {
  happy:     'Joy',
  fearful:   'Fear',
  sad:       'Sadness',
  surprised: 'Surprise',
  angry:     'Anger',
  disgusted: 'Disgust',
  neutral:   'Neutral',
}

const EMOTION_REGIONS = {
  fearful:   'amygdala',
  angry:     'amygdala',
  sad:       'cingulate',
  happy:     'accumbens',
  surprised: 'prefrontal',
  disgusted: 'insula',
  neutral:   null,
}

function ResultsScreen({ movieTitle, emotionLog, onRestart }) {
  const stats = useMemo(() => analyseLog(emotionLog), [emotionLog])
  const insight = useMemo(() => buildInsight(stats, movieTitle), [stats, movieTitle])
  const canvasRef = useRef(null)

  useEffect(() => {
    function drawWave() {
      const canvas = canvasRef.current
      if (!canvas || emotionLog.length < 2) return

      canvas.width = canvas.offsetWidth * window.devicePixelRatio
      canvas.height = 160 * window.devicePixelRatio
      const ctx = canvas.getContext('2d')
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio)

      const W = canvas.offsetWidth
      const H = 160

      ctx.fillStyle = '#111118'
      ctx.fillRect(0, 0, W, H)

      const maxTime = emotionLog[emotionLog.length - 1].time_s || 1

      for (let i = 1; i < emotionLog.length; i++) {
        const prev = emotionLog[i - 1]
        const curr = emotionLog[i]

        const x1 = (prev.time_s / maxTime) * W
        const x2 = (curr.time_s / maxTime) * W
        const y1 = H * 0.85 - prev.confidence * H * 0.65
        const y2 = H * 0.85 - curr.confidence * H * 0.65

        const gradient = ctx.createLinearGradient(0, 0, 0, H)
        gradient.addColorStop(0, (EMOTION_COLORS[curr.emotion] || '#666') + '44')
        gradient.addColorStop(1, 'transparent')
        ctx.beginPath()
        ctx.moveTo(x1, H)
        ctx.lineTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.lineTo(x2, H)
        ctx.closePath()
        ctx.fillStyle = gradient
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle = EMOTION_COLORS[curr.emotion] || '#666'
        ctx.lineWidth = 2.5
        ctx.lineJoin = 'round'
        ctx.stroke()
      }
    }

    drawWave()
  }, [emotionLog])

  function buildActivations() {
    const activations = {}
    const total = emotionLog.length || 1

    emotionLog.forEach(entry => {
      const region = EMOTION_REGIONS[entry.emotion]
      if (!region) return
      activations[region] = (activations[region] || 0) + (1 / total)
    })

    return activations
  }

  const activations = buildActivations()

  function formatTime(s) {
    const m = Math.floor(s / 60)
    const sec = String(s % 60).padStart(2, '0')
    return `${m}:${sec}`
  }

  if (stats.totalReadings === 0) {
    return (
      <div style={styles.container}>
        <p style={styles.logo}>insider</p>
        <p style={{ color: '#7a7a8a' }}>No data was recorded. Try again with better lighting.</p>
        <button style={styles.primaryBtn} onClick={onRestart}>Try again</button>
      </div>
    )
  }

  return (
    <div style={styles.container}>

      <div style={styles.header}>
        <p style={styles.logo}>insider</p>
        <h2 style={styles.movieTitle}>{movieTitle}</h2>
        <p style={styles.meta}>
          {stats.totalReadings} readings · {stats.swings} emotional shifts
        </p>
      </div>

      <div style={styles.section}>
        <p style={styles.sectionLabel}>Emotional arc</p>
        <canvas ref={canvasRef} style={styles.canvas} />
        <div style={styles.legend}>
          {stats.emotionBreakdown.map(({ emotion }) => (
            <div key={emotion} style={styles.legendItem}>
              <div style={{ ...styles.legendDot, background: EMOTION_COLORS[emotion] }} />
              <span>{EMOTION_NAMES[emotion]}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={styles.statsRow}>
        <div style={styles.statBox}>
          <p style={{ ...styles.statVal, color: EMOTION_COLORS[stats.dominantEmotion] }}>
            {EMOTION_NAMES[stats.dominantEmotion]}
          </p>
          <p style={styles.statLbl}>Dominant emotion</p>
        </div>
        <div style={styles.statBox}>
          <p style={styles.statVal}>{stats.swings}</p>
          <p style={styles.statLbl}>Emotional shifts</p>
        </div>
        <div style={styles.statBox}>
          <p style={styles.statVal}>{stats.avgConfidence}%</p>
          <p style={styles.statLbl}>Avg confidence</p>
        </div>
      </div>

      <div style={styles.section}>
        <p style={styles.sectionLabel}>Breakdown</p>
        {stats.emotionBreakdown.map(({ emotion, percentage }) => (
          <div key={emotion} style={styles.barRow}>
            <span style={styles.barLabel}>{EMOTION_NAMES[emotion]}</span>
            <div style={styles.barTrack}>
              <div style={{
                ...styles.barFill,
                width: `${percentage}%`,
                background: EMOTION_COLORS[emotion],
              }} />
            </div>
            <span style={styles.barPct}>{percentage}%</span>
          </div>
        ))}
      </div>

      <div style={styles.section}>
        <p style={styles.sectionLabel}>Notable moments</p>
        {stats.peaks.length === 0
          ? <p style={{ color: '#7a7a8a', fontSize: '13px' }}>No strong peaks detected.</p>
          : stats.peaks.map((peak, i) => (
            <div key={i} style={styles.peakRow}>
              <span style={styles.peakTime}>{formatTime(peak.time_s)}</span>
              <span style={{ ...styles.peakEmo, color: EMOTION_COLORS[peak.emotion] }}>
                {EMOTION_NAMES[peak.emotion]}
              </span>
              <span style={styles.peakConf}>{Math.round(peak.confidence * 100)}% intensity</span>
            </div>
          ))
        }
      </div>

      <div style={styles.insightBox}>
        <p style={styles.sectionLabel}>Insight</p>
        <p style={styles.insightText}>{insight}</p>
      </div>

      <BrainVisualization
        activations={activations}
        dominantEmotion={stats.dominantEmotion}
      />

      <button style={styles.primaryBtn} onClick={onRestart}>
        Track another movie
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
    padding: '2rem',
    fontFamily: 'Inter, sans-serif',
    gap: '1.5rem',
    maxWidth: '600px',
    margin: '0 auto',
  },
  header: { width: '100%', paddingBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.07)' },
  logo: { fontSize: '12px', letterSpacing: '0.15em', color: '#7f77dd', marginBottom: '6px' },
  movieTitle: { fontSize: '1.8rem', fontWeight: '300', letterSpacing: '-0.01em', marginBottom: '4px' },
  meta: { fontSize: '12px', color: '#7a7a8a', fontFamily: 'monospace' },
  section: { width: '100%' },
  sectionLabel: {
    fontSize: '10px', fontWeight: '600', letterSpacing: '0.15em',
    textTransform: 'uppercase', color: '#7a7a8a', marginBottom: '12px',
  },
  canvas: { width: '100%', height: '160px', borderRadius: '10px', display: 'block' },
  legend: { display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '10px' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#7a7a8a' },
  legendDot: { width: '8px', height: '8px', borderRadius: '50%' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', width: '100%' },
  statBox: {
    background: '#111118', border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: '12px', padding: '16px',
  },
  statVal: { fontFamily: 'monospace', fontSize: '20px', fontWeight: '700', marginBottom: '4px' },
  statLbl: { fontSize: '11px', color: '#7a7a8a' },
  barRow: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' },
  barLabel: { fontSize: '13px', color: '#7a7a8a', width: '72px', flexShrink: 0 },
  barTrack: { flex: 1, height: '6px', background: '#18181f', borderRadius: '3px', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: '3px', transition: 'width 1s ease' },
  barPct: { fontFamily: 'monospace', fontSize: '11px', color: '#7a7a8a', width: '36px', textAlign: 'right' },
  peakRow: {
    display: 'flex', alignItems: 'center', gap: '12px',
    padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)',
  },
  peakTime: { fontFamily: 'monospace', fontSize: '12px', color: '#7a7a8a', width: '40px' },
  peakEmo: { fontSize: '13px', fontWeight: '500', flex: 1 },
  peakConf: { fontFamily: 'monospace', fontSize: '11px', color: '#7a7a8a' },
  insightBox: {
    width: '100%', background: '#111118',
    border: '1px solid rgba(255,255,255,0.07)',
    borderLeft: '3px solid #7f77dd',
    borderRadius: '12px', padding: '1.25rem 1.5rem',
  },
  insightText: { fontSize: '14px', color: '#aaaabc', lineHeight: '1.7' },
  primaryBtn: {
    background: '#7f77dd', color: '#fff', border: 'none',
    borderRadius: '10px', fontFamily: 'Inter, sans-serif',
    fontSize: '15px', fontWeight: '500', padding: '14px 28px',
    cursor: 'pointer', width: '100%', marginBottom: '2rem',
  },
}

export default ResultsScreen