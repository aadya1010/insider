import { useEffect, useState } from 'react'

// this hook takes the outputs of both detection hooks
// and returns one single fused emotion every 2 seconds
function useEmotionFusion(faceData, audioData, isActive) {

  // the final fused emotion that LiveScreen will actually use
  const [fusedEmotion, setFusedEmotion] = useState(null)

  // a human readable string explaining which source we're using
  // e.g. "face" or "audio" or "face + audio"
  const [source, setSource] = useState(null)

  useEffect(() => {
    if (!isActive) return

    const interval = setInterval(() => {
      const { detectedEmotion, confidence, faceDetected } = faceData
      const { audioEmotion, micReady } = audioData

      // ── CASE 1: face is visible and confident ──
      // if face-api found a face and is more than 60% sure
      // we trust the face completely — it's the most accurate signal
      if (faceDetected && confidence > 0.6) {
        setFusedEmotion(detectedEmotion)
        setSource('face')
        return
      }

      // ── CASE 2: face found but low confidence ──
      // face is visible but the model isn't very sure
      // if mic is also available, we blend both signals
      // face gets 60% weight, audio gets 40%
      // since we can't literally average emotion strings,
      // we pick face if they agree, audio if face confidence is weak
      if (faceDetected && confidence > 0.3 && micReady && audioEmotion) {
        if (detectedEmotion === audioEmotion) {
          // both signals agree — high confidence in this emotion
          setFusedEmotion(detectedEmotion)
          setSource('face + audio')
        } else {
          // signals disagree — trust face since it's more accurate
          setFusedEmotion(detectedEmotion)
          setSource('face')
        }
        return
      }

      // ── CASE 3: no face visible, fall back to audio ──
      // viewer looked away, covered face, or is in the dark
      // audio is our only signal — use it
      if (!faceDetected && micReady && audioEmotion) {
        setFusedEmotion(audioEmotion)
        setSource('audio')
        return
      }

      // ── CASE 4: nothing available ──
      // no face, no mic — log neutral
      // this can happen briefly at startup before models load
      setFusedEmotion('neutral')
      setSource(null)

    }, 2000)

    return () => clearInterval(interval)

  }, [faceData, audioData, isActive])

  return { fusedEmotion, source }
}

export default useEmotionFusion