import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { store } from './scroll'

/* The campus as a real 3D model: boxes, pillars, balconies and a porch, each mapped to
   a straight-on photo elevation of the building. Lit by a sun with real shadows. */

// elevation image geometry (px in the cropped facade texture's source coordinates)
const TX0 = 16, TX1 = 1658, TY0 = 190, TY1 = 768       // crop box inside the 1672x941 elevation
const S = 0.03                                         // metres per source pixel
const CX = 837, GY = 762                               // facade centre x, ground line y (source px)
const X = (px) => (px - CX) * S
const Y = (py) => (GY - py) * S

const COL = { cream: '#d9c9a2', white: '#efe9db', blue: '#4b7fae', purple: '#7b2b7a', roof: '#9a958a', tan: '#e3c78f' }

// camera stops, one per page section: position and look-at target in metres
const CAM = [[-14, 10, 94], [-3, 3.6, 42], [-9.6, 2.4, 17], [-9.6, 2.4, 17], [30, 3.0, 50], [5, 3.2, 28], [10, 44, 66]]
const LOOK = [[2, 23, 6], [-8, 6.4, 0], [-9.6, 2.3, 0], [-9.6, 2.3, 0], [52, 3.0, 12], [-2, 6.2, 0], [10, 0, 6]]
// wide stops keep BOTH ends of the building (purple left block, maroon right block) in frame, centred on the middle
const FIT = [false, false, false, false, false, false, false]
const BUILDING_W = 56
const camCurve = new THREE.CatmullRomCurve3(CAM.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)
const lookCurve = new THREE.CatmullRomCurve3(LOOK.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)

const SUN_DAY = new THREE.Color('#fff1d6'), SUN_EVE = new THREE.Color('#ffb067')
const SKY_TOP_DAY = new THREE.Color('#4f8fe0'), SKY_HOR_DAY = new THREE.Color('#d6e8f7')
const SKY_TOP_EVE = new THREE.Color('#3a4a86'), SKY_HOR_EVE = new THREE.Color('#f2cba0')

// the loader stays up until every texture is in and a few frames have really been drawn
let texturesDone = false
THREE.DefaultLoadingManager.onLoad = () => { texturesDone = true }

function useTextures(mobile) {
  const gl = useThree((s) => s.gl)
  return useMemo(() => {
    const L = new THREE.TextureLoader()
    const t = L.load(mobile ? '/model/elevation_m.webp' : '/model/elevation.webp')
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    return { facade: t }
  }, [mobile, gl])
}

/* A box whose every vertex gets its UV from the facade elevation (planar, front projection). */
function Part({ x0, x1, y0, y1, z0, z1, mat, side = COL.cream, castShadow = true }) {
  const geo = useMemo(() => {
    const w = (x1 - x0) * S, h = (y1 - y0) * S, d = z1 - z0
    const g = new THREE.BoxGeometry(w, h, d)
    g.translate((X(x0) + X(x1)) / 2, (Y(y0) + Y(y1)) / 2, (z0 + z1) / 2)
    const p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const sx = p.getX(i) / S + CX, sy = GY - p.getY(i) / S
      uv.setXY(i, (sx - TX0) / (TX1 - TX0), (TY1 - sy) / (TY1 - TY0))
    }
    return g
  }, [x0, x1, y0, y1, z0, z1])
  const sideMat = useMemo(() => new THREE.MeshStandardMaterial({ color: side, roughness: 0.95 }), [side])
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  return <mesh geometry={geo} material={[sideMat, sideMat, sideMat, sideMat, mat, sideMat]} castShadow={castShadow} receiveShadow />
}

const STRIPS = [
  [22, 180, 218, COL.cream], [180, 358, 197, COL.purple], [358, 400, 245, COL.white],
  [400, 1000, 262, COL.blue], [1000, 1497, 262, COL.white], [1497, 1652, 228, COL.purple],
]
const PILLARS = [36, 134, 203, 270, 330, 388, 468, 552, 633, 722, 817, 914, 1012, 1107, 1205, 1306, 1403, 1502, 1606, 1645]

function SignText() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 220
    const g = c.getContext('2d'); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 1600, 220)
    g.fillStyle = '#7b2150'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '600 74px Georgia, "Times New Roman", serif'; g.fillText('SAVITABEN GIRDHARLAL MAYACHAND SHIROIYA', 800, 78)
    g.font = '500 76px Georgia, "Times New Roman", serif'; g.fillText('Senior Secondary School', 800, 160)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
  }, [])
  return <mesh position={[X(1200), Y(289), 0.66]}><planeGeometry args={[400 * S, 55 * S]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
}

function Wing() {
  // The left block returns toward the courtyard (the building is L-shaped). Inner face: arcade, balconies, windows.
  const cream = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: 0.95 }), [])
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f1ece0', roughness: 0.9 }), [])
  const blue = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a82b3', roughness: 0.85 }), [])
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#33414f', roughness: 0.35, metalness: 0.1 }), [])
  const purple = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7b2b7a', roughness: 0.9 }), [])
  const x0 = X(22), x1 = X(200), L = 30, H = 15.2
  const pillarZ = Array.from({ length: 9 }, (_, i) => 3.4 + i * 3.4)
  const bays = Array.from({ length: 8 }, (_, i) => 5.1 + i * 3.4)
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, H / 2, L / 2]} material={cream} castShadow receiveShadow><boxGeometry args={[x1 - x0, H, L]} /></mesh>
      <mesh position={[(x0 + x1) / 2, H + 0.15, L / 2]} material={white} castShadow><boxGeometry args={[x1 - x0 + 0.5, 0.3, L + 0.5]} /></mesh>
      {/* purple end wall */}
      <mesh position={[(x0 + x1) / 2, H * 0.62, L + 0.05]} material={purple} castShadow><boxGeometry args={[x1 - x0 - 1.2, H * 0.55, 0.3]} /></mesh>
      {pillarZ.map((z) => <mesh key={z} position={[x1 + 1.6, 3, z]} material={blue} castShadow><boxGeometry args={[0.42, 6, 0.42]} /></mesh>)}
      {/* floor slabs and balcony band on the inner face */}
      {[6.2, 10.4, 14.6].map((y) => <mesh key={y} position={[x1 + 0.9, y, L / 2]} material={white} castShadow><boxGeometry args={[2.0, 0.3, L]} /></mesh>)}
      {bays.map((z) => <mesh key={z} position={[x1 + 2.1, 1.9, z]} material={white} castShadow><boxGeometry args={[0.35, 1.2, 2.6]} /></mesh>)}
      {bays.map((z) => <mesh key={'b' + z} position={[x1 + 2.3, 1.95, z]} material={blue}><boxGeometry args={[0.08, 0.5, 1.9]} /></mesh>)}
      {[8.3, 12.5].flatMap((y) => bays.map((z) => <mesh key={y + '-' + z} position={[x1 + 0.05, y, z]} material={glass}><boxGeometry args={[0.1, 1.5, 1.4]} /></mesh>))}
      {bays.map((z) => <mesh key={'g' + z} position={[x1 + 0.05, 3.2, z]} material={glass}><boxGeometry args={[0.1, 1.7, 1.3]} /></mesh>)}
    </group>
  )
}

function Building({ facade }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: facade, roughness: 0.93, metalness: 0 }), [facade])
  const P = (props) => <Part mat={mat} {...props} />
  return (
    <group>
      {/* main body, stepped silhouette */}
      {STRIPS.map(([a, b, top, c]) => <P key={a} x0={a} x1={b} y0={top} y1={GY} z0={-10} z1={0} side={c} />)}
      {/* ground-floor arcade: pillars, arch band, balcony band */}
      {PILLARS.map((x) => <P key={x} x0={x - 8} x1={x + 8} y0={556} y1={GY} z0={0} z1={3.4} side={'#4a82b3'} />)}
      <P x0={22} x1={1652} y0={528} y1={558} z0={0} z1={3.4} side={COL.white} />
      <P x0={22} x1={1652} y0={600} y1={652} z0={0} z1={3.0} side={COL.white} />
      {/* entrance porch */}
      <P x0={407} x1={627} y0={498} y1={GY} z0={-0.2} z1={6.5} side={COL.white} />
      <P x0={430} x1={600} y0={528} y1={548} z0={6.5} z1={6.9} side={COL.white} />
      {/* upper balconies and signboard band */}
      <P x0={225} x1={370} y0={355} y1={530} z0={0} z1={2.8} side={COL.tan} />
      <P x0={1400} x1={1640} y0={400} y1={530} z0={0} z1={2.8} side={COL.tan} />
      <P x0={1000} x1={1400} y0={262} y1={300} z0={0} z1={0.6} side={COL.white} />
      <P x0={1000} x1={1400} y0={490} y1={530} z0={0} z1={1.6} side={COL.white} />
      <P x0={1497} x1={1652} y0={228} y1={365} z0={0} z1={1.4} side={COL.purple} />
      <SignText />
      <Wing />
      {/* rooftop pavilion */}
      <P x0={466} x1={580} y0={197} y1={262} z0={-6} z1={-1} side={COL.white} />
    </group>
  )
}

function Ground() {
  const [grass, paving] = useMemo(() => {
    const L = new THREE.TextureLoader()
    const mk = (u, rx, ry) => { const t = L.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
    return [mk('/model/grass.webp', 40, 128), mk('/model/paving.webp', 24, 1)]
  }, [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[700, 700]} /><meshStandardMaterial map={grass} color="#e8e8e8" roughness={1} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 9]} receiveShadow><planeGeometry args={[140, 11]} /><meshStandardMaterial map={paving} roughness={0.95} /></mesh>
    </group>
  )
}

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`
const skyFrag = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uHor; uniform float uTime; uniform float uTone;
  varying vec3 vDir;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHor, uTop, pow(h, 0.55));
    vec2 q = vDir.xz / (vDir.y + 0.25) * 1.3 + vec2(uTime * 0.01, 0.0);
    float c = smoothstep(0.55, 0.85, fbm(q)) * smoothstep(0.05, 0.3, h);
    col = mix(col, mix(vec3(1.0), vec3(1.0, 0.85, 0.7), uTone), c * 0.75);
    gl_FragColor = vec4(col, 1.0);
  }`

const STAND_COLORS = ['#2f7a4b', '#2f62b8', '#c43b3b', '#e8b92f']

function Stage() {
  // the open-fronted stage at the right end of the building, facing the field
  const cream = '#e9dcc0', deep = '#7c5b3b'
  return (
    <group position={[31.6, 0, 3]}>
      <mesh position={[0, 0.5, 3.4]} receiveShadow castShadow><boxGeometry args={[13, 1, 7]} /><meshStandardMaterial color="#cdbf9f" roughness={0.95} /></mesh>
      <mesh position={[0, 3.2, -0.5]} castShadow receiveShadow><boxGeometry args={[13, 6.4, 0.7]} /><meshStandardMaterial color={cream} roughness={0.95} /></mesh>
      <mesh position={[-6.3, 3.2, 3]} castShadow receiveShadow><boxGeometry args={[0.7, 6.4, 7.4]} /><meshStandardMaterial color={cream} roughness={0.95} /></mesh>
      <mesh position={[6.3, 3.2, 3]} castShadow receiveShadow><boxGeometry args={[0.7, 6.4, 7.4]} /><meshStandardMaterial color={cream} roughness={0.95} /></mesh>
      <mesh position={[0, 5.5, 3]} castShadow><boxGeometry args={[13.4, 1.8, 7.6]} /><meshStandardMaterial color={cream} roughness={0.95} /></mesh>
      <mesh position={[0, 4.9, 6.85]}><boxGeometry args={[13.4, 0.7, 0.12]} /><meshStandardMaterial color="#9b2a3f" roughness={0.8} /></mesh>
      <mesh position={[-3.2, 5.9, 6.85]}><boxGeometry args={[3, 1.0, 0.1]} /><meshStandardMaterial color="#2a2623" roughness={0.5} /></mesh>
      <mesh position={[3.2, 5.9, 6.85]}><boxGeometry args={[3, 1.0, 0.1]} /><meshStandardMaterial color="#2a2623" roughness={0.5} /></mesh>
      <mesh position={[0, 0.4, 7.2]}><boxGeometry args={[4, 0.35, 1.2]} /><meshStandardMaterial color="#cdbf9f" roughness={0.95} /></mesh>
      <mesh position={[0, 3.2, -0.12]}><boxGeometry args={[5, 3.4, 0.06]} /><meshStandardMaterial color={deep} roughness={0.9} /></mesh>
    </group>
  )
}

function Stands() {
  // Four stepped seating blocks (house colours) along the right edge of the field, facing it, with a shade roof.
  const mats = useMemo(() => STAND_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })), [])
  const grey = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b9b6ad', roughness: 0.95 }), [])
  const roof = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2f6b3e', roughness: 0.8, transparent: true, opacity: 0.92 }), [])
  const post = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a5f66', roughness: 0.6, metalness: 0.4 }), [])
  const SEG = 8, GAP = 2.4, X0 = 46, Z0 = 16
  const items = []
  for (let i = 0; i < 4; i++) {
    const z = Z0 + i * (SEG + GAP) + SEG / 2
    for (let k = 0; k < 4; k++) items.push({ key: `${i}-${k}`, p: [X0 + k * 0.95 + 0.5, (k + 1) * 0.28, z], s: [0.95, (k + 1) * 0.56, SEG], m: mats[i] })
    if (i < 3) {
      const gz = z + SEG / 2 + GAP / 2
      for (let k = 0; k < 4; k++) items.push({ key: `g${i}-${k}`, p: [X0 + k * 0.95 + 0.5, (k + 1) * 0.28, gz], s: [0.95, (k + 1) * 0.56, GAP], m: grey })
    }
  }
  const total = 4 * SEG + 3 * GAP, zc = Z0 + total / 2
  return (
    <group>
      {items.map((it) => <mesh key={it.key} position={it.p} material={it.m} castShadow receiveShadow><boxGeometry args={it.s} /></mesh>)}
      <mesh position={[X0 + 2.6, 4.6, zc]} material={roof} castShadow><boxGeometry args={[6.2, 0.12, total + 1]} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[X0 + 5.4, 2.3, Z0 + (i * total) / 4]} material={post} castShadow><boxGeometry args={[0.14, 4.6, 0.14]} /></mesh>)}
    </group>
  )
}

const TREE_DEFS = {
  ashoka1: { aspect: 153 / 640 }, ashoka2: { aspect: 344 / 640 }, neem: { aspect: 640 / 595 }, raintree: { aspect: 640 / 546 },
}

function buildTrees() {
  let seed = 11
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const out = []
  // the row of Ashoka trees in front of the arcade, as on the real campus
  for (let i = 0; i < 10; i++) out.push({ k: i % 2 ? 'ashoka2' : 'ashoka1', x: X(760 + i * 93) + (r() - 0.5) * 0.6, z: 6.2 + r() * 0.5, h: 8.2 + r() * 1.4 })
  // shade trees behind and beside the campus
  for (let i = 0; i < 9; i++) out.push({ k: i % 2 ? 'neem' : 'raintree', x: -62 + i * 15.5 + (r() - 0.5) * 5, z: -17 - r() * 8, h: 13 + r() * 4 })
  for (let i = 0; i < 12; i++) out.push({ k: r() > 0.5 ? 'neem' : 'raintree', x: (i % 2 ? 1 : -1) * (62 + r() * 40), z: -6 + r() * 70, h: 12 + r() * 5 })
  for (let i = 0; i < 10; i++) out.push({ k: r() > 0.5 ? 'neem' : 'raintree', x: -80 + i * 17 + r() * 6, z: 150 + r() * 10, h: 14 + r() * 4 })
  for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + r() * 0.1, d = 175 + r() * 45; out.push({ k: r() > 0.5 ? 'neem' : 'raintree', x: Math.cos(a) * d, z: 30 + Math.sin(a) * d, h: 17 + r() * 8 }) }
  return out
}

function Trees() {
  const refs = useRef([])
  const list = useMemo(buildTrees, [])
  const mats = useMemo(() => {
    const L = new THREE.TextureLoader(), m = {}
    for (const k of Object.keys(TREE_DEFS)) {
      const t = L.load(`/model/${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
      m[k] = {
        mat: new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide, toneMapped: true }),
        depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.45 }),
      }
    }
    return m
  }, [])
  useFrame(({ camera }) => {
    refs.current.forEach((m, i) => { if (m) m.rotation.y = Math.atan2(camera.position.x - list[i].x, camera.position.z - list[i].z) })
  })
  return list.map((t, i) => (
    <mesh key={i} ref={(el) => (refs.current[i] = el)} position={[t.x, t.h / 2, t.z]} material={mats[t.k].mat} customDepthMaterial={mats[t.k].depth} castShadow>
      <planeGeometry args={[t.h * TREE_DEFS[t.k].aspect, t.h]} />
    </mesh>
  ))
}

function Rig({ onReady }) {
  const { camera, size, gl, scene } = useThree()
  const mobile = size.width < 800
  const tex = useTextures(mobile)
  const sun = useRef(), hemi = useRef(), sky = useRef(), cur = useRef(0), look = useRef({ v: new THREE.Vector3(), init: false })
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), c: new THREE.Color() }), [])
  useEffect(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; scene.fog = new THREE.FogExp2('#d6e8f7', 0.0042); }, [])
  const frames = useRef(0), told = useRef(false)
  useFrame(({ clock }, dt) => {
    if (!told.current && texturesDone && ++frames.current > 4) { told.current = true; onReady?.() }
    const t = store.stop
    const prev = cur.current
    // critically-damped follow: the camera eases toward the scroll position instead of snapping to it
    cur.current = store.reduced ? t : prev + (t - prev) * (1 - Math.exp(-dt * 2.4))
    const s = cur.current, vel = dt > 0 ? (s - prev) / dt : 0
    store.cur = s
    // dwell at each stop, glide in between (ease in-out inside the middle 64% of every segment)
    const i = Math.min(Math.floor(s), CAM.length - 2), f = THREE.MathUtils.clamp(s - i, 0, 1)
    const g = THREE.MathUtils.clamp((f - 0.18) / 0.64, 0, 1), eased = g * g * g * (g * (g * 6 - 15) + 10)
    const k = THREE.MathUtils.clamp((i + (s >= CAM.length - 1 ? 1 : eased)) / (CAM.length - 1), 0, 1)
    camCurve.getPoint(k, tmp.p); lookCurve.getPoint(k, tmp.l)
    // the look-at target trails the camera a little, which reads as a real camera operator
    if (!look.current.init) { look.current.v.copy(tmp.l); look.current.init = true }
    look.current.v.lerp(tmp.l, store.reduced ? 1 : 1 - Math.exp(-dt * 4.2)); tmp.l.copy(look.current.v)
    const asp = size.width / size.height
    if (asp < 1) { const k = 1 + (1 - asp) * 0.9; tmp.p.x = tmp.l.x + (tmp.p.x - tmp.l.x) * k; tmp.p.z = tmp.l.z + (tmp.p.z - tmp.l.z) * k; tmp.p.y = Math.max(tmp.p.y, 2.2) }
    if (asp < 1 && s < 1) tmp.l.y += (1 - s) * 9   // phones: seat the building under the headline
    // pull back on wide stops until the whole building (both ends) fits the screen width
    const wFit = THREE.MathUtils.lerp(FIT[Math.floor(s)] ? 1 : 0, FIT[Math.min(FIT.length - 1, Math.ceil(s))] ? 1 : 0, s - Math.floor(s))
    if (wFit > 0) {
      const fov = asp < 1 ? 54 : 38, need = (BUILDING_W / 2) / (Math.tan(THREE.MathUtils.degToRad(fov / 2)) * asp)
      const dir = tmp.p.clone().sub(tmp.l), flat = Math.hypot(dir.x, dir.z), want = Math.max(flat, Math.min(need, asp < 1 ? 92 : 200))
      const k2 = THREE.MathUtils.lerp(1, want / flat, wFit)
      dir.x *= k2; dir.z *= k2; tmp.p.copy(tmp.l).add(dir)
    }
    // pointer parallax, a gentle idle drift, and a little roll + lens widening while the camera is moving
    const sway = store.reduced ? 0 : 1
    tmp.p.x += store.px * 1.2 + Math.sin(clock.elapsedTime * 0.35) * 0.18 * sway
    tmp.p.y += store.py * 0.5 + Math.sin(clock.elapsedTime * 0.27) * 0.1 * sway
    camera.position.copy(tmp.p); camera.lookAt(tmp.l)
    const mv = THREE.MathUtils.clamp(Math.abs(vel) * 0.9, 0, 1)
    camera.rotation.z += THREE.MathUtils.clamp(-vel * 0.012, -0.03, 0.03) * sway
    camera.fov = (asp < 1 ? 54 : 38) + mv * 3.5 * sway; camera.updateProjectionMatrix()
    const tone = THREE.MathUtils.smoothstep(s, 3.6, 5)
    sun.current.color.copy(SUN_DAY).lerp(SUN_EVE, tone)
    sun.current.intensity = THREE.MathUtils.lerp(2.6, 2.3, tone)
    sun.current.position.set(-34, THREE.MathUtils.lerp(46, 22, tone), 44)
    hemi.current.intensity = THREE.MathUtils.lerp(0.95, 0.9, tone)
    const u = sky.current.material.uniforms
    u.uTop.value.copy(SKY_TOP_DAY).lerp(SKY_TOP_EVE, tone); u.uHor.value.copy(SKY_HOR_DAY).lerp(SKY_HOR_EVE, tone)
    u.uTone.value = tone; u.uTime.value = clock.elapsedTime
    scene.fog.color.copy(u.uHor.value); scene.fog.density = size.width / size.height < 1 ? 0.0022 : 0.0042
  })
  return (
    <>
      <mesh ref={sky} scale={[-1, 1, 1]}>
        <sphereGeometry args={[400, 32, 16]} />
        <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} side={THREE.BackSide} depthWrite={false}
          uniforms={{ uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uTime: { value: 0 }, uTone: { value: 0 } }} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#cfe2ff', '#6b7f48', 0.95]} />
      <directionalLight ref={sun} castShadow intensity={2.6} position={[-34, 46, 44]}
        shadow-mapSize={[mobile ? 1024 : 2048, mobile ? 1024 : 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04}
        shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={5} shadow-camera-far={140} />
      <Building facade={tex.facade} />
      <Ground />
      <Stands />
      <Stage />
      <Trees />
    </>
  )
}

export default function Scene({ onReady }) {
  const mobile = typeof window !== 'undefined' && window.innerWidth < 800
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ fov: 40, near: 0.5, far: 900, position: CAM[0] }}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }} aria-hidden="true">
      <Rig onReady={onReady} />
    </Canvas>
  )
}
