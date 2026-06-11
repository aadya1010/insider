import { useEffect, useRef, useState } from 'react'

function useAudioDetection(isActive) {

  // the emotion inferred purely from sound
  const [audioEmotion, setAudioEmotion] = useState(null)

  // 0-1 value of how loud the mic is right now
  const [volume, setVolume] = useState(0)

  // whether the mic is connected and working
  const [micReady, setMicReady] = useState(false)

  // these refs hold the Web Audio API objects
  // we use refs because we need to access them in cleanup
  // but we don't want changes to them to trigger re-renders
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const micStreamRef = useRef(null)
  const animationFrameRef = useRef(null)

  // a rolling history of the last 10 volume readings
  // we use this to detect patterns over time, not just single spikes
  const volumeHistoryRef = useRef([])

  useEffect(() => {

    // don't do anything if the parent says we're not active
    if (!isActive) return

    async function setupMic() {
      try {
        // ask the browser for microphone access
        // audio: true means we want the raw mic stream
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        micStreamRef.current = stream

        // AudioContext is the Web Audio API's main object
        // think of it as the engine that processes all audio
        audioContextRef.current = new AudioContext()

        // createMediaStreamSource connects our mic stream
        // into the Web Audio processing graph
        const source = audioContextRef.current.createMediaStreamSource(stream)

        // AnalyserNode is what lets us read frequency and volume data
        // fftSize 256 means we get 128 frequency buckets to analyse
        // smaller fftSize = faster but less detailed
        analyserRef.current = audioContextRef.current.createAnalyser()
        analyserRef.current.fftSize = 256

        // connect mic → analyser
        // now the analyser is receiving the live mic audio
        source.connect(analyserRef.current)

        setMicReady(true)

        // start the analysis loop
        analyse()

      } catch(e) {
        // user denied mic access or mic not available
        // we fail silently — the app still works via face detection
        console.log('Mic not available:', e)
      }
    }

    function analyse() {
      const analyser = analyserRef.current
      if (!analyser) return

      // Uint8Array is a fixed-size array of numbers 0-255
      // each index represents a frequency bucket
      // frequencyBinCount is always fftSize / 2 = 128
      const dataArray = new Uint8Array(analyser.frequencyBinCount)

      function loop() {
        // getByteFrequencyData fills dataArray with current
        // frequency data from the mic — this is called every animation frame
        // (roughly 60 times per second)
        analyser.getByteFrequencyData(dataArray)

        // calculate average volume across all frequency buckets
        // reduce sums all values, then we divide by the array length
        // result is 0-255, we divide by 255 to get 0-1
        const avg = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length
        const normalizedVolume = avg / 255

        setVolume(normalizedVolume)

        // add current volume to our rolling history
        volumeHistoryRef.current.push(normalizedVolume)

        // keep only the last 10 readings
        // this gives us a ~160ms window of audio history
        if (volumeHistoryRef.current.length > 10) {
          volumeHistoryRef.current.shift()
        }

        // infer emotion from the volume pattern
        const emotion = inferEmotionFromAudio(normalizedVolume, volumeHistoryRef.current)
        setAudioEmotion(emotion)

        // requestAnimationFrame schedules the next loop call
        // this is better than setInterval for audio — it syncs
        // with the browser's repaint cycle and pauses when tab is hidden
        animationFrameRef.current = requestAnimationFrame(loop)
      }

      loop()
    }

    setupMic()

    // cleanup: stop everything when component unmounts or isActive turns false
    return () => {
      // cancel the animation frame loop
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      // stop all mic tracks so the browser stops recording
      // this removes the red recording indicator in the browser tab
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(track => track.stop())
      }
      // close the audio context to free up system resources
      if (audioContextRef.current) {
        audioContextRef.current.close()
      }
    }

  }, [isActive])

  return { audioEmotion, volume, micReady }
}

// ── EMOTION INFERENCE FROM AUDIO ──
// this runs outside the hook function because it's pure logic
// it doesn't need access to any React state or refs
function inferEmotionFromAudio(currentVolume, history) {

  // calculate the average of recent history
  const avg = history.reduce((s, v) => s + v, 0) / (history.length || 1)

  // calculate variance — how much the volume is jumping around
  // high variance means lots of ups and downs = agitation or excitement
  const variance = history.reduce((s, v) => s + Math.abs(v - avg), 0) / (history.length || 1)

  // sudden loud spike — something startled the viewer
  if (currentVolume > 0.6 && avg < 0.3) {
    return 'surprised'
  }

  // sustained high volume — laughing, talking excitedly, engaged
  if (avg > 0.45) {
    return 'happy'
  }

  // high variance but moderate volume — nervous, tense reactions
  if (variance > 0.12 && avg > 0.2) {
    return 'fearful'
  }

  // moderate steady volume — general engagement
  if (avg > 0.25) {
    return 'neutral'
  }

  // very quiet — silence, possibly sad or deeply focused
  if (avg < 0.05) {
    return 'sad'
  }

  return 'neutral'
}

export default useAudioDetection