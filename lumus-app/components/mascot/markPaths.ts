/**
 * Geometry for the mascot's face, drawn on top of the supplied body artwork
 * (`public/mascot/lumi-body.png`, a 732×732 raster cutout — the body itself
 * is no longer a vector path, so there is nothing to export for it here).
 *
 * The eye box was measured directly off the reference face (`tải xuống
 * 1.png`) by scanning its pixels for the bright glow regions, not eyeballed
 * — see the session notes for the scan. Everything else (lids, shutters,
 * orbit/steam/zzz/sparkle decorations) is the original 161×144 mark's
 * layout, uniformly scaled up (~4.8×) to this viewBox and re-anchored to the
 * measured eye centres so it still reads as the same face language, just on
 * the new body.
 */
export const MASCOT_VIEWBOX = '0 0 732 732'
export const MASCOT_BODY_SRC = '/mascot/lumi-body.png'

/** Capsule eye box, shared by both eyes; only the x origin differs. */
export const MARK_EYE = { w: 58, h: 133, r: 29, y: 353 } as const
export const MARK_EYE_LEFT_X = 254
export const MARK_EYE_RIGHT_X = 385

/**
 * The eye-shape library: sixteen named expressions, in the order the
 * reference sheet lays them out. Each is a `data-expression` value that
 * `mascot.module.css` turns into a `rotate() scale()` on `.eye`/`.eyeRight`
 * plus that state's own idle-wander keyframes.
 *
 * Both numbers come out of the state's reference SVG rather than being
 * eyeballed — the `scale()` from the eye path's bounding box over `neutral`'s,
 * the `rotate()` from the mirrored half of the two eyes' rest rotation. See
 * `scripts/port-eye-expressions.mjs`, which generates that CSS.
 *
 * `happy`, `angry` and `shy` deliberately collide with same-named entries in
 * `BASE_MOODS`/`OVERRIDE_MOODS`. They stay distinct because moods render as
 * `data-mood` and expressions as `data-expression`, and no component ever
 * sets both — but do not assume a name here implies the mood of that name.
 */
export const EYE_EXPRESSIONS = [
  'neutral',
  'attentive',
  'surprised',
  'excited',
  'happy',
  'laughing',
  'angry',
  'sad',
  'scared',
  'suspicious',
  'confused',
  'curious',
  'proud',
  'shy',
  'unimpressed',
  'sleepy',
] as const

export type EyeExpression = (typeof EYE_EXPRESSIONS)[number]
