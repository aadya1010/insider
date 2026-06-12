import { useState } from 'react'
import SetupScreen from './components/SetupScreen'
import LiveScreen from './components/LiveScreen'
import ResultsScreen from './components/ResultsScreen'

function App() {
  const [phase, setPhase] = useState('setup')
  const [movieTitle, setMovieTitle] = useState('')
  const [cameraStream, setCameraStream] = useState(null)
  const [emotionLog, setEmotionLog] = useState([])

  return (
    <div>
      {phase === 'setup' && (
        <SetupScreen
          onStart={(title, stream, mockLog = null) => {
            setMovieTitle(title)
            setCameraStream(stream)
            if (mockLog) {
              setEmotionLog(mockLog)
              setPhase('results')
            } else {
              setPhase('live')
            }
          }}
        />
      )}

      {phase === 'live' && (
        <LiveScreen
          movieTitle={movieTitle}
          cameraStream={cameraStream}
          onFinish={(log) => {
            setEmotionLog(log)
            setPhase('results')
          }}
        />
      )}

      {phase === 'results' && (
        <ResultsScreen
          movieTitle={movieTitle}
          emotionLog={emotionLog}
          onRestart={() => {
            setEmotionLog([])
            setMovieTitle('')
            setCameraStream(null)
            setPhase('setup')
          }}
        />
      )}
    </div>
  )
}

export default App