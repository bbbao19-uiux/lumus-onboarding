// ── Pixel-art avatars shared by the agent swarm and Super Agent screens ───────

export type PGrid = number[][];

export const P_BASE: PGrid    = [[0,0,2,2,2,2,0,0],[0,2,1,1,1,1,2,0],[0,1,1,1,1,1,1,0],[0,1,3,1,1,3,1,0],[0,1,1,1,1,1,1,0],[0,1,1,4,4,1,1,0],[0,1,1,1,1,1,1,0],[0,0,1,1,1,1,0,0]];
export const P_GLASSES: PGrid = [[0,0,2,2,2,2,0,0],[0,2,1,1,1,1,2,0],[0,1,1,1,1,1,1,0],[0,5,3,5,5,3,5,0],[0,5,5,1,1,5,5,0],[0,1,1,4,4,1,1,0],[0,1,1,1,1,1,1,0],[0,0,1,1,1,1,0,0]];
export const P_HAT: PGrid     = [[0,2,2,2,2,2,2,0],[2,2,2,2,2,2,2,2],[0,1,1,1,1,1,1,0],[0,1,3,1,1,3,1,0],[0,1,1,1,1,1,1,0],[0,1,1,4,4,1,1,0],[0,1,1,1,1,1,1,0],[0,0,1,1,1,1,0,0]];
export const P_SPIKY: PGrid   = [[2,0,2,0,0,2,0,2],[0,2,2,2,2,2,2,0],[0,1,1,1,1,1,1,0],[0,1,3,1,1,3,1,0],[0,1,1,1,1,1,1,0],[0,1,1,4,4,1,1,0],[0,1,1,1,1,1,1,0],[0,0,1,1,1,1,0,0]];
export const P_BEARD: PGrid   = [[0,0,2,2,2,2,0,0],[0,2,1,1,1,1,2,0],[0,1,1,1,1,1,1,0],[0,1,3,1,1,3,1,0],[0,1,1,1,1,1,1,0],[0,6,6,4,4,6,6,0],[0,6,6,6,6,6,6,0],[0,0,6,6,6,6,0,0]];
export const P_BANG: PGrid    = [[0,2,2,2,2,2,0,0],[0,2,2,1,1,2,2,0],[0,1,2,1,1,1,1,0],[0,1,3,1,1,3,1,0],[0,1,1,1,1,1,1,0],[0,1,1,4,4,1,1,0],[0,1,1,1,1,1,1,0],[0,0,1,1,1,1,0,0]];

export interface AColors { bg: string; sk: string; ha: string; ey: string; mo: string; gl?: string; ex?: string }

/**
 * `rows` limits how many pixel rows are painted (top-down) — used to "scan" an avatar into being.
 * Unpainted cells render as a faint wireframe so the silhouette is visible before it fills in.
 */
export function PixelAvatar({ p, c, size = 40, rows }: { p: PGrid; c: AColors; size?: number; rows?: number }) {
  const px = size / 8;
  const cm: Record<number, string | undefined> = { 1:c.sk, 2:c.ha, 3:c.ey, 4:c.mo, 5:c.gl, 6:c.ex };
  const shown = rows ?? p.length;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ imageRendering:"pixelated", display:"block" }}>
      {p.map((row,y) => row.map((cell,x) => {
        const fill = cm[cell];
        if (!fill) return null;
        return y < shown
          ? <rect key={`${x}-${y}`} x={x*px} y={y*px} width={px} height={px} fill={fill}/>
          : <rect key={`${x}-${y}`} x={x*px+0.5} y={y*px+0.5} width={px-1} height={px-1} fill="none" stroke="rgba(167,139,250,0.18)" strokeWidth={0.5}/>;
      }))}
    </svg>
  );
}
