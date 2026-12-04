import * as THREE from 'three'

/* =========================================================
   CORE STRIKE — original 5v5 robot tactical shooter
   ========================================================= */
const $ = id => document.getElementById(id)
const rnd = (a, b) => a + Math.random() * (b - a)
const cl = (v, a, b) => Math.max(a, Math.min(b, v))
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window

/* ---------------- map ---------------- */
const MW = 32, MH = 32, TS = 4, WALL_H = 6, CRATE_H = 2.6
const grid = []
for (let y = 0; y < MH; y++) { grid.push([]); for (let x = 0; x < MW; x++) grid[y].push('#') }
const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = c }
rect(1, 2, 9, 10, 'a'); rect(22, 2, 30, 10, 'b')
rect(12, 1, 19, 4, 'D'); rect(9, 2, 12, 4, '.'); rect(19, 2, 22, 4, '.')
rect(13, 5, 18, 25, '.')
rect(2, 11, 5, 27, '.'); rect(2, 24, 12, 27, '.')
rect(26, 11, 29, 27, '.'); rect(19, 24, 29, 27, '.')
rect(6, 14, 12, 16, '.'); rect(19, 14, 25, 16, '.')
rect(10, 26, 21, 30, 'T')
for (const [x, y] of [[4, 5], [5, 5], [7, 8], [2, 9], [25, 6], [26, 6], [28, 4], [29, 9], [15, 12], [16, 19], [3, 18], [28, 20], [8, 25], [23, 25], [17, 8]]) grid[y][x] = 'c'
const tempSolid = new Map()
const solid = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH || grid[y][x] === '#' || grid[y][x] === 'c' || tempSolid.has(y * MW + x)
const tileAt = (px, pz) => [Math.floor(px / TS), Math.floor(pz / TS)]
const tileC = (x, y) => new THREE.Vector3(x * TS + TS / 2, 0, y * TS + TS / 2)
const tilesOf = c => { const L = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (grid[y][x] === c) L.push([x, y]); return L }
const SITE = { a: tilesOf('a'), b: tilesOf('b') }
const siteOf = (px, pz) => { const [x, y] = tileAt(px, pz); const c = grid[y] && grid[y][x]; return c === 'a' || c === 'b' ? c : null }
const siteCenter = s => { const L = SITE[s]; let x = 0, y = 0; for (const t of L) { x += t[0]; y += t[1] } return tileC(x / L.length - .5 + .5, y / L.length - .5 + .5) }

/* A* */
function path(from, to) {
  const [sx, sy] = tileAt(from.x, from.z), [tx, ty] = tileAt(to.x, to.z)
  if (solid(tx, ty)) return [to.clone()]
  const key = (x, y) => y * MW + x, open = [[sx, sy]], g = new Map([[key(sx, sy), 0]]), came = new Map(), f = new Map([[key(sx, sy), 0]])
  const h = (x, y) => Math.abs(x - tx) + Math.abs(y - ty)
  let guard = 0
  while (open.length && guard++ < 2000) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (f.get(key(...open[i])) < f.get(key(...open[bi]))) bi = i
    const [cx, cy] = open.splice(bi, 1)[0]
    if (cx === tx && cy === ty) { const out = []; let k = key(cx, cy); while (came.has(k)) { out.unshift(tileC(k % MW, Math.floor(k / MW))); k = came.get(k) } out.push(to.clone()); return out }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy; if (solid(nx, ny)) continue
      if (dx && dy && (solid(cx + dx, cy) || solid(cx, cy + dy))) continue
      const ng = g.get(key(cx, cy)) + (dx && dy ? 1.414 : 1), nk = key(nx, ny)
      if (ng < (g.has(nk) ? g.get(nk) : 1e9)) { g.set(nk, ng); f.set(nk, ng + h(nx, ny)); came.set(nk, key(cx, cy)); if (!open.some(o => o[0] === nx && o[1] === ny)) open.push([nx, ny]) }
    }
  }
  return [to.clone()]
}

/* 2D ray vs grid: distance to first solid tile along (dx,dz) from (x,z) */
function wallDist(x, z, dx, dz, max = 200) {
  const len = Math.hypot(dx, dz); if (len < 1e-6) return max
  dx /= len; dz /= len
  let mx = Math.floor(x / TS), mz = Math.floor(z / TS)
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1
  const tdx = Math.abs(TS / dx), tdz = Math.abs(TS / dz)
  let tmx = dx !== 0 ? ((dx > 0 ? (mx + 1) * TS - x : x - mx * TS) / Math.abs(dx)) : 1e9
  let tmz = dz !== 0 ? ((dz > 0 ? (mz + 1) * TS - z : z - mz * TS) / Math.abs(dz)) : 1e9
  let t = 0
  for (let i = 0; i < 200; i++) {
    if (tmx < tmz) { t = tmx; tmx += tdx; mx += sx } else { t = tmz; tmz += tdz; mz += sz }
    if (t > max) return max
    if (solid(mx, mz)) return t
  }
  return max
}
const smokes = []
function smokeBlocks(a, b) {
  for (const s of smokes) {
    const abx = b.x - a.x, abz = b.z - a.z, L2 = abx * abx + abz * abz || 1
    const u = cl(((s.pos.x - a.x) * abx + (s.pos.z - a.z) * abz) / L2, 0, 1)
    const px = a.x + abx * u - s.pos.x, pz = a.z + abz * u - s.pos.z
    if (px * px + pz * pz < (s.r * .9) ** 2) return true
  }
  return false
}
function los(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z); return wallDist(a.x, a.z, b.x - a.x, b.z - a.z, d) >= d - .05 && !smokeBlocks(a, b) }

/* ---------------- renderer & scene ---------------- */
const canvas = $('c')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2))
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
renderer.outputColorSpace = THREE.SRGBColorSpace
const scene = new THREE.Scene()
scene.background = new THREE.Color('#9fc4e8'); scene.fog = new THREE.Fog('#9fc4e8', 60, 150)
const camera = new THREE.PerspectiveCamera(78, 1, .05, 300)
scene.add(camera)
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
addEventListener('resize', resize); resize()

/* sky dome gradient */
{
  const g = new THREE.SphereGeometry(250, 24, 12), c = document.createElement('canvas'); c.width = 4; c.height = 256
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3f7fd6'); gr.addColorStop(.5, '#9fc4e8'); gr.addColorStop(.55, '#e8d8c0'); gr.addColorStop(1, '#c9b89e'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })); sky.position.set(MW * TS / 2, 0, MH * TS / 2); scene.add(sky)
}
scene.add(new THREE.HemisphereLight('#dfefff', '#8a7a62', 1.1))
const sun = new THREE.DirectionalLight('#fff3dc', 2.4)
sun.position.set(MW * TS / 2 + 40, 70, MH * TS / 2 - 30); sun.target.position.set(MW * TS / 2, 0, MH * TS / 2)
sun.castShadow = true; sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 200 }); sun.shadow.bias = -0.0008
scene.add(sun, sun.target)

/* procedural textures */
function makeTex(draw, w = 256, h = 256, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
const noise = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3) } }
const wallTex = makeTex((x, w, h) => {
  x.fillStyle = '#d9cdb8'; x.fillRect(0, 0, w, h); noise(x, w, h, 1400, .06)
  x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * h / 4); x.lineTo(w, i * h / 4); x.stroke() }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) { const xx = (i * w / 2 + (r % 2) * w / 4) % w; x.beginPath(); x.moveTo(xx, r * h / 4); x.lineTo(xx, (r + 1) * h / 4); x.stroke() }
  x.fillStyle = '#8f8270'; x.fillRect(0, h - 22, w, 22)
}, 256, 256, [1, 1.5])
const floorTex = makeTex((x, w, h) => {
  x.fillStyle = '#b9ab92'; x.fillRect(0, 0, w, h); noise(x, w, h, 2500, .07)
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; for (let i = 0; i <= 2; i++) { x.beginPath(); x.moveTo(0, i * h / 2); x.lineTo(w, i * h / 2); x.stroke(); x.beginPath(); x.moveTo(i * w / 2, 0); x.lineTo(i * w / 2, h); x.stroke() }
}, 256, 256, [MW / 2, MH / 2])
const crateTex = makeTex((x, w, h) => {
  x.fillStyle = '#6f8a5a'; x.fillRect(0, 0, w, h); noise(x, w, h, 900, .08)
  x.strokeStyle = '#3f5232'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.lineWidth = 10; x.beginPath(); x.moveTo(10, 10); x.lineTo(w - 10, h - 10); x.stroke()
  x.fillStyle = '#f2c23a'; x.fillRect(w / 2 - 30, h / 2 - 9, 60, 18)
})
const siteTex = l => makeTex((x, w, h) => { x.clearRect(0, 0, w, h); x.font = 'bold 200px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(l, w / 2, h / 2 + 10) }, 256, 256)

/* floor */
{
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(MW * TS, MH * TS), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .95 }))
  fl.rotation.x = -Math.PI / 2; fl.position.set(MW * TS / 2, 0, MH * TS / 2); fl.receiveShadow = true; scene.add(fl)
  for (const s of ['a', 'b']) {
    const L = SITE[s]; let x0 = 99, x1 = 0, y0 = 99, y1 = 0; for (const [x, y] of L) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const w = (x1 - x0 + 1) * TS, d = (y1 - y0 + 1) * TS
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: s === 'a' ? '#d27a4a' : '#4a8ad2', roughness: .9, transparent: true, opacity: .35 }))
    pad.rotation.x = -Math.PI / 2; pad.position.set(x0 * TS + w / 2, .02, y0 * TS + d / 2); pad.receiveShadow = true; scene.add(pad)
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: siteTex(s.toUpperCase()), transparent: true, depthWrite: false }))
    lab.rotation.x = -Math.PI / 2; lab.position.set(x0 * TS + w / 2, .04, y0 * TS + d / 2); scene.add(lab)
  }
}
/* walls + crates (instanced) */
{
  const wallTiles = [], crateTiles = []
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (grid[y][x] === 'c') crateTiles.push([x, y])
    if (grid[y][x] !== '#') continue
    let near = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && grid[ny][nx] !== '#') near = true }
    if (near) wallTiles.push([x, y])
  }
  const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(TS, WALL_H, TS), new THREE.MeshStandardMaterial({ map: wallTex, roughness: .85 }), wallTiles.length)
  const m = new THREE.Matrix4(); wallTiles.forEach(([x, y], i) => { m.makeTranslation(x * TS + TS / 2, WALL_H / 2, y * TS + TS / 2); wm.setMatrixAt(i, m) })
  wm.castShadow = wm.receiveShadow = true; scene.add(wm)
  const cm = new THREE.InstancedMesh(new THREE.BoxGeometry(TS * .92, CRATE_H, TS * .92), new THREE.MeshStandardMaterial({ map: crateTex, roughness: .8 }), crateTiles.length)
  crateTiles.forEach(([x, y], i) => { m.makeTranslation(x * TS + TS / 2, CRATE_H / 2, y * TS + TS / 2); cm.setMatrixAt(i, m) })
  cm.castShadow = cm.receiveShadow = true; scene.add(cm)
  // neon trims on top of walls
  const trim = new THREE.InstancedMesh(new THREE.BoxGeometry(TS, .12, TS), new THREE.MeshBasicMaterial({ color: '#5ff3ff' }), wallTiles.length)
  wallTiles.forEach(([x, y], i) => { m.makeTranslation(x * TS + TS / 2, WALL_H + .06, y * TS + TS / 2); trim.setMatrixAt(i, m) }); scene.add(trim)
}
/* temporary wall (Bastion ability) */
const barrierMat = new THREE.MeshStandardMaterial({ color: '#7fdcff', emissive: '#1a8ac0', emissiveIntensity: .8, transparent: true, opacity: .75, roughness: .2 })

/* ---------------- audio ---------------- */
let AC = null
const audio = () => { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC }
function noiseBurst(dur, freq, vol, q = 1, type = 'lowpass', pan = 0) {
  const a = audio(); if (!a) return
  const n = a.sampleRate * dur | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2)
  const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const gn = a.createGain(); gn.gain.value = vol; let node = gn
  if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = cl(pan, -1, 1); gn.connect(p); node = p }
  s.connect(f); f.connect(gn); node.connect(a.destination); s.start()
}
function tone(f, d = .08, type = 'square', v = .05, slide = 0) {
  const a = audio(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.type = type; o.frequency.value = f
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), a.currentTime + d)
  gn.gain.value = v; gn.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + d)
}
const SFX = {
  shot: (g, vol = 1, pan = 0) => { noiseBurst(g.snd[0], g.snd[1], .5 * vol, 1, 'lowpass', pan); tone(g.snd[2], .06, 'square', .05 * vol, .4) },
  hit: () => tone(1500, .05, 'sine', .08), head: () => { tone(1900, .07, 'sine', .1); tone(2600, .09, 'sine', .07) },
  kill: () => { tone(880, .08, 'triangle', .1); setTimeout(() => tone(1320, .12, 'triangle', .1), 70) },
  hurt: () => noiseBurst(.12, 500, .4), reload: () => { tone(300, .05, 'square', .04); setTimeout(() => tone(500, .05, 'square', .04), 250) },
  beep: () => tone(1800, .06, 'sine', .07), step: (v = .05) => noiseBurst(.05, 900, v),
  ab: () => tone(600, .25, 'sawtooth', .05, 2.5), boom: () => { noiseBurst(1.4, 300, .9); tone(60, 1, 'sine', .3, .5) },
  click: () => tone(900, .03, 'square', .04), buy: () => { tone(700, .06, 'triangle', .07); setTimeout(() => tone(1050, .08, 'triangle', .07), 60) },
}

/* ---------------- weapons ---------------- */
const GUNS = {
  pulse: { n: 'Pulse', t: 'Pistol', cost: 0, dmg: 26, hs: 3.5, rate: 4.5, mag: 12, reload: 1.4, spread: .012, bloom: .012, auto: false, kick: .012, range: 50, col: '#3a3f4a', acc: '#5ff3ff', snd: [.12, 2200, 180] },
  hornet: { n: 'Hornet', t: 'SMG', cost: 1500, dmg: 22, hs: 2.6, rate: 12, mag: 25, reload: 2, spread: .022, bloom: .006, auto: true, kick: .006, range: 40, col: '#2c3340', acc: '#ffd24a', snd: [.08, 2600, 220] },
  breaker: { n: 'Breaker', t: 'Shotgun', cost: 1700, dmg: 16, hs: 1.6, rate: 1.3, mag: 6, reload: 2.4, spread: .07, bloom: 0, auto: false, pellets: 9, kick: .04, range: 25, col: '#4a3a2c', acc: '#ff8a3a', snd: [.25, 900, 90] },
  vanguard: { n: 'Vanguard', t: 'Rifle', cost: 2900, dmg: 40, hs: 4, rate: 9, mag: 25, reload: 2.3, spread: .006, bloom: .009, auto: true, kick: .011, range: 80, col: '#2a2f38', acc: '#ff5af0', snd: [.14, 1600, 140] },
  longshot: { n: 'Longshot', t: 'Sniper', cost: 4500, dmg: 150, hs: 1.7, rate: .75, mag: 5, reload: 3, spread: .09, bloom: 0, auto: false, scope: true, kick: .05, range: 150, col: '#22272e', acc: '#7fffa0', snd: [.35, 1100, 70] },
}
const SHIELDS = [{ n: 'Light Shield', v: 25, cost: 400 }, { n: 'Heavy Shield', v: 50, cost: 1000 }]

function gunModel(id, fp = false) {
  const G = GUNS[id], grp = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: G.col, roughness: .45, metalness: .6 })
  const acc = new THREE.MeshStandardMaterial({ color: G.acc, emissive: G.acc, emissiveIntensity: .9, roughness: .3 })
  const B = (w, h, d, x, y, z, m = mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = !fp; grp.add(b); return b }
  const L = { pulse: .32, hornet: .48, breaker: .72, vanguard: .78, longshot: 1.05 }[id]
  B(.075, .1, L, 0, 0, -L / 2)                         // body
  B(.06, .14, .07, 0, -.11, -.06)                       // grip
  B(.02, .02, L * .8, 0, .062, -L / 2, acc)             // neon rail
  B(.035, .035, .14, 0, .015, -L - .06)                 // barrel tip
  if (id !== 'pulse') B(.065, .09, .16, 0, -.01, .1)    // stock
  if (id === 'hornet' || id === 'vanguard') B(.045, .14, .07, 0, -.12, -L * .45) // mag
  if (id === 'breaker') B(.07, .05, .25, 0, -.07, -L * .65, acc)
  if (id === 'longshot') { B(.05, .05, .32, 0, .1, -L * .45); B(.06, .06, .02, 0, .1, -L * .45 - .16, acc) }
  grp.userData.len = L
  return grp
}

/* ---------------- robots ---------------- */
const TEAM_COL = [{ body: '#e8edf5', accent: '#3aa0ff', visor: '#5fd0ff' }, { body: '#2d2f38', accent: '#ff4a5a', visor: '#ff6a3a' }]
function robot(team, gun) {
  const T = TEAM_COL[team], g = new THREE.Group()
  const mb = new THREE.MeshStandardMaterial({ color: T.body, roughness: .5, metalness: .3 })
  const ma = new THREE.MeshStandardMaterial({ color: T.accent, roughness: .4, metalness: .2 })
  const mv = new THREE.MeshStandardMaterial({ color: T.visor, emissive: T.visor, emissiveIntensity: 1.4 })
  const box = (w, h, d, m, parent = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; parent.add(b); return b }
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-.18, .85, 0); legR.position.set(.18, .85, 0); g.add(legL, legR)
  box(.22, .85, .24, ma, legL).position.y = -.42; box(.22, .85, .24, ma, legR).position.y = -.42
  box(.26, .12, .34, mb, legL).position.set(0, -.8, -.04); box(.26, .12, .34, mb, legR).position.set(0, -.8, -.04)
  const torso = box(.62, .7, .38, mb); torso.position.y = 1.22
  box(.64, .12, .4, ma).position.y = 1.0
  box(.3, .25, .06, ma).position.set(0, 1.3, -.2)
  const head = new THREE.Group(); head.position.y = 1.78; g.add(head)
  box(.42, .38, .4, mb, head); const visor = box(.36, .12, .05, mv, head); visor.position.set(0, .03, -.21)
  box(.04, .2, .04, ma, head).position.set(.15, .28, 0)
  const armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-.4, 1.48, 0); armR.position.set(.4, 1.48, 0); g.add(armL, armR)
  box(.18, .62, .2, mb, armL).position.y = -.28; box(.18, .62, .2, mb, armR).position.y = -.28
  armR.rotation.x = -1.35; armL.rotation.x = -1.25; armL.rotation.z = -.35
  const gm = gunModel(gun); gm.position.set(0, -.58, .05); gm.rotation.x = 1.35; armR.add(gm)
  return { g, legL, legR, armL, armR, head, torso, visor, mats: [mb, ma, mv], gunMesh: gm }
}

/* ---------------- effects ---------------- */
const fxList = []
const sparkGeo = new THREE.BoxGeometry(.06, .06, .06)
function sparks(p, col = '#ffd27a', n = 8, spd = 6) {
  const m = new THREE.MeshBasicMaterial({ color: col })
  for (let i = 0; i < n; i++) { const s = new THREE.Mesh(sparkGeo, m); s.position.copy(p); scene.add(s); fxList.push({ o: s, v: new THREE.Vector3(rnd(-1, 1), rnd(0, 1.4), rnd(-1, 1)).multiplyScalar(spd), life: rnd(.2, .45), grav: 18 }) }
}
const tracerMat = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: .9 })
function tracer(a, b, col) {
  const d = a.distanceTo(b); if (d < .3) return
  const m = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, d), col ? new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9 }) : tracerMat)
  m.position.copy(a).lerp(b, .5); m.lookAt(b); scene.add(m); fxList.push({ o: m, life: .07, fade: 1 })
}
const decalGeo = new THREE.CircleGeometry(.07, 8), decalMat = new THREE.MeshBasicMaterial({ color: '#1a1a1a', transparent: true, opacity: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
const decals = []
function decal(p, n) { const m = new THREE.Mesh(decalGeo, decalMat); m.position.copy(p).addScaledVector(n, .01); m.lookAt(p.clone().add(n)); scene.add(m); decals.push(m); if (decals.length > 60) scene.remove(decals.shift()) }
const flashLight = new THREE.PointLight('#ffcf7a', 0, 8); scene.add(flashLight)
function stepFx(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.life -= dt
    if (f.v) { f.o.position.addScaledVector(f.v, dt); if (f.grav) f.v.y -= f.grav * dt; if (f.o.position.y < .03) { f.o.position.y = .03; f.v.multiplyScalar(.4) } }
    if (f.grow) f.o.scale.multiplyScalar(1 + f.grow * dt)
    if (f.fade && f.o.material.opacity !== undefined) f.o.material.opacity = Math.max(0, f.life / (f.max || .07)) * (f.op || .9)
    if (f.life <= 0) { scene.remove(f.o); if (f.o.geometry !== sparkGeo && f.o.geometry !== decalGeo && !f.keepGeo) f.o.geometry.dispose(); fxList.splice(i, 1) }
  }
  flashLight.intensity = Math.max(0, flashLight.intensity - dt * 120)
}

/* ---------------- actors ---------------- */
const HEROES = {
  vapor: { n: 'Vapor', ic: '🌫️', col: '#9a8aff', d: 'Hides the team in smoke and dashes in fast.', q: { n: 'Smoke', ic: '🌫️', cd: 22 }, e: { n: 'Dash', ic: '💨', cd: 12 } },
  echo: { n: 'Echo', ic: '📡', col: '#5fe0a0', d: 'Scans through walls and heals in a fight.', q: { n: 'Scan', ic: '📡', cd: 25 }, e: { n: 'Heal', ic: '➕', cd: 30 } },
  bastion: { n: 'Bastion', ic: '🧱', col: '#ffb03a', d: 'Builds walls and boosts into a fight.', q: { n: 'Wall', ic: '🧱', cd: 28 }, e: { n: 'Boost', ic: '⚡', cd: 25 } },
}
let DIFF = 1 // 0 easy 1 normal 2 hard
const BOTNAMES = [['Bolt', 'Rivet', 'Sprocket', 'Gizmo'], ['Havoc', 'Cinder', 'Rust', 'Vortex', 'Static']]
const actors = []
const P = { isPlayer: true, team: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, hp: 100, shield: 0, gun: 'pulse', side: 'pulse', cur: 'pulse', ammo: {}, reserve: {}, alive: true, name: 'You', hero: 'vapor', money: 800, kills: 0, deaths: 0, onGround: true, vy: 0, reloadT: 0, fireT: 0, bloom: 0, recoil: 0, cdQ: 0, cdE: 0, boostT: 0, healT: 0, scoped: false, kickY: 0, dashT: 0, dashDir: new THREE.Vector3() }
actors.push(P)

/* first-person view model */
const vm = new THREE.Group(); vm.scale.setScalar(.62); camera.add(vm)
let vmGun = null
const hand = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .26), new THREE.MeshStandardMaterial({ color: '#e8edf5', roughness: .5 })); hand.position.set(0, -.12, .02); vm.add(hand)
const muzzle = new THREE.Mesh(new THREE.PlaneGeometry(.35, .35), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }))
vm.add(muzzle)
function setViewGun(id) {
  if (vmGun) vm.remove(vmGun)
  vmGun = gunModel(id, true); vm.add(vmGun)
  vm.position.set(.26, -.24, -.38); muzzle.position.set(0, .015, -vmGun.userData.len - .16)
  vmGun.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.material.depthTest = true } })
}

function makeBot(team, i) {
  const b = { team, pos: new THREE.Vector3(), yaw: 0, hp: 100, shield: 0, gun: 'pulse', alive: true, name: BOTNAMES[team][i % BOTNAMES[team].length], kills: 0, deaths: 0, path: [], goal: null, target: null, react: 0, fireT: 0, mag: 0, reloadT: 0, walkPh: Math.random() * 6, seenT: 0, holdT: 0, money: 800, strafe: 0, strafeT: 0, defuse: 0, plant: 0, deadT: 0 }
  b.m = robot(team, 'pulse'); scene.add(b.m.g); actors.push(b); return b
}
for (let i = 0; i < 4; i++) makeBot(0, i)
for (let i = 0; i < 5; i++) makeBot(1, i)
function setBotGun(b, id) { b.gun = id; b.m.armR.remove(b.m.gunMesh); b.m.gunMesh = gunModel(id); b.m.gunMesh.position.set(0, -.58, .05); b.m.gunMesh.rotation.x = 1.35; b.m.armR.add(b.m.gunMesh); b.mag = GUNS[id].mag }

/* ---------------- game state ---------------- */
const G = { round: 0, score: [0, 0], phase: 'menu', t: 0, atk: 0, core: null, carrier: null, plantT: 0, defuseT: 0, site: 'a', winTo: 7, lastWin: -1, lossStreak: [0, 0], killfeed: [] }
let started = false
const eyeH = 1.62
function spawnTiles(team) { const ch = (team === G.atk) ? 'T' : 'D'; return tilesOf(ch) }
function resetActors() {
  for (const s of smokes) scene.remove(s.mesh); smokes.length = 0
  for (const [k, w] of tempSolid) scene.remove(w); tempSolid.clear()
  for (const team of [0, 1]) {
    const tiles = spawnTiles(team).sort(() => Math.random() - .5); let i = 0
    for (const a of actors.filter(a => a.team === team)) {
      const [x, y] = tiles[i++ % tiles.length]; a.pos.copy(tileC(x, y)); a.pos.x += rnd(-1, 1); a.pos.z += rnd(-1, 1)
      a.alive = true; a.hp = 100; a.yaw = (team === G.atk) ? Math.PI : 0
      if (!a.isPlayer) { a.m.g.visible = true; a.m.g.rotation.set(0, 0, 0); a.path = []; a.target = null; a.react = 0; a.reloadT = 0; a.defuse = 0; a.plant = 0; a.holdT = 0; a.m.mats.forEach(m => { m.transparent = false; m.opacity = 1 }) }
    }
  }
  P.pitch = 0; P.vy = 0; P.reloadT = 0; P.scoped = false; P.boostT = 0; P.healT = 0; P.cdQ = 0; P.cdE = 0; P.dashT = 0
  for (const id of Object.keys(GUNS)) { P.ammo[id] = GUNS[id].mag }
  setViewGun(P.cur)
}
function botBuy(b) {
  const m = b.money
  let gun = b.gun
  if (m >= 3900 + (DIFF ? 0 : 1e9) && Math.random() < .2 && gun !== 'longshot') gun = 'longshot'
  else if (m >= 2900 && gun !== 'vanguard' && gun !== 'longshot') gun = 'vanguard'
  else if (m >= 1700 && gun === 'pulse') gun = Math.random() < .5 ? 'hornet' : 'breaker'
  if (gun !== b.gun) { b.money -= GUNS[gun].cost; setBotGun(b, gun) }
  b.mag = GUNS[b.gun].mag
  if (b.money >= 1000 && b.shield < 50) { b.money -= 1000; b.shield = 50 } else if (b.money >= 400 && b.shield < 25) { b.money -= 400; b.shield = 25 }
}
function startRound() {
  G.round++
  if (G.round === 7) { G.atk = 1 - G.atk; for (const a of actors) { a.money = 800; a.shield = 0; if (a.isPlayer) { a.gun = 'pulse'; a.cur = 'pulse' } else setBotGun(a, 'pulse') } banner('SWITCHING SIDES', G.atk === 0 ? 'You are now attacking' : 'You are now defending', '#ffd24a') }
  G.phase = 'buy'; G.t = 15; G.core = null; G.plantT = 0; G.defuseT = 0; G.site = Math.random() < .5 ? 'a' : 'b'
  if (coreMesh) coreMesh.visible = false
  resetActors()
  for (const a of actors) if (!a.isPlayer) botBuy(a)
  const atkers = actors.filter(a => a.team === G.atk)
  G.carrier = G.atk === 0 ? P : atkers.find(a => !a.isPlayer)
  if (G.round !== 7) banner(`ROUND ${G.round}`, G.atk === 0 ? `ATTACK · plant the Core at site A or B` : `DEFEND · stop them planting the Core`, G.atk === 0 ? '#ff8a5a' : '#5fb0ff')
  $('buyHint').style.display = 'block'
  updateHud(true)
}
function endRound(winner, why) {
  if (G.phase === 'end' || G.phase === 'over') return
  G.phase = 'end'; G.t = 4.5; G.score[winner]++; G.lastWin = winner
  for (const a of actors) { const won = a.team === winner; a.money = Math.min(9000, a.money + (won ? 3000 : 1900 + Math.min(2, G.lossStreak[a.team]) * 500)) }
  G.lossStreak[winner] = 0; G.lossStreak[1 - winner]++
  if (P.alive === false) { P.gun = 'pulse'; P.cur = 'pulse'; P.shield = 0 }
  for (const a of actors) if (!a.isPlayer && !a.alive) { setBotGun(a, 'pulse'); a.shield = 0 }
  banner(winner === 0 ? 'ROUND WON' : 'ROUND LOST', why, winner === 0 ? '#5fe0a0' : '#ff5a6a')
  if (winner === 0) SFX.kill(); else SFX.hurt()
  if (G.score[winner] >= G.winTo) { G.phase = 'over'; setTimeout(gameOver, 2600) }
}

/* ---------------- core (bomb) ---------------- */
let coreMesh = null
{
  coreMesh = new THREE.Group()
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.35, .42, .3, 12), new THREE.MeshStandardMaterial({ color: '#2a2d36', metalness: .6, roughness: .4 }))
  const orb = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff4a5a', emissive: '#ff2a3a', emissiveIntensity: 2 }))
  orb.position.y = .3; base.position.y = .15; coreMesh.add(base, orb); coreMesh.userData.orb = orb
  const l = new THREE.PointLight('#ff3a4a', 0, 10); l.position.y = .6; coreMesh.add(l); coreMesh.userData.light = l
  coreMesh.visible = false; scene.add(coreMesh)
}
function plantCore(a) {
  G.core = { pos: a.pos.clone(), planted: true, site: siteOf(a.pos.x, a.pos.z) }; G.phase = 'planted'; G.t = 40
  coreMesh.position.set(a.pos.x, 0, a.pos.z); coreMesh.visible = true; G.carrier = null
  banner('CORE PLANTED', a.team === 0 ? 'Defend it for 40 seconds!' : 'Find it and defuse it!', '#ff5a6a'); SFX.beep()
  for (const b of actors) if (!b.isPlayer && b.alive) { b.path = []; b.goal = null }
}

/* ---------------- shooting ---------------- */
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3()
function raySphere(o, d, c, r) { const oc = tmpV2.copy(o).sub(c), b = oc.dot(d), cc = oc.dot(oc) - r * r, h = b * b - cc; if (h < 0) return -1; const t = -b - Math.sqrt(h); return t > 0 ? t : -1 }
function hitTest(o, d, shooter, range) {
  const flat = Math.hypot(d.x, d.z) || 1e-6
  let wt = wallDist(o.x, o.z, d.x, d.z, range * flat) / flat
  let normal = null
  // smoke blocks bullets visually? (no) — smokes only block vision
  if (d.y < -1e-4) { const ft = -o.y / d.y; if (ft < wt) { wt = ft; normal = new THREE.Vector3(0, 1, 0) } }
  // crates are full-height in the grid, so wt already covers them
  let best = null, bt = wt
  for (const a of actors) {
    if (!a.alive || a === shooter || a.team === shooter.team) continue
    const hc = tmpV.set(a.pos.x, a.isPlayer ? a.pos.y + eyeH - .05 : 1.8, a.pos.z)
    let t = raySphere(o, d, hc, .27); if (t > 0 && t < bt) { bt = t; best = { a, head: true } }
    for (const [y, r] of [[1.2, .42], [.55, .36]]) { const t2 = raySphere(o, d, tmpV.set(a.pos.x, (a.isPlayer ? a.pos.y : 0) + y, a.pos.z), r); if (t2 > 0 && t2 < bt) { bt = t2; best = { a, head: false } } }
  }
  const point = o.clone().addScaledVector(d, Math.min(bt, range))
  if (!normal && !best) { // wall normal: guess from which tile face
    const [tx, tz] = tileAt(point.x + d.x * .05, point.z + d.z * .05), c = tileC(tx, tz)
    const dx = point.x - c.x, dz = point.z - c.z; normal = Math.abs(dx) > Math.abs(dz) ? new THREE.Vector3(Math.sign(dx), 0, 0) : new THREE.Vector3(0, 0, Math.sign(dz))
  }
  return { t: bt, point, hit: best, normal, inRange: bt < range }
}
function damage(target, dmg, head, src) {
  if (!target.alive) return
  let d = dmg
  if (target.shield > 0) { const abs = Math.min(target.shield, d * .66); target.shield -= abs; d -= abs }
  target.hp -= d
  if (target.isPlayer) { SFX.hurt(); hurtFlash(src); P.hurtT = .3 }
  else { target.seenT = 3; if (!target.target && src && src.alive) target.target = src }
  if (target.hp <= 0) kill(target, src, head)
}
function kill(t, src, head) {
  t.alive = false; t.hp = 0; t.deaths++; t.shield = 0
  if (src) { src.kills++; src.money = Math.min(9000, src.money + 200) }
  addFeed(src, t, head)
  if (t.isPlayer) { banner('YOU WERE ELIMINATED', `by ${src ? src.name : '???'} · spectating your team`, '#ff5a6a'); P.scoped = false; $('scope').style.display = 'none' }
  else { t.deadT = 0; sparks(new THREE.Vector3(t.pos.x, 1.3, t.pos.z), TEAM_COL[t.team].visor, 22, 7); if (src === P) { SFX.kill(); killPop(head) } }
  if (G.carrier === t) { G.core = { pos: t.pos.clone(), planted: false }; G.carrier = null; coreMesh.position.set(t.pos.x, 0, t.pos.z); coreMesh.visible = true }
  checkWin()
}
function checkWin() {
  if (G.phase !== 'live' && G.phase !== 'planted') return
  const alive = [0, 1].map(tm => actors.some(a => a.team === tm && a.alive))
  if (G.phase === 'live') { if (!alive[G.atk]) endRound(1 - G.atk, 'All attackers eliminated'); else if (!alive[1 - G.atk]) endRound(G.atk, 'All defenders eliminated') }
  else if (!alive[1 - G.atk]) endRound(G.atk, 'All defenders eliminated')
}

function playerFire() {
  const g = GUNS[P.cur]
  if (!P.alive || P.reloadT > 0 || P.fireT > 0 || (G.phase !== 'live' && G.phase !== 'planted' && G.phase !== 'buy')) return
  if (G.phase === 'buy') return
  if (P.ammo[P.cur] <= 0) { reload(); return }
  P.ammo[P.cur]--; P.fireT = 1 / (g.rate * (P.boostT > 0 ? 1.3 : 1))
  const o = camera.getWorldPosition(new THREE.Vector3()), fwd = new THREE.Vector3(); camera.getWorldDirection(fwd)
  const moving = Math.hypot(P.vel.x, P.vel.z) > 1.5, air = !P.onGround
  let sp = g.spread + P.bloom + (moving ? (g.t === 'Sniper' ? .06 : .018) : 0) + (air ? .08 : 0)
  if (g.scope && P.scoped) sp = moving ? .03 : .0008
  const pellets = g.pellets || 1
  const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd).normalize()
  let anyHit = false, anyHead = false
  for (let i = 0; i < pellets; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp
    const d = fwd.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize()
    const h = hitTest(o, d, P, g.range * 1.6)
    const muzz = muzzle.getWorldPosition(new THREE.Vector3())
    if (i < 3) tracer(muzz, h.point)
    if (h.hit) {
      const falloff = h.t > g.range ? .75 : 1
      damage(h.hit.a, g.dmg * (h.hit.head ? g.hs : 1) * falloff, h.hit.head, P); anyHit = true; if (h.hit.head) anyHead = true
      sparks(h.point, h.hit.head ? '#ffffff' : TEAM_COL[h.hit.a.team].visor, 5, 4)
    } else if (h.inRange) { sparks(h.point, '#ffd27a', 4, 4); if (h.normal) decal(h.point, h.normal) }
  }
  if (anyHit) { hitMarker(anyHead); anyHead ? SFX.head() : SFX.hit() }
  SFX.shot(g)
  P.bloom = Math.min(.08, P.bloom + g.bloom); P.kickY += g.kick * (P.scoped ? .5 : 1); P.recoil = 1
  muzzle.material.opacity = 1; muzzle.rotation.z = Math.random() * 3; flashLight.position.copy(camera.getWorldPosition(new THREE.Vector3())).addScaledVector(fwd, 1); flashLight.intensity = 6
  if (P.scoped && g.scope) { P.scoped = false; setTimeout(() => { if (P.cur === 'longshot' && fireHeld) { } }, 0) }
  if (P.ammo[P.cur] <= 0) setTimeout(reload, 200)
  updateHud()
}
function reload() { const g = GUNS[P.cur]; if (P.reloadT > 0 || P.ammo[P.cur] >= g.mag || !P.alive) return; P.reloadT = g.reload; P.scoped = false; SFX.reload() }

/* bots shooting */
function botShoot(b, tgt, dist) {
  const g = GUNS[b.gun]
  b.mag--; b.fireT = 1 / g.rate * rnd(1, 1.35) * (g.auto ? 1 : 1.2)
  const moving = (tgt.isPlayer ? Math.hypot(P.vel.x, P.vel.z) : 0) > 3
  let acc = [.36, .5, .66][DIFF] - dist * .006 - (moving ? .1 : 0) + (b.burst < 3 ? .1 : -.08)
  if (g.t === 'Shotgun') acc = dist < 10 ? .85 : dist < 18 ? .45 : .1
  if (g.t === 'Sniper') acc = [.35, .55, .75][DIFF]
  b.burst = (b.burst || 0) + 1
  const from = new THREE.Vector3(b.pos.x, 1.55, b.pos.z).add(new THREE.Vector3(-Math.sin(b.yaw) * .9, 0, -Math.cos(b.yaw) * .9))
  const tp = new THREE.Vector3(tgt.pos.x, (tgt.isPlayer ? tgt.pos.y : 0) + 1.2, tgt.pos.z)
  const hit = Math.random() < acc
  const head = hit && Math.random() < [.08, .14, .22][DIFF]
  const end = hit ? tp.clone().add(new THREE.Vector3(0, head ? .5 : 0, 0)) : tp.clone().add(new THREE.Vector3(rnd(-1.2, 1.2), rnd(-.6, 1.2), rnd(-1.2, 1.2)))
  tracer(from, end, b.team === 1 ? '#ffb0a0' : '#b0e0ff')
  const dP = Math.hypot(P.pos.x - b.pos.x, P.pos.z - b.pos.z), pan = cl(((b.pos.x - P.pos.x) * Math.cos(P.yaw) - (b.pos.z - P.pos.z) * Math.sin(P.yaw)) / 20, -1, 1)
  SFX.shot(g, cl(1 - dP / 90, .08, .7), pan)
  if (hit) { const pel = g.pellets ? Math.round(g.pellets * rnd(.4, .9)) : 1; damage(tgt, g.dmg * pel * (head ? g.hs : 1) * (dist > g.range ? .75 : 1), head, b); if (!tgt.isPlayer) sparks(end, TEAM_COL[tgt.team].visor, 3, 3) }
  else if (!tgt.isPlayer) sparks(end, '#ffd27a', 2, 3)
  if (b.mag <= 0) { b.reloadT = g.reload; b.burst = 0 }
}

/* ---------------- abilities ---------------- */
function useAbility(k) {
  if (!P.alive || (G.phase !== 'live' && G.phase !== 'planted' && G.phase !== 'buy')) return
  const H = HEROES[P.hero], ab = H[k], cdKey = k === 'q' ? 'cdQ' : 'cdE'
  if (P[cdKey] > 0) return
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); const flat = new THREE.Vector3(fwd.x, 0, fwd.z).normalize()
  if (ab.n === 'Smoke') {
    const dist = Math.min(26, wallDist(P.pos.x, P.pos.z, flat.x, flat.z, 26) - 1.5)
    const pos = P.pos.clone().addScaledVector(flat, Math.max(3, dist)); pos.y = 0
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: '#b9b0ff', transparent: true, opacity: .0, roughness: 1, depthWrite: false }))
    mesh.position.copy(pos).setY(1.6); scene.add(mesh); smokes.push({ pos, r: 4.2, t: 14, mesh })
  } else if (ab.n === 'Dash') { P.dashT = .22; P.dashDir.copy(flat) }
  else if (ab.n === 'Scan') { P.scanT = 3.5; for (const a of actors) if (a.team !== 0 && a.alive) a.scanned = 3.5; banner('', '📡 Enemies revealed!', '#5fe0a0', 1.2) }
  else if (ab.n === 'Heal') { P.healT = 2.5 }
  else if (ab.n === 'Wall') {
    const d = Math.max(2.5, Math.min(10, wallDist(P.pos.x, P.pos.z, flat.x, flat.z, 10) - 1)), c = P.pos.clone().addScaledVector(flat, d)
    const perp = new THREE.Vector3(-flat.z, 0, flat.x), placed = []
    for (let i = -1; i <= 1; i++) {
      const p = c.clone().addScaledVector(perp, i * TS * .9), [tx, ty] = tileAt(p.x, p.z), k2 = ty * MW + tx
      if (solid(tx, ty) || actors.some(a => a.alive && tileAt(a.pos.x, a.pos.z).join() === tx + ',' + ty)) continue
      const m = new THREE.Mesh(new THREE.BoxGeometry(TS, 0.1, TS), barrierMat); m.position.set(tx * TS + TS / 2, 0, ty * TS + TS / 2); m.castShadow = true; scene.add(m)
      tempSolid.set(k2, m); m.userData.t = 12; m.userData.grow = 0; placed.push(m)
    }
    if (!placed.length) { return }
  } else if (ab.n === 'Boost') { P.boostT = 6 }
  P[cdKey] = ab.cd; SFX.ab(); updateHud()
}

/* ---------------- input ---------------- */
const keys = {}
let fireHeld = false, plantHeld = false, locked = false
const look = { id: null, x: 0, y: 0 }, joy = { id: null, sx: 0, sy: 0, dx: 0, dy: 0 }
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true
  if (k === 'r') reload(); if (k === 'q') useAbility('q'); if (k === 'e' && !G.core) useAbility('e')
  if (k === '1') switchGun(P.gun); if (k === '2') switchGun('pulse')
  if (k === 'b') toggleBuy(); if (k === 'f' || (k === 'e' && G.core)) plantHeld = true
  if (k === ' ') jump()
  if (k === 'tab') { e.preventDefault(); $('board').style.display = 'block'; renderBoard() }
})
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === 'f' || k === 'e') plantHeld = false; if (k === 'tab') $('board').style.display = 'none' })
canvas.addEventListener('mousedown', e => {
  if (!started) return
  if (!IS_TOUCH && !locked) { canvas.requestPointerLock(); return }
  if (e.button === 0) { fireHeld = true; playerFire() } if (e.button === 2) toggleScope()
})
addEventListener('mouseup', e => { if (e.button === 0) fireHeld = false })
addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas })
addEventListener('mousemove', e => { if (!locked) return; const s = .0022 * (P.scoped ? .35 : 1) * SENS; P.yaw -= e.movementX * s; P.pitch = cl(P.pitch - e.movementY * s, -1.45, 1.45) })
let SENS = +(localStorage.getItem('cs_sens') || 1)
/* touch */
const ui = $('ui')
function onTouchStart(e) {
  if (!started) return
  for (const t of e.changedTouches) {
    const el = document.elementFromPoint(t.clientX, t.clientY); if (el && el.closest('button,.panel,#buy')) continue
    if (t.clientX < innerWidth * .4 && joy.id === null) { joy.id = t.identifier; joy.sx = t.clientX; joy.sy = t.clientY; joy.dx = joy.dy = 0; const j = $('joy'); j.style.display = 'block'; j.style.left = t.clientX + 'px'; j.style.top = t.clientY + 'px' }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY }
  }
}
function onTouchMove(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { const R = 55; let dx = t.clientX - joy.sx, dy = t.clientY - joy.sy; const m = Math.hypot(dx, dy); if (m > R) { dx *= R / m; dy *= R / m } joy.dx = dx / R; joy.dy = dy / R; $('knob').style.transform = `translate(${dx}px,${dy}px)` }
    if (t.identifier === look.id) { const s = .0062 * (P.scoped ? .35 : 1) * SENS; P.yaw -= (t.clientX - look.x) * s; P.pitch = cl(P.pitch - (t.clientY - look.y) * s, -1.45, 1.45); look.x = t.clientX; look.y = t.clientY }
  }
  e.preventDefault()
}
function onTouchEnd(e) { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.dx = joy.dy = 0; $('joy').style.display = 'none'; $('knob').style.transform = '' } if (t.identifier === look.id) look.id = null } }
ui.addEventListener('touchstart', onTouchStart, { passive: false }); ui.addEventListener('touchmove', onTouchMove, { passive: false }); ui.addEventListener('touchend', onTouchEnd); ui.addEventListener('touchcancel', onTouchEnd)
const hold = (id, down, up) => { const el = $(id); el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); down() }, { passive: false }); el.addEventListener('touchend', e => { e.preventDefault(); up && up() }); el.addEventListener('mousedown', e => { e.stopPropagation(); down() }); el.addEventListener('mouseup', () => up && up()) }
/* fire button = aim stick: drag to aim, auto guns spray while held, others fire on release */
let AUTOSCOPE = localStorage.getItem('cs_autoscope') !== '0'
const fireT = { id: null, x: 0, y: 0 }
{
  const fb = $('fireB')
  fb.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); if (!started || fireT.id !== null) return
    const t = e.changedTouches[0]; fireT.id = t.identifier; fireT.x = t.clientX; fireT.y = t.clientY; fb.classList.add('on')
    const g = GUNS[P.cur]
    if (g.auto) { fireHeld = true; playerFire() } else if (g.scope && AUTOSCOPE && P.alive && P.reloadT <= 0) { P.scoped = true; SFX.click() }
  }, { passive: false })
  fb.addEventListener('touchmove', e => {
    e.preventDefault(); e.stopPropagation()
    for (const t of e.changedTouches) if (t.identifier === fireT.id) { const s = .0062 * (P.scoped ? .35 : 1) * SENS; P.yaw -= (t.clientX - fireT.x) * s; P.pitch = cl(P.pitch - (t.clientY - fireT.y) * s, -1.45, 1.45); fireT.x = t.clientX; fireT.y = t.clientY }
  }, { passive: false })
  const end = e => {
    for (const t of e.changedTouches) if (t.identifier === fireT.id) {
      fireT.id = null; fb.classList.remove('on')
      if (GUNS[P.cur].auto) fireHeld = false
      else if (e.type === 'touchend') { if (P.fireT > 0) P.pendingFire = true; else playerFire() }
    }
  }
  fb.addEventListener('touchend', end); fb.addEventListener('touchcancel', end)
  fb.addEventListener('mousedown', e => { e.stopPropagation(); fireHeld = true; playerFire() }); fb.addEventListener('mouseup', () => fireHeld = false)
}
hold('jumpB', jump); hold('reloadB', reload); hold('qB', () => useAbility('q')); hold('eB', () => useAbility('e'))
hold('scopeB', toggleScope); hold('swapB', () => switchGun(P.cur === 'pulse' ? P.gun : 'pulse'))
hold('plantB', () => plantHeld = true, () => plantHeld = false); hold('buyB', toggleBuy)
function jump() { if (P.alive && P.onGround) { P.vy = 6.2; P.onGround = false } }
function toggleScope() { if (GUNS[P.cur].scope && P.alive && P.reloadT <= 0) { P.scoped = !P.scoped; SFX.click() } }
function switchGun(id) { if (!id || id === P.cur || !P.alive) return; P.cur = id; P.reloadT = 0; P.scoped = false; P.fireT = .35; setViewGun(id); SFX.click(); updateHud() }

/* ---------------- buy menu ---------------- */
function toggleBuy() { if (G.phase !== 'buy' || !P.alive) return; const b = $('buy'); const on = b.style.display !== 'block'; b.style.display = on ? 'block' : 'none'; if (on) { renderBuy(); if (locked) document.exitPointerLock() } }
function renderBuy() {
  let h = `<div class="bh"><b>BUY</b><span>💰 ${P.money}</span><button id="buyX">✕</button></div><div class="bg">`
  for (const [id, g] of Object.entries(GUNS)) { if (id === 'pulse') continue; const own = P.gun === id; h += `<button class="bi${own ? ' own' : ''}" data-g="${id}" ${(!own && P.money < g.cost) ? 'disabled' : ''}><i>${g.t}</i><b>${g.n}</b><small>${own ? '✓ owned' : '💰' + g.cost}</small><small>${g.dmg}${g.pellets ? '×' + g.pellets : ''} dmg · ${g.mag} ammo</small></button>` }
  SHIELDS.forEach((s, i) => { const own = P.shield >= s.v; h += `<button class="bi${own ? ' own' : ''}" data-s="${i}" ${(!own && P.money < s.cost) ? 'disabled' : ''}><i>Shield</i><b>${s.n}</b><small>${own ? '✓ owned' : '💰' + s.cost}</small><small>+${s.v} armor</small></button>` })
  $('buy').innerHTML = h + '</div>'
  $('buyX').onclick = toggleBuy
  for (const b of $('buy').querySelectorAll('[data-g]')) b.onclick = () => { const id = b.dataset.g, g = GUNS[id]; if (P.gun === id || P.money < g.cost) return; P.money -= g.cost; P.gun = id; P.ammo[id] = g.mag; switchGun(id); SFX.buy(); renderBuy(); updateHud() }
  for (const b of $('buy').querySelectorAll('[data-s]')) b.onclick = () => { const s = SHIELDS[+b.dataset.s]; if (P.shield >= s.v || P.money < s.cost) return; P.money -= s.cost; P.shield = s.v; SFX.buy(); renderBuy(); updateHud() }
}

/* ---------------- HUD ---------------- */
function banner(t, sub, col = '#fff', dur = 2.4) { const b = $('banner'); b.innerHTML = `${t ? `<b style="color:${col}">${t}</b>` : ''}<small>${sub || ''}</small>`; b.style.opacity = 1; clearTimeout(b._t); b._t = setTimeout(() => b.style.opacity = 0, dur * 1000) }
function hitMarker(head) { const h = $('hm'); h.className = head ? 'on head' : 'on'; clearTimeout(h._t); h._t = setTimeout(() => h.className = '', 120) }
function killPop(head) { const k = $('killpop'); k.textContent = head ? '💥 HEADSHOT' : '✖ ELIMINATED'; k.style.color = head ? '#ffd24a' : '#fff'; k.style.opacity = 1; k.style.transform = 'translate(-50%,0) scale(1.25)'; setTimeout(() => k.style.transform = 'translate(-50%,0) scale(1)', 80); clearTimeout(k._t); k._t = setTimeout(() => k.style.opacity = 0, 900) }
function hurtFlash(src) {
  const h = $('hurt'); h.style.opacity = .55; setTimeout(() => h.style.opacity = 0, 160)
  if (src) { const a = Math.atan2(src.pos.x - P.pos.x, src.pos.z - P.pos.z) - (P.yaw + Math.PI); const d = $('dir'); d.style.transform = `translate(-50%,-50%) rotate(${-a}rad)`; d.style.opacity = 1; clearTimeout(d._t); d._t = setTimeout(() => d.style.opacity = 0, 700) }
}
function addFeed(src, t, head) {
  const el = document.createElement('div'); const c = a => a ? (a.team === 0 ? '#7fc8ff' : '#ff8a8a') : '#fff'
  el.innerHTML = `<span style="color:${c(src)}">${src ? src.name : '?'}</span> ${src ? GUNS[src.isPlayer ? src.cur : src.gun].n : ''}${head ? ' 💥' : ''} <span style="color:${c(t)}">${t.name}</span>`
  if (src === P || t === P) el.className = 'me'
  $('feed').prepend(el); setTimeout(() => el.remove(), 5000); while ($('feed').children.length > 5) $('feed').lastChild.remove()
}
function updateHud(full) {
  const g = GUNS[P.cur]
  $('hp').textContent = Math.max(0, Math.ceil(P.hp)); $('sh').textContent = Math.ceil(P.shield); $('shw').style.display = P.shield > 0 ? 'inline-flex' : 'none'
  $('ammo').innerHTML = P.reloadT > 0 ? '<small>RELOADING</small>' : `${P.ammo[P.cur]}<small> / ${g.mag}</small>`
  $('gunN').textContent = g.n
  $('money').textContent = '💰 ' + P.money
  const H = HEROES[P.hero]
  $('qB').innerHTML = `${H.q.ic}<i>${P.cdQ > 0 ? Math.ceil(P.cdQ) : ''}</i>`; $('qB').classList.toggle('cd', P.cdQ > 0)
  $('eB').innerHTML = `${H.e.ic}<i>${P.cdE > 0 ? Math.ceil(P.cdE) : ''}</i>`; $('eB').classList.toggle('cd', P.cdE > 0)
  $('scopeB').style.display = g.scope ? 'flex' : 'none'
  $('swapB').style.display = P.gun !== 'pulse' ? 'flex' : 'none'; $('swapB').textContent = P.cur === 'pulse' ? '🔫' : '🔫'
  $('buyB').style.display = G.phase === 'buy' && P.alive ? 'flex' : 'none'
  $('s0').textContent = G.score[0]; $('s1').textContent = G.score[1]
  $('side').textContent = G.atk === 0 ? 'ATTACK' : 'DEFEND'; $('side').style.color = G.atk === 0 ? '#ff8a5a' : '#5fb0ff'
  const alive = t => actors.filter(a => a.team === t && a.alive).length
  $('al0').textContent = '●'.repeat(alive(0)) + '○'.repeat(5 - alive(0)); $('al1').textContent = '●'.repeat(alive(1)) + '○'.repeat(5 - alive(1))
}
/* minimap */
const mm = $('mm'), mx = mm.getContext('2d')
function drawMini() {
  const s = mm.width / MW; mx.clearRect(0, 0, mm.width, mm.height); mx.fillStyle = 'rgba(10,14,24,.65)'; mx.fillRect(0, 0, mm.width, mm.height)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const c = grid[y][x]; if (c === '#') continue; mx.fillStyle = c === 'a' ? '#6a4a3a' : c === 'b' ? '#3a4a6a' : c === 'c' ? '#55604a' : '#4a4a52'; mx.fillRect(x * s, y * s, s + .5, s + .5) }
  mx.fillStyle = '#fff'; mx.font = `bold ${s * 2.2}px system-ui`; mx.fillText('A', 4.5 * s, 6.5 * s); mx.fillText('B', 25.5 * s, 6.5 * s)
  if (G.core && coreMesh.visible) { mx.fillStyle = Math.sin(perf * 10) > 0 ? '#ff4a5a' : '#ffd24a'; mx.fillRect(G.core.pos.x / TS * s - 3, G.core.pos.z / TS * s - 3, 6, 6) }
  for (const a of actors) {
    if (!a.alive) continue
    const vis = a.team === 0 || a.scanned > 0 || a.spotted > 0; if (!vis) continue
    mx.fillStyle = a.isPlayer ? '#ffe14a' : a.team === 0 ? '#5fb0ff' : '#ff4a5a'
    mx.beginPath(); mx.arc(a.pos.x / TS * s, a.pos.z / TS * s, a.isPlayer ? 3.6 : 3, 0, 7); mx.fill()
    if (a.isPlayer) { mx.strokeStyle = '#ffe14a'; mx.lineWidth = 2; mx.beginPath(); mx.moveTo(a.pos.x / TS * s, a.pos.z / TS * s); mx.lineTo(a.pos.x / TS * s - Math.sin(P.yaw) * 9, a.pos.z / TS * s - Math.cos(P.yaw) * 9); mx.stroke() }
  }
}
function renderBoard() {
  const row = a => `<tr class="${a.isPlayer ? 'me' : ''}${a.alive ? '' : ' dead'}"><td>${a.name}</td><td>${a.kills}</td><td>${a.deaths}</td><td>💰${a.money}</td></tr>`
  $('board').innerHTML = [0, 1].map(t => `<table><tr><th style="color:${t ? '#ff8a8a' : '#7fc8ff'}">${t ? 'ENEMY' : 'YOUR TEAM'}</th><th>K</th><th>D</th><th></th></tr>${actors.filter(a => a.team === t).sort((a, b) => b.kills - a.kills).map(row).join('')}</table>`).join('')
}

/* ---------------- bots AI ---------------- */
function botThink(b, dt) {
  if (!b.alive) {
    b.deadT += dt; const k = Math.min(1, b.deadT * 3); b.m.g.rotation.x = -k * 1.45; b.m.g.position.y = -k * .2
    if (b.deadT > 2.5) { b.m.mats.forEach(m => { m.transparent = true; m.opacity = Math.max(0, 1 - (b.deadT - 2.5)) }); if (b.deadT > 3.6) b.m.g.visible = false }
    return
  }
  const g = GUNS[b.gun]
  b.fireT -= dt; if (b.reloadT > 0) { b.reloadT -= dt; if (b.reloadT <= 0) b.mag = g.mag }
  if (b.scanned > 0) b.scanned -= dt; if (b.spotted > 0) b.spotted -= dt; if (b.seenT > 0) b.seenT -= dt
  // find visible enemy
  const eye = new THREE.Vector3(b.pos.x, 1.6, b.pos.z)
  let best = null, bd = 1e9
  for (const a of actors) {
    if (!a.alive || a.team === b.team) continue
    const d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); if (d > 70) continue
    const ang = Math.atan2(-(a.pos.x - b.pos.x), -(a.pos.z - b.pos.z)); let da = Math.abs(((ang - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
    if (da > 1.25 && d > 6 && !(b.target === a && b.seenT > 0)) continue
    if (!los(eye, a.pos)) continue
    if (d < bd) { bd = d; best = a }
  }
  if (best) { if (b.target !== best) { b.react = [.75, .5, .32][DIFF] * rnd(.8, 1.3); b.burst = 0 } b.target = best; b.seenT = 2.5; if (b.team === 1) b.spotted = .6 }
  else if (b.target && (!b.target.alive || b.seenT <= 0)) b.target = null
  let speed = 0
  if (best) {
    const want = Math.atan2(-(best.pos.x - b.pos.x), -(best.pos.z - b.pos.z))
    let diff = ((want - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; b.yaw += cl(diff, -dt * 7, dt * 7)
    b.react -= dt
    if (b.react <= 0 && Math.abs(diff) < .25 && b.fireT <= 0 && b.reloadT <= 0 && b.mag > 0) botShoot(b, best, bd)
    if (g.auto && b.burst > 6 && Math.random() < dt * 4) { b.burst = 0; b.fireT = .35 }
    // strafe a little
    b.strafeT -= dt; if (b.strafeT <= 0) { b.strafeT = rnd(.4, 1.1); b.strafe = DIFF ? (Math.random() < .6 ? (Math.random() < .5 ? -1 : 1) : 0) : 0 }
    if (b.strafe) { const sx = Math.cos(b.yaw) * b.strafe, sz = -Math.sin(b.yaw) * b.strafe; moveActor(b, sx * 3 * dt, sz * 3 * dt); speed = 3 }
    b.path = []
  } else {
    // objectives
    let goal = null
    const atk = b.team === G.atk
    if (G.phase === 'buy') goal = null
    else if (G.core && !G.core.planted && atk) goal = G.core.pos
    else if (G.core && G.core.planted) goal = atk ? G.core.pos.clone().add(new THREE.Vector3(Math.sin(b.walkPh) * 5, 0, Math.cos(b.walkPh) * 5)) : G.core.pos
    else if (atk) goal = siteCenter(G.site).add(new THREE.Vector3(Math.sin(b.walkPh * 3) * 5, 0, Math.cos(b.walkPh * 3) * 4))
    else { if (!b.hold) { const s = Math.random() < .5 ? 'a' : 'b', L = SITE[s]; const t = L[Math.floor(Math.random() * L.length)]; b.hold = tileC(t[0], t[1]) } goal = b.hold }
    if (b.target && b.seenT > 0) goal = b.target.pos
    if (goal) {
      if (!b.goal || b.goal.distanceTo(goal) > 2 || !b.path.length) { b.goal = goal.clone(); b.path = path(b.pos, goal) }
      while (b.path.length && Math.hypot(b.path[0].x - b.pos.x, b.path[0].z - b.pos.z) < 1.2) b.path.shift()
      if (b.path.length) {
        const n = b.path[0], dx = n.x - b.pos.x, dz = n.z - b.pos.z, d = Math.hypot(dx, dz), sp = 5.2
        const want = Math.atan2(-dx, -dz); let diff = ((want - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; b.yaw += cl(diff, -dt * 6, dt * 6)
        moveActor(b, dx / d * sp * dt, dz / d * sp * dt); speed = sp
      }
    }
    // planting / defusing
    if (G.carrier === b && (G.phase === 'live') && siteOf(b.pos.x, b.pos.z) === G.site) { b.plant += dt; speed = 0; if (b.plant > 4) plantCore(b) } else b.plant = 0
    if (G.core && G.core.planted && !atk && Math.hypot(b.pos.x - G.core.pos.x, b.pos.z - G.core.pos.z) < 1.6) { b.defuse += dt; if (b.defuse > 7) { G.core.planted = false; coreMesh.visible = false; endRound(b.team, `${b.name} defused the Core`) } } else b.defuse = 0
  }
  // pick up dropped core
  if (G.core && !G.core.planted && b.team === G.atk && Math.hypot(b.pos.x - G.core.pos.x, b.pos.z - G.core.pos.z) < 1.4) { G.carrier = b; G.core = null; coreMesh.visible = false }
  // animate
  b.walkPh += dt * speed * 1.6
  const sw = speed > .5 ? Math.sin(b.walkPh) * .6 : 0
  b.m.legL.rotation.x = sw; b.m.legR.rotation.x = -sw
  b.m.g.position.set(b.pos.x, speed > .5 ? Math.abs(Math.cos(b.walkPh)) * .06 : 0, b.pos.z); b.m.g.rotation.y = b.yaw
  b.m.head.rotation.x = best ? -.05 : Math.sin(perf * 1.3 + b.walkPh) * .05
  // footsteps you can hear
  if (speed > 3 && b.team !== 0 && Math.floor(b.walkPh / Math.PI) !== Math.floor((b.walkPh - dt * speed * 1.6) / Math.PI)) { const d = b.pos.distanceTo(P.pos); if (d < 22) SFX.step(.05 * (1 - d / 22)) }
}
function moveActor(a, dx, dz) {
  const r = .4
  const tryMove = (nx, nz) => { for (const [ox, oz] of [[r, r], [r, -r], [-r, r], [-r, -r]]) { const [tx, tz] = tileAt(nx + ox, nz + oz); if (solid(tx, tz)) return false } return true }
  if (tryMove(a.pos.x + dx, a.pos.z)) a.pos.x += dx
  if (tryMove(a.pos.x, a.pos.z + dz)) a.pos.z += dz
  // push away from teammates/others
  for (const o of actors) { if (o === a || !o.alive) continue; const ox = a.pos.x - o.pos.x, oz = a.pos.z - o.pos.z, d = Math.hypot(ox, oz); if (d > 0 && d < .8) { const p = (.8 - d) * .5; if (tryMove(a.pos.x + ox / d * p, a.pos.z + oz / d * p)) { a.pos.x += ox / d * p; a.pos.z += oz / d * p } } }
}

/* ---------------- player update ---------------- */
let stepAcc = 0, spectate = 0
function playerStep(dt) {
  if (!P.alive) { $('plantB').style.display = 'none'; $('prog').style.display = 'none'; plantHeld = false; return }
  ;['cdQ', 'cdE', 'boostT', 'fireT', 'dashT'].forEach(k => P[k] = Math.max(0, P[k] - dt))
  if (P.reloadT > 0) { P.reloadT -= dt; if (P.reloadT <= 0) { P.ammo[P.cur] = GUNS[P.cur].mag; updateHud() } }
  if (P.healT > 0) { P.healT -= dt; P.hp = Math.min(100, P.hp + 18 * dt) }
  P.bloom = Math.max(0, P.bloom - dt * .12)
  let ix = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.dx, iz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0) + joy.dy
  const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m }
  const walk = keys.shift ? .55 : 1
  let sp = 6.4 * walk * (P.boostT > 0 ? 1.25 : 1) * (P.scoped ? .55 : 1) * (G.phase === 'buy' ? 0 : 1) * ({ breaker: .95, longshot: .9, vanguard: .95 }[P.cur] || 1)
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw)
  let vx = (ix * c + iz * s) * sp, vz = (-ix * s + iz * c) * sp
  if (G.phase === 'buy') { const tiles = spawnTiles(0); /* allow moving inside spawn */ vx = (ix * c + iz * s) * 6.4; vz = (-ix * s + iz * c) * 6.4; const nx = P.pos.x + vx * dt, nz = P.pos.z + vz * dt, [tx, tz] = tileAt(nx, nz); const ch = grid[tz] && grid[tz][tx]; if (ch !== (G.atk === 0 ? 'T' : 'D')) { vx = vz = 0 } }
  if (P.dashT > 0) { vx = P.dashDir.x * 30; vz = P.dashDir.z * 30 }
  if (plantHeld) { vx = vz = 0 }
  const acc = P.onGround ? 14 : 3
  P.vel.x += (vx - P.vel.x) * Math.min(1, acc * dt); P.vel.z += (vz - P.vel.z) * Math.min(1, acc * dt)
  moveActor(P, P.vel.x * dt, P.vel.z * dt)
  P.vy -= 18 * dt; P.pos.y += P.vy * dt; if (P.pos.y <= 0) { if (!P.onGround && P.vy < -4) SFX.step(.12); P.pos.y = 0; P.vy = 0; P.onGround = true }
  const hs = Math.hypot(P.vel.x, P.vel.z)
  if (hs > 3 && P.onGround) { stepAcc += dt * hs; if (stepAcc > 2.6) { stepAcc = 0; SFX.step(.05) } }
  if (fireHeld && GUNS[P.cur].auto) playerFire()
  if (P.pendingFire && P.fireT <= 0) { P.pendingFire = false; playerFire() }
  // aim assist on touch (gentle)
  if (IS_TOUCH && (look.id !== null || fireT.id !== null)) {
    let best = null, ba = .06
    for (const a of actors) { if (!a.alive || a.team === 0) continue; const dx = a.pos.x - P.pos.x, dz = a.pos.z - P.pos.z; const ang = Math.atan2(-dx, -dz); let da = ((ang - P.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(da) < ba && los(P.pos, a.pos)) { ba = Math.abs(da); best = da } }
    if (best !== null) P.yaw += best * Math.min(1, dt * 3.5)
  }
  // plant / defuse
  const inSite = siteOf(P.pos.x, P.pos.z)
  let action = null
  if (G.carrier === P && G.phase === 'live' && inSite) action = 'plant'
  if (G.core && G.core.planted && G.atk === 1 && Math.hypot(P.pos.x - G.core.pos.x, P.pos.z - G.core.pos.z) < 1.8) action = 'defuse'
  $('plantB').style.display = action ? 'flex' : 'none'; $('plantB').textContent = action === 'plant' ? '⬇️ PLANT' : action === 'defuse' ? '🛠️ DEFUSE' : ''
  if (action && plantHeld) {
    if (action === 'plant') { G.plantT += dt; if (Math.floor(G.plantT * 4) !== Math.floor((G.plantT - dt) * 4)) SFX.beep(); if (G.plantT >= 3.5) { plantCore(P); G.plantT = 0; plantHeld = false } }
    else { G.defuseT += dt; if (Math.floor(G.defuseT * 2) !== Math.floor((G.defuseT - dt) * 2)) SFX.click(); if (G.defuseT >= 7) { coreMesh.visible = false; G.core.planted = false; endRound(0, 'You defused the Core!') } }
  } else { G.plantT = 0; G.defuseT = 0 }
  const prog = action === 'plant' ? G.plantT / 3.5 : action === 'defuse' ? G.defuseT / 7 : 0
  $('prog').style.display = prog > 0 ? 'block' : 'none'; $('prog').firstChild.style.width = prog * 100 + '%'
  // pick up dropped core
  if (G.core && !G.core.planted && G.atk === 0 && Math.hypot(P.pos.x - G.core.pos.x, P.pos.z - G.core.pos.z) < 1.4) { G.carrier = P; G.core = null; coreMesh.visible = false; banner('', '🔴 You picked up the Core', '#ff8a5a', 1.5) }
}

/* ---------------- camera ---------------- */
let bobT = 0
function updateCamera(dt) {
  let src = P
  if (!P.alive) { const mates = actors.filter(a => a.team === 0 && a.alive && !a.isPlayer); if (mates.length) { src = mates[spectate % mates.length] } }
  if (src === P) {
    P.kickY = Math.max(0, P.kickY - dt * .5 * (fireHeld ? .4 : 1.6))
    camera.position.set(P.pos.x, P.pos.y + eyeH, P.pos.z)
    camera.rotation.set(0, 0, 0, 'YXZ'); camera.rotation.order = 'YXZ'; camera.rotation.y = P.yaw; camera.rotation.x = P.pitch + P.kickY
    const hs = Math.hypot(P.vel.x, P.vel.z); bobT += dt * hs * 1.4
    P.recoil = Math.max(0, P.recoil - dt * 9)
    const reloadDip = P.reloadT > 0 ? Math.sin(Math.min(1, (GUNS[P.cur].reload - P.reloadT) / GUNS[P.cur].reload) * Math.PI) : 0
    vm.position.set(.2 + Math.sin(bobT) * .01 * (hs > 1 ? 1 : 0), -.2 + Math.abs(Math.cos(bobT)) * .01 * (hs > 1 ? 1 : 0) - reloadDip * .18, -.34 + P.recoil * .06)
    vm.rotation.set(P.recoil * .12 + reloadDip * .7, 0, reloadDip * .3)
    vm.visible = P.alive && !P.scoped
    muzzle.material.opacity = Math.max(0, muzzle.material.opacity - dt * 22)
  } else {
    vm.visible = false
    const back = new THREE.Vector3(Math.sin(src.yaw), 0, Math.cos(src.yaw)).multiplyScalar(4)
    camera.position.lerp(new THREE.Vector3(src.pos.x + back.x, 3.4, src.pos.z + back.z), Math.min(1, dt * 6))
    camera.lookAt(src.pos.x, 1.4, src.pos.z)
  }
  const fov = P.scoped && P.alive ? 30 : 78; camera.fov += (fov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix()
  $('scope').style.display = P.scoped && P.alive ? 'block' : 'none'
  $('ch').style.display = P.scoped || !P.alive ? 'none' : 'block'
  const spread = (GUNS[P.cur].spread + P.bloom + (Math.hypot(P.vel.x, P.vel.z) > 1.5 ? .018 : 0)) * 300
  $('ch').style.setProperty('--gap', (4 + spread) + 'px')
}

/* ---------------- main loop ---------------- */
let last = performance.now(), perf = 0, hudT = 0
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; perf += dt
  if (started && G.phase !== 'menu') tick(dt)
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}
function tick(dt) {
  G.t -= dt
  if (G.phase === 'buy' && G.t <= 0) { G.phase = 'live'; G.t = 100; $('buy').style.display = 'none'; $('buyHint').style.display = 'none'; banner('GO!', '', '#5fe0a0', 1); SFX.beep() }
  if (G.phase === 'live' && G.t <= 0) endRound(1 - G.atk, 'Time ran out')
  if (G.phase === 'planted') {
    const k = G.t; coreMesh.userData.orb.material.emissiveIntensity = 1.5 + Math.sin(perf * (k < 10 ? 22 : 10)) * 1.2; coreMesh.userData.light.intensity = 4 + Math.sin(perf * 10) * 3
    if (Math.floor(perf * (k < 10 ? 4 : 1.2)) !== Math.floor((perf - dt) * (k < 10 ? 4 : 1.2))) SFX.beep()
    if (G.t <= 0) { const p = G.core.pos.clone().setY(1); SFX.boom(); sparks(p, '#ffb03a', 60, 16); sparks(p, '#ff4a5a', 40, 10); coreMesh.visible = false; const big = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: .8 })); big.position.copy(p); scene.add(big); fxList.push({ o: big, life: .8, max: .8, grow: 9, fade: 1, op: .8 }); for (const a of actors) if (a.alive && a.pos.distanceTo(G.core.pos) < 14) damage(a, 200, false, null); endRound(G.atk, 'The Core detonated!') }
  }
  if ((G.phase === 'end') && G.t <= 0) startRound()
  if (G.phase === 'buy' || G.phase === 'live' || G.phase === 'planted' || G.phase === 'end') {
    playerStep(dt)
    for (const a of actors) if (!a.isPlayer) botThink(a, dt)
    if (G.core && !G.core.planted && coreMesh.visible) { coreMesh.userData.orb.material.emissiveIntensity = 1 + Math.sin(perf * 4) * .6; coreMesh.userData.light.intensity = 1.5 }
  }
  // smokes
  for (let i = smokes.length - 1; i >= 0; i--) { const s = smokes[i]; s.t -= dt; const grow = Math.min(1, (14 - s.t) * 2.5); s.mesh.scale.setScalar(s.r * grow); s.mesh.material.opacity = Math.min(.96, grow) * Math.min(1, s.t / 1.2); if (s.t <= 0) { scene.remove(s.mesh); smokes.splice(i, 1) } }
  for (const [k, w] of tempSolid) { w.userData.t -= dt; w.userData.grow = Math.min(1, w.userData.grow + dt * 4); w.scale.y = w.userData.grow * 40; w.position.y = w.userData.grow * 2; if (w.userData.t <= 0) { scene.remove(w); tempSolid.delete(k) } }
  stepFx(dt); updateCamera(dt)
  hudT -= dt; if (hudT <= 0) { hudT = .1; updateHud(); drawMini(); const tt = Math.max(0, Math.ceil(G.t)); $('timer').textContent = G.phase === 'planted' ? '🔴 ' + tt : G.phase === 'buy' ? 'BUY ' + tt : `${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`; $('timer').style.color = G.phase === 'planted' ? '#ff5a6a' : '#fff'; $('core').style.display = G.carrier === P ? 'block' : 'none' }
}
requestAnimationFrame(loop)

/* ---------------- menu ---------------- */
function gameOver() {
  const won = G.score[0] > G.score[1]
  $('menu').style.display = 'flex'; started = false; if (locked) document.exitPointerLock()
  $('menuIn').innerHTML = `<h1 style="color:${won ? '#5fe0a0' : '#ff5a6a'}">${won ? 'VICTORY' : 'DEFEAT'}</h1><p class="big">${G.score[0]} – ${G.score[1]}</p><p>You: ${P.kills} eliminations · ${P.deaths} deaths</p><button id="again" class="go">PLAY AGAIN</button>`
  $('again').onclick = () => location.reload()
  const best = +(localStorage.getItem('cs_wins') || 0); if (won) localStorage.setItem('cs_wins', best + 1)
}
function menu() {
  const wins = +(localStorage.getItem('cs_wins') || 0)
  $('menuIn').innerHTML = `<h1>CORE <span>STRIKE</span></h1><p class="sub">5v5 robot battles · plant or stop the Core · first to ${G.winTo} rounds${wins ? ` · 🏆 ${wins} wins` : ''}</p>
  <div class="heroes">${Object.entries(HEROES).map(([id, h]) => `<button class="hero${id === P.hero ? ' on' : ''}" data-h="${id}" style="--hc:${h.col}"><span class="hi">${h.ic}</span><b>${h.n}</b><small>${h.d}</small><small class="ab">${h.q.ic} ${h.q.n} · ${h.e.ic} ${h.e.n}</small></button>`).join('')}</div>
  <div class="diff">${['Easy', 'Normal', 'Hard'].map((d, i) => `<button data-d="${i}" class="${i === DIFF ? 'on' : ''}">${d}</button>`).join('')}</div>
  <label class="sens"><input id="asC" type="checkbox" ${AUTOSCOPE ? 'checked' : ''}> 🎯 Sniper scopes while you hold 🔫</label>
  <div class="sens">Look speed <input id="sensR" type="range" min=".4" max="2.2" step=".1" value="${SENS}"><span id="sensV">${SENS.toFixed(1)}</span></div>
  <button id="go" class="go">PLAY</button>
  <p class="help">${IS_TOUCH ? 'Left side: move · Right side or the 🔫 button: drag to aim · 🔫 pistol, shotgun and sniper fire when you let go · SMG and rifle spray while you hold' : 'WASD move · Mouse aim · Click shoot · R reload · Q/E abilities · F plant/defuse · B buy · Space jump · Tab scores'}</p>`
  for (const b of $('menuIn').querySelectorAll('[data-h]')) b.onclick = () => { P.hero = b.dataset.h; localStorage.setItem('cs_hero', P.hero); menu() }
  for (const b of $('menuIn').querySelectorAll('[data-d]')) b.onclick = () => { DIFF = +b.dataset.d; localStorage.setItem('cs_diff', DIFF); menu() }
  $('asC').onchange = e => { AUTOSCOPE = e.target.checked; localStorage.setItem('cs_autoscope', AUTOSCOPE ? '1' : '0') }
  $('sensR').oninput = e => { SENS = +e.target.value; $('sensV').textContent = SENS.toFixed(1); localStorage.setItem('cs_sens', SENS) }
  $('go').onclick = () => {
    audio(); $('menu').style.display = 'none'; started = true
    try { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || (() => { })).call(el) } catch (e) { }
    if (!IS_TOUCH) canvas.requestPointerLock()
    G.round = 0; G.score = [0, 0]; G.atk = 0; startRound()
  }
}
P.hero = localStorage.getItem('cs_hero') || 'vapor'; DIFF = +(localStorage.getItem('cs_diff') || 1)
document.body.classList.toggle('touch', IS_TOUCH)
setViewGun('pulse'); menu()
$('mm').width = 160; $('mm').height = 160
// spectate switch on tap when dead
canvas.addEventListener('click', () => { if (!P.alive) spectate++ })
window.__cs = { P, G, actors, startRound, endRound, useAbility, playerFire, plantCore, THREE, camera }
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update() }).catch(() => { }); let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true }) })
