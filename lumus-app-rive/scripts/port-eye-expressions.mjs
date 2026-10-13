#!/usr/bin/env node
/**
 * Generates the whole "Eye-shape library" CSS block for
 * `components/mascot/mascot.module.css` from the reference
 * `bloub-triangle-<french>-bleu-anime.svg` files:
 *
 *   1. the static per-state shape (`.root[data-expression='x'] .eye`) — a
 *      `rotate() scale()` pair, and
 *   2. that state's own idle-wander `@keyframes` (see the long note below).
 *
 * Two things have to come out of each source file, and missing either one is
 * what made an earlier pass render all 16 states as near-identical capsules:
 *
 *   - **Size** comes from the eye `<path>`'s bounding box (these paths are
 *     capsules, so their arc/line endpoints give the box exactly). Divided by
 *     `neutral`'s box, that is the `scale()` — our own capsule is very close
 *     to `neutral`'s aspect ratio (58x133 = 0.436 vs 18.6x41.2 = 0.451), so
 *     the ratio transfers cleanly.
 *   - **Tilt** comes from the rest-frame (0%) `matrix()`, which an earlier
 *     pass dropped entirely — hence no `\ /` convergence on `angry`, no
 *     droop on `sad`. Per eye that rotation is `atan2(b, a)`, but the source
 *     randomises each eye a little, so the intentional signal is the
 *     *mirrored* half: `(thetaL - thetaR) / 2`, applied as `+m` to the left
 *     eye and `-m` to the right. That reproduces the reference's symmetry
 *     (`angry` +-28.6, `sad` -+26.2, `surprised` ~0) without inheriting the
 *     per-eye noise. Genuine asymmetry (`suspicious`, `confused`, `curious`)
 *     is preserved separately, since those states' two eyes have different
 *     path boxes and so get different `scale()`s.
 *
 * `SCALE_X_CAP` exists because the source moves the eyes further apart for
 * its wide-eyed states while ours sit at fixed x positions — uncapped,
 * `surprised` (2.42x) would overlap its neighbour by ~9 user units.
 *
 * The wander keyframes are a delta relative to each state's own rest frame,
 * keeping only the 2x2 rotate/scale/skew part: the source's translate values
 * are mostly an artifact of rotating around a pivot at the viewBox's `0 0`,
 * far from the eye, which becomes a huge wrong offset once re-pivoted at our
 * own eye's centre. The linear part has no such pivot dependency. Timing
 * (2.967s, linear, alternate) is copied from source.
 *
 * Usage:
 *   node scripts/port-eye-expressions.mjs <path-to-reference-svgs>
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * English state name -> source file's French name, in the order the reference
 * sheet presents them. The English names are what `EYE_EXPRESSIONS` exports
 * and what `data-expression` carries; the French ones only ever appear here,
 * as filenames.
 */
const STATES = [
  ['neutral', 'neutre'],
  ['attentive', 'attentif'],
  ['surprised', 'surpris'],
  ['excited', 'excite'],
  ['happy', 'heureux'],
  ['laughing', 'hilare'],
  ['angry', 'colere'],
  ['sad', 'triste'],
  ['scared', 'effraye'],
  ['suspicious', 'mefiant'],
  ['confused', 'confus'],
  ['curious', 'curieux'],
  ['proud', 'fier'],
  ['shy', 'timide'],
  ['unimpressed', 'blase'],
  ['sleepy', 'somnolent'],
]

/**
 * Our eyes sit at fixed x centres 131 user units apart and are 58 wide, so a
 * scale past ~2.05 makes them collide (the reference dodges this by moving
 * its own eyes apart per state, which we do not do). Capping costs only the
 * three biggest states a little width; they stay distinguishable by height.
 */
const SCALE_X_CAP = 2.05

/**
 * `surpris` and `excite` were read from Downloads earlier this session but are
 * no longer on disk. Their path boxes and rest matrices are transcribed here,
 * and their (far too bulky to inline) wander keyframes live in
 * `scripts/eye-wander-fallback.css`, recovered from a generation run made
 * while the files were still present. Restore the two SVGs and both this
 * table and that file become dead.
 */
const FALLBACK = {
  surpris: {
    box: { l: { w: 45, h: 47 }, r: { w: 45, h: 47 } },
    rest: { l: { a: 0.97, b: 0 }, r: { a: 0.91, b: -0.01 } },
  },
  excite: {
    box: { l: { w: 40, h: 56 }, r: { w: 40, h: 56 } },
    rest: { l: { a: 0.97, b: -0.1 }, r: { a: 0.86, b: 0.1 } },
  },
}

/** Pre-generated keyframes for the FALLBACK states, keyed by animation name. */
function fallbackKeyframes() {
  const path = new URL('./eye-wander-fallback.css', import.meta.url)
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    return new Map()
  }
  const map = new Map()
  for (const line of text.split('\n')) {
    const m = line.match(/^@keyframes (eyeWander-[\w-]+)\{/)
    if (m) map.set(m[1], line)
  }
  return map
}

const dir = process.argv[2]
if (!dir) {
  console.error('Usage: node scripts/port-eye-expressions.mjs <path-to-reference-svgs>')
  process.exit(1)
}

function eyePath(svg, cls) {
  const m = svg.match(new RegExp(`<path d="([^"]+)"[^>]*class="${cls}"`))
  if (!m) throw new Error(`path for ${cls} not found`)
  return m[1]
}

/** Bounding box of a capsule path, from its M/L/A endpoints. */
function pathBox(d) {
  const tokens = d.match(/[MLAZ]|-?[\d.]+/gi)
  const pts = []
  let i = 0
  while (i < tokens.length) {
    const t = tokens[i]
    if (t === 'M' || t === 'L') {
      pts.push([parseFloat(tokens[i + 1]), parseFloat(tokens[i + 2])])
      i += 3
    } else if (t === 'A') {
      // rx ry rot large-arc sweep x y — only the endpoint matters here
      pts.push([parseFloat(tokens[i + 6]), parseFloat(tokens[i + 7])])
      i += 8
    } else {
      i += 1
    }
  }
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}

function keyframeBody(svg, cls) {
  const marker = `@keyframes ${cls}{`
  const start = svg.indexOf(marker)
  if (start === -1) throw new Error(`@keyframes ${cls} not found`)
  let depth = 0
  let i = start + marker.length - 1
  for (; i < svg.length; i++) {
    if (svg[i] === '{') depth++
    else if (svg[i] === '}') {
      depth--
      if (depth === 0) break
    }
  }
  return svg.slice(start + marker.length, i)
}

function parseFrames(body) {
  const re = /([\d.]+)%\{transform:matrix\(([-\d.,]+)\)\}/g
  const frames = []
  let m
  while ((m = re.exec(body))) {
    const [a, b, c, d] = m[2].split(',').map(Number)
    frames.push({ pct: parseFloat(m[1]), a, b, c, d })
  }
  if (!frames.length) throw new Error('no frames parsed')
  return frames
}

const invertLinear = (M) => {
  const det = M.a * M.d - M.b * M.c
  return { a: M.d / det, b: -M.b / det, c: -M.c / det, d: M.a / det }
}

const multiplyLinear = (M1, M2) => ({
  a: M1.a * M2.a + M1.c * M2.b,
  b: M1.b * M2.a + M1.d * M2.b,
  c: M1.a * M2.c + M1.c * M2.d,
  d: M1.b * M2.c + M1.d * M2.d,
})

const round = (n, dp = 4) => Math.round(n * 10 ** dp) / 10 ** dp
const deg = (rad) => (rad * 180) / Math.PI

function read(fr) {
  if (FALLBACK[fr]) return { ...FALLBACK[fr], frames: null }
  const svg = readFileSync(join(dir, `bloub-triangle-${fr}-bleu-anime.svg`), 'utf8')
  const l = parseFrames(keyframeBody(svg, 'oeil0'))
  const r = parseFrames(keyframeBody(svg, 'oeil1'))
  return {
    box: { l: pathBox(eyePath(svg, 'oeil0')), r: pathBox(eyePath(svg, 'oeil1')) },
    rest: { l: l[0], r: r[0] },
    frames: { l, r },
  }
}

const data = new Map(STATES.map(([en, fr]) => [en, read(fr)]))
const base = data.get('neutral').box.l
const preGenerated = fallbackKeyframes()

const shapeRules = []
const wanderRules = []
const keyframes = []

for (const [en] of STATES) {
  const { box, rest, frames } = data.get(en)

  // Mirrored half of the two eyes' rest rotation — the intentional tilt.
  const mirror = (deg(Math.atan2(rest.l.b, rest.l.a)) - deg(Math.atan2(rest.r.b, rest.r.a))) / 2

  const shape = (side, eye) => {
    const sx = round(Math.min(eye.w / base.w, SCALE_X_CAP), 3)
    const sy = round(eye.h / base.h, 3)
    const rot = round(side === 'l' ? mirror : -mirror, 2)
    const selector =
      side === 'l'
        ? `.root[data-expression='${en}'] .eye`
        : `.root[data-expression='${en}'] .eyeRight`
    // `rotate()` before `scale()` so the capsule is sized first and then
    // tilted, matching how the source applies its matrix to the path. Equal
    // specificity to the `.eye` rule above, so the right eye relies on
    // source order — keep these two adjacent and in this order.
    return `${selector} {\n  transform: rotate(${rot}deg) scale(${sx}, ${sy});\n  animation: none;\n}`
  }

  shapeRules.push(shape('l', box.l), shape('r', box.r))

  for (const side of ['l', 'r']) {
    const name = `eyeWander-${en}-${side}`
    if (frames) {
      const f = frames[side]
      const inv = invertLinear(f[0])
      const body = f
        .map((fr) => {
          const D = multiplyLinear(fr, inv)
          return `${fr.pct}%{transform:matrix(${round(D.a)},${round(D.b)},${round(D.c)},${round(D.d)},0,0)}`
        })
        .join('')
      keyframes.push(`@keyframes ${name}{${body}}`)
    } else if (preGenerated.has(name)) {
      keyframes.push(preGenerated.get(name))
    } else {
      // No source file and no recovered keyframes: this state silently falls
      // back to the shared `eyeWander` drift. Say so rather than emitting a
      // rule pointing at an animation that does not exist.
      console.error(`warning: no wander data for ${name} — falling back to shared drift`)
      continue
    }
    wanderRules.push(
      `.root[data-expression='${en}'] ${side === 'l' ? '.eye' : '.eyeRight'} .eyeWander{animation:${name} 2.967s linear infinite alternate}`,
    )
  }
}

console.log(shapeRules.join('\n\n'))
console.log()
console.log(wanderRules.join('\n'))
console.log()
console.log(keyframes.join('\n'))
