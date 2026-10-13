/**
 * The 16 named expression states shared with `lumus-app`'s mascot. Here they
 * are pure identifiers used only to look up an artboard in
 * `Mascot.tsx`'s `ARTBOARD_BY_EXPRESSION` table — there is no eye geometry or
 * body artwork left to describe in this file, since `public/mascot.riv` owns
 * the entire visual.
 *
 * `happy`, `angry` and `shy` deliberately collide with same-named entries in
 * `BASE_MOODS`/`OVERRIDE_MOODS` (see `MascotContext.tsx`). They stay distinct
 * because one is an expression and the other a mood, and no component ever
 * needs both at once — but do not assume a name here implies the mood of
 * that name.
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
