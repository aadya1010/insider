import { useEffect, useRef, useState } from 'react'
import * as faceapi from 'face-api.js'

// This hook takes a video element and returns the current detected emotion
export default function useFaceDetection(videoRef, isActive) {

  // detectedEmotion holds the current top emotion e.g. 'happy', 'fearful'
  const [detectedEmotion, setDetectedEmotion] = useState(null)

  // confidence is a 0-1 number showing how sure the model is
  const [confidence, setConfidence] = useState(0)

  // faceDetected tells us whether a face is visible right now
  const [faceDetected, setFaceDetected] = useState(false)

  // modelsLoaded tells us whether face-api.js has finished downloading its AI models
  const [modelsLoaded, setModelsLoaded] = useState(false)

  // intervalRef stores the reference to our detection loop
  // so we can stop it cleanly when needed
  const intervalRef = useRef(null)

  // ── STEP 1: Load the AI models ──
  // This runs once when the hook is first used
  useEffect(() => {
    async function loadModels() {
      // face-api.js needs two separate model files:
      // 1. tinyFaceDetector — finds where the face is in the frame
      // 2. faceExpressionNet — reads the expression on that face
      // Both are hosted publicly on jsdelivr so we don't need to download anything
      const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights'

      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL)
      await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)

      setModelsLoaded(true)
    }

    loadModels()
  }, [])
  // the empty [] means: run this effect only once, when the component mounts

  // ── STEP 2: Start detection loop once models are ready and tracking is active ──
  useEffect(() => {

    // don't start if models aren't loaded yet
    if (!modelsLoaded) return

    // don't start if the parent component says we're not active
    if (!isActive) return

    // don't start if there's no video element to analyse
    if (!videoRef.current) return

    async function detect() {
      const video = videoRef.current

      // make sure the video is actually playing and has real frame data
      if (!video || video.readyState < 2) return

      // this is the core face-api.js call:
      // detectSingleFace — finds one face in the video frame
      // withFaceExpressions — also analyses the expression on it
      const result = await faceapi
        .detectSingleFace(
          video,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 224,       // smaller = faster, good enough for emotion
            scoreThreshold: 0.3  // minimum confidence to count as a detected face
          })
        )
        .withFaceExpressions()

      // if no face found, update state and return early
      if (!result) {
        setFaceDetected(false)
        return
      }

      setFaceDetected(true)

      // result.expressions is an object like:
      // { happy: 0.92, sad: 0.03, fearful: 0.01, ... }
      // we convert it to an array of [name, score] pairs and sort by score
      const expressions = Object.entries(result.expressions)
      const sorted = expressions.sort((a, b) => b[1] - a[1])

      // the first item after sorting is the dominant emotion
      const [topEmotion, topConfidence] = sorted[0]

      setDetectedEmotion(topEmotion)
      setConfidence(topConfidence)
    }

    // run detect() every 2000ms (every 2 seconds)
    // we don't need it faster — emotions don't change that quickly
    intervalRef.current = setInterval(detect, 2000)

    // ── CLEANUP ──
    // React calls this when the component unmounts or isActive changes
    // without this, the interval would keep running even after the user
    // navigates away, which would drain battery and cause errors
    return () => {
      clearInterval(intervalRef.current)
    }

  }, [modelsLoaded, isActive, videoRef])
  // this effect re-runs if any of these three values change

  // return everything LiveScreen needs to know
  return { detectedEmotion, confidence, faceDetected, modelsLoaded }
}
