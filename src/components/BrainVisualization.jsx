import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// EMOTION TO BRAIN REGION MAPPING
const EMOTION_REGIONS = {
  fearful:   'amygdala',
  angry:     'amygdala',
  sad:       'cingulate',
  happy:     'accumbens',
  surprised: 'prefrontal',
  disgusted: 'insula',
  neutral:   null,
}

const EMOTION_COLORS = {
  fearful:   '#7f77dd',
  angry:     '#e24b4a',
  sad:       '#4a9edd',
  happy:     '#f0a830',
  surprised: '#d45a8a',
  disgusted: '#4db87a',
  neutral:   '#888899',
}

// BrainVisualization receives:
// activations — object like { amygdala: 0.85, cingulate: 0.4 }
// dominantEmotion — the single most common emotion string
function BrainVisualization({ activations, dominantEmotion }) {

  // mountRef points to the <div> we'll inject the canvas into
  // we use a div rather than a canvas directly because Three.js
  // creates and manages its own canvas element internally
  const mountRef = useRef(null)

  useEffect(() => {
    const mountNode = mountRef.current
    if (!mountNode) return

    // ── STEP 1: SCENE SETUP ──
    // the scene is the empty 3D world everything lives in
    const scene = new THREE.Scene()

    // PerspectiveCamera(fov, aspectRatio, nearClip, farClip)
    // fov = field of view in degrees — 60 is close to natural human vision
    // aspectRatio = width divided by height of our container
    // nearClip = anything closer than 0.1 units is invisible
    // farClip = anything further than 1000 units is invisible
    const width = mountNode.offsetWidth
    const height = mountNode.offsetHeight
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000)

    // move the camera back so it can see the brain
    // by default everything is at position 0,0,0
    // if camera is also at 0,0,0 it would be inside the brain
    camera.position.z = 3.5

    // ── STEP 2: RENDERER ──
    // WebGLRenderer creates a <canvas> and draws our 3D scene onto it
    // antialias: true smooths out jagged edges
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })

    // alpha: true means the background is transparent
    // so our dark page background shows through
    renderer.setSize(width, height)

    // devicePixelRatio makes it sharp on retina/high-DPI screens
    renderer.setPixelRatio(window.devicePixelRatio)

    // inject the canvas Three.js created into our div
    mountNode.appendChild(renderer.domElement)

    // ── STEP 3: LIGHTING ──
    // without lights, everything appears black
    // we use three lights to create depth and mood

    // AmbientLight illuminates everything equally from all directions
    // think of it as the base brightness of the room
    // too bright = flat looking, too dark = can't see anything
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.15)
    scene.add(ambientLight)

    // PointLight is like a light bulb — emits in all directions from one point
    // first arg = color (white), second = intensity
    const keyLight = new THREE.PointLight(0xffffff, 1.2)
    keyLight.position.set(4, 6, 4)  // upper right front
    scene.add(keyLight)

    // cool blue fill light from the left
    // this gives the brain a slight sci-fi glow on one side
    const fillLight = new THREE.PointLight(0x8899ff, 0.5)
    fillLight.position.set(-4, 0, 2)
    scene.add(fillLight)

    // ── STEP 4: BUILD THE BRAIN GROUP ──
    // a Group is an empty container that holds multiple meshes
    // when you rotate/move the group, all meshes inside move together
    // this means we can spin the whole brain as one unit
    const brainGroup = new THREE.Group()
    scene.add(brainGroup)

    // ── OUTER CORTEX SHELL ──
    // SphereGeometry(radius, widthSegments, heightSegments)
    // more segments = smoother sphere, but more expensive to render
    // 32x32 is a good balance for a brain shape
    const cortexGeo = new THREE.SphereGeometry(1, 32, 32)

    // MeshPhongMaterial reacts to light — gives shiny/matte surfaces
    // MeshBasicMaterial ignores light — always same brightness
    // we use Phong for the outer shell so it catches highlights
    const cortexMat = new THREE.MeshPhongMaterial({
      color: 0x9988cc,
      transparent: true,
      opacity: 0.12,       // very transparent — lets us see inside
      wireframe: false,
      side: THREE.FrontSide,
    })

    // a Mesh combines geometry (shape) + material (appearance)
    const cortex = new THREE.Mesh(cortexGeo, cortexMat)

    // scale makes the sphere slightly wider than tall
    // brains are roughly oval, not perfectly round
    cortex.scale.set(1, 0.95, 0.85)
    brainGroup.add(cortex)

    // add a wireframe on top of the cortex for a tech/neural look
    const wireGeo = new THREE.SphereGeometry(1.01, 16, 16)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x7f77dd,
      transparent: true,
      opacity: 0.06,
      wireframe: true,   // renders only the edges, not the faces
    })
    const wireMesh = new THREE.Mesh(wireGeo, wireMat)
    wireMesh.scale.set(1, 0.95, 0.85)
    brainGroup.add(wireMesh)

    // ── STEP 5: BUILD BRAIN REGIONS ──
    // each region is a small mesh positioned inside the cortex shell
    // regions object stores references so we can animate them later
    const regions = {}

    function addRegion(name, geometry, position, scale) {
      // each region gets its own material instance
      // IMPORTANT: we don't share materials between regions
      // because we'll change each one's color independently
      const mat = new THREE.MeshPhongMaterial({
        color: 0x333344,       // dark idle color
        emissive: 0x000000,    // emissive = color the object glows with
        emissiveIntensity: 0,  // 0 = no glow, 1 = full glow
        transparent: true,
        opacity: 0.4,
        shininess: 80,
      })

      const mesh = new THREE.Mesh(geometry, mat)
      mesh.position.set(...position)  // spread array [x,y,z] as three args
      mesh.scale.set(...scale)
      brainGroup.add(mesh)

      // store reference by region name so we can access it later
      regions[name] = mesh
    }

    // amygdala — deep center, handles fear and anger
    // small sphere, positioned slightly left of center
    addRegion(
      'amygdala',
      new THREE.SphereGeometry(0.18, 16, 16),
      [-0.2, -0.15, 0.1],   // x, y, z position inside brain
      [1, 1, 1]
    )

    // accumbens — reward center, handles joy
    // slightly larger, center front
    addRegion(
      'accumbens',
      new THREE.SphereGeometry(0.15, 16, 16),
      [0.1, -0.1, 0.3],
      [1, 1, 1]
    )

    // cingulate — sadness and empathy processing
    // arc shape using a torus (donut geometry)
    // TorusGeometry(radius, tube, radialSegs, tubularSegs, arc)
    addRegion(
      'cingulate',
      new THREE.TorusGeometry(0.35, 0.06, 8, 20, Math.PI),
      [0, 0.2, 0],
      [1, 0.6, 0.5]
    )

    // prefrontal cortex — surprise, decision making
    // flattened sphere at the front of the brain
    addRegion(
      'prefrontal',
      new THREE.SphereGeometry(0.28, 16, 16),
      [0, 0.1, 0.65],
      [1.2, 0.7, 0.4]
    )

    // insula — disgust processing, sits on the side wall
    addRegion(
      'insula',
      new THREE.SphereGeometry(0.16, 16, 16),
      [0.55, 0, 0.1],
      [0.5, 0.8, 1]
    )

    // ── STEP 6: APPLY ACTIVATIONS ──
    // activations is an object like { amygdala: 0.85, cingulate: 0.4 }
    // we use it to set each region's glow color and intensity
    function applyActivations() {
      Object.entries(regions).forEach(([regionName, mesh]) => {
        const activation = activations[regionName] || 0

        // find which emotion activated this region
        // so we can use its color for the glow
        const emotion = Object.entries(EMOTION_REGIONS)
          .find(([, r]) => r === regionName)?.[0]

        const color = emotion ? EMOTION_COLORS[emotion] : '#888899'

        if (activation > 0.1) {
          // convert hex color string to Three.js Color object
          mesh.material.emissive = new THREE.Color(color)
          mesh.material.emissiveIntensity = activation * 1.2
          mesh.material.opacity = 0.4 + activation * 0.5
          mesh.material.color = new THREE.Color(color)
        } else {
          // region not active — dim and grey
          mesh.material.emissive = new THREE.Color(0x000000)
          mesh.material.emissiveIntensity = 0
          mesh.material.opacity = 0.25
          mesh.material.color = new THREE.Color(0x333344)
        }
      })
    }

    applyActivations()

    // ── STEP 7: ANIMATION LOOP ──
    // this function runs ~60 times per second
    // each call: rotate brain slightly, then render new frame
    function animate() {
      // requestAnimationFrame tells the browser:
      // "before you repaint the screen, call animate again"
      // this creates an infinite loop that syncs with screen refresh
      animationIdRef.current = requestAnimationFrame(animate)

      // rotate the whole brain group slowly on Y axis (left-right spin)
      brainGroup.rotation.y += 0.004

      // slight bobbing on X axis for organic feel
      brainGroup.rotation.x = Math.sin(Date.now() * 0.0005) * 0.08

      // render — takes the scene and camera and draws to canvas
      renderer.render(scene, camera)
    }

    animate()

    // ── STEP 8: CLEANUP ──
    // React runs this cleanup function when the component unmounts
    // (i.e. when the user navigates away from the results screen)
    // without cleanup, the animation loop would keep running forever
    // and the canvas would stay in memory — this is called a memory leak
    return () => {
      cancelAnimationFrame(animationIdRef.current)
      renderer.dispose()  // free GPU memory
      if (mountNode && renderer.domElement) {
        mountNode.removeChild(renderer.domElement)
      }
    }

  }, [activations, dominantEmotion])
  // re-run this effect if activations or dominantEmotion changes

  // animationIdRef stores the ID returned by requestAnimationFrame
  // we need it to cancel the loop in cleanup
  // defined outside useEffect so cleanup can access it
  const animationIdRef = useRef(null)

  return (
    <div style={styles.wrapper}>
      <p style={styles.label}>Brain activation map</p>
      {/* this div is the mount point — Three.js injects its canvas here */}
      <div ref={mountRef} style={styles.mount} />
      <div style={styles.regionLegend}>
        {Object.entries(activations)
          .filter(([, v]) => v > 0.1)
          .sort((a, b) => b[1] - a[1])
          .map(([region, intensity]) => {
            const emotion = Object.entries(EMOTION_REGIONS)
              .find(([, r]) => r === region)?.[0]
            return (
              <div key={region} style={styles.regionItem}>
                <div style={{
                  ...styles.regionDot,
                  background: EMOTION_COLORS[emotion] || '#888'
                }} />
                <span style={styles.regionName}>{region}</span>
                <span style={styles.regionPct}>
                  {Math.round(intensity * 100)}%
                </span>
              </div>
            )
          })}
      </div>
    </div>
  )
}

const styles = {
  wrapper: { width: '100%' },
  label: {
    fontSize: '10px', fontWeight: '600', letterSpacing: '0.15em',
    textTransform: 'uppercase', color: '#7a7a8a', marginBottom: '12px',
  },
  mount: {
    width: '100%',
    height: '320px',
    borderRadius: '16px',
    overflow: 'hidden',
    background: '#0a0a0f',
    border: '1px solid rgba(255,255,255,0.07)',
  },
  regionLegend: {
    display: 'flex', flexWrap: 'wrap',
    gap: '10px', marginTop: '12px',
  },
  regionItem: {
    display: 'flex', alignItems: 'center',
    gap: '6px', fontSize: '11px', color: '#7a7a8a',
  },
  regionDot: { width: '8px', height: '8px', borderRadius: '50%' },
  regionName: { textTransform: 'capitalize' },
  regionPct: { color: '#f0f0f5', fontFamily: 'monospace' },
}

export default BrainVisualization