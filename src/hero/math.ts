export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function mod4(i: number): number {
  return ((i % 4) + 4) % 4;
}

function sampleBezier(p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function solveBezierT(x: number, p1x: number, p2x: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    if (sampleBezier(p1x, p2x, mid) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

export function ease(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const t = solveBezierT(x, 0.51, 0);
  return sampleBezier(0, 0.98, t);
}

export function inverseEase(y: number): number {
  if (y <= 0) return 0;
  if (y >= 1) return 1;
  const t = solveBezierT(y, 0, 0.98);
  return sampleBezier(0.51, 0, t);
}
