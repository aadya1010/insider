import { useState } from 'react'
import SetupScreen from './components/SetupScreen'
import LiveScreen from './components/LiveScreen'
import ResultsScreen from './components/ResultsScreen'

function App() {
  const [phase, setPhase] = useState('setup')
  const [movieTitle, setMovieTitle] = useState('')
  const [emotionLog, setEmotionLog] = useState([])

  return (
    <div>
      {phase === 'setup' && (
        <SetupScreen
          onStart={(title, stream) => {
            setMovieTitle(title)
            setPhase('live')
          }}
        />
      )}

      {phase === 'live' && (
        <LiveScreen
          movieTitle={movieTitle}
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
            setPhase('setup')
          }}
        />
      )}
    </div>
  )
}

export default App