/** Deterministic star positions as CSS box-shadow lists (no assets, no randomness at runtime). */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function starShadows(count: number, seed: number, colors: string[]): string {
  const rnd = lcg(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd() * 100).toFixed(1);
    const y = (rnd() * 100).toFixed(1);
    out.push(`${x}vw ${y}vh 0 ${colors[i % colors.length]}`);
  }
  return out.join(',');
}
